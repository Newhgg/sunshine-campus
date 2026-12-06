// 双轨 LLM 调用层（本地 Ollama 主轨 + 云端 SenseNova 兜底）
// 答辩口径（作战手册「双轨」设计）：本地优先零成本，云端兜底保可用——
//   Ollama 不可达时自动切商汤（OpenAI 兼容协议），engine 标明来源可解释
// 密钥：SENSENOVA_API_KEY 只放 .env（gitignore），仓库仅提交 .env.example

const OLLAMA_BASE = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434'
const OLLAMA_MODEL = process.env.OLLAMA_CHAT_MODEL || 'qwen3.8:27b-q4_K_M'
const SN_BASE = process.env.SENSENOVA_BASE_URL || 'https://token.sensenova.cn/v1'
const SN_MODEL = process.env.SENSENOVA_MODEL || 'glm-5.2'
const SN_KEY = process.env.SENSENOVA_API_KEY || ''

/** Ollama /api/chat 流式增量（NDJSON 每行一个 JSON；think:false 规避 qwen3 空 content 坑） */
export async function* ollamaStream(user: string, system: string): AsyncGenerator<string> {
  const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(90000),
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      stream: true,
      think: false,
      options: { temperature: 0.35, num_predict: 1400 },
    }),
  })
  if (!res.ok || !res.body) throw new Error(`ollama ${res.status}`)
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.trim()) continue
      try {
        const t = (JSON.parse(line) as { message?: { content?: string } })?.message?.content
        if (t) yield t
      } catch {
        /* 半行忽略 */
      }
    }
  }
}

/** SenseNova 流式增量（OpenAI 兼容 SSE：data:{json} → choices[0].delta.content，[DONE] 结束） */
export async function* snStream(user: string, system: string): AsyncGenerator<string> {
  if (!SN_KEY) throw new Error('未配置云端密钥')
  const res = await fetch(`${SN_BASE}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${SN_KEY}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(60000),
    body: JSON.stringify({
      model: SN_MODEL,
      stream: true,
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        { role: 'user', content: user },
      ],
    }),
  })
  if (!res.ok || !res.body) throw new Error(`sensenova ${res.status}`)
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() ?? ''
    for (const line of lines) {
      const payload = line.replace(/^data:\s*/, '').trim()
      if (!payload || payload === '[DONE]') continue
      try {
        const t = (JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string } }> })?.choices?.[0]?.delta?.content
        if (t) yield t
      } catch {
        /* 半行忽略 */
      }
    }
  }
}

/** 流式双轨：Ollama 优先（空产出也算失败），失败切云端；两轨都挂才抛错（调用方再走离线兜底） */
export async function* answerStream(user: string, system: string): AsyncGenerator<string> {
  try {
    let got = false
    for await (const c of ollamaStream(user, system)) {
      got = true
      yield c
    }
    if (!got) throw new Error('ollama 空产出')
  } catch {
    yield* snStream(user, system)
  }
}

export interface LlmResult {
  text: string
  engine: string
}

/** 非流式双轨生成：Ollama /api/generate 优先，失败切 SenseNova；都失败抛错（调用方兜模板） */
export async function generateText(prompt: string, system = ''): Promise<LlmResult> {
  try {
    const r = await fetch(`${OLLAMA_BASE}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ model: OLLAMA_MODEL, prompt, stream: false, think: false, options: { num_predict: 800, temperature: 0.55 } }),
    })
    if (r.ok) {
      const d = (await r.json()) as { response?: string }
      const t = String(d.response ?? '').trim()
      if (t) return { text: t, engine: `ollama:${OLLAMA_MODEL}` }
    }
  } catch {
    /* 本地不可达，走云端 */
  }
  let text = ''
  for await (const c of snStream(prompt, system)) text += c
  if (!text.trim()) throw new Error('双轨 LLM 均不可用')
  return { text: text.trim(), engine: `cloud:${SN_MODEL}` }
}