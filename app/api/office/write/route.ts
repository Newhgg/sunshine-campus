// AI 写作助手接口：要点 → 正式文档（双轨：Ollama 主轨 → SenseNova 云端兜底 → 模板终兜）
// engine 字段标明来源：ollama:模型名 / cloud:模型名 / template
export const runtime = 'nodejs'
// Vercel Hobby 默认 10s 会截断 AI 流式回答，放宽到 60s
export const maxDuration = 60

import { NextResponse } from 'next/server'
import { docPrompt, docTemplate, DOC_TYPES, type DocType } from '@/lib/office/doc-writer'
import { generateText } from '@/lib/llm'

// 合法类型从 DOC_TYPES 派生（单一数据源，新增类型无需改这里）
const VALID_TYPES = DOC_TYPES.map((t) => t.id) as DocType[]

export async function POST(req: Request) {
  let body: { type?: string; title?: string; points?: string[] }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return NextResponse.json({ error: '请求体必须是 JSON' }, { status: 400 })
  }
  const type = (VALID_TYPES.includes(body.type as DocType) ? body.type : 'notice') as DocType
  const title = String(body.title ?? '').trim()
  // 要点清洗：去空行、每条截断 200 字（防超长 prompt 拖垮生成）
  const points = (body.points ?? []).map((p) => String(p).trim()).filter(Boolean).map((p) => p.slice(0, 200))
  if (points.length === 0) {
    return NextResponse.json({ error: '至少填写一个要点' }, { status: 400 })
  }

  try {
    const r = await generateText(docPrompt(type, title, points))
    return NextResponse.json({ engine: r.engine, text: r.text })
  } catch {
    // 终兜底：模板拼装（离线/静态部署也能用，要点一条不丢）
    return NextResponse.json({ engine: 'template', text: docTemplate(type, title, points) })
  }
}
