// 工具调度循环（Agent 工作流核心，自己设计可答辩）：
// 1) 调本地 Ollama /api/chat（think:false 规避 qwen3 空 content 坑），tools 随请求下发
// 2) 模型返回 tool_calls → 执行工具 → 结果作为 tool 消息回填 → 下一轮（最多 maxRounds 防死循环）
// 3) 模型直接输出文本 → 结束，返回最终回答
// 降级策略（手册 §8.1 三级兜底）：超时/不可达 → 上层 planner 切纯规则引擎，不硬编
import type {
  AgentRunOptions,
  AgentRunResult,
  AgentTool,
  ToolCall,
  ToolRound,
} from './types'
import { findTool } from './tools'

/** 把 AgentTool 转成 Ollama tools 格式（JSON Schema 原样透传） */
function toOllamaTools(tools: AgentTool[]) {
  return tools.map((t) => ({
    type: 'function',
    function: { name: t.name, description: t.description, parameters: t.parameters },
  }))
}

/** 调一次 Ollama /api/chat（流式）：返回最终 content + 本轮的 tool_calls，onDelta 逐块回调正文 */
async function chatOnce(
  baseUrl: string,
  model: string,
  messages: Array<{ role: string; content?: string; tool_calls?: ToolCall[]; name?: string }>,
  tools: AgentTool[],
  timeoutMs: number,
  onDelta?: (text: string) => void,
): Promise<{ content: string; toolCalls: ToolCall[] }> {
  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      model,
      messages,
      tools: toOllamaTools(tools),
      stream: true,
      think: false, // qwen3 思考模型必须关 think，否则工具调用格式不稳定
      options: { temperature: 0.4, num_predict: 2500 },
    }),
  })
  if (!res.ok || !res.body) throw new Error(`ollama chat ${res.status}`)

  // 逐行解析 NDJSON 流：content 逐块累积，tool_calls 只在最后一块出现
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let content = ''
  let toolCalls: ToolCall[] = []
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.trim()) continue
      const chunk = JSON.parse(line)
      if (chunk.message?.content) {
        content += chunk.message.content
        onDelta?.(chunk.message.content) // 逐块回传，前端打字机效果
      }
      if (Array.isArray(chunk.message?.tool_calls) && chunk.message.tool_calls.length > 0) {
        toolCalls = chunk.message.tool_calls.map((tc: { function: { name: string; arguments: unknown } }) => ({
          name: tc.function.name,
          arguments:
            typeof tc.function.arguments === 'string'
              ? safeJson(tc.function.arguments)
              : (tc.function.arguments as Record<string, unknown>),
        }))
      }
    }
  }
  return { content, toolCalls }
}

/** arguments 偶发是 JSON 字符串，安全解析成对象（解析失败降级为空对象） */
function safeJson(s: string): Record<string, unknown> {
  try {
    return JSON.parse(s)
  } catch {
    return {}
  }
}

/**
 * 执行一轮完整调度。
 * 返回最终文本 + 工具调用记录（rounds 同时用于前端展示和答辩"工具调用日志"）。
 */
export async function runToolLoop(opts: AgentRunOptions): Promise<AgentRunResult> {
  const { model, baseUrl, system, user, tools, onEvent, maxRounds = 4, timeoutMs = 90000 } = opts
  const messages: Array<{ role: string; content?: string; tool_calls?: ToolCall[]; name?: string }> = [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
  const rounds: ToolRound[] = []

  for (let round = 0; round < maxRounds; round++) {
    onEvent?.({ type: 'status', text: round === 0 ? '正在理解你的需求…' : '根据工具结果继续规划…' })
    // 缓冲本轮文本：只有确认本轮没有工具调用时，才把内容推给前端（避免中间轮半截内容污染最终答案）
    let roundText = ''
    const resp = await chatOnce(baseUrl, model, messages, tools, timeoutMs, (t) => {
      roundText += t
    })

    if (resp.toolCalls.length > 0) {
      // 逐个执行工具，结果回填；单个工具失败不影响整体（结果里说明失败原因）
      for (const call of resp.toolCalls) {
        onEvent?.({ type: 'tool', name: call.name, args: call.arguments })
        const tool = findTool(call.name)
        let result = ''
        try {
          result = tool ? await tool.execute(call.arguments) : `未知工具：${call.name}`
        } catch (e) {
          result = `工具执行失败：${e instanceof Error ? e.message : String(e)}`
        }
        onEvent?.({ type: 'toolResult', name: call.name, result })
        rounds.push({ name: call.name, args: call.arguments, result })
        messages.push({ role: 'tool', name: call.name, content: result })
      }
      continue // 进入下一轮，让 LLM 基于工具结果继续决策或收尾
    }

    // 没有工具调用：这就是最终回答。此时才把本轮文本推给前端（打字机效果）
    const text = resp.content.trim()
    if (!text) throw new Error('模型返回空内容') // 交给上层降级
    if (roundText) onEvent?.({ type: 'delta', text: roundText })
    return { text, rounds, engine: 'ollama' }
  }

  // 轮数耗尽（极端情况）：把最后一次内容当答案，避免死循环
  throw new Error('工具调用超过最大轮数')
}