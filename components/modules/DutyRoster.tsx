'use client'

import { useEffect, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 值班排班表（笃行楼新增实用功能）：周一~周五每天 1 人轮值，点格子换人
// 班委日常刚需；身份脱敏（班长/同学A~E）；数据存 localStorage office_duty_v1
const DAYS = ['周一', '周二', '周三', '周四', '周五']
const PERSONS = ['班长', '同学A', '同学B', '同学C', '同学D', '同学E']
const KEY = 'office_duty_v1'

function todayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 本周 ISO 周一日期（用于表头显示） */
function weekRange(): string {
  const d = new Date()
  const day = d.getDay() || 7 // 周日=0 → 7
  const monday = new Date(d)
  monday.setDate(d.getDate() - day + 1)
  const fmt = (x: Date) => `${x.getMonth() + 1}/${x.getDate()}`
  const fri = new Date(monday)
  fri.setDate(monday.getDate() + 4)
  return `${fmt(monday)} - ${fmt(fri)}`
}

export default function DutyRoster() {
  const [slots, setSlots] = useState<string[]>(PERSONS.slice(0, DAYS.length))

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { date?: string; slots?: string[] }
      // 跨周清零：存的 date 不是本周一则重置为默认轮值
      const d = todayStr()
      const today = new Date(d)
      const day = today.getDay() || 7
      const monday = new Date(today)
      monday.setDate(today.getDate() - day + 1)
      const mStr = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`
      if (raw.date === mStr && raw.slots) setSlots(raw.slots)
      else setSlots(PERSONS.slice(0, DAYS.length))
    } catch {
      /* 损坏重置 */
    }
  }, [])

  function persist(next: string[]) {
    setSlots(next)
    try {
      const d = new Date()
      const day = d.getDay() || 7
      const monday = new Date(d)
      monday.setDate(d.getDate() - day + 1)
      const mStr = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`
      localStorage.setItem(KEY, JSON.stringify({ date: mStr, slots: next }))
    } catch {
      /* 只读忽略 */
    }
  }

  function cycle(i: number) {
    const cur = slots[i]
    const idx = PERSONS.indexOf(cur)
    const next = [...slots]
    next[i] = PERSONS[(idx + 1) % PERSONS.length]
    persist(next)
  }

  function autoFill() {
    // 一键顺排：班长周一周五首尾、其余顺填
    persist(['班长', '同学A', '同学B', '同学C', '班长'])
  }

  // 今天高亮（周一是1）
  const todayIdx = (() => {
    const d = new Date().getDay() // 0=周日
    return d >= 1 && d <= 5 ? d - 1 : -1
  })()

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="h-4 w-4 text-blue-300" /> 值班排班表
          </CardTitle>
          <button onClick={autoFill} className="rounded-md border border-white/15 px-2 py-0.5 text-[10px] text-slate-300 transition hover:bg-white/10" title="一键顺排">
            一键顺排
          </button>
        </div>
        <CardDescription>本周 {weekRange()} · 点格子换人</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-5 gap-2">
          {DAYS.map((day, i) => {
            const isToday = i === todayIdx
            return (
              <button
                key={day}
                onClick={() => cycle(i)}
                className={`flex flex-col items-center gap-1 rounded-lg border p-2 transition ${
                  isToday ? 'border-blue-400/60 bg-blue-500/15' : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                }`}
              >
                <span className="text-[11px] text-slate-400">{day}</span>
                <span className={`text-xs font-medium ${isToday ? 'text-blue-200' : 'text-slate-200'}`}>{slots[i]}</span>
                {isToday && <span className="text-[9px] text-blue-400">今日</span>}
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-center text-[10px] text-slate-600">轮值：{PERSONS.join(' / ')}（脱敏代号）</p>
      </CardContent>
    </Card>
  )
}
