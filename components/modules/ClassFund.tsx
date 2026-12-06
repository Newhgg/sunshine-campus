'use client'

import { useEffect, useState } from 'react'
import { Plus, Trash2, Wallet } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 班费记账本（笃行楼新增实用功能）：收入/支出流水 + 余额自动计算 + 分类
// 班长日常刚需；数据存 localStorage office_classfund_v1；身份/备注脱敏
interface Entry {
  id: string
  date: string // yyyy-mm-dd
  type: '收入' | '支出'
  cat: string
  amount: number
  note: string
}

const KEY = 'office_classfund_v1'
const OUT_CATS = ['活动', '奖品', '打印', '材料', '其他']
const IN_CATS = ['班费收缴', '退款', '其他']

function todayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function ClassFund() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [type, setType] = useState<'收入' | '支出'>('支出')
  const [cat, setCat] = useState(OUT_CATS[0])
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayStr())

  useEffect(() => {
    try {
      const r = localStorage.getItem(KEY)
      if (r) setEntries(JSON.parse(r) as Entry[])
    } catch {
      /* 损坏重置 */
    }
  }, [])

  function persist(next: Entry[]) {
    setEntries(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* 只读忽略 */
    }
  }

  function add() {
    const n = Number(amount)
    if (!Number.isFinite(n) || n <= 0) return
    persist([
      { id: `${Date.now()}`, date, type, cat, amount: Math.round(n * 100) / 100, note: note.trim() },
      ...entries,
    ])
    setAmount('')
    setNote('')
  }

  const income = entries.filter((e) => e.type === '收入').reduce((s, e) => s + e.amount, 0)
  const expense = entries.filter((e) => e.type === '支出').reduce((s, e) => s + e.amount, 0)
  const balance = income - expense

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Wallet className="h-4 w-4 text-emerald-300" /> 班费记账本
        </CardTitle>
        <CardDescription>收入/支出流水，余额自动算（数据存本机）</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* 余额三栏 */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border border-white/10 bg-slate-950/60 p-2">
            <div className="text-[10px] text-slate-500">收入</div>
            <div className="text-sm font-bold tabular-nums text-emerald-300">+{income.toFixed(2)}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-slate-950/60 p-2">
            <div className="text-[10px] text-slate-500">支出</div>
            <div className="text-sm font-bold tabular-nums text-red-300">-{expense.toFixed(2)}</div>
          </div>
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2">
            <div className="text-[10px] text-slate-400">余额</div>
            <div className="text-sm font-bold tabular-nums text-emerald-200">¥{balance.toFixed(2)}</div>
          </div>
        </div>

        {/* 录入行 */}
        <div className="grid grid-cols-[3.2rem_4.4rem_4.4rem_1fr_1.6rem] items-center gap-1">
          <select
            value={type}
            onChange={(e) => {
              const t = e.target.value as '收入' | '支出'
              setType(t)
              setCat(t === '收入' ? IN_CATS[0] : OUT_CATS[0])
            }}
            className="rounded-md border border-white/10 bg-slate-950/60 px-1 py-1 text-[11px] text-slate-200 outline-none"
          >
            <option value="支出">支出</option>
            <option value="收入">收入</option>
          </select>
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            className="rounded-md border border-white/10 bg-slate-950/60 px-1 py-1 text-[11px] text-slate-200 outline-none"
          >
            {(type === '收入' ? IN_CATS : OUT_CATS).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            placeholder="金额"
            className="rounded-md border border-white/10 bg-slate-950/60 px-1.5 py-1 text-center text-[11px] text-slate-100 outline-none placeholder:text-slate-600"
          />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="备注（如：运动会奖品）"
            className="min-w-0 rounded-md border border-white/10 bg-slate-950/60 px-1.5 py-1 text-[11px] text-slate-100 outline-none placeholder:text-slate-600"
          />
          <button onClick={add} disabled={!amount} className="rounded-md bg-emerald-600 py-1 text-white transition hover:bg-emerald-500 disabled:opacity-40" title="记一笔">
            <Plus className="mx-auto h-3.5 w-3.5" />
          </button>
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-md border border-white/10 bg-slate-950/60 px-2 py-1 text-[11px] text-slate-300 outline-none"
        />

        {/* 流水 */}
        <div className="max-h-44 space-y-1.5 overflow-y-auto">
          {entries.length === 0 && <div className="py-2 text-center text-[11px] text-slate-600">还没有记录</div>}
          {entries.map((e) => (
            <div key={e.id} className="group flex items-center justify-between gap-2 rounded-md border border-white/10 bg-slate-950/40 px-2.5 py-1.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className="text-[9px]">
                    {e.cat}
                  </Badge>
                  <span className="truncate text-[11px] text-slate-300">{e.note || '—'}</span>
                </div>
                <div className="text-[9px] text-slate-600">{e.date}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-semibold tabular-nums ${e.type === '收入' ? 'text-emerald-300' : 'text-red-300'}`}>
                  {e.type === '收入' ? '+' : '-'}
                  {e.amount.toFixed(2)}
                </span>
                <button
                  onClick={() => persist(entries.filter((x) => x.id !== e.id))}
                  className="text-slate-600 opacity-0 transition group-hover:opacity-100 hover:text-red-300"
                  title="删除"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
