'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 番茄专注钟：25 分钟专注 / 5 分钟休息，完成一个专注 +1
// 今日计数存 localStorage learning_focus_v1（跨天自动归零）；阶段完成 Web Audio 短提示音
const FOCUS = 25 * 60
const BREAK = 5 * 60
const KEY = 'learning_focus_v1'

type Phase = 'focus' | 'break'

/** 本地时区 yyyy-mm-dd（跨天归零用） */
function todayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 阶段完成提示音：两声短振荡（零资源，不用音频文件） */
function beep() {
  try {
    const ctx = new AudioContext()
    ;[880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = f
      g.gain.value = 0.06
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + i * 0.18)
      o.stop(ctx.currentTime + i * 0.18 + 0.12)
    })
  } catch {
    /* 无声环境忽略 */
  }
}

function mmss(s: number): string {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export default function FocusTimer() {
  const [phase, setPhase] = useState<Phase>('focus')
  const [left, setLeft] = useState(FOCUS)
  const [running, setRunning] = useState(false)
  const [today, setToday] = useState({ date: '', count: 0 })
  const countRef = useRef(today)

  // 读今日计数（跨天归零）
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { date?: string; count?: number }
      const d = todayStr()
      setToday(raw.date === d ? { date: d, count: raw.count ?? 0 } : { date: d, count: 0 })
    } catch {
      /* 损坏重置 */
    }
  }, [])

  // 每秒递减 + 阶段切换（setTimeout 链，避免 interval 闭包问题）
  useEffect(() => {
    if (!running) return
    if (left <= 0) {
      beep()
      if (phase === 'focus') {
        const next = { date: todayStr(), count: countRef.current.count + 1 }
        countRef.current = next
        setToday(next)
        try {
          localStorage.setItem(KEY, JSON.stringify(next))
        } catch {
          /* 只读环境忽略 */
        }
        setPhase('break')
        setLeft(BREAK)
      } else {
        setPhase('focus')
        setLeft(FOCUS)
      }
      return
    }
    const id = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [running, left, phase])

  function reset() {
    setRunning(false)
    setPhase('focus')
    setLeft(FOCUS)
  }

  const total = phase === 'focus' ? FOCUS : BREAK
  const pct = Math.round(((total - left) / total) * 100)

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Timer className="h-4 w-4 text-violet-300" /> 番茄专注钟
        </CardTitle>
        <CardDescription>25 分钟专注 / 5 分钟休息，今日已完成 {today.count} 🍅</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* 阶段 + 大时钟 */}
        <div className="text-center">
          <div className={`text-xs ${phase === 'focus' ? 'text-violet-300' : 'text-emerald-300'}`}>
            {phase === 'focus' ? '专注中' : '休息一下'}
          </div>
          <div className="mt-1 text-4xl font-bold tabular-nums text-slate-100">{mmss(left)}</div>
          {/* 进度条 */}
          <div className="mx-auto mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${phase === 'focus' ? 'bg-violet-400' : 'bg-emerald-400'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        {/* 控制 */}
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setRunning((r) => !r)}
            className="flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-violet-500"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? '暂停' : '开始'}
          </button>
          <button
            onClick={reset}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-800/60 px-3 py-1.5 text-sm text-slate-300 transition hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
            重置
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
