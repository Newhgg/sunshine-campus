// 学习规划 Agent（W4 核心交付 → 本地版升级：回答质量 + 上下文注入）
// 双轨设计（答辩可讲）：
//   A. LLM 调度：Ollama 本地模型理解自然语言 → Function Calling 编排工具（查课表→检索→排计划）
//   B. 规则降级：Ollama 不可达时，关键词解析科目 + 纯规则 generate_plan（零幻觉，离线可演示）
// 三级兜底（手册 §8.1）：①超时重试 ②降级规则 ③前端提示"已切离线模式"
// 质量升级点：
//   ① 系统提示词统一走 answer-spec（结论先行 + 分点 + 禁套话 + 引用工具结果）
//   ② 用户输入自动补充「学生画像 + 真实课表摘要 + 知识库目录」，让 9b 小模型也有完整上下文
import type { AgentEvent, AgentRunResult, PlanItem } from './types'
import { runToolLoop } from './scheduler'
import { AGENT_TOOLS, findTool } from './tools'
import { ANSWER_STRUCTURE, ANSWER_RULES, AGENT_CLOSING } from './answer-spec'
import { buildStudentBrief, buildScheduleBrief, buildKbBrief, buildNowContext, expandQuery } from './context-builder'
import { retrieveKb, rerankMmr } from './kb-retriever'

const OLLAMA_BASE = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434'
// 默认 27b（质量优先）；本机若无该 tag，在 .env 里改 OLLAMA_CHAT_MODEL=qwen3.5:9b 即可
const OLLAMA_MODEL = process.env.OLLAMA_CHAT_MODEL || 'qwen3.8:27b-q4_K_M'

/** 系统提示词：Agent 人设 + 工具用法 + 编排规则 + 统一输出规范 */
const PLANNER_SYSTEM = [
  '你是「阳光学苑」博学楼的学习规划 Agent，服务对象是阳光学院计科大一新生。',
  '你的价值不在于"知道很多"，而在于能调用真实数据（课表 / 知识库）帮同学排出一条真的能执行的路径。',
  '',
  '可用工具：',
  '- get_schedule：查真实课表（先查它，看本周哪天有空闲，再排计划）；day 参数可直接传"明天/下周三/12月8日"，工具会解析成真实日期并回显是几月几号星期几',
  '- search_kb：检索学习知识库（高数/四级/C语言/计导/学习方法/校训校史），命中要标来源',
  '- generate_plan：按科目优先级和每天可用时长生成一周计划',
  '- check_dorm_status / send_notification / generate_document：宿舍/通知/文档',
  '',
  '编排规则：',
  '1. 用户要"安排/规划学习"→ 先 get_schedule 看课表，再 generate_plan 排计划；',
  '2. 用户问"怎么学/资料/知识点"→ 调 search_kb，只基于知识库回答，没有就直说没有；',
  '3. 用户问学校相关（校训/校史/楼名/校区）→ 先 search_kb 查校史语料，再基于命中内容回答；',
  '4. 只能基于工具返回的真实数据回答，禁止编造课表和计划；',
  '4b. 【重要】若用户消息里带了「知识库原文」，答案必须以该原文为准；原文没写的（如校训的具体文字）不要凭印象猜，直接说"知识库里没有";',
  '4c. 【重要】涉及日期必须用「背景信息」里给出的真实日期与星期，不要自己推算；用户说"明天/今天/下周"时，先对照背景信息确认是几月几号星期几，再回答；',
  '4d. 课表只有周一至周五有课；周末要明确说"今天/明天是周末，没有课"，不要编造课程；',
  '4e. 问"周三有课吗"这类裸星期时：若该星期在本周还没到（含今天），按"本周"回答；若已过去，按"下周的该星期"回答，并在答案里写清是几月几号；',
  '5. 一次回答最多调用 2~3 个工具，够用就停，不要为凑数调用。',
  '',
  ANSWER_STRUCTURE,
  ANSWER_RULES,
  AGENT_CLOSING,
].join('\n')

/** 从用户输入解析出科目清单（规则降级用）：关键词 → {name, priority}，优先级 四级>高数=C语言>计导 */
function parseSubjects(input: string): Array<{ name: string; priority: number }> {
  const found: Array<{ name: string; priority: number }> = []
  const rules: Array<[RegExp, string, number]> = [
    [/四级|英语|CET/i, '四级', 1],
    [/高数|高等数学|数学/i, '高数', 2],
    [/C语言|C 语言|c语言|指针/i, 'C语言', 2],
    [/计导|计算机导论/i, '计算机导论', 3],
  ]
  for (const [re, name, priority] of rules) if (re.test(input)) found.push({ name, priority })
  return found.length > 0 ? found : [{ name: '四级', priority: 1 }, { name: 'C语言', priority: 2 }]
}

/** 规则降级：不走 LLM，直接排计划（演示/离线模式，可解释零幻觉） */
async function rulesFallback(input: string, onEvent?: (e: AgentEvent) => void): Promise<AgentRunResult> {
  onEvent?.({ type: 'status', text: '本地模型不可用，已切换离线规则引擎…' })
  const subjects = parseSubjects(input)
  const days = /\b7\b|一周|整周/.test(input) ? 7 : 5
  const tool = findTool('generate_plan')
  const result = tool ? await tool.execute({ subjects: JSON.stringify(subjects), days: String(days) }) : '计划生成失败'
  onEvent?.({ type: 'tool', name: 'generate_plan', args: { subjects, days } })
  onEvent?.({ type: 'toolResult', name: 'generate_plan', result })
  const note = '（离线规则模式：按优先级 ' + subjects.map((s) => s.name).join(' > ') + ' 自动排 ' + days + ' 天计划）'
  return { text: result + '\n' + note, rounds: [{ name: 'generate_plan', args: {}, result }], engine: 'rules' }
}

/**
 * 预检索：把与问题最相关的知识库原文直接取出来，作为"事实底座"喂给模型。
 * 为什么必须做：9b 小模型经常不调用 search_kb 就直接凭印象答（如把校训答成"知行合一"），
 * 预检索把事实前置，答案准确率显著提升；工具仍然保留，用于需要实时数据（课表/计划）的场景。
 */
async function preRetrieve(input: string): Promise<{ text: string; sources: string[] }> {
  try {
    const expanded = expandQuery(input)
    const raw = await retrieveKb(expanded, 5)
    const hits = rerankMmr(raw, 3)
    if (!hits.length) return { text: '', sources: [] }
    const text = hits
      .map((h, i) => `[片段${i + 1} · 来源：${h.source}]\n${h.text.slice(0, 700).replace(/\n{3,}/g, '\n\n')}`)
      .join('\n\n---\n\n')
    const sources = Array.from(new Set(hits.map((h) => h.source)))
    return { text, sources }
  } catch {
    return { text: '', sources: [] }
  }
}

/**
 * 学习规划 Agent 入口：LLM 调度优先，失败自动降级规则。
 * @param input 用户输入（如"帮我安排这周高数+四级的学习"）
 * @param onEvent 流式事件回调（转发给前端 SSE）
 */
export async function runLearningPlanner(
  input: string,
  userContext: string,
  onEvent?: (e: AgentEvent) => void,
): Promise<AgentRunResult> {
  // 上下文注入：让小模型也知道"这个学生是谁、本周课表长什么样、知识库里有什么"
  const brief = [
    buildNowContext(),
    userContext ? '【当前登录用户的画像（回答要贴合这个人）】\n' + userContext : '',
    buildStudentBrief(),
    buildScheduleBrief(),
    buildKbBrief(),
  ].filter(Boolean).join('\n\n')

  // 预检索（retrieve-then-generate）：小模型常常"不调用工具就自己编"，
  // 所以先把最相关的知识库原文塞进提示词，模型就有事实可依，答案不会跑偏
  const { text: facts, sources } = await preRetrieve(input)

  const userMessage = [
    brief ? '【背景信息（可直接引用）】\n' + brief : '',
    facts ? '【知识库原文（回答必须基于这些内容，事实以此为准）】\n' + facts : '',
    '【学生的问题】\n' + input,
  ].filter(Boolean).join('\n\n')

  // 追问要求：回答末尾标注引用到的知识库文件，让引用可追溯
  const sourceHint = sources.length
    ? '\n\n【输出要求补充】若回答中引用了知识库内容，末尾必须写「来源：' + sources.join('、') + '」。'
    : ''

  try {
    const r = await runToolLoop({
      model: OLLAMA_MODEL,
      baseUrl: OLLAMA_BASE,
      system: PLANNER_SYSTEM,
      user: userMessage + sourceHint,
      tools: AGENT_TOOLS,
      onEvent,
      maxRounds: 5,
      timeoutMs: 90000,
    })
    return r
  } catch (e) {
    // 三级兜底：LLM 失败（不可达/超时/空内容）→ 规则引擎（不硬编、不死循环）
    onEvent?.({ type: 'error', message: '本地模型不可用：' + (e instanceof Error ? e.message : String(e)) })
    return rulesFallback(input, onEvent)
  }
}

/** 供前端直接展示的 PlanItem 解析（generate_plan 输出 JSON 时用） */
export function parsePlanItems(text: string): PlanItem[] | null {
  const start = text.indexOf('[')
  const end = text.lastIndexOf(']')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1)) as PlanItem[]
  } catch {
    return null
  }
}