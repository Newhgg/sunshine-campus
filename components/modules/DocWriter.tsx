'use client'

import { useState } from 'react'
import { Check, Copy, FileText, Loader2, PenLine, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { apiUrl } from '@/lib/api'
import Markdown from '@/components/Markdown'

// 文档类型清单（与后端 DOC_TYPES 对应；客户端独立声明避免引入 fs 依赖链）
const TYPES = [
  { id: 'notice', name: '班级通知', hint: '活动/事项通知' },
  { id: 'summary', name: '活动总结', hint: '活动后复盘' },
  { id: 'reminder', name: '催办提醒', hint: '截止前催办' },
  { id: 'weekly', name: '工作周报', hint: '本周工作汇报' },
  { id: 'leave', name: '请假条', hint: '向老师/学院请假' },
  { id: 'event_plan', name: '活动策划案', hint: '班级活动完整策划' },
  { id: 'meeting_minutes', name: '会议纪要', hint: '班会/班委例会' },
  { id: 'award_application', name: '评优申请', hint: '奖学金/评优申请' },
  { id: 'proposal', name: '倡议书', hint: '班级倡议/号召' },
  { id: 'host_script', name: '主持稿', hint: '活动主持串词' },
] as const

type TypeId = (typeof TYPES)[number]['id']

export default function DocWriter() {
  const [type, setType] = useState<TypeId>('notice')
  const [title, setTitle] = useState('')
  const [points, setPoints] = useState<string[]>([''])
  const [result, setResult] = useState('')
  const [engine, setEngine] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  // 生成：要点非空校验 → POST → 引擎标识 + 正文
  async function run() {
    const ps = points.map((p) => p.trim()).filter(Boolean)
    if (ps.length === 0) {
      setErr('至少填写一个要点')
      return
    }
    setLoading(true)
    setErr(null)
    setResult('')
    setEngine(null)
    setCopied(false)
    try {
      const res = await fetch(apiUrl('/api/office/write'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, title, points: ps }),
      })
      const data = (await res.json()) as { engine?: string; text?: string; error?: string }
      if (!res.ok) throw new Error(data.error ?? `接口错误（${res.status}）`)
      setEngine(data.engine ?? null)
      setResult(data.text ?? '')
    } catch (e) {
      setErr(e instanceof Error ? e.message : '生成失败（静态导出模式无 API，本地 pnpm dev 可用）')
    }
    setLoading(false)
  }

  // 一键复制（降级：老浏览器用 execCommand）
  async function copy() {
    try {
      await navigator.clipboard.writeText(result)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* 剪贴板权限被拒时静默 */
    }
  }

  const t = TYPES.find((x) => x.id === type)

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-white/10 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <PenLine className="h-4 w-4 text-emerald-300" /> AI 写作助手
          </CardTitle>
          {engine ? (
            <Badge variant="outline" className="text-[10px]">
              {engine.startsWith('ollama') ? '🤖 本地模型润色' : '⚡ 模板生成'}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px]">
              要点 → 正式文档
            </Badge>
          )}
        </div>
        <CardDescription>填要点选类型，AI 扩写成文；模板兜底保证要点一条不丢</CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 p-4">
        {/* 类型选择 chips */}
        <div className="flex flex-wrap gap-1.5">
          {TYPES.map((x) => (
            <button
              key={x.id}
              onClick={() => setType(x.id)}
              title={x.hint}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                type === x.id
                  ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200'
                  : 'border-white/10 bg-slate-800/60 text-slate-300 hover:border-emerald-500/40'
              }`}
            >
              {x.name}
            </button>
          ))}
        </div>

        {/* 标题 */}
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={`标题（${t?.name}，可留空由 AI 拟）`}
          className="w-full rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-500/60"
        />

        {/* 要点列表 */}
        <div className="space-y-1.5">
          {points.map((p, i) => (
            <div key={i} className="flex gap-1.5">
              <span className="pt-2 text-xs text-slate-500">{i + 1}.</span>
              <input
                value={p}
                onChange={(e) => setPoints((ps) => ps.map((x, j) => (j === i ? e.target.value : x)))}
                placeholder={`要点 ${i + 1}（时间/地点/要求…）`}
                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-500/60"
              />
              {points.length > 1 && (
                <button
                  onClick={() => setPoints((ps) => ps.filter((_, j) => j !== i))}
                  className="rounded-lg border border-white/10 p-1.5 text-slate-500 transition hover:border-red-500/40 hover:text-red-300"
                  aria-label="删除要点"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
          <button
            onClick={() => setPoints((ps) => [...ps, ''])}
            className="rounded-lg border border-dashed border-white/15 px-3 py-1.5 text-xs text-slate-400 transition hover:border-emerald-500/40 hover:text-emerald-300"
          >
            <Plus className="mr-1 inline h-3 w-3" /> 添加要点
          </button>
        </div>

        {/* 生成按钮 */}
        <button
          onClick={run}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
          {loading ? '生成中…' : '生成文档'}
        </button>

        {err && <p className="text-xs text-amber-700">⚠️ {err}</p>}

        {/* 结果 + 复制 */}
        {result && (
          <div className="rounded-lg border border-[#e8e1d6] bg-white p-3.5 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] text-[#a08a63]">生成结果</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={run}
                  disabled={loading}
                  title="不满意？同要点再生成一版"
                  className="flex items-center gap-1 rounded-md border border-[#e8e1d6] bg-white px-2 py-1 text-[10px] text-[#6b5a3e] transition hover:border-[#2f6f6a] hover:text-[#1f4f4b] disabled:opacity-40"
                >
                  {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                  换一版
                </button>
                <button
                  onClick={copy}
                  className="flex items-center gap-1 rounded-md border border-[#e8e1d6] bg-white px-2 py-1 text-[10px] text-[#6b5a3e] transition hover:border-[#2f6f6a] hover:text-[#1f4f4b]"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copied ? '已复制' : '复制'}
                </button>
              </div>
            </div>
            <Markdown text={result} className="text-xs" />
          </div>
        )}
      </CardContent>
    </Card>
  )
}