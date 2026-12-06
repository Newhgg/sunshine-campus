'use client'

import { useEffect, useMemo, useState } from 'react'
import { Brain, Check, RotateCcw, Plus, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 错题本·智能复习（博学楼新增）：录入错题 → 艾宾浩斯遗忘曲线自动排期复习
// 答辩口径：遗忘曲线 = 真实学习科学算法（间隔重复），非编造 AI；可解释、纯前端，可接 LLM 生成解析
// 「会了」进阶下一间隔，「还不会」重置回第 0 阶段；数据存 localStorage learning_mistakes_v1
interface Mistake {
  id: string
  subject: string
  q: string
  my: string
  correct: string
  added: string
  stage: number
  due: string
  mastered: boolean
}

interface MForm {
  subject: string
  q: string
  my: string
  correct: string
}

const KEY = 'learning_mistakes_v1'
const INTERVALS = [1, 2, 4, 7, 15, 30]
const SUBJECTS = ['高等数学', 'C 语言', '英语四级', '线性代数', '计算机基础', '其他']

function fmt(d: Date): string {
  const Y = d.getFullYear()
  const M = String(d.getMonth() + 1).padStart(2, '0')
  const D = String(d.getDate()).padStart(2, '0')
  return Y + '-' + M + '-' + D
}
function todayStr(): string {
  return fmt(new Date())
}
function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return fmt(new Date(y, m - 1, d + n))
}
function dayDiff(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return Math.round((Date.now() - new Date(y, m - 1, d).getTime()) / 86400000)
}

function clone(m: Mistake): Mistake {
  return JSON.parse(JSON.stringify(m))
}
function setStage(m: Mistake, stage: number, due: string, mastered = false): Mistake {
  const r = clone(m)
  r.stage = stage
  r.due = due
  r.mastered = mastered
  return r
}

function reschedule(m: Mistake, got: boolean): Mistake {
  if (m.mastered) return m
  if (got === false) return setStage(m, 0, addDays(todayStr(), INTERVALS[0]))
  const next = m.stage + 1
  if (next >= INTERVALS.length) return setStage(m, m.stage, m.due, true)
  return setStage(m, next, addDays(todayStr(), INTERVALS[next]))
}

function topSubject(list: Mistake[]): string {
  const c: Record<string, number> = {}
  for (const m of list) if (m.mastered === false) c[m.subject] = (c[m.subject] || 0) + 1
  const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]
  return top ? top[0] + ' · ' + top[1] : ''
}

export default function MistakeBook() {
  const [list, setList] = useState<Mistake[]>([])
  const [form, setForm] = useState<MForm>({ subject: SUBJECTS[0], q: '', my: '', correct: '' })

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) setList(JSON.parse(raw) as Mistake[])
    } catch {
      /* 损坏重置 */
    }
  }, [])

  function persist(next: Mistake[]) {
    setList(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* 只读环境忽略 */
    }
  }
  function add() {
    if (form.q.trim() === '') return
    const today = todayStr()
    persist([
      { id: String(Date.now()), subject: form.subject, q: form.q.trim(), my: form.my.trim(), correct: form.correct.trim(), added: today, stage: 0, due: addDays(today, INTERVALS[0]), mastered: false },
      ...list,
    ])
    setForm({ subject: SUBJECTS[0], q: '', my: '', correct: '' })
  }
  function review(id: string, got: boolean) {
    persist(list.map((m) => (m.id === id ? reschedule(m, got) : m)))
  }
  function del(id: string) {
    persist(list.filter((m) => m.id === id))
  }

  const due = list.filter((m) => m.mastered === false && dayDiff(m.due) >= 0)
  const mastered = list.filter((m) => m.mastered)
  const weak = useMemo(() => topSubject(list), [list])
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Brain className="h-4 w-4 text-fuchsia-300" /> 错题本·智能复习
        </CardTitle>
        <CardDescription>录入错题，艾宾浩斯遗忘曲线自动排期 · 今日待复习 {due.length} 题</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Stats total={list.length} due={due.length} mastered={mastered.length} weak={weak} />
        {due.length > 0 && <ReviewQueue items={due} onReview={review} onDel={del} />}
        {list.length > 0 && <AllMistakes items={list} onReview={review} onDel={del} />}
        <AddForm form={form} setForm={setForm} onAdd={add} />
      </CardContent>
    </Card>
  )
}

function Stats({ total, due, mastered, weak }: { total: number; due: number; mastered: number; weak: string }) {
  const cells = [
    { k: '总错题', v: String(total), c: 'text-slate-200' },
    { k: '今日待复习', v: String(due), c: 'text-fuchsia-300' },
    { k: '已掌握', v: String(mastered), c: 'text-emerald-300' },
    { k: '薄弱科目', v: weak || '—', c: 'text-amber-300', small: true },
  ]
  return (
    <div className="grid grid-cols-4 gap-2 text-center">
      {cells.map((s) => (
        <div key={s.k} className="rounded-lg border border-white/10 bg-slate-950/60 px-1 py-2">
          <div className="text-[10px] text-slate-500">{s.k}</div>
          <div className={'font-bold tabular-nums ' + (s.small ? 'truncate text-[11px]' : 'text-lg') + ' ' + s.c}>{s.v}</div>
        </div>
      ))}
    </div>
  )
}

function ReviewQueue({ items, onReview, onDel }: { items: Mistake[]; onReview: (id: string, got: boolean) => void; onDel: (id: string) => void }) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-medium text-fuchsia-300">🎯 今日待复习</div>
      {items.map((m) => (
        <div key={m.id} className="rounded-lg border border-fuchsia-500/30 bg-fuchsia-500/5 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Badge variant="outline" className="mr-1.5 border-fuchsia-400/40 text-fuchsia-200">{m.subject}</Badge>
              <span className="text-sm text-slate-100">{m.q}</span>
            </div>
            <button onClick={() => onDel(m.id)} className="shrink-0 text-slate-600 hover:text-red-300" title="删除">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          {m.my && <p className="mt-1 text-[11px] text-rose-300/80">错因：{m.my}</p>}
          {m.correct && <p className="text-[11px] text-emerald-300/80">正解：{m.correct}</p>}
          <div className="mt-2 flex gap-2">
            <button onClick={() => onReview(m.id, true)} className="flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1 text-xs text-white transition hover:bg-emerald-500">
              <Check className="h-3.5 w-3.5" /> 会了（进阶）
            </button>
            <button onClick={() => onReview(m.id, false)} className="flex items-center gap-1 rounded-md border border-white/10 bg-slate-800/60 px-3 py-1 text-xs text-slate-300 transition hover:text-white">
              <RotateCcw className="h-3.5 w-3.5" /> 还不会（重排）
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

function AllMistakes({ items, onReview, onDel }: { items: Mistake[]; onReview: (id: string, got: boolean) => void; onDel: (id: string) => void }) {
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium text-slate-500">全部错题（{items.length}）</div>
      {items.map((m) => (
        <MistakeRow key={m.id} m={m} onReview={onReview} onDel={onDel} />
      ))}
    </div>
  )
}

function MistakeRow({ m, onReview, onDel }: { m: Mistake; onReview: (id: string, got: boolean) => void; onDel: (id: string) => void }) {
  const d = dayDiff(m.due)
  const state = m.mastered ? '已掌握' : d >= 0 ? '待复习' : String(-d) + '天后'
  const tone = m.mastered ? 'text-emerald-300' : d >= 0 ? 'text-fuchsia-300' : 'text-slate-500'
  return (
    <div className="group flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-950/60 px-3 py-1.5">
      <div className="min-w-0">
        <Badge variant="outline" className="mr-1.5 text-[10px]">{m.subject}</Badge>
        <span className="truncate text-xs text-slate-200">{m.q}</span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className={'text-[11px] tabular-nums ' + tone}>{state}</span>
        {m.mastered === false && (
          <button onClick={() => onReview(m.id, true)} className="hidden text-emerald-400 group-hover:inline" title="标记掌握">
            <Check className="h-3.5 w-3.5" />
          </button>
        )}
        <button onClick={() => onDel(m.id)} className="text-slate-600 opacity-0 transition group-hover:opacity-100 hover:text-red-300" title="删除">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

function AddForm({ form, setForm, onAdd }: { form: MForm; setForm: React.Dispatch<React.SetStateAction<MForm>>; onAdd: () => void }) {
  return (
    <div className="space-y-1.5 rounded-lg border border-dashed border-white/15 p-3">
      <div className="flex gap-1.5">
        <input
          list="subj-list"
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
          placeholder="科目"
          className="w-28 shrink-0 rounded-md border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-fuchsia-500/60"
        />
        <input
          value={form.q}
          onChange={(e) => setForm({ ...form, q: e.target.value })}
          placeholder="题目 / 错点（必填）"
          className="min-w-0 flex-1 rounded-md border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-fuchsia-500/60"
        />
      </div>
      <input
        value={form.my}
        onChange={(e) => setForm({ ...form, my: e.target.value })}
        placeholder="我的答案 / 错因（选填）"
        className="w-full rounded-md border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-fuchsia-500/60"
      />
      <input
        value={form.correct}
        onChange={(e) => setForm({ ...form, correct: e.target.value })}
        placeholder="正确答案 / 解析（选填）"
        className="w-full rounded-md border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-fuchsia-500/60"
      />
      <datalist id="subj-list">
        {SUBJECTS.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <button
        onClick={onAdd}
        disabled={form.q.trim() === ''}
        className="flex w-full items-center justify-center gap-1 rounded-md bg-fuchsia-600 py-1.5 text-xs text-white transition hover:bg-fuchsia-500 disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" /> 录入错题（明日复习）
      </button>
    </div>
  )
}
