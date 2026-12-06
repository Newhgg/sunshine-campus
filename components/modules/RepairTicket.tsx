'use client'

import { useEffect, useState } from 'react'
import { Wrench, Plus, Trash2, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 宿舍报修·AI 分级（辉光苑新增）：提交报修 → AI 关键词智能分级（紧急/一般/低）+ 状态时间线
// 答辩口径：分级 = 可解释规则引擎（关键词命中），与用电安全同属「规则 + AI 双层」；可接 LLM 细化
// 数据存 localStorage dorm_repair_v1；身份/宿舍号脱敏（自填，无真实信息）
type Urgency = '紧急' | '一般' | '低'
type Status = '待处理' | '处理中' | '已完成'

interface Ticket {
  id: string
  item: string
  room: string
  desc: string
  urgency: Urgency
  matched: string[]
  status: Status
  created: string
  log: { t: string; text: string }[]
}

interface RForm {
  item: string
  room: string
  desc: string
}

interface Triaged {
  urgency: Urgency
  matched: string[]
}

const KEY = 'dorm_repair_v1'
const ITEMS = ['空调', '灯具', '水管', '门锁', '插座', '网络', '热水器', '家具', '其他']
const URGENT = ['漏电', '起火', '冒烟', '爆裂', '水管爆', '断电', '触电', '火灾', '短路', '中毒', '漏水严重']
const LOW = ['门锁卡', '异响', '略微', '稍微', '有点', '不太', '偶尔', '小问题']

function pad(n: number): string {
  return String(n).padStart(2, '0')
}
function nowStr(): string {
  const d = new Date()
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}

function triage(desc: string): Triaged {
  const m = URGENT.filter((k) => desc.includes(k))
  if (m.length) return { urgency: '紧急', matched: m }
  const l = LOW.filter((k) => desc.includes(k))
  if (l.length) return { urgency: '低', matched: l }
  return { urgency: '一般', matched: [] }
}

const URGENCY_TONE: Record<Urgency, string> = {
  紧急: 'border-red-500/50 text-red-300 bg-red-500/10',
  一般: 'border-amber-500/50 text-amber-300 bg-amber-500/10',
  低: 'border-sky-500/50 text-sky-300 bg-sky-500/10',
}

export default function RepairTicket() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [form, setForm] = useState<RForm>({ item: ITEMS[0], room: '', desc: '' })
  const [preview, setPreview] = useState<Triaged | null>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) setTickets(JSON.parse(raw) as Ticket[])
    } catch {
      /* 损坏重置 */
    }
  }, [])

  function persist(next: Ticket[]) {
    setTickets(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* 只读环境忽略 */
    }
  }
  function onDesc(v: string) {
    setForm({ ...form, desc: v })
    setPreview(v.trim() === '' ? null : triage(v))
  }
  function submit() {
    if (form.desc.trim() === '' || form.room.trim() === '') return
    const r = triage(form.desc)
    const t = nowStr()
    persist([{ id: String(Date.now()), item: form.item, room: form.room.trim(), desc: form.desc.trim(), urgency: r.urgency, matched: r.matched, status: '待处理', created: t, log: [{ t, text: '提交工单' }] }, ...tickets])
    setForm({ item: ITEMS[0], room: '', desc: '' })
    setPreview(null)
  }
  function advanceOne(x: Ticket): Ticket {
    const next: Status = x.status === '待处理' ? '处理中' : '已完成'
    return { ...x, status: next, log: [...x.log, { t: nowStr(), text: '状态变更为「' + next + '」' }] }
  }
  function advance(id: string) {
    persist(tickets.map((x) => (x.id === id ? advanceOne(x) : x)))
  }
  function del(id: string) {
    persist(tickets.filter((x) => x.id === id))
  }

  const open = tickets.filter((x) => x.status === '待处理' || x.status === '处理中')
  const done = tickets.filter((x) => x.status === '已完成')
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Wrench className="h-4 w-4 text-amber-300" /> 宿舍报修·AI 分级
        </CardTitle>
        <CardDescription>提交报修 → AI 关键词智能分级（可解释）· 待处理 {open.length} / 已完成 {done.length}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <SubmitForm form={form} setForm={setForm} onDesc={onDesc} onSubmit={submit} preview={preview} />
        {open.map((tk) => (
          <TicketCard key={tk.id} tk={tk} onAdvance={advance} onDel={del} />
        ))}
        {done.length > 0 && <DoneList items={done} onDel={del} />}
      </CardContent>
    </Card>
  )
}

function SubmitForm({ form, setForm, onDesc, onSubmit, preview }: { form: RForm; setForm: React.Dispatch<React.SetStateAction<RForm>>; onDesc: (v: string) => void; onSubmit: () => void; preview: Triaged | null }) {
  return (
    <div className="space-y-1.5 rounded-lg border border-dashed border-white/15 p-3">
      <div className="flex gap-1.5">
        <select value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })} className="rounded-md border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-amber-500/60">
          {ITEMS.map((i) => <option key={i} value={i}>{i}</option>)}
        </select>
        <input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} placeholder="宿舍号（如 305）" className="min-w-0 flex-1 rounded-md border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-500/60" />
      </div>
      <textarea value={form.desc} onChange={(e) => onDesc(e.target.value)} rows={2} placeholder="描述故障（如：空调不制冷 / 插座冒烟）" className="w-full resize-none rounded-md border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-500/60" />
      {preview && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-slate-500">AI 分级：</span>
          <span className={'rounded border px-1.5 py-0.5 ' + URGENCY_TONE[preview.urgency]}>{preview.urgency}</span>
          {preview.matched.length > 0 ? <span className="text-slate-500">命中：<span className="text-slate-300">{preview.matched.join('、')}</span></span> : <span className="text-slate-500">无关键词命中，默认一般</span>}
        </div>
      )}
      <button onClick={onSubmit} disabled={form.desc.trim() === '' || form.room.trim() === ''} className="flex w-full items-center justify-center gap-1 rounded-md bg-amber-600 py-1.5 text-xs text-white transition hover:bg-amber-500 disabled:opacity-40">
        <Plus className="h-3.5 w-3.5" /> 提交报修工单
      </button>
    </div>
  )
}

function TicketCard({ tk, onAdvance, onDel }: { tk: Ticket; onAdvance: (id: string) => void; onDel: (id: string) => void }) {
  const done = tk.status === '已完成'
  const next = tk.status === '待处理' ? '开始处理' : '标记完成'
  return (
    <div className="rounded-lg border border-white/10 bg-slate-950/60 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={'rounded border px-1.5 py-0.5 text-[10px] ' + URGENCY_TONE[tk.urgency]}>{tk.urgency}</span>
            <span className="text-sm text-slate-100">{tk.item}</span>
            <span className="text-[11px] text-slate-500">· {tk.room}</span>
          </div>
          <p className="mt-1 text-xs text-slate-300">{tk.desc}</p>
          {tk.matched.length > 0 && <p className="mt-0.5 text-[10px] text-slate-500">分级依据：{tk.matched.join('、')}</p>}
        </div>
        <button onClick={() => onDel(tk.id)} className="shrink-0 text-slate-600 hover:text-red-300" title="删除"><Trash2 className="h-3.5 w-3.5" /></button>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[11px] text-slate-500">{tk.status}</span>
        {done === false && <button onClick={() => onAdvance(tk.id)} className="rounded-md bg-emerald-600 px-3 py-1 text-xs text-white transition hover:bg-emerald-500">{next}</button>}
      </div>
      <div className="mt-2 space-y-0.5 border-l border-white/10 pl-2">
        {tk.log.map((g, i) => <div key={i} className="text-[10px] text-slate-500"><span className="tabular-nums">{g.t}</span> {g.text}</div>)}
      </div>
    </div>
  )
}

function DoneList({ items, onDel }: { items: Ticket[]; onDel: (id: string) => void }) {
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium text-slate-500">已完成（{items.length}）</div>
      {items.map((tk) => (
        <div key={tk.id} className="group flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-950/40 px-3 py-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span className="truncate text-xs text-slate-400">{tk.item} · {tk.room}</span>
          </div>
          <button onClick={() => onDel(tk.id)} className="text-slate-600 opacity-0 transition group-hover:opacity-100 hover:text-red-300" title="删除"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      ))}
    </div>
  )
}
