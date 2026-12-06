// Agent 层统一类型定义
// 设计原则（答辩可解释）：工具参数用 JSON Schema（LLM 才能生成合法参数），
// 执行结果统一转成文本回填给 LLM（工具即函数：输入 schema、输出文本）。

/** 工具参数 JSON Schema（与 Ollama /api/chat 的 tools 参数格式一致） */
export interface ToolParamSchema {
  type: 'object'
  properties: Record<string, { type: string; description: string; enum?: string[] }>
  required?: string[]
}

/** 一个工具的定义：描述给 LLM 看，execute 是本项目的真实实现 */
export interface AgentTool {
  name: string
  description: string
  parameters: ToolParamSchema
  /** 执行工具：args 来自 LLM 生成的 JSON，返回给 LLM 看的文本结果 */
  execute(args: Record<string, unknown>): Promise<string> | string
}

/** LLM 返回的一次工具调用 */
export interface ToolCall {
  name: string
  arguments: Record<string, unknown>
}

/** 一次完整工具调用（含结果，用于前端展示 + 答辩日志） */
export interface ToolRound {
  name: string
  args: Record<string, unknown>
  result: string
}

/** 流式事件：前端按 type 渲染 Agent 的思考/调用/输出过程 */
export type AgentEvent =
  | { type: 'status'; text: string } // 阶段状态（思考中/调用工具/生成计划…）
  | { type: 'tool'; name: string; args: Record<string, unknown> } // 决定调用某工具
  | { type: 'toolResult'; name: string; result: string } // 工具返回
  | { type: 'delta'; text: string } // 最终回答逐字流
  | { type: 'done'; rounds: ToolRound[]; engine: string } // 完成（engine=ollama|rules）
  | { type: 'error'; message: string } // 出错（前端友好提示）

/** 学习规划 Agent 的最终产出（结构化计划，前端渲染成表格） */
export interface PlanItem {
  day: string // 周一 / 周二 …
  tasks: Array<{ subject: string; hours: number; note: string }>
}

/** 工具调度循环的配置 */
export interface AgentRunOptions {
  model: string
  baseUrl: string
  system: string
  user: string
  tools: AgentTool[]
  onEvent?: (e: AgentEvent) => void
  maxRounds?: number // 最多几轮工具调用，防死循环
  timeoutMs?: number
}

/** 工具调度循环的返回值 */
export interface AgentRunResult {
  text: string
  rounds: ToolRound[]
  engine: 'ollama' | 'rules' // ollama=LLM 调度；rules=离线规则降级
}
