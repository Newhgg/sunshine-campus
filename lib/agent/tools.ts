// 6 个 Agent 工具：纯函数实现（不依赖 LLM，可单测、可离线、答辩可直接讲）
// 数据源：真实课表（lib/data/wakeup-schedule.json）+ 知识库（lib/data/kb/*.md）+ 演示数据
// 约定：每个工具 execute 返回"给 LLM 看的文本"，前端事件里同样透传展示

import { readFileSync } from 'fs'
import { join } from 'path'
import { retrieveKb } from './kb-retriever'
import { currentWeek as computeCurrentWeek, describeDate, isoWeekday, parseLocalDate, resolveRelativeDate, weekOfDate, WEEK_CN as WEEK_CN_TIME } from '@/lib/time'
import type { AgentTool, PlanItem } from './types'

// ---------- 公共工具 ----------

/** 教室名清洗：课表原始字段形如"笃行楼（原A2）(笃行楼402（滨海原A2）)"，
 * 只保留真实教室编号（笃行楼402），去掉括号里的旧楼号与"滨海原A2"这类注释
 */
function cleanRoom(room: unknown): string {
  const raw = String(room ?? '').trim()
  if (!raw) return '教室待定'
  // 从内层括号里取"楼名+数字"的教室号，如 (笃行楼402（滨海原A2）) → 笃行楼402
  const withNum = /[\u4e00-\u9fa5]+\d{2,4}/g
  const all = raw.match(withNum)
  if (all && all.length) {
    // 取最后一个（内层括号里的才是滨海校区真实教室号）
    return all[all.length - 1]
  }
  // 没有编号（如"滨海操场"）：去掉所有括号内容
  const stripped = raw.replace(/[（(][^）)]*[）)]/g, '').trim()
  return stripped || raw
}

/** 从课表 JSON 读出课程数组（服务端 fs 读取，路径基于项目根） */
function loadCourses(): Array<Record<string, unknown>> {
  const raw = readFileSync(join(process.cwd(), 'lib/data/wakeup-schedule.json'), 'utf-8')
  return JSON.parse(raw).courses as Array<Record<string, unknown>>
}

/** 计算当前教学周（统一走 lib/time，避免各处重复实现导致日期不一致） */
function currentWeek(): number {
  return computeCurrentWeek()
}

const WEEK_CN = WEEK_CN_TIME

// ---------- 1. get_schedule：查真实课表 ----------

/** 按星期/课程/周过滤课表，输出人类可读清单 */
function executeGetSchedule(args: Record<string, unknown>): string {
  const courses = loadCourses()
  const day = String(args.day ?? '').trim()
  const course = String(args.course ?? '').trim()
  let week = args.week ? Number(args.week) : currentWeek()
  let hit: Array<Record<string, unknown>> = []

  // ① 判断这是"整周查询"还是"某一天查询"
  //    整周表述：本周 / 这周 / 下周 / 空 → 返回整周课表
  //    单日表述：明天 / 周三 / 12月8日 → 只返回那一天
  const isWholeWeek = !day || /^(这|本|下下|下)?\s*周$/.test(day.trim())
  let resolvedDate: Date | null = null
  if (day && !isWholeWeek) {
    resolvedDate = resolveRelativeDate(day)
    if (resolvedDate) {
      const wd = isoWeekday(resolvedDate)
      // 该日期所在教学周（可能与当前周不同，跨周时要按对应周过滤）
      week = weekOfDate(resolvedDate)
      hit = courses.filter((c) => Array.isArray(c.weeks) && (c.weeks as number[]).includes(week) && c.day === wd)
    }
  } else if (isWholeWeek && day) {
    // 「下周」→ 下一教学周
    const monday = resolveRelativeDate(day)
    if (monday) week = weekOfDate(monday)
    hit = courses.filter((c) => Array.isArray(c.weeks) && (c.weeks as number[]).includes(week))
  }
  if (!resolvedDate) {
    // ② 退回到"周几"匹配（周一=1 … 周日=7）
    const dayNum = day ? WEEK_CN.indexOf(day.replace('星期', '周').replace('礼拜', '周')) : 0
    hit = courses.filter((c) => Array.isArray(c.weeks) && (c.weeks as number[]).includes(week))
    if (dayNum > 0) hit = hit.filter((c) => c.day === dayNum)
  }
  if (course) hit = hit.filter((c) => String(c.name).includes(course))

  const scope = resolvedDate
    ? `${describeDate(resolvedDate)}`
    : `第 ${week} 教学周${day ? ' ' + day : ''}`
  if (hit.length === 0) {
    return `${scope}没有匹配的课程${resolvedDate ? '（该日期所在教学周为第 ' + week + ' 周，周六周日无课）' : ''}`
  }
  const lines = hit.map((c) => {
    const time = `${c.startTime}-${c.endTime}`
    return `- ${WEEK_CN[c.day as number]} ${time} ${c.name}（${cleanRoom(c.room)}，${c.weeksStr}）`
  })
  return `${scope}（第 ${week} 教学周）共 ${hit.length} 节课：\n${lines.join('\n')}`
}

// ---------- 2. search_kb：知识库混合检索（bge-m3 向量 0.6 + 关键词 0.4，降级纯关键词） ----------

/** 混合检索：调 kb-retriever（向量缓存+余弦召回），mode 标明检索方式透传给 LLM/前端 */
async function executeSearchKb(args: Record<string, unknown>): Promise<string> {
  const query = String(args.query ?? '')
  const k = Math.min(5, Number(args.k ?? 3))
  if (!query) return '请提供检索关键词'
  const hits = await retrieveKb(query, k)
  if (hits.length === 0) return `知识库中没有与「${query}」相关的内容`
  return hits
    .map(
      (h, i) =>
        `[来源${i + 1}：${h.source}·${h.mode === 'hybrid' ? '向量+关键词混合' : '关键词降级'}·相关度${h.score.toFixed(2)}] ${h.text
          .slice(0, 300)
          .replace(/\n+/g, ' ')}`,
    )
    .join('\n---\n')
}

// ---------- 3. generate_plan：学习计划规则引擎 ----------

/**
 * 排计划规则（答辩可讲，纯规则不编造）：
 * 1) 科目按优先级降序；2) 每天先排主科 2 门各 1-1.5h，再排复习/单词 0.5h；
 * 3) 每天总量不超过 dailyHours；4) 同科目相邻天错开（间隔复习）
 */
function executeGeneratePlan(args: Record<string, unknown>): string {
  const raw = Array.isArray(args.subjects)
    ? (args.subjects as Array<{ name?: string; priority?: number }>)
    : [{ name: String(args.subjects ?? '学习'), priority: 1 }]
  const subjects = raw
    .filter((s) => s.name)
    .map((s) => ({ name: String(s.name), priority: Number(s.priority ?? 1) }))
    .sort((a, b) => a.priority - b.priority)
  const dailyHours = Math.min(8, Math.max(1, Number(args.dailyHours ?? 3)))
  const days = Math.min(7, Math.max(1, Number(args.days ?? 5)))

  const plan: PlanItem[] = []
  const WEEK_DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
  for (let d = 0; d < days; d++) {
    const tasks: PlanItem['tasks'] = []
    let used = 0
    // 每天排 2 个主科（优先级最高的两个），各 1h；有第 3 科则排 1h（总量控制在 dailyHours 内）
    const main = subjects.slice(0, 3)
    for (const s of main) {
      const hours = s.priority === 3 ? 1 : 1.5
      if (used + hours > dailyHours) break
      tasks.push({ subject: s.name, hours, note: d % 2 === 1 ? '间隔复习 + 习题' : '新内容 + 例题' })
      used += hours
    }
    // 剩余时间塞 30 分钟单词/复习（每天坚持的固定项）
    if (used + 0.5 <= dailyHours) tasks.push({ subject: '单词/复盘', hours: 0.5, note: '四级词汇 30 个 + 当日复盘' })
    plan.push({ day: WEEK_DAYS[d], tasks })
  }
  return JSON.stringify(plan, null, 2)
}

// ---------- 4. check_dorm_status：宿舍在线状态（演示数据，标注来源） ----------

const DORM_MEMBERS = [
  { name: '室友A', status: '在线', online: '22:14' },
  { name: '室友B', status: '离线', online: '昨天 23:02' },
  { name: '室友C', status: '自习室', online: '20:30' },
  { name: '室友D', status: '在线', online: '21:58' },
]

function executeCheckDorm(args: Record<string, unknown>): string {
  const name = String(args.member ?? '').trim()
  if (name) {
    const m = DORM_MEMBERS.find((x) => x.name.includes(name))
    return m ? `${m.name}：${m.status}（最近在线 ${m.online}）` : `未找到「${name}」的宿舍状态`
  }
  const online = DORM_MEMBERS.filter((m) => m.status !== '离线').length
  return `当前 ${online}/${DORM_MEMBERS.length} 人在线：\n${DORM_MEMBERS.map((m) => `- ${m.name}：${m.status}`).join('\n')}（演示数据，接入真实设备后实时更新）`
}

// ---------- 5. send_notification：发送通知（演示模式：返回回执，接入班级群后真实推送） ----------

function executeSendNotification(args: Record<string, unknown>): string {
  const title = String(args.title ?? '')
  const content = String(args.content ?? '')
  if (!title) return '通知标题不能为空'
  const target = String(args.target ?? '班级群')
  const time = new Date().toLocaleString('zh-CN', { hour12: false })
  return `✅ 通知已发送至「${target}」\n标题：${title}\n内容：${content}\n发送时间：${time}（演示模式回执，正式接入班级群推送后为真实送达）`
}

// ---------- 6. generate_document：文档模板生成（纯规则，不编造；LLM 润色见 /api/office/rewrite） ----------

function executeGenerateDocument(args: Record<string, unknown>): string {
  const type = String(args.type ?? 'notice') // notice=通知 / summary=总结 / plan=计划
  const title = String(args.title ?? '')
  const content = String(args.content ?? '')
  const header = `【${title || '文档'}】`
  if (type === 'summary') {
    return `${header}\n一、基本情况：${content || '待补充'}\n二、主要进展：\n三、存在问题：\n四、下一步计划：`
  }
  // 默认班级通知模板（复用办公区 templateRewrite 思路：纯字符串拼接零幻觉）
  return `${header}\n同学们：\n${content || '待补充'}\n请互相转告，收到请回复。`
}

// ---------- 7. sort_tasks：任务优先级排序规则引擎（笃行楼任务管理·W4 Day3） ----------

/** 解析 LLM 传来的 tasks 参数（JSON 字符串或数组直传，解析失败返回 null） */
function parseTasksArg(raw: unknown): Array<Record<string, unknown>> | null {
  try {
    const v = typeof raw === 'string' ? JSON.parse(raw) : raw
    return Array.isArray(v) && v.length > 0 ? (v as Array<Record<string, unknown>>) : null
  } catch {
    return null
  }
}

/**
 * 排序规则（答辩可讲，纯规则不编造）：
 * 紧迫度 4 档（已逾期 > 24h 内 > 3 天内 > 一周后）为第一键，
 * 优先级（高3/中2/低1）为第二键，截止时间早者为第三键。
 */
function executeSortTasks(args: Record<string, unknown>): string {
  const list = parseTasksArg(args.tasks)
  if (!list) return '任务列表为空或格式不对（需要 JSON 数组）'
  const now = Date.now()
  const scored = list.map((t) => {
    const title = String(t.title ?? '').trim()
    // 截止日按本地零点解析（避免 new Date('2026-12-07') 的 UTC 偏移把日期算错一天）
    const dl = t.deadline ? parseLocalDate(String(t.deadline)) : null
    const dlTime = dl && !isNaN(dl.getTime()) ? dl.getTime() : null
    const priority = t.priority === '高' || t.priority === 3 ? 3 : t.priority === '中' || t.priority === 2 ? 2 : 1
    const priName = priority === 3 ? '高' : priority === 2 ? '中' : '低'
    let urgency = 0
    let urgencyNote = '无截止时间'
    if (dlTime !== null) {
      const hours = (dlTime - now) / 3600000
      if (hours < 0) { urgency = 4; urgencyNote = '已逾期' }
      else if (hours <= 24) { urgency = 3; urgencyNote = '24小时内截止' }
      else if (hours <= 72) { urgency = 2; urgencyNote = '3天内截止' }
      else { urgency = 1; urgencyNote = '一周后截止' }
    }
    // 截止日补上星期与剩余天数（模型自己推算星期常出错，这里算好给它）
    let deadlineLabel = ''
    if (dlTime !== null) {
      const d = new Date(dlTime)
      const wd = WEEK_CN[((d.getDay() + 6) % 7) + 1]
      const leftDays = Math.ceil((dlTime - now) / 86400000)
      deadlineLabel = `${d.getMonth() + 1}/${d.getDate()}（${wd}，${leftDays >= 0 ? `还剩 ${leftDays} 天` : `已逾期 ${-leftDays} 天`}）`
    }
    return { title, priority, priName, urgency, urgencyNote, dlTime, deadlineLabel, estimate: Number(t.estimateHours ?? 0) }
  })
  scored.sort((a, b) => b.urgency - a.urgency || b.priority - a.priority || (a.dlTime ?? Infinity) - (b.dlTime ?? Infinity))
  return JSON.stringify(
    scored.map((s, i) => ({
      rank: i + 1,
      title: s.title,
      urgency: s.urgencyNote,
      priority: s.priName,
      ...(s.deadlineLabel ? { deadline: s.deadlineLabel } : {}),
      ...(s.estimate ? { estimateHours: s.estimate } : {}),
    })),
    null,
    2,
  )
}

// ---------- 工具清单（导出给调度器 + LLM schema） ----------

export const AGENT_TOOLS: AgentTool[] = [
  {
    name: 'get_schedule',
    description: '查询本周课表。按星期几（如"周二"）或课程名过滤；不传 day 则返回整周。用于学习规划前先看空闲时间。',
    parameters: {
      type: 'object',
      properties: {
        day: { type: 'string', description: '星期几，如 周一/周二/周三/周四/周五，可省略' },
        course: { type: 'string', description: '课程名关键词，可省略' },
        week: { type: 'string', description: '教学周数字，省略则默认当前周' },
      },
    },
    execute: executeGetSchedule,
  },
  {
    name: 'search_kb',
    description: '检索校园学习知识库（高数/四级/C语言/计算机导论/学习方法）。返回相关片段并标注来源文件名。',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '要检索的问题或关键词' },
        k: { type: 'string', description: '返回条数，默认 3' },
      },
      required: ['query'],
    },
    execute: executeSearchKb,
  },
  {
    name: 'generate_plan',
    description: '生成一周学习计划。按科目优先级和每天可用时长排课，输出结构化计划。与 get_schedule 配合：先查课表再排空闲时段。',
    parameters: {
      type: 'object',
      properties: {
        subjects: {
          type: 'string',
          description: 'JSON 数组：[{"name":"科目","priority":优先级数字，1 最高}]，如 [{"name":"四级","priority":1},{"name":"高数","priority":2}]',
        },
        dailyHours: { type: 'string', description: '每天可用学习小时数，默认 3' },
        days: { type: 'string', description: '安排几天，默认 5' },
      },
      required: ['subjects'],
    },
    execute: (args) => {
      // subjects 参数由 LLM 传 JSON 字符串时先解析，兼容数组直传
      const parsed = typeof args.subjects === 'string' ? JSON.parse(args.subjects) : args.subjects
      return executeGeneratePlan({ ...args, subjects: parsed })
    },
  },
  {
    name: 'check_dorm_status',
    description: '查看宿舍成员在线状态（演示数据）。可查全部或指定成员。',
    parameters: {
      type: 'object',
      properties: {
        member: { type: 'string', description: '成员名关键词，可省略' },
      },
    },
    execute: executeCheckDorm,
  },
  {
    name: 'send_notification',
    description: '发送班级通知（演示模式返回回执）。传入标题和正文即可。',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: '通知标题' },
        content: { type: 'string', description: '通知正文' },
        target: { type: 'string', description: '发送目标，默认 班级群' },
      },
      required: ['title', 'content'],
    },
    execute: executeSendNotification,
  },
  {
    name: 'generate_document',
    description: '生成文档草稿：type=notice 班级通知 / type=summary 工作总结。模板拼装，不编造。',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', description: '文档类型：notice 或 summary', enum: ['notice', 'summary'] },
        title: { type: 'string', description: '文档标题' },
        content: { type: 'string', description: '主要内容要点' },
      },
    },
    execute: executeGenerateDocument,
  },
  {
    name: 'sort_tasks',
    description: '对班级任务列表按优先级排序。规则：截止时间紧迫度（已逾期>24h内>3天内>一周后）为第一键，优先级（高/中/低）为第二键。tasks 传 JSON 数组 [{"title":"任务名","deadline":"ISO日期或省略","priority":"高|中|低","estimateHours":数字可选}]。返回排序后的 JSON（rank/urgency/priority）。',
    parameters: {
      type: 'object',
      properties: {
        tasks: { type: 'string', description: 'JSON 数组字符串，每项含 title/deadline/priority/estimateHours' },
      },
      required: ['tasks'],
    },
    execute: executeSortTasks,
  },
]

/** 按名字找工具（调度器用） */
export function findTool(name: string): AgentTool | undefined {
  return AGENT_TOOLS.find((t) => t.name === name)
}