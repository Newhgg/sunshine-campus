// 笃行楼·闭环传达接口（单路由 action 分发，答辩可讲：一个资源入口、四种闭环动作）
// GET  → 通知列表 + 每条的确认统计（班委看板数据）
// POST → action: publish(①下达) / interpret(③AI解读) / ack(④确认) / feedback(⑥反馈)
// AI 解读：Ollama 三段式 JSON 输出，解析失败降级规则模板（templateSummary，零幻觉）
export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import {
  listNotices,
  publishNotice,
  setAiSummary,
  ackNotice,
  addFeedback,
  ackStats,
  templateSummary,
  type AiSummary,
} from '@/lib/office/notice-hub'

const MODEL = process.env.OLLAMA_CHAT_MODEL || 'qwen3.8:27b-q4_K_M'
const BASE = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434'

/** AI 三段式解读 Prompt（任务书 §5.1 精简版：说人话、要点动词开头、时间/地点/金额 emoji 标注） */
function interpretPrompt(title: string, content: string): string {
  return [
    '你是班级办公助理。把下面这条班级通知改写成大一新生能秒懂的三段式解读。',
    `通知标题：${title}`,
    `通知原文：${content}`,
    '严格输出 JSON（不要任何解释文字），字段：',
    '{"conclusion":"一句话结论，≤50字，直接说这对我意味着什么","keyPoints":["动词开头的要点，≤5条，时间用⏰地点用📍金额用💰风险用⚠️"],"actionItems":["具体可执行动作"],"deadlineHint":"截止时间提醒，没有则空串"}',
    '要求：不用行政术语；每句不超过20字；只基于原文，禁止编造原文没有的信息。',
  ].join('\n')
}

/** 从模型输出里抠出 JSON 并做字段校验（不合规即抛错走降级） */
function parseSummary(text: string): AiSummary {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('no json')
  const obj = JSON.parse(text.slice(start, end + 1)) as Partial<AiSummary>
  if (!obj.conclusion || !Array.isArray(obj.keyPoints) || obj.keyPoints.length === 0) {
    throw new Error('bad summary fields')
  }
  return {
    conclusion: String(obj.conclusion).slice(0, 80),
    keyPoints: obj.keyPoints.slice(0, 5).map(String),
    actionItems: (obj.actionItems ?? []).slice(0, 5).map(String),
    deadlineHint: obj.deadlineHint ? String(obj.deadlineHint) : undefined,
    engine: 'ollama',
  }
}

/** 调 Ollama 生成三段式解读；失败返回 null（调用方走模板降级） */
async function aiInterpret(title: string, content: string): Promise<AiSummary | null> {
  try {
    const res = await fetch(`${BASE}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({
        model: MODEL,
        prompt: interpretPrompt(title, content),
        stream: false,
        think: false,
        format: 'json', // Ollama 结构化输出：约束模型只产 JSON，配合 parse 双保险
        options: { num_predict: 500, temperature: 0.3 },
      }),
    })
    if (!res.ok) throw new Error(`ollama ${res.status}`)
    const data = (await res.json()) as { response?: string }
    return parseSummary(String(data.response ?? ''))
  } catch {
    return null
  }
}

export async function GET() {
  const notices = listNotices().map((n) => ({ ...n, stats: ackStats(n) }))
  return NextResponse.json({ notices })
}

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: '请求体必须是 JSON' }, { status: 400 })
  }
  const action = String(body.action ?? '')

  // ① 下达：班委/导员发布通知（发布后立即触发 AI 解读，失败静默走模板）
  if (action === 'publish') {
    const title = String(body.title ?? '').trim()
    const content = String(body.content ?? '').trim()
    if (!title || !content) return NextResponse.json({ error: '标题和正文必填' }, { status: 400 })
    const priority = (['urgent', 'high', 'normal', 'low'].includes(String(body.priority))
      ? body.priority
      : 'normal') as 'urgent' | 'high' | 'normal' | 'low'
    const notice = publishNotice({
      title,
      content,
      priority,
      deadline: body.deadline ? String(body.deadline) : undefined,
      requireAck: body.requireAck !== false,
      createdBy: String(body.createdBy ?? '班长'),
    })
    const ai = await aiInterpret(notice.title, notice.content)
    setAiSummary(notice.id, ai ?? templateSummary(notice))
    return NextResponse.json({ ok: true, notice })
  }

  const id = String(body.id ?? '')
  if (!id) return NextResponse.json({ error: '缺少通知 id' }, { status: 400 })

  // ③ AI 解读（可手动重新生成）
  if (action === 'interpret') {
    const notice = listNotices().find((n) => n.id === id)
    if (!notice) return NextResponse.json({ error: '通知不存在' }, { status: 404 })
    const ai = await aiInterpret(notice.title, notice.content)
    const summary = ai ?? templateSummary(notice)
    setAiSummary(id, summary)
    return NextResponse.json({ ok: true, summary })
  }

  // ④ 确认理解（understood / questioned+疑问文本）
  if (action === 'ack') {
    const userId = String(body.userId ?? '').trim()
    const ackType = String(body.ackType) === 'questioned' ? 'questioned' : 'understood'
    if (!userId) return NextResponse.json({ error: '缺少 userId' }, { status: 400 })
    ackNotice(id, userId, ackType, body.question ? String(body.question) : undefined)
    return NextResponse.json({ ok: true })
  }

  // ⑥ 反馈
  if (action === 'feedback') {
    const userId = String(body.userId ?? '').trim()
    const content = String(body.content ?? '').trim()
    if (!userId || !content) return NextResponse.json({ error: '缺少 userId 或内容' }, { status: 400 })
    addFeedback(id, userId, content.slice(0, 200))
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: `未知 action：${action}` }, { status: 400 })
}
