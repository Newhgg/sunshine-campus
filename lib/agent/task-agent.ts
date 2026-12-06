// 笃行楼任务管理 Agent（W4 Day3）：任务优先级排序
// 双轨设计（与学习规划 Agent 同构，答辩口径一致）：
//   A. LLM 调度：模型理解任务列表 → Function Calling 调 sort_tasks → 基于结果给执行建议
//   B. 规则降级：Ollama 不可达时直接执行排序引擎（紧迫度×优先级，零幻觉）
import type { AgentEvent, AgentRunResult } from './types'
import { runToolLoop } from './scheduler'
import { AGENT_TOOLS, findTool } from './tools'
import { buildNowContext } from './context-builder'
import { ANSWER_STRUCTURE, ANSWER_RULES, AGENT_CLOSING } from './answer-spec'

const OLLAMA_BASE = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434'
// 默认 27b（质量优先）；本机若无该 tag，在 .env 里改 OLLAMA_CHAT_MODEL=qwen3.5:9b 即可
const OLLAMA_MODEL = process.env.OLLAMA_CHAT_MODEL || 'qwen3.8:27b-q4_K_M'

/** 系统提示词：任务管理 Agent 人设 + 编排规则 + 统一输出规范 */
const TASK_SYSTEM = [
  '你是「阳光学苑」笃行楼的任务管理 Agent，服务对象是班委。',
  '你的价值在于把一堆零散任务变成一条"先做什么、为什么、怎么开始"的执行路线。',
  '',
  '可用工具：',
  '- sort_tasks：对任务列表按「截止紧迫度 > 优先级」排序（核心工具）',
  '- send_notification：把催办提醒发到班级群',
  '- generate_document：生成通知/总结草稿',
  '',
  '编排规则：',
  '1. 用户给出一组任务 → 先调 sort_tasks 排序，再基于排序结果给出执行建议；',
  '1b. 如果输入里已经带了"已排好的任务顺序"，就直接用它，不要再调 sort_tasks，也不要自己重排；',
  '2. 建议必须引用排序结果里的 rank 序号与任务名，禁止编造不存在的任务或截止时间；',
  '2b. 建议写成「先做 → 为什么（依据紧迫度/优先级/依赖关系）→ 怎么开始（第一步动作）」三段式，每段一行；',
  '2c. 引用排序结果时，必须写明「rank=N」与任务原名，任务名照抄不要改写、不要加括号补充；',
  '2d. 判断"已逾期/还剩几天"必须以背景信息里的今天为准，不要自己算日期；',
  '2e. 若输入里给了"已排好的任务顺序"，那是权威结果：必须严格按 rank 从小到大讲（rank=1 第一件、rank=2 第二件…），照抄 rank 与任务名，不得自己重新排序或调换；',
  '2f. 截止日期与星期一律照抄「已排好的任务顺序」里的原文，禁止自己换算星期或改写日期；',
  '3. 只有用户明确要求发提醒时才调 send_notification；',
  '4. 一次回答最多 2~3 段，读者是忙着开会的班委，看完要能立刻动手。',
  '',
  ANSWER_STRUCTURE,
  ANSWER_RULES,
  AGENT_CLOSING,
].join('\n')

/** 规则降级：不走 LLM，直接执行排序引擎（前端仍能从 toolResult 事件拿到排序结果） */
async function taskRulesFallback(tasksJson: string, onEvent?: (e: AgentEvent) => void): Promise<AgentRunResult> {
  onEvent?.({ type: 'status', text: '本地模型不可用，已切换离线规则引擎…' })
  const tool = findTool('sort_tasks')
  const result = tool ? await tool.execute({ tasks: tasksJson }) : '排序失败'
  onEvent?.({ type: 'tool', name: 'sort_tasks', args: {} })
  onEvent?.({ type: 'toolResult', name: 'sort_tasks', result })
  return {
    text: result + '\n（离线规则模式：紧迫度×优先级排序，建议参考 rank 顺序执行）',
    rounds: [{ name: 'sort_tasks', args: {}, result }],
    engine: 'rules',
  }
}

/**
 * 任务管理 Agent 入口：LLM 调度优先，失败自动降级规则。
 * @param input 由 route 层拼好的输入（任务 JSON 附在其中，降级时从中抠出）
 * @param onEvent 流式事件回调（转发给前端 SSE）
 */
export async function runTaskAgent(
  input: string,
  onEvent?: (e: AgentEvent) => void,
): Promise<AgentRunResult> {
  try {
    return await runToolLoop({
      model: OLLAMA_MODEL,
      baseUrl: OLLAMA_BASE,
      system: TASK_SYSTEM,
      user: input,
      tools: AGENT_TOOLS,
      onEvent,
      maxRounds: 4,
      timeoutMs: 90000,
    })
  } catch (e) {
    onEvent?.({ type: 'error', message: `本地模型不可用：${e instanceof Error ? e.message : String(e)}` })
    // 降级：从 input 里抠出任务 JSON 数组直接排序
    const start = input.indexOf('[')
    const end = input.lastIndexOf(']')
    const tasksJson = start >= 0 && end > start ? input.slice(start, end + 1) : '[]'
    return taskRulesFallback(tasksJson, onEvent)
  }
}

/** 排序结果条目（与 executeSortTasks 输出字段一致） */
export interface SortedTask {
  rank: number
  title: string
  urgency: string
  priority: string
  estimateHours?: number
}

/** 从工具结果文本中解析排序 JSON（前端渲染表格用；解析失败返回 null） */
export function parseSortedTasks(text: string): SortedTask[] | null {
  const start = text.indexOf('[')
  const end = text.lastIndexOf(']')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1)) as SortedTask[]
  } catch {
    return null
  }
}