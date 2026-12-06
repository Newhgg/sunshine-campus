'use client'

import { useEffect, useState } from 'react'
import { Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 宿舍在线状态板（对应 campus-config「学生在线状态」功能）
// 答辩口径：前端状态机 + localStorage 演示，后端可平滑接 WebSocket/SSE 实时同步
// 身份脱敏：我 + 室友A/B/C/D（与 FormHub 演示身份一致，无真实姓名）
type Status = '在寝' | '外出' | '就寝'
interface Mate {
  id: string
  name: string
  status: Status
  at: string // 最后变更时间 HH:MM
}

const KEY = 'dorm_status_v1'
const MATES: Mate[] = [
  { id: 'me', name: '我', status: '在寝', at: '' },
  { id: 'a', name: '室友A', status: '在寝', at: '' },
  { id: 'b', name: '室友B', status: '外出', at: '' },
  { id: 'c', name: '室友C', status: '就寝', at: '' },
  { id: 'd', name: '室友D', status: '外出', at: '' },
]
const NEXT: Record<Status, Status> = { 在寝: '外出', 外出: '就寝', 就寝: '在寝' }
const COLOR: Record<Status, string> = {
  在寝: 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10',
  外出: 'border-amber-500/40 text-amber-300 bg-amber-500/10',
  就寝: 'border-sky-500/40 text-sky-300 bg-sky-500/10',
}

function nowStr(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export default function DormStatus() {
  const [mates, setMates] = useState<Mate[]>(MATES)

  useEffect(() => {
    try {
      const r = localStorage.getItem(KEY)
      if (r) setMates(JSON.parse(r) as Mate[])
    } catch {
      /* 损坏重置 */
    }
  }, [])

  function persist(next: Mate[]) {
    setMates(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* 只读忽略 */
    }
  }

  function cycle(id: string) {
    persist(mates.map((m) => (m.id === id ? { ...m, status: NEXT[m.status], at: nowStr() } : m)))
  }

  const count = { 在寝: 0, 外出: 0, 就寝: 0 }
  mates.forEach((m) => (count[m.status] += 1))

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="h-4 w-4 text-amber-300" /> 宿舍在线状态
        </CardTitle>
        <CardDescription>点成员切换状态（在寝 / 外出 / 就寝）</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" className="border-emerald-500/40 text-emerald-300">在寝 {count.在寝}</Badge>
          <Badge variant="outline" className="border-amber-500/40 text-amber-300">外出 {count.外出}</Badge>
          <Badge variant="outline" className="border-sky-500/40 text-sky-300">就寝 {count.就寝}</Badge>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {mates.map((m) => (
            <button
              key={m.id}
              onClick={() => cycle(m.id)}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-left transition hover:border-white/25"
            >
              <span className="text-sm text-slate-200">{m.name}</span>
              <span className="flex items-center gap-2">
                {m.at && <span className="text-[10px] text-slate-500">{m.at}</span>}
                <span className={`rounded-md border px-2 py-0.5 text-[11px] ${COLOR[m.status]}`}>{m.status}</span>
              </span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
