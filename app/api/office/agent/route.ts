// 笃行楼任务管理 Agent 接口（SSE 流式，与 /api/learning/agent 同一套事件协议）
// 数据流：前端 POST {tasks:[…]} → runTaskAgent → 逐事件推 AgentEvent → 前端实时渲染
// 降级：Ollama 不可达时自动切离线规则排序（toolResult 事件仍携带排序结果，前端表格照常渲染）
// 注意：GitHub Pages 静态导出（NEXT_EXPORT=1）不包含 API Routes，本接口仅本地/自建部署可用。
export const runtime = 'nodejs'
// Vercel Hobby 默认 10s 会截断 AI 流式回答，放宽到 60s
export const maxDuration = 60

import { runTaskAgent } from '@/lib/agent/task-agent'
import { buildNowContext } from '@/lib/agent/context-builder'
import { findTool } from '@/lib/agent/tools'
import type { AgentEvent } from '@/lib/agent/types'

/** 序列化成一条 SSE 帧 */
function frame(e: AgentEvent): string {
  return `data: ${JSON.stringify(e)}\n\n`
}

/** 任务条目入参校验：title 必填，其余字段宽松（规则引擎兜底默认值） */
interface TaskInput {
  title?: string
  deadline?: string
  priority?: string
  estimateHours?: number
}

export async function POST(req: Request) {
  let tasks: TaskInput[] = []
  try {
    const body = (await req.json()) as { tasks?: TaskInput[] }
    tasks = body.tasks ?? []
  } catch {
    return Response.json({ error: '请求体必须是 JSON' }, { status: 400 })
  }
  // 过滤空标题任务，全空则拒绝（防空请求白跑一轮 LLM）
  const valid = tasks.filter((t) => String(t.title ?? '').trim())
  if (valid.length === 0) {
    return Response.json({ error: '至少需要一个非空任务' }, { status: 400 })
  }

  // 拼给 LLM 的输入（JSON 附在 input 里，降级路径也从中解析）
  // 预先算好排序结果并注入：模型自己排容易把 rank 弄错，
  // 让"已排好的权威结果"成为唯一事实源，Agent 只负责解读与建议
  let sortedBlock = ''
  try {
    const sortTool = findTool('sort_tasks')
    if (sortTool) {
      const raw = await sortTool.execute({ tasks: JSON.stringify(valid) })
      const parsed = JSON.parse(raw) as Array<{
        rank: number
        title: string
        urgency: string
        priority: string
        deadline?: string
      }>
      // 人话版 + JSON 版双写：人话版降低模型看错 rank 的概率，JSON 版保留结构
      const human = parsed
        .map(
          (t) =>
            `rank=${t.rank}　${t.title}　（紧迫度：${t.urgency}；优先级：${t.priority}${t.deadline ? `；截止：${t.deadline}` : ''}）`,
        )
        .join('\n')
      sortedBlock =
        '【已排好的任务顺序（权威结果，rank 绝对不可改动、不可调换顺序）】\n' +
        human +
        '\n原始结构化数据：\n' +
        raw
    }
  } catch {
    sortedBlock = ''
  }

  const input = [
    '【背景信息】\n' + buildNowContext(),
    sortedBlock,
    '【原始任务列表】\n' + JSON.stringify(valid),
    '请基于上面的权威排序结果给出执行建议（先做哪个、为什么、怎么开始）。',
    '注意：截止日期与星期一律照抄「已排好的任务顺序」里给出的原文（如 12/7（周一，还剩 2 天）），禁止自己换算星期或改写日期。',
  ].filter(Boolean).join('\n\n')

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      try {
        controller.enqueue(encoder.encode(frame({ type: 'status', text: '任务管理 Agent 启动…' })))
        const result = await runTaskAgent(input, (e) => {
          controller.enqueue(encoder.encode(frame(e)))
        })
        controller.enqueue(encoder.encode(frame({ type: 'done', rounds: result.rounds, engine: result.engine })))
      } catch (e) {
        // 兜底：未捕获异常转 error 事件，前端不白屏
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