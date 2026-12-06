// RAG 知识库问答（真实现，替换原占位流）
// 数据流：question → 查询改写(expandQuery) → retrieveKb Top-5 → MMR 重排去重 → Top-3
//        → 拼 Prompt（资料块+来源+只准基于资料）→ 双轨 LLM 流式（Ollama 主轨→SenseNova 兜底）
//        → 逐块转发
// 来源放 X-KB-Sources 响应头（JSON），前端展示引用 chips（引用可追溯）
// 质量升级点：
//   ① 查询改写：口语问题补同义词，提升向量召回（"指针"→"指针 内存 地址 解引用"）
//   ② Top-K 扩大后 MMR 重排：命中更全，同时避免 Top3 全是同一段
//   ③ 系统提示词升级：结论先行 + 分点 + 禁套话 + 强制标来源
// 降级链：① 云端也挂 → 直出检索命中原文（离线检索模式，仍有价值）② 知识库无命中 → 诚实告知
export const runtime = 'nodejs'
// Vercel Hobby 默认 10s 会截断 AI 流式回答，放宽到 60s
export const maxDuration = 60

import { retrieveKb, rerankMmr, type KbHit } from '@/lib/agent/kb-retriever'
import { expandQuery } from '@/lib/agent/context-builder'
import { answerStream } from '@/lib/llm'
import { ANSWER_STRUCTURE, ANSWER_RULES, RAG_RULES } from '@/lib/agent/answer-spec'

const SYSTEM = [
  '你是阳光学院「阳光学苑」博学楼的课程知识库助手，服务计科大一新生。',
  '',
  '规则：',
  '1. 只准基于下面给出的资料回答，资料里没有的就直说"知识库里没有相关内容"；',
  '2. 不要输出思考过程，直接给结论和做法；',
  '3. 中文、简洁分点，不要整段照抄资料；',
  '',
  ANSWER_STRUCTURE,
  ANSWER_RULES,
  RAG_RULES,
].join('\n')

/** 离线降级：检索命中原文直出（双轨 LLM 均不可用时"速查"仍然可用） */
function fallbackText(hits: KbHit[]): string {
  return [
    '【离线检索模式】本地与云端模型均暂不可用，以下为知识库检索命中原文：',
    '',
    ...hits.map((h, i) => `${i + 1}. 【${h.source}】${h.text.replace(/\s+/g, ' ').slice(0, 180).trim()}…`),
  ].join('\n')
}

/** 组装纯文本流：检索→重排→拼 Prompt→双轨转发；所有兜底都落在流里，前端不白屏 */
function streamAnswer(hits: KbHit[], question: string, userContext = ''): ReadableStream {
  const encoder = new TextEncoder()
  return new ReadableStream({
    async start(controller) {
      try {
        if (hits.length === 0) {
          controller.enqueue(encoder.encode('知识库里暂时没有相关资料。可以换个问法，或让班委往 lib/data/kb 补充资料。'))
          return
        }
        const context = hits.map((h, i) => `[资料${i + 1} · 来源:${h.source}]
${h.text}`).join('\n\n')
        try {
          const sys = userContext ? SYSTEM + '\n\n【当前登录用户画像（回答要贴合这个人）】\n' + userContext : SYSTEM
          for await (const chunk of answerStream(`资料：\n${context}\n\n问题：${question}`, sys)) {
            controller.enqueue(encoder.encode(chunk))
          }
        } catch {
          controller.enqueue(encoder.encode(fallbackText(hits)))
        }
      } finally {
        controller.close()
      }
    },
  })
}

export async function POST(req: Request) {
  let body: { question?: string; userContext?: string } = {}
  try {
    body = (await req.json()) as { question?: string; userContext?: string }
  } catch {
    /* 空 body 走下方校验 */
  }
  const question = (body.question ?? '').trim()
  const userContext = String(body.userContext ?? '').slice(0, 1200)
  if (!question) return Response.json({ error: 'question 不能为空' }, { status: 400 })

  // 查询改写：口语 → 关键词 + 同义词，提升向量召回命中率
  const expanded = expandQuery(question)
  // 先召回 Top-5，再用 MMR 重排出 Top-3（更全且不重复）
  const raw = await retrieveKb(expanded, 5)
  const hits = rerankMmr(raw, 3)
  // ⚠️ 响应头只允许 ByteString（≤255）：来源名含中文必须 encodeURIComponent，前端对应 decode
  const headers = new Headers({
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'X-KB-Sources': encodeURIComponent(
      JSON.stringify(hits.map((h) => ({ source: h.source, mode: h.mode, score: Number(h.score.toFixed(3)) })))
    ),
  })
  return new Response(streamAnswer(hits, question, userContext), { headers })
}