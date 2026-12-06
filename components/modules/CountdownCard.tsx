'use client'

import { useEffect, useState } from 'react'
import { CalendarClock, Plus, Trash2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 考试倒计时：期末 / 四级 / 竞赛截止……目标自己加（日期自设，不预编造校历）
// 数据存 localStorage learning_countdowns_v1；剩余天数按本地零点差计算
interface Goal {
  id: string
  name: string
  date: string // yyyy-mm-dd，空=日期待定
}

const KEY = 'learning_countdowns_v1'

/** 本地时区 yyyy-mm-dd（避免 toISOString 的 UTC 偏移） */
function todayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 距目标日剩余天数（本地零点差；负数=已过） */
function daysLeft(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
  const [y, m, d] = date.split('-').map(Number)
  const [ty, tm, td] = todayStr().split('-').map(Number)
  const target = new Date(y, m - 1, d).getTime()
  const today = new Date(ty, tm - 1, td).getTime()
  return Math.round((target - today) / 86400000)
}

/** yyyy-mm-dd → 周几（用于倒计时卡片显示，避免"12/7"看不出星期） */
function describeWeekday(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  if (!y || !m || !d) return ''
  const wd = new Date(y, m - 1, d).getDay()
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][wd]
}

/** 剩余天数配色：临期红 / 一个月内黄 / 远期天蓝 */
function tone(days: number): string {
  if (days < 0) return 'text-slate-500'
  if (days <= 7) return 'text-red-300'
  if (days <= 30) return 'text-amber-300'
  return 'text-sky-300'
}

export default function CountdownCard() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [name, setName] = useState('')
  const [date, setDate] = useState('')

  // 首次进入预置一条"四级考试（日期待定）"，提醒用户自己改日期
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) setGoals(JSON.parse(raw) as Goal[])
      else setGoals([{ id: 'cet4', name: '四级考试', date: '' }])
    } catch {
      /* 损坏则重置 */
    }
  }, [])

  function persist(next: Goal[]) {
    setGoals(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* 只读环境忽略 */
    }
  }

  function add() {
    if (!name.trim()) return
    persist([...goals, { id: `${Date.now()}`, name: name.trim(), date }])
    setName('')
    setDate('')
  }

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarClock className="h-4 w-4 text-sky-300" /> 考试倒计时
        </CardTitle>
        <CardDescription>期末 / 四级 / 截止日，目标自己加（数据存本机）</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {goals.length === 0 && <div className="text-xs text-slate-500">还没有目标，下面加一个。</div>}
        {goals.map((g) => {
          const left = daysLeft(g.date)
          return (
            <div key={g.id} className="group flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2">
              <div className="min-w-0">
                <div className="truncate text-sm text-slate-200">{g.name}</div>
                <div className="text-[11px] text-slate-500">
                  {g.date ? g.date + '（' + describeWeekday(g.date) + '）' : '日期待定（自行填入学校公布的考试日期）'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-lg font-bold tabular-nums ${left === null ? 'text-slate-500 text-sm' : tone(left)}`}>
                  {left === null ? '待定' : left < 0 ? '已过' : `${left} 天`}
                </span>
                <button
                  onClick={() => persist(goals.filter((x) => x.id !== g.id))}
                  className="text-slate-600 opacity-0 transition group-hover:opacity-100 hover:text-red-300"
                  title="删除"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )
        })}
        {/* 新增行 */}
        <div className="flex gap-1.5 pt-1">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="目标，如：高数期中"
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500/60"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-300 outline-none focus:border-sky-500/60"
          />
          <button
            onClick={add}
            disabled={!name.trim()}
            className="rounded-lg bg-sky-600 px-2.5 py-1.5 text-white transition hover:bg-sky-500 disabled:opacity-40"
            title="添加"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </CardContent>
    </Card>
  )
}