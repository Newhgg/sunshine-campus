'use client'

import { useRef, useState } from 'react'
import { BookOpen, FileText, Loader2, Send } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { apiUrl } from '@/lib/api'
import Markdown from '@/components/Markdown'
import { useAuth } from '@/components/AuthProvider'

// AI 知识库速查（RAG 直接问答入口，区别于上方学习规划 Agent 的编排模式）
// 数据流：问题 → /api/learning/chat（bge-m3 混合检索 Top-3 → Ollama 流式）→ 逐块显示
// 引用：X-KB-Sources 响应头（来源文件名/检索模式/相似分），展示 chips —— 引用可追溯
interface KbSource {
  source: string
  mode: 'hybrid' | 'keyword'
  score: number
}

const EXAMPLES = ['导数怎么求', '四级听力怎么练', 'C 语言指针怎么理解', '期末怎么复习']

export default function KbQuickAsk() {
  const [q, setQ] = useState('')
  const [ans, setAns] = useState('')
  const [sources, setSources] = useState<KbSource[]>([])
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const { aiContext } = useAuth()

  // 提问并消费纯文本流；来源在响应头（同源 fetch 可读）
  async function ask(text?: string) {
    const question = (text ?? q).trim()
    if (!question || loading) return
    setQ(question)
    setAns('')
    setSources([])
    setErr(null)
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/api/learning/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, userContext: aiContext || undefined }),
      })
      if (!res.ok || !res.body) throw new Error(`接口错误（${res.status}）`)
      try {
        // 头值是 encodeURIComponent(JSON)（来源名含中文，响应头只允许 ByteString）
        setSources(JSON.parse(decodeURIComponent(res.headers.get('X-KB-Sources') ?? '%5B%5D')) as KbSource[])
      } catch {
        /* 头缺失忽略 */
      }
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        setAns((a) => a + dec.decode(value, { stream: true }))
        boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight })
      }
    } catch (e) {
      setErr(e instanceof Error ? `${e.message}（网络波动请刷新重试）` : '网络波动，请刷新重试')
    }
    setLoading(false)
  }

  const offline = ans.startsWith('【离线检索模式】')

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-[#2f6f6a]" /> AI 知识库速查 · RAG
          </CardTitle>
          <div className="flex items-center gap-1.5">
            {offline && (
              <Badge variant="outline" className="text-[10px]">
                ⚡ 离线检索
              </Badge>
            )}
            <Badge variant="outline" className="text-[10px]">
              bge-m3 混合检索 · Top-3
            </Badge>
          </div>
        </div>
        <CardDescription>问课程资料（高数 / 四级 / C语言 / 计导 / 学习方法），回答附来源可追溯</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* 回答区（流式逐字 + 引用来源） */}
        <div
          ref={boxRef}
          className="max-h-72 min-h-24 overflow-y-auto rounded-lg border border-[#e8e1d6] bg-white p-3.5 shadow-inner"
        >
          {ans ? (
            <Markdown text={ans} />
          ) : loading ? (
            <div className="flex items-center gap-2 text-[#a08a63]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> 检索知识库并生成回答…
            </div>
          ) : (
            <div className="text-[#a08a63]">提问后这里显示回答与引用来源。</div>
          )}
        </div>

        {/* 引用来源 chips */}
        {sources.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="flex items-center gap-1 text-[11px] text-slate-500">
              <FileText className="h-3 w-3" /> 来源：
            </span>
            {sources.map((s, i) => (
              <Badge key={i} variant="outline" className="text-[10px]">
                📄 {s.source} · {s.mode === 'hybrid' ? '混合' : '关键词'} {s.score}
              </Badge>
            ))}
          </div>
        )}

        {err && <div className="text-xs text-amber-700">⚠️ {err}（静态导出模式无 API，本地运行可用）</div>}

        {/* 示例问题 */}
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => ask(ex)}
              disabled={loading}
              className="rounded-full border border-[#e8e1d6] bg-white px-2.5 py-1 text-[11px] text-[#6b5a3e] transition hover:border-[#2f6f6a] hover:text-[#1f4f4b] disabled:opacity-40"
            >
              {ex}
            </button>
          ))}
        </div>

        {/* 提问输入 */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            ask()
          }}
          className="flex gap-2"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="例如：不定积分的换元法怎么用？"
            className="flex-1 rounded-lg border border-[#e8e1d6] bg-white px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-[#b8ad95] focus:border-[#2f6f6a] focus:ring-1 focus:ring-[#2f6f6a]/25"
          />
          <button
            type="submit"
            disabled={loading || !q.trim()}
            className="flex items-center gap-1.5 rounded-lg bg-[#2f6f6a] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#1f4f4b] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            速查
          </button>
        </form>
      </CardContent>
    </Card>
  )
}