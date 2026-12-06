// 学习规划 Agent 接口（SSE 流式）
// 数据流：前端 POST {message} → runLearningPlanner → 逐事件推 AgentEvent → 前端实时渲染
// 事件协议（text/event-stream，每行 data: {json}）：
//   status    阶段状态（思考中/调用工具/生成计划…）
//   tool      决定调用某工具（含参数）
//   toolResult 工具返回内容
//   delta     最终回答逐字流
//   done      完成（rounds=工具调用日志，engine=ollama|rules）
//   error     出错（前端友好提示，不白屏）
// 注意：GitHub Pages 静态导出（NEXT_EXPORT=1）不包含 API Routes，线上为纯前端演示，
//       本接口仅在本地/自建部署（next dev / next start）可用。
export const runtime = 'nodejs'
// Vercel Hobby 默认 10s 会截断 AI 流式回答，放宽到 60s
export const maxDuration = 60

import { runLearningPlanner } from '@/lib/agent/planner'
import type { AgentEvent } from '@/lib/agent/types'

/** 序列化成一条 SSE 帧 */
function frame(e: AgentEvent): string {
  return `data: ${JSON.stringify(e)}\n\n`
}

export async function POST(req: Request) {
  // 入参校验：message 必填且不为空（防止空请求白跑一轮 LLM）
  let message = ''
  let userContext = ''
  try {
    const body = (await req.json()) as { message?: string; userContext?: string }
    message = body.message ?? ''
    // 用户画像上下文（前端从本机登录态带过来，只用于调整回答侧重）
    userContext = String(body.userContext ?? '').slice(0, 1200)
  } catch {
    return Response.json({ error: '请求体必须是 JSON' }, { status: 400 })
  }
  if (!message.trim()) {
    return Response.json({ error: 'message 不能为空' }, { status: 400 })
  }

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      try {
        controller.enqueue(encoder.encode(frame({ type: 'status', text: '学习规划 Agent 启动…' })))
        const result = await runLearningPlanner(message, userContext, (e) => {
          controller.enqueue(encoder.encode(frame(e)))
        })
        controller.enqueue(encoder.encode(frame({ type: 'done', rounds: result.rounds, engine: result.engine })))
      } catch (e) {
        // 兜底：任何未捕获异常都转成 error 事件，保证前端不会卡死在 loading
        controller.enqueue(
          encoder.encode(frame({ type: 'error', message: e instanceof Error ? e.message : 'Agent 运行出错' })),
        )
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  })
}