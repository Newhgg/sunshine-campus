'use client'

import { useEffect, useState } from 'react'
import { Vote, Plus, Trash2, CheckCircle2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 班级投票（笃行楼新增）：班委发起快速投票·实时结果可视化·单选/多选
// 答辩口径：纯前端 + localStorage 演示实时统计；后端可平滑接 SSE/WebSocket 推送
// 身份脱敏：只记票数不记身份（匿名）；数据存 localStorage office_vote_v1
type Mode = '单选' | '多选'

interface Option {
  id: string
  text: string
}

interface Poll {
  id: string
  question: string
  mode: Mode
  options: Option[]
  votes: Record<string, number>
  voted: string[]
  created: string
  deadline: string
  closed: boolean
}

const KEY = 'office_vote_v1'

function pad(n: number): string {
  return String(n).padStart(2, '0')
}
function todayStr(): string {
  const d = new Date()
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}
function daysLeft(deadline: string): number | null {
  if (deadline === '') return null
  const [y, m, d] = deadline.split('-').map(Number)
  const t = todayStr().split('-').map(Number)
  return Math.round((new Date(y, m - 1, d).getTime() - new Date(t[0], t[1] - 1, t[2]).getTime()) / 86400000)
}
function rid(): string {
  return String(Date.now()) + Math.random().toString(36).slice(2, 8)
}

function copyVotes(v: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {}
  for (const k of Object.keys(v)) out[k] = v[k]
  return out
}
function voteSingle(p: Poll, oid: string): Poll {
  const votes = copyVotes(p.votes)
  for (const old of p.voted) votes[old] = Math.max(0, (votes[old] || 0) - 1)
  votes[oid] = (votes[oid] || 0) + 1
  return { ...p, votes, voted: [oid] }
}
function voteMulti(p: Poll, oid: string): Poll {
  const on = p.voted.indexOf(oid) === -1 ? false : true
  const votes = copyVotes(p.votes)
  votes[oid] = Math.max(0, (votes[oid] || 0) + (on ? -1 : 1))
  const voted = on ? p.voted.filter((x) => (x === oid ? false : true)) : [...p.voted, oid]
  return { ...p, votes, voted }
}
function castVote(p: Poll, oid: string): Poll {
  if (p.mode === '单选') return voteSingle(p, oid)
  return voteMulti(p, oid)
}
function voteOne(p: Poll, pid: string, oid: string): Poll {
  if (p.id === pid && p.closed === false) return castVote(p, oid)
  return p
}

export default function ClassVote() {
  const [polls, setPolls] = useState<Poll[]>([])
  const [q, setQ] = useState('')
  const [mode, setMode] = useState<Mode>('单选')
  const [opts, setOpts] = useState<string[]>(['', ''])
  const [deadline, setDeadline] = useState('')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) setPolls(JSON.parse(raw) as Poll[])
    } catch {
      /* 损坏重置 */
    }
  }, [])

  function persist(next: Poll[]) {
    setPolls(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* 只读环境忽略 */
    }
  }
  function setOpt(i: number, v: string) {
    setOpts(opts.map((o, j) => (j === i ? v : o)))
  }
  function addOpt() {
    setOpts([...opts, ''])
  }
  function delOpt(i: number) {
    if (opts.length === 2) return
    setOpts(opts.slice(0, i).concat(opts.slice(i + 1)))
  }
  function create() {
    const clean = opts.map((o) => o.trim()).filter((o) => o.length > 0)
    if (q.trim() === '' || clean.length < 2) return
    const options = clean.map((t) => ({ id: rid(), text: t }))
    persist([{ id: rid(), question: q.trim(), mode, options, votes: {}, voted: [], created: todayStr(), deadline, closed: false }, ...polls])
    setQ('')
    setOpts(['', ''])
    setDeadline('')
    setMode('单选')
  }
  function vote(pid: string, oid: string) {
    persist(polls.map((p) => voteOne(p, pid, oid)))
  }
  function toggleClose(pid: string) {
    persist(polls.map((p) => (p.id === pid ? { ...p, closed: p.closed === false } : p)))
  }
  function del(pid: string) {
    persist(polls.filter((p) => p.id === pid))
  }
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Vote className="h-4 w-4 text-emerald-300" /> 班级投票
        </CardTitle>
        <CardDescription>班委发起快速投票·实时结果可视化（数据存本机）</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <CreateForm q={q} mode={mode} opts={opts} deadline={deadline} setQ={setQ} setMode={setMode} setOpt={setOpt} setDeadline={setDeadline} addOpt={addOpt} delOpt={delOpt} onCreate={create} />
        {polls.length === 0 && <div className="text-center text-[11px] text-slate-500">还没有投票，上面发起一个。</div>}
        {polls.map((p) => <PollCard key={p.id} p={p} onVote={vote} onToggle={toggleClose} onDel={del} />)}
      </CardContent>
    </Card>
  )
}

function CreateForm({ q, mode, opts, deadline, setQ, setMode, setOpt, setDeadline, addOpt, delOpt, onCreate }: {
  q: string
  mode: Mode
  opts: string[]
  deadline: string
  setQ: (v: string) => void
  setMode: (m: Mode) => void
  setOpt: (i: number, v: string) => void
  setDeadline: (v: string) => void
  addOpt: () => void
  delOpt: (i: number) => void
  onCreate: () => void
}) {
  const validCount = opts.filter((o) => o.trim().length > 0).length
  return (
    <div className="space-y-1.5 rounded-lg border border-dashed border-white/15 p-3">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="投票议题（如：班会去哪团建）" className="w-full rounded-md border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-500/60" />
      <div className="flex gap-1.5">
        {(['单选', '多选'] as Mode[]).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={'rounded-md border px-2.5 py-1 text-xs ' + (mode === m ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200' : 'border-white/10 text-slate-400')}>{m}</button>
        ))}
      </div>
      {opts.map((o, i) => (
        <div key={i} className="flex gap-1.5">
          <input value={o} onChange={(e) => setOpt(i, e.target.value)} placeholder={'选项 ' + (i + 1)} className="min-w-0 flex-1 rounded-md border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-500/60" />
          {opts.length > 2 && <button onClick={() => delOpt(i)} className="shrink-0 text-slate-600 hover:text-red-300"><Trash2 className="h-3.5 w-3.5" /></button>}
        </div>
      ))}
      <button onClick={addOpt} className="flex w-full items-center justify-center gap-1 rounded-md border border-dashed border-white/15 py-1 text-xs text-slate-400 transition hover:border-emerald-500/50 hover:text-emerald-200">
        <Plus className="h-3.5 w-3.5" /> 加一个选项
      </button>
      <div className="flex items-center gap-1.5">
        <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="rounded-md border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-300 outline-none focus:border-emerald-500/60" />
        <span className="text-[10px] text-slate-500">截止日（可空=长期）</span>
      </div>
      <button onClick={onCreate} disabled={q.trim() === '' || validCount < 2} className="flex w-full items-center justify-center gap-1 rounded-md bg-emerald-600 py-1.5 text-xs text-white transition hover:bg-emerald-500 disabled:opacity-40">
        <Plus className="h-3.5 w-3.5" /> 发起投票
      </button>
    </div>
  )
}

function PollCard({ p, onVote, onToggle, onDel }: { p: Poll; onVote: (pid: string, oid: string) => void; onToggle: (pid: string) => void; onDel: (pid: string) => void }) {
  const total = Object.values(p.votes).reduce((s, n) => s + n, 0)
  const dl = daysLeft(p.deadline)
  const expired = dl === null ? false : dl < 0
  const closed = p.closed || expired
  const dlText = dl === null ? '' : expired ? ' · 已截止' : ' · 剩 ' + dl + ' 天'
  return (
    <div className="rounded-lg border border-white/10 bg-slate-950/60 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="text-[10px]">{p.mode}</Badge>
            <span className="text-sm text-slate-100">{p.question}</span>
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500">
            {p.voted.length > 0 ? '已投' : '未投'} · {total} 票{dlText}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button onClick={() => onToggle(p.id)} className="text-[10px] text-slate-400 transition hover:text-slate-200">{closed ? '重开' : '关闭'}</button>
          <button onClick={() => onDel(p.id)} className="text-slate-600 hover:text-red-300" title="删除"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <div className="mt-2 space-y-1.5">
        {p.options.map((o) => <OptionRow key={o.id} o={o} p={p} total={total} closed={closed} onVote={onVote} />)}
      </div>
    </div>
  )
}

function OptionRow({ o, p, total, closed, onVote }: { o: Option; p: Poll; total: number; closed: boolean; onVote: (pid: string, oid: string) => void }) {
  const n = p.votes[o.id] || 0
  const pct = total > 0 ? Math.round((n / total) * 100) : 0
  const mine = p.voted.indexOf(o.id) === -1 ? false : true
  const barCls = mine ? 'border-emerald-500/60 bg-emerald-500/10' : 'border-white/10 bg-slate-900/40'
  return (
    <button disabled={closed} onClick={() => onVote(p.id, o.id)} className={'relative w-full overflow-hidden rounded-md border px-2.5 py-1.5 text-left text-xs transition ' + barCls + (closed ? ' opacity-90' : '')}>
      <div className="absolute inset-y-0 left-0 bg-emerald-500/15" style={{ width: String(pct) + '%' }} />
      <div className="relative flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-slate-100">{mine && <CheckCircle2 className="h-3 w-3 text-emerald-400" />}{o.text}</span>
        <span className="tabular-nums text-slate-400">{n} · {pct}%</span>
      </div>
    </button>
  )
}
