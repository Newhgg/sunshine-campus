'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowDownWideNarrow, Bot, CheckCircle2, ListPlus, Loader2, Trash2, Wrench } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { apiUrl } from '@/lib/api'
import Markdown from '@/components/Markdown'

// 可编辑任务行（班委场景演示数据，无真实个人信息）
interface TaskRow {
  title: string
  deadline: string // yyyy-mm-dd，空串=无截止
  priority: '高' | '中' | '低'
}

// 排序结果条目（与后端 executeSortTasks 输出字段一致）
interface SortedTask {
  rank: number
  title: string
  urgency: string
  priority: string
  estimateHours?: number
}

// Agent 推理轨迹步骤
interface Step {
  kind: 'status' | 'tool' | 'toolResult'
  text: string
  detail?: string
}

// 预填演示任务：覆盖"已临近/一周后/无截止"三种紧迫度，展示排序效果
const DEMO_TASKS: TaskRow[] = [
  { title: '收集运动会报名表并汇总', deadline: isoDay(1), priority: '高' },
  { title: '奖学金申请材料初审', deadline: isoDay(3), priority: '高' },
  { title: '宿舍安全自查表汇总上报', deadline: isoDay(5), priority: '中' },
  { title: '主题班会策划案撰写', deadline: isoDay(6), priority: '中' },
  { title: '班费账目月度对账', deadline: '', priority: '低' },
]

/** 生成 n 天后的 yyyy-mm-dd（本地时区，演示数据用） */
function isoDay(n: number): string {
  const d = new Date(Date.now() + n * 86400000)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 从工具结果文本解析排序 JSON（客户端内联实现：不能 import 带 fs 依赖的 lib/agent/task-agent） */
function parseSorted(text: string): SortedTask[] | null {
  const s = text.indexOf('[')
  const e = text.lastIndexOf(']')
  if (s < 0 || e <= s) return null
  try {
    return JSON.parse(text.slice(s, e + 1)) as SortedTask[]
  } catch {
    return null
  }
}

const URGENCY_COLOR: Record<string, string> = {
  已逾期: 'border-red-500/40 text-red-300',
  '24小时内截止': 'border-amber-500/40 text-amber-300',
  '3天内截止': 'border-yellow-500/40 text-yellow-300',
  一周后截止: 'border-sky-500/40 text-sky-300',
  无截止时间: 'border-slate-500/40 text-slate-400',
}

export default function TaskSorter() {
  const [tasks, setTasks] = useState<TaskRow[]>(DEMO_TASKS)
  const [steps, setSteps] = useState<Step[]>([])
  const [sorted, setSorted] = useState<SortedTask[] | null>(null)
  const [summary, setSummary] = useState('')
  const [engine, setEngine] = useState<string | null>(null)
  const [toolCount, setToolCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const traceRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    traceRef.current?.scrollTo({ top: traceRef.current.scrollTop + traceRef.current.scrollHeight })
  }, [steps])

  // 修改某一行
  function patch(i: number, p: Partial<TaskRow>) {
    setTasks((ts) => ts.map((t, j) => (j === i ? { ...t, ...p } : t)))
  }

  // 提交排序：POST SSE → 逐事件消费（协议与学习规划 Agent 完全一致）
  async function run() {
    if (loading) return
    const valid = tasks.filter((t) => t.title.trim())
    if (valid.length === 0) {
      setErr('至少填写一个任务')
      return
    }
    setLoading(true)
    setErr(null)
    setSteps([])
    setSorted(null)
    setSummary('')
    setEngine(null)
    setToolCount(0)
    let text = ''
    try {
      const res = await fetch(apiUrl('/api/office/agent'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks: valid }),
      })
      if (!res.ok || !res.body) throw new Error(`接口错误（${res.status}）`)
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      let buf = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const frames = buf.split('\n\n')
        buf = frames.pop() ?? ''
        for (const f of frames) {
          const line = f.replace(/^data:\s*/, '').trim()
          if (!line) continue
          let e: Record<string, unknown>
          try {
            e = JSON.parse(line)
          } catch {
            continue
          }
          apply(e)
        }
      }
      if (!text.trim() && !sorted) throw new Error('Agent 未返回排序结果')
    } catch {
      setErr('网络波动，请刷新重试；持续出现联系管理员')
    }
    setLoading(false)

    // 按事件类型更新 UI
    function apply(e: Record<string, unknown>) {
      if (e.type === 'status') setSteps((s) => [...s, { kind: 'status', text: e.text as string }])
      else if (e.type === 'tool')
        setSteps((s) => [...s, { kind: 'tool', text: `调用 ${e.name as string}`, detail: JSON.stringify(e.args ?? {}) }])
      else if (e.type === 'toolResult') {
        const r = e.result as string
        setSteps((s) => [...s, { kind: 'toolResult', text: `返回 ${e.name as string}`, detail: r.slice(0, 120) }])
        const parsed = parseSorted(r) // 排序结果直接渲染表格（不依赖 LLM 文字）
        if (parsed) setSorted(parsed)
      } else if (e.type === 'delta') {
        text += (e.text as string) ?? ''
        setSummary(text)
      } else if (e.type === 'done') {
        setEngine(e.engine as string)
        setToolCount(((e.rounds as unknown[]) ?? []).length)
      } else if (e.type === 'error') setErr(e.message as string)
    }
  }

  const PRI_COLOR: Record<string, string> = { 高: 'text-red-300', 中: 'text-amber-300', 低: 'text-slate-400' }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-white/10 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ListPlus className="h-4 w-4 text-emerald-300" /> AI 任务优先级排序
          </CardTitle>
          {engine ? (
            <Badge variant="outline" className="text-[10px]">
              {engine === 'ollama' ? '🤖 本地模型' : '⚡ 离线规则'}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px]">
              Function Calling · sort_tasks
            </Badge>
          )}
        </div>
        <CardDescription>截止紧迫度 × 优先级双键排序，Agent 给出执行建议</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 p-4">
        {/* 任务编辑表 */}
        <div className="space-y-1.5">
          {tasks.map((t, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <input
                value={t.title}
                onChange={(e) => patch(i, { title: e.target.value })}
                placeholder="任务名"
                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-500/60"
              />
              <input
                type="date"
                value={t.deadline}
                onChange={(e) => patch(i, { deadline: e.target.value })}
                className="w-32 rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-300 outline-none focus:border-emerald-500/60"
              />
              <select
                value={t.priority}
                onChange={(e) => patch(i, { priority: e.target.value as TaskRow['priority'] })}
                className="w-16 rounded-lg border border-white/10 bg-slate-950/60 px-1.5 py-1.5 text-xs text-slate-300 outline-none focus:border-emerald-500/60"
              >
                <option>高</option>
                <option>中</option>
                <option>低</option>
              </select>
              <button
                onClick={() => setTasks((ts) => ts.filter((_, j) => j !== i))}
                className="rounded-lg border border-white/10 p-1.5 text-slate-500 transition hover:border-red-500/40 hover:text-red-300"
                aria-label="删除任务"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <button
            onClick={() => setTasks((ts) => [...ts, { title: '', deadline: '', priority: '中' }])}
            className="rounded-lg border border-dashed border-white/15 px-3 py-1.5 text-xs text-slate-400 transition hover:border-emerald-500/40 hover:text-emerald-300"
          >
            + 添加任务
          </button>
        </div>

        {/* 执行按钮 */}
        <button
          onClick={run}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowDownWideNarrow className="h-4 w-4" />}
          {loading ? 'Agent 排序中…' : 'AI 排序'}
        </button>

        {err && <p className="text-xs text-amber-300">⚠️ {err}</p>}

        {/* 推理轨迹 */}
        {steps.length > 0 && (
          <div className="rounded-lg border border-[#e8e1d6] bg-[#faf6ee] p-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#a08a63]">
              <Wrench className="h-3 w-3" /> 推理轨迹
            </div>
            <div ref={traceRef} className="max-h-24 space-y-1 overflow-y-auto">
              {steps.map((s, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[11px] leading-snug">
                  <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                  <span className="text-[#6b5a3e]">
                    {s.text}
                    {s.detail ? <span className="ml-1 text-[#a49a80]">{s.detail}</span> : null}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 排序结果表 */}
        {sorted && (
          <div className="overflow-hidden rounded-lg border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/5 text-slate-400">
                <tr>
                  <th className="px-2.5 py-2 font-medium">#</th>
                  <th className="px-2.5 py-2 font-medium">任务</th>
                  <th className="px-2.5 py-2 font-medium">紧迫度</th>
                  <th className="px-2.5 py-2 font-medium">优先级</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((s) => (
                  <tr key={s.rank} className="border-t border-white/5">
                    <td className="px-2.5 py-2 font-mono text-slate-500">{s.rank}</td>
                    <td className="px-2.5 py-2 text-slate-100">{s.title}</td>
                    <td className="px-2.5 py-2">
                      <Badge variant="outline" className={`text-[10px] ${URGENCY_COLOR[s.urgency] ?? ''}`}>
                        {s.urgency}
                      </Badge>
                    </td>
                    <td className={`px-2.5 py-2 ${PRI_COLOR[s.priority] ?? ''}`}>{s.priority}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Agent 执行建议（LLM 流式文字） */}
        {summary && (
          <div className="rounded-lg border border-[#e8e1d6] bg-white px-3.5 py-3 text-xs leading-relaxed shadow-sm">
            <div className="mb-1.5 flex items-center gap-1 text-[10px] text-[#a08a63]">
              <Bot className="h-3 w-3" /> Agent 建议{toolCount > 0 ? ` · ${toolCount} 次工具调用` : ''}
            </div>
            <Markdown text={summary} />
          </div>
        )}
      </CardContent>
    </Card>
  )
}