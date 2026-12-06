'use client'

import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 用电安全监测（对应 campus-config「用电安全监测」功能 + AI 异常检测）
// 答辩口径：模拟实时功率流（前端 setInterval）+ 真实运行的异常检测算法
//          三类规则——①超载阈值 ②瞬时突变(delta) ③持续高负荷(连续N次)——规则/AI 双层，可解释
// 后端可平滑接真实传感器：把 genW 换成 WebSocket 推送即可，检测逻辑不变
const THRESHOLD = 1500 // 超载阈值 W
const SPIKE_DELTA = 500 // 瞬时异常：相邻采样差 > 500W
const SUSTAINED_HIGH = 1200 // 持续高负荷阈值
const SUSTAINED_N = 3 // 连续 N 次才算持续

interface Anomaly {
  type: string
  w: number
  t: string
}

function nowStr(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}

/** 生成模拟功率：基线 + 日周期正弦 + 噪声 + 偶发尖峰（8% 概率大电器启动） */
function genW(tick: number): number {
  const base = 400 + Math.sin(tick * 0.3) * 120
  const noise = (Math.random() - 0.5) * 120
  const spike = Math.random() < 0.08 ? 600 + Math.random() * 900 : 0
  return Math.round(Math.max(50, Math.min(2600, base + noise + spike)))
}

export default function PowerMonitor() {
  const [running, setRunning] = useState(true)
  const [cur, setCur] = useState(420)
  const [history, setHistory] = useState<number[]>([])
  const [anomalies, setAnomalies] = useState<Anomaly[]>([])
  const tickRef = useRef(0)
  const prevRef = useRef(420)
  const histRef = useRef<number[]>([])

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      tickRef.current += 1
      const prev = prevRef.current
      const w = genW(tickRef.current)
      prevRef.current = w
      setCur(w)
      histRef.current = [...histRef.current, w].slice(-SUSTAINED_N)
      setHistory([...histRef.current])
      // 异常检测：三类规则真实运行在模拟流上
      const anoms: Anomaly[] = []
      if (w > THRESHOLD) anoms.push({ type: '超载警告', w, t: nowStr() })
      if (Math.abs(w - prev) > SPIKE_DELTA) anoms.push({ type: '瞬时突变', w, t: nowStr() })
      if (histRef.current.length === SUSTAINED_N && histRef.current.every((x) => x > SUSTAINED_HIGH))
        anoms.push({ type: '持续高负荷', w, t: nowStr() })
      if (anoms.length) setAnomalies((a) => [...anoms, ...a].slice(0, 5))
    }, 1500)
    return () => clearInterval(id)
  }, [running])

  const pct = Math.min(100, Math.round((cur / THRESHOLD) * 100))
  const over = cur > THRESHOLD
  const status = over ? '超载' : cur > SUSTAINED_HIGH ? '偏高' : '正常'
  const tone = over ? 'text-red-300' : cur > SUSTAINED_HIGH ? 'text-amber-300' : 'text-emerald-300'

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="h-4 w-4 text-yellow-300" /> 用电安全监测
          </CardTitle>
          <button
            onClick={() => setRunning((r) => !r)}
            className={`rounded-md border px-2 py-0.5 text-[10px] transition ${
              running ? 'border-emerald-500/40 text-emerald-300' : 'border-white/15 text-slate-400'
            }`}
          >
            {running ? '● 监测中' : '已暂停'}
          </button>
        </div>
        <CardDescription>模拟功率流 + 规则/AI 异常检测（超载·突变·持续高负荷）</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* 当前功率 + 状态 */}
        <div className="flex items-end justify-between">
          <div>
            <div className="text-[10px] text-slate-500">当前功率</div>
            <div className={`text-3xl font-bold tabular-nums ${tone}`}>
              {cur}
              <span className="ml-1 text-sm font-normal text-slate-500">W</span>
            </div>
          </div>
          <Badge variant="outline" className={over ? 'border-red-500/50 text-red-300' : 'border-white/15'}>
            {status}
          </Badge>
        </div>
        {/* 阈值进度条 */}
        <div>
          <div className="mb-1 flex justify-between text-[10px] text-slate-500">
            <span>0</span>
            <span>阈值 {THRESHOLD}W</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${over ? 'bg-red-500' : 'bg-gradient-to-r from-emerald-400 to-yellow-400'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        {/* 功率历史 mini 条形 */}
        <div className="flex h-10 items-end gap-0.5">
          {history.length === 0 && <span className="text-[10px] text-slate-600">采集中…</span>}
          {history.map((w, i) => (
            <div
              key={i}
              className={`flex-1 rounded-t-sm ${w > THRESHOLD ? 'bg-red-500/70' : w > SUSTAINED_HIGH ? 'bg-amber-500/60' : 'bg-emerald-500/50'}`}
              style={{ height: `${Math.min(100, (w / 2600) * 100)}%` }}
              title={`${w}W`}
            />
          ))}
        </div>
        {/* 异常日志 */}
        <div className="rounded-lg border border-white/10 bg-slate-950/60 p-2.5">
          <div className="mb-1 flex items-center gap-1 text-[10px] text-slate-500">
            <AlertTriangle className="h-3 w-3" /> 异常检测日志
          </div>
          {anomalies.length === 0 ? (
            <div className="text-[11px] text-slate-600">尚无异常，用电平稳。</div>
          ) : (
            <div className="space-y-1">
              {anomalies.map((a, i) => (
                <div key={i} className="flex items-center justify-between text-[11px]">
                  <span className="text-amber-200">{a.type}</span>
                  <span className="text-slate-400">
                    {a.w}W · {a.t}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
