'use client'

import { useEffect, useState } from 'react'
import { Calculator, Plus, Trash2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 绩点计算器：课程 × 学分 × 成绩 → 加权平均分 + 估算绩点
// 算法口径（答辩/使用说明）：加权平均分是数学事实；绩点用"常见四档 4.0 制"估算，
// 各校教务算法不同（有的 3.7 制/5 分制/分段更细），界面已注明"以校教务为准"——不编造校规
// 数据存 localStorage learning_gpa_v1
interface Row {
  id: string
  name: string
  credit: string // 学分（字符串输入，算时 parseFloat）
  score: string // 百分制 0-100 或 五级制
}

const KEY = 'learning_gpa_v1'
const GRADES = ['优', '良', '中', '及格', '不及格'] as const
type Grade = (typeof GRADES)[number]

/** 五级制 → 绩点（常见映射） */
const GRADE_PT: Record<Grade, number> = { 优: 4.0, 良: 3.0, 中: 2.0, 及格: 1.0, 不及格: 0 }

/** 常见四档 4.0 制：90+ = 4.0 / 80+ = 3.0 / 70+ = 2.0 / 60+ = 1.0 / 其余 0 */
function scoreToPoint(score: string): number | null {
  if (GRADES.includes(score as Grade)) return GRADE_PT[score as Grade]
  const n = Number(score)
  if (!Number.isFinite(n) || n < 0 || n > 100) return null
  if (n >= 90) return 4.0
  if (n >= 80) return 3.0
  if (n >= 70) return 2.0
  if (n >= 60) return 1.0
  return 0
}

export default function GpaCalc() {
  const [rows, setRows] = useState<Row[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      setRows(raw ? (JSON.parse(raw) as Row[]) : [])
    } catch {
      /* 损坏重置 */
    }
  }, [])

  function persist(next: Row[]) {
    setRows(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* 只读环境忽略 */
    }
  }

  function patch(id: string, p: Partial<Row>) {
    persist(rows.map((r) => (r.id === id ? { ...r, ...p } : r)))
  }

  function add() {
    persist([...rows, { id: `${Date.now()}`, name: '', credit: '', score: '' }])
  }

  // 加权计算：只算"学分与成绩都有效"的行
  const valid = rows
    .map((r) => ({ ...r, credit: Number(r.credit), point: scoreToPoint(r.score) }))
    .filter((r) => r.name.trim() && r.credit > 0 && r.point !== null)
  const sumCredit = valid.reduce((s, r) => s + r.credit, 0)
  const avg = sumCredit > 0 ? valid.reduce((s, r) => s + r.credit * (r.point as number), 0) / sumCredit : null
  // 加权平均分（百分制行才参与平均分；五级制行没有百分数，跳过）
  const pctRows = valid.filter((r) => !GRADES.includes(r.score as Grade))
  const pctCredit = pctRows.reduce((s, r) => s + r.credit, 0)
  const avgScore = pctCredit > 0 ? pctRows.reduce((s, r) => s + r.credit * Number(r.score), 0) / pctCredit : null

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Calculator className="h-4 w-4 text-amber-300" /> 绩点计算器
        </CardTitle>
        <CardDescription>学分 × 成绩 → 加权平均分 + 估算绩点（常见 4.0 制，以校教务为准）</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {/* 表头 */}
        {rows.length > 0 && (
          <div className="grid grid-cols-[1fr_3.2rem_4.6rem_1.4rem] gap-1 px-0.5 text-[10px] text-slate-500">
            <span>课程</span>
            <span>学分</span>
            <span>成绩</span>
            <span />
          </div>
        )}
        {rows.map((r) => (
          <div key={r.id} className="group grid grid-cols-[1fr_3.2rem_4.6rem_1.4rem] items-center gap-1">
            <input
              value={r.name}
              onChange={(e) => patch(r.id, { name: e.target.value })}
              placeholder="如：高等数学"
              className="min-w-0 rounded-md border border-white/10 bg-slate-950/60 px-2 py-1 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-500/60"
            />
            <input
              value={r.credit}
              onChange={(e) => patch(r.id, { credit: e.target.value })}
              inputMode="decimal"
              placeholder="4"
              className="rounded-md border border-white/10 bg-slate-950/60 px-1.5 py-1 text-center text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-500/60"
            />
            <input
              value={r.score}
              onChange={(e) => patch(r.id, { score: e.target.value })}
              placeholder="88 或 良"
              list="grade-list"
              className="rounded-md border border-white/10 bg-slate-950/60 px-1.5 py-1 text-center text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-500/60"
            />
            <button
              onClick={() => persist(rows.filter((x) => x.id !== r.id))}
              className="text-slate-600 transition group-hover:opacity-100 hover:text-red-300 sm:opacity-60"
              title="删除"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        <datalist id="grade-list">
          {GRADES.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>

        {/* 加一行 */}
        <button
          onClick={add}
          className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-white/15 py-1.5 text-xs text-slate-400 transition hover:border-amber-500/50 hover:text-amber-200"
        >
          <Plus className="h-3.5 w-3.5" /> 加一门课
        </button>

        {/* 结果 */}
        {avg !== null ? (
          <div className="mt-1 grid grid-cols-2 gap-2 rounded-lg border border-white/10 bg-slate-950/60 p-2.5 text-center">
            <div>
              <div className="text-[10px] text-slate-500">加权平均分{avgScore === null ? '（含等级制行，不计分）' : ''}</div>
              <div className="text-xl font-bold tabular-nums text-amber-200">
                {avgScore === null ? '—' : avgScore.toFixed(1)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">估算绩点（4.0 制）</div>
              <div className="text-xl font-bold tabular-nums text-emerald-300">{avg.toFixed(2)}</div>
            </div>
          </div>
        ) : (
          <div className="text-center text-[11px] text-slate-500">填入学分与成绩后自动计算（成绩可填 88 或「优/良/中/及格」）</div>
        )}
      </CardContent>
    </Card>
  )
}
