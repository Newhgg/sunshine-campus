'use client'

import { useCallback, useEffect, useState } from 'react'
import { CheckCheck, ClipboardList, Loader2, Megaphone, Plus, Send } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { apiUrl } from '@/lib/api'

// 笃行楼·办公收集·表单引擎（任务书 §4 最小可用版）
// 同学视角：动态渲染字段（按 type）→ 填写 → 提交（一人一次，重复覆盖）
// 班委视角：完成率进度条 + 未提交名单 + 一键催办 + 新建表单

// 与后端 FORM_USERS 一致的演示身份（脱敏）
const USERS = ['班长', '同学A', '同学B', '同学C', '同学D', '同学E']
const MANAGERS = ['班长']

interface Field {
  id: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'radio'
  required: boolean
  options?: string[]
}
interface FormItem {
  id: string
  title: string
  description?: string
  deadline?: string
  createdBy: string
  fields: Field[]
  stats: { total: number; submitted: number; rate: number; pendingUsers: string[] }
}

export default function FormHub() {
  const [me, setMe] = useState('同学A')
  const [forms, setForms] = useState<FormItem[]>([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  // 每个表单的填写草稿 + 已提交标记（从后端判断）
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>({})
  const [submittedMap, setSubmittedMap] = useState<Record<string, boolean>>({})
  const [remindMsg, setRemindMsg] = useState<Record<string, string>>({})
  // 新建表单弹层
  const [showCreate, setShowCreate] = useState(false)
  const [newForm, setNewForm] = useState({ title: '', description: '', deadline: '' })
  const [newFields, setNewFields] = useState<Array<{ label: string; type: Field['type']; required: boolean }>>([
    { label: '', type: 'text', required: true },
  ])

  const isManager = MANAGERS.includes(me)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/api/office/forms'))
      const data = (await res.json()) as { forms?: FormItem[] }
      setForms(data.forms ?? [])
      setErr(null)
    } catch {
      setErr('网络波动，请刷新重试；持续出现联系管理员')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // 已提交标记：后端列表不含"某人是否已交"（stats 只给班委看）→ 提交成功后前端本地记
  function submit(f: FormItem) {
    const data = drafts[f.id] ?? {}
    const missing = f.fields.find((x) => x.required && !String(data[x.id] ?? '').trim())
    if (missing) {
      setErr(`请填写：${missing.label}`)
      return
    }
    setBusy(`sub-${f.id}`)
    ;(async () => {
      try {
        const res = await fetch(apiUrl('/api/office/forms'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'submit', formId: f.id, userId: me, data }),
        })
        const d = (await res.json()) as { error?: string }
        if (!res.ok) throw new Error(d.error ?? `接口错误 ${res.status}`)
        setSubmittedMap((m) => ({ ...m, [f.id]: true }))
        setErr(null)
        await refresh() // 同步班委侧进度
      } catch (e) {
        setErr(e instanceof Error ? e.message : '提交失败')
      }
      setBusy(null)
    })()
  }

  function remind(f: FormItem) {
    setBusy(`rm-${f.id}`)
    ;(async () => {
      try {
        const res = await fetch(apiUrl('/api/office/forms'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'remind', formId: f.id }),
        })
        const d = (await res.json()) as { message?: string }
        setRemindMsg((m) => ({ ...m, [f.id]: d.message ?? '已催办' }))
      } finally {
        setBusy(null)
      }
    })()
  }

  function createForm() {
    if (!newForm.title.trim()) {
      setErr('表单标题必填')
      return
    }
    const fields = newFields
      .filter((f) => f.label.trim())
      .map((f, i) => ({ id: `f${i + 1}`, label: f.label.trim(), type: f.type, required: f.required }))
    if (fields.length === 0) {
      setErr('至少需要一个字段')
      return
    }
    setBusy('create')
    ;(async () => {
      try {
        const res = await fetch(apiUrl('/api/office/forms'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create',
            title: newForm.title,
            description: newForm.description,
            deadline: newForm.deadline,
            fields,
            createdBy: me,
          }),
        })
        const d = (await res.json()) as { error?: string }
        if (!res.ok) throw new Error(d.error ?? '创建失败')
        setShowCreate(false)
        setNewForm({ title: '', description: '', deadline: '' })
        setNewFields([{ label: '', type: 'text', required: true }])
        await refresh()
      } catch (e) {
        setErr(e instanceof Error ? e.message : '创建失败')
      }
      setBusy(null)
    })()
  }

  // 字段渲染：按 type 出对应控件
  function renderField(f: FormItem, field: Field, value: string, onChange: (v: string) => void) {
    const cls =
      'w-full rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-500/60'
    switch (field.type) {
      case 'textarea':
        return <textarea rows={2} className={cls} placeholder={field.required ? '必填' : '选填'} value={value} onChange={(e) => onChange(e.target.value)} />
      case 'number':
        return <input type="number" className={cls} value={value} onChange={(e) => onChange(e.target.value)} />
      case 'date':
        return <input type="date" className={cls} value={value} onChange={(e) => onChange(e.target.value)} />
      case 'select':
        return (
          <select className={cls} value={value} onChange={(e) => onChange(e.target.value)}>
            <option value="">请选择</option>
            {(field.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        )
      case 'radio':
        return (
          <div className="flex flex-wrap gap-2">
            {(field.options ?? []).map((o) => (
              <label
                key={o}
                className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] transition ${
                  value === o ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200' : 'border-white/10 text-slate-300'
                }`}
              >
                <input type="radio" className="sr-only" name={`${f.id}-${field.id}`} checked={value === o} onChange={() => onChange(o)} />
                {o}
              </label>
            ))}
          </div>
        )
      default:
        return <input className={cls} placeholder={field.required ? '必填' : '选填'} value={value} onChange={(e) => onChange(e.target.value)} />
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-white/10 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="h-4 w-4 text-emerald-300" /> 办公收集 · 表单引擎
          </CardTitle>
          <Badge variant="outline" className="text-[10px]">
            动态表单 · 进度看板 · 一键催办
          </Badge>
        </div>
        <CardDescription>班委建表，同学填表，进度实时看（预置模板：报名/投票）</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 p-4">
        {/* 身份切换 */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-500">当前身份：</span>
          {USERS.map((u) => (
            <button
              key={u}
              onClick={() => setMe(u)}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                me === u ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200' : 'border-white/10 bg-slate-800/60 text-slate-300'
              }`}
            >
              {u}
            </button>
          ))}
        </div>

        {err && <p className="text-xs text-amber-300">⚠️ {err}</p>}
        {loading && forms.length === 0 && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> 加载中…
          </div>
        )}

        {/* 班委：新建表单 */}
        {isManager &&
          (showCreate ? (
            <div className="space-y-2 rounded-lg border border-white/10 bg-black/20 p-3">
              <input
                value={newForm.title}
                onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
                placeholder="表单标题（如：教材征订确认）"
                className="w-full rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600"
              />
              <input
                value={newForm.description}
                onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
                placeholder="说明（可选）"
                className="w-full rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600"
              />
              <input
                type="datetime-local"
                value={newForm.deadline}
                onChange={(e) => setNewForm({ ...newForm, deadline: e.target.value })}
                className="rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-300 outline-none"
              />
              <div className="space-y-1.5">
                <span className="text-[11px] text-slate-500">字段配置（可增删）</span>
                {newFields.map((f, i) => (
                  <div key={i} className="flex gap-1.5">
                    <input
                      value={f.label}
                      onChange={(e) => setNewFields((fs) => fs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                      placeholder="字段名（如：班级/联系方式）"
                      className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600"
                    />
                    <select
                      value={f.type}
                      onChange={(e) => setNewFields((fs) => fs.map((x, j) => (j === i ? { ...x, type: e.target.value as Field['type'] } : x)))}
                      className="rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-300 outline-none"
                    >
                      <option value="text">文本</option>
                      <option value="textarea">多行</option>
                      <option value="radio">单选</option>
                      <option value="select">下拉</option>
                      <option value="number">数字</option>
                      <option value="date">日期</option>
                    </select>
                    <label className="flex items-center gap-1 text-[11px] text-slate-400">
                      <input type="checkbox" checked={f.required} onChange={(e) => setNewFields((fs) => fs.map((x, j) => (j === i ? { ...x, required: e.target.checked } : x)))} />
                      必填
                    </label>
                    <button
                      onClick={() => setNewFields((fs) => fs.filter((_, j) => j !== i))}
                      className="rounded-lg border border-white/10 px-2 text-xs text-slate-500 hover:border-red-500/40 hover:text-red-300"
                    >
                      删
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => setNewFields((fs) => [...fs, { label: '', type: 'text', required: false }])}
                  className="rounded-lg border border-dashed border-white/15 px-3 py-1 text-xs text-slate-400 hover:border-emerald-500/40 hover:text-emerald-300"
                >
                  + 添加字段
                </button>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={createForm}
                  disabled={busy === 'create'}
                  className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                >
                  {busy === 'create' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />} 创建表单
                </button>
                <button onClick={() => setShowCreate(false)} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-400">
                  取消
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 rounded-lg border border-dashed border-white/15 px-3 py-1.5 text-xs text-slate-400 hover:border-emerald-500/40 hover:text-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" /> 新建收集表
            </button>
          ))}

        {/* 表单列表 */}
        <div className="space-y-3">
          {forms.map((f) => {
            const mySubmitted = submittedMap[f.id]
            const draft = drafts[f.id] ?? {}
            const setDraft = (fieldId: string, v: string) => setDrafts((d) => ({ ...d, [f.id]: { ...(d[f.id] ?? {}), [fieldId]: v } }))
            return (
              <div key={f.id} className="rounded-xl border border-white/10 bg-slate-900/50 p-3.5">
                {/* 头部 */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-slate-100">{f.title}</span>
                  {f.deadline && <span className="text-[10px] text-slate-500">⏰ 截止 {f.deadline.slice(5, 16).replace('T', ' ')}</span>}
                  <Badge variant="outline" className="ml-auto text-[10px]">
                    {f.createdBy} 发起
                  </Badge>
                </div>
                {f.description && <p className="mt-1 text-xs text-slate-400">{f.description}</p>}

                {/* 同学视角：填表 */}
                {!isManager ? (
                  mySubmitted ? (
                    <p className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-300">
                      <CheckCheck className="h-3.5 w-3.5" /> 你已提交（重复提交会覆盖）
                    </p>
                  ) : (
                    <div className="mt-2.5 space-y-2">
                      {f.fields.map((field) => (
                        <div key={field.id}>
                          <label className="mb-1 block text-[11px] text-slate-400">
                            {field.label}
                            {field.required && <span className="text-red-400"> *</span>}
                          </label>
                          {renderField(f, field, draft[field.id] ?? '', (v) => setDraft(field.id, v))}
                        </div>
                      ))}
                      <button
                        onClick={() => submit(f)}
                        disabled={busy === `sub-${f.id}`}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-40"
                      >
                        {busy === `sub-${f.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                        提交
                      </button>
                    </div>
                  )
                ) : (
                  /* 班委视角：进度看板 */
                  <div className="mt-2.5 space-y-1.5 rounded-lg border border-white/10 bg-black/25 p-2.5">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="text-slate-400">完成率 {f.stats.submitted}/{f.stats.total}（{f.stats.rate}%）</span>
                      <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-800">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${f.stats.rate}%` }} />
                      </div>
                    </div>
                    {f.stats.pendingUsers.length > 0 && (
                      <p className="text-[11px] text-slate-500">
                        未提交：{f.stats.pendingUsers.join('、')}
                        <button
                          onClick={() => remind(f)}
                          disabled={busy === `rm-${f.id}`}
                          className="ml-2 rounded border border-amber-500/40 px-1.5 py-0.5 text-[10px] text-amber-300 hover:bg-amber-500/10 disabled:opacity-40"
                        >
                          <Megaphone className="mr-0.5 inline h-3 w-3" />
                          一键催办
                        </button>
                      </p>
                    )}
                    {remindMsg[f.id] && <p className="text-[11px] text-emerald-300/80">✅ {remindMsg[f.id]}</p>}
                  </div>
                )}
              </div>
            )
          })}
          {forms.length === 0 && !loading && <p className="py-6 text-center text-xs text-slate-500">暂无表单{err ? '（网络波动请重试）' : ''}</p>}
        </div>
      </CardContent>
    </Card>
  )
}
