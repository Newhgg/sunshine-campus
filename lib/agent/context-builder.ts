// 上下文构建器：把小模型缺的信息（学生画像、本周课表、知识库目录）提前喂给 Agent
// 目的：9b 小模型"不知道"的东西，用工具结果和静态摘要补上，回答才有事实密度
// 数据源全部为本地真实文件，不引入任何编造内容
import { readFileSync, readdirSync, existsSync } from 'fs'
import { join } from 'path'
import { buildDateContext, currentWeek, isoWeekday, weekLabel } from '@/lib/time'

const DATA_DIR = join(process.cwd(), 'lib/data')

/** 学生画像摘要（若存在 profile 则带上，让回答更贴合本人） */
export function buildStudentBrief(): string {
  try {
    const p = join(DATA_DIR, 'student-profile.json')
    if (!existsSync(p)) return ''
    const d = JSON.parse(readFileSync(p, 'utf-8')) as {
      nick?: string
      grade?: string
      major?: string
      goal?: string
      rhythm?: string
      focus?: string
    }
    const parts = [
      d.grade && d.major ? d.grade + d.major : '',
      d.goal ? '目标：' + d.goal : '',
      d.rhythm ? '作息：' + d.rhythm : '',
      d.focus ? '当前重点：' + d.focus : '',
    ].filter(Boolean)
    if (!parts.length) return ''
    return '学生情况：' + parts.join('；')
  } catch {
    return ''
  }
}

/** 课表摘要：同时给出「本周」与「下周」两份，供 Agent 判断"哪天有空"
 * 为什么给两周：单问"周三有课吗"时，要能区分"本周三（已过）"和"下周三"，
 * 只给一周会让模型答错日期。
 */
export function buildScheduleBrief(): string {
  try {
    const raw = JSON.parse(readFileSync(join(DATA_DIR, 'wakeup-schedule.json'), 'utf-8')) as {
      startDate: string
      maxWeek: number
      courses: Array<Record<string, unknown>>
    }
    const WEEK_CN = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日']
    const thisWeek = currentWeek()
    const nextWeek = Math.min(raw.maxWeek, thisWeek + 1)
    const todayWd = isoWeekday(new Date())

    const linesFor = (week: number): string[] => {
      const hits = raw.courses.filter((c) => Array.isArray(c.weeks) && (c.weeks as number[]).includes(week))
      const seen = new Set<string>()
      const lines: string[] = []
      for (const c of hits) {
        const day = WEEK_CN[c.day as number]
        const time = String(c.startTime ?? '') + '-' + String(c.endTime ?? '')
        const key = day + '|' + time + '|' + String(c.name)
        if (seen.has(key)) continue
        seen.add(key)
        const room = cleanRoom(c.room)
        // 标注本周里"已过去"的星期，避免模型把已过的课当成未来安排
        const past = week === thisWeek && (c.day as number) < todayWd ? '（已过）' : ''
        lines.push(day + ' ' + time + ' ' + String(c.name) + '（' + room + '）' + past)
      }
      return lines
    }

    const out: string[] = []
    const thisLines = linesFor(thisWeek)
    if (thisLines.length) {
      out.push(weekLabel(thisWeek) + '课表（周六周日无课）：')
      out.push(...thisLines)
    }
    const nextLines = linesFor(nextWeek)
    if (nextLines.length && nextWeek !== thisWeek) {
      out.push('')
      out.push(weekLabel(nextWeek) + '课表：')
      out.push(...nextLines)
    }
    return out.join('\n')
  } catch {
    return ''
  }
}

/** 教室名清洗：课表原始字段形如"笃行楼（原A2）(笃行楼402（滨海原A2）)"，只保留真实教室号 */
function cleanRoom(room: unknown): string {
  const raw = String(room ?? '').trim()
  if (!raw) return '教室待定'
  const all = raw.match(/[\u4e00-\u9fa5]+\d{2,4}/g)
  if (all && all.length) return all[all.length - 1]
  return raw.replace(/[（(][^）)]*[）)]/g, '').trim() || raw
}

/** 知识库目录：告诉 Agent 有什么主题可查，引导它去调 search_kb */
export function buildKbBrief(): string {
  try {
    const dir = join(DATA_DIR, 'kb')
    if (!existsSync(dir)) return ''
    const files = readdirSync(dir).filter((f) => f.endsWith('.md'))
    if (!files.length) return ''
    return '知识库现有资料：' + files.map((f) => f.replace(/\.md$/, '')).join('、')
  } catch {
    return ''
  }
}

/** RAG 查询改写：把口语化问题补成"关键词 + 同义词"，提升向量召回命中率
 * 轻量规则实现（不额外调 LLM，省一次推理）
 */
export function expandQuery(query: string): string {
  const q = query.trim()
  const rules: Array<[RegExp, string]> = [
    [/指针/, '指针 内存 地址 解引用 C语言'],
    [/高数|高等数学|数学/, '高等数学 微积分 极限 导数 积分 复习'],
    [/四级|英语|CET/i, '四级 CET4 词汇 听力 阅读 备考'],
    [/计导|计算机导论/, '计算机导论 操作系统 编译 硬件 软件'],
    [/校训/, '校训 刚健笃实 辉光日新 校史 阳光学院'],
    [/课表|上课|课/, '课表 课程 时间 教室 教学周'],
    [/计划|安排|规划/, '学习计划 一周 复习 安排'],
    [/宿舍|报修|水电/, '宿舍 报修 用电 安全 归寝'],
  ]
  const extra: string[] = []
  for (const [re, expansion] of rules) if (re.test(q)) extra.push(expansion)
  return extra.length ? q + ' ' + extra.join(' ') : q
}

/** 日期上下文：让 Agent 准确知道"今天/明天/本周"对应哪个真实日期与星期
 * 修复前模型把"明天"答成"周二"（实际今天周六、明天周日），因为它只能靠猜
 */
export function buildNowContext(): string {
  return buildDateContext()
}