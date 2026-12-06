'use client'

import { useEffect, useState } from 'react'
import { BellRing, DoorOpen } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 归寝打卡 + 门禁提醒（对应 campus-config「归寝提醒 Agent」功能）
// 答辩口径：前端打卡 + 门禁规则判断（过门禁未归→提醒），后端可接定时 Agent 推送
// 跨天自动清零；身份脱敏（与 DormStatus 一致）
interface Rec {
  id: string
  name: string
  time: string // 归寝时间 HH:MM，空=未归
}

const KEY = 'dorm_return_v1'
const CURFEW = 23 // 门禁 23:00
const MATES = [
  { id: 'me', name: '我' },
  { id: 'a', name: '室友A' },
  { id: 'b', name: '室友B' },
  { id: 'c', name: '室友C' },
  { id: 'd', name: '室友D' },
]

function nowStr(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function todayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function pastCurfew(): boolean {
  return new Date().getHours() >= CURFEW
}

export default function ReturnReminder() {
  const [recs, setRecs] = useState<Rec[]>(MATES.map((m) => ({ ...m, time: '' })))

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { date?: string; recs?: Rec[] }
      const d = todayStr()
      setRecs(raw.date === d && raw.recs ? raw.recs : MATES.map((m) => ({ ...m, time: '' })))
    } catch {
      /* 损坏重置 */
    }
  }, [])

  function persist(next: Rec[]) {
    setRecs(next)
    try {
      localStorage.setItem(KEY, JSON.stringify({ date: todayStr(), recs: next }))
    } catch {
      /* 只读忽略 */
    }
  }

  function check(id: string) {
    persist(recs.map((r) => (r.id === id ? { ...r, time: nowStr() } : r)))
  }

  const unreturned = recs.filter((r) => !r.time)
  const overdue = pastCurfew() ? unreturned : []
  const returned = recs.length - unreturned.length

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <DoorOpen className="h-4 w-4 text-sky-300" /> 归寝打卡
        </CardTitle>
        <CardDescription>门禁 {CURFEW}:00 · 今日已归 {returned}/{recs.length}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* 门禁提醒：过点仍有未归才显示 */}
        {overdue.length > 0 && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            <BellRing className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>已过门禁，{overdue.length} 人未归寝：{overdue.map((r) => r.name).join('、')}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {recs.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2"
            >
              <div>
                <div className="text-sm text-slate-200">{r.name}</div>
                <div className="text-[10px] text-slate-500">{r.time ? `归寝 ${r.time}` : '未归寝'}</div>
              </div>
              <button
                onClick={() => check(r.id)}
                disabled={!!r.time}
                className={`rounded-md px-2.5 py-1 text-[11px] transition ${
                  r.time
                    ? 'cursor-default border border-emerald-500/30 text-emerald-300'
                    : 'bg-sky-600 text-white hover:bg-sky-500'
                }`}
              >
                {r.time ? '已打卡' : '打卡'}
              </button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
