'use client'

import { useState } from 'react'
import { BookMarked, ExternalLink, Loader2, X, FileText, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { apiUrl } from '@/lib/api'
import { MATERIALS, type Material } from '@/lib/learning/materials'

const CAT_STYLE: Record<string, { border: string; text: string; bg: string; glow: string }> = {
  校史:     { border: 'border-orange-400/50', text: 'text-orange-300', bg: 'bg-orange-500/10', glow: 'shadow-orange-500/10' },
  学习方法: { border: 'border-violet-400/50', text: 'text-violet-300', bg: 'bg-violet-500/10', glow: 'shadow-violet-500/10' },
  四级:     { border: 'border-sky-400/50',    text: 'text-sky-300',    bg: 'bg-sky-500/10',    glow: 'shadow-sky-500/10' },
  C语言:    { border: 'border-blue-400/50',   text: 'text-blue-300',   bg: 'bg-blue-500/10',   glow: 'shadow-blue-500/10' },
  高数:     { border: 'border-emerald-400/50',text: 'text-emerald-300',bg: 'bg-emerald-500/10',glow: 'shadow-emerald-500/10' },
  计导:     { border: 'border-amber-400/50',  text: 'text-amber-300',  bg: 'bg-amber-500/10',  glow: 'shadow-amber-500/10' },
}

export default function MaterialLibrary() {
  const [active, setActive] = useState<Material | null>(null)
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)

  async function openKb(m: Material) {
    setActive(m)
    setContent('')
    setLoading(true)
    try {
      const res = await fetch(apiUrl(`/api/learning/material?id=${encodeURIComponent(m.id)}`))
      const data = (await res.json()) as { content?: string; error?: string }
      if (!res.ok) throw new Error(data.error ?? `接口错误 ${res.status}`)
      setContent(data.content ?? '（空）')
    } catch (e) {
      setContent(`网络波动或服务重启中，请稍候重试；持续出现联系管理员${e instanceof Error ? '（' + e.message + '）' : ''}`)
    }
    setLoading(false)
  }

  return (
    <Card className="border-white/10 bg-slate-900/40">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base text-white">
            <BookMarked className="h-4 w-4 text-indigo-400" /> 学习资料共享
          </CardTitle>
          <Badge variant="outline" className="border-emerald-400/50 text-[10px] text-emerald-300">
            <Sparkles className="mr-1 h-2.5 w-2.5" />真实资料 · {MATERIALS.length} 份
          </Badge>
        </div>
        <CardDescription className="text-slate-400">RAG 知识语料 + 自建讲义，点卡片看全文</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MATERIALS.map((m) => {
            const s = CAT_STYLE[m.cat] ?? CAT_STYLE['学习方法']
            return (
              <button
                key={m.id}
                onClick={() => (m.kind === 'kb' ? openKb(m) : window.open(apiUrl(m.file), '_blank', 'noopener'))}
                className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-slate-800/50 p-3.5 text-left transition-all duration-300 hover:border-white/20 hover:bg-slate-800/80 hover:shadow-lg"
                style={{ boxShadow: '0 0 0 0 rgba(99,102,241,0)' }}
                onMouseEnter={e => (e.currentTarget.style.boxShadow = `0 4px 20px -4px ${m.cat === '学习方法' ? 'rgba(139,92,246,0.15)' : m.cat === '四级' ? 'rgba(56,189,248,0.15)' : m.cat === 'C语言' ? 'rgba(59,130,246,0.15)' : m.cat === '高数' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)'}`)}
                onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 0 0 0 rgba(99,102,241,0)')}
              >
                {/* 顶部色条 */}
                <div className="absolute inset-x-0 top-0 h-0.5 opacity-60 transition-opacity group-hover:opacity-100"
                  style={{ background: m.cat === '学习方法' ? '#8b5cf6' : m.cat === '四级' ? '#38bdf8' : m.cat === 'C语言' ? '#3b82f6' : m.cat === '高数' ? '#10b981' : '#f59e0b' }}
                />
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-2xl">{m.emoji}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[9px] font-medium ${s.border} ${s.text} ${s.bg}`}>
                    {m.cat}
                  </span>
                </div>
                <div className="text-sm font-semibold text-white">{m.title}</div>
                <div className="mt-1.5 flex-1 text-[11px] leading-snug text-slate-400">{m.desc}</div>
                <div className="mt-2.5 flex items-center gap-1 text-[10px] font-medium text-indigo-400 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  {m.kind === 'kb' ? <><FileText className="h-2.5 w-2.5" /> 查看全文</> : <><ExternalLink className="h-2.5 w-2.5" /> 新窗打开</>}
                </div>
              </button>
            )
          })}
        </div>

        {/* 全文阅读弹层 */}
        {active && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md" onClick={() => setActive(null)}>
            <div
              className="flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-900/95 shadow-2xl shadow-indigo-500/5"
              onClick={(e) => e.stopPropagation()}
            >
              {/* 弹层头部 */}
              <div className="flex items-center justify-between border-b border-white/10 bg-slate-800/50 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">{active.emoji}</span>
                  <div>
                    <h3 className="text-sm font-bold text-white">{active.title}</h3>
                    <span className={`inline-block rounded-full border px-2 py-0 text-[9px] ${CAT_STYLE[active.cat]?.border ?? ''} ${CAT_STYLE[active.cat]?.text ?? ''}`}>
                      {active.cat}
                    </span>
                  </div>
                </div>
                <button onClick={() => setActive(null)} className="rounded-lg p-1 text-slate-500 transition hover:bg-white/10 hover:text-white" title="关闭">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {/* 弹层内容 */}
              <div className="flex-1 min-h-0 overflow-auto bg-slate-900/50 p-5">
                {loading ? (
                  <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-400" /> 加载全文…
                  </div>
                ) : (
                  <pre className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-slate-200">{content}</pre>
                )}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}