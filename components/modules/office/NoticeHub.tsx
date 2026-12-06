'use client'

import { useCallback, useEffect, useState } from 'react'
import { Bell, CheckCheck, HelpCircle, Loader2, Megaphone, RefreshCw, Send } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { apiUrl } from '@/lib/api'

// 笃行楼·闭环传达（任务书 §三 最小可用版）
// 同学视角：看原文 + AI 三段式解读 → 已看懂/有疑问确认 → 反馈
// 班委/导员视角：确认统计进度 + 未确认名单 + 一键催办 + 发布新通知 + 重新生成解读

// 与后端 DEMO_USERS 一致的演示身份（角色名脱敏，无真实姓名）
const USERS = ['导员', '班长', '同学A', '同学B', '同学C', '同学D', '同学E']
const MANAGERS = ['导员', '班长'] // 管理视角（看统计/发布/催办）

const PRI_CN: Record<string, { label: string; cls: string }> = {
  urgent: { label: '🔴 紧急', cls: 'border-red-500/50 text-red-300' },
  high: { label: '🟠 重要', cls: 'border-amber-500/50 text-amber-300' },
  normal: { label: '普通', cls: 'border-slate-500/40 text-slate-300' },
  low: { label: '低', cls: 'border-slate-600/40 text-slate-400' },
}

interface AiSummary {
  conclusion: string
  keyPoints: string[]
  actionItems: string[]
  deadlineHint?: string
  engine: string
}
interface Notice {
  id: string
  title: string
  content: string
  priority: string
  deadline?: string
  requireAck: boolean
  createdBy: string
  createdAt: string
  aiSummary?: AiSummary
  acks: Array<{ userId: string; ackType: string; question?: string; at: string }>
  feedbacks: Array<{ userId: string; content: string; at: string }>
  stats: { total: number; understood: number; questioned: number; pending: number; pendingUsers: string[] }
}

export default function NoticeHub() {
  const [me, setMe] = useState<string>('同学A')
  const [notices, setNotices] = useState<Notice[]>([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [questionFor, setQuestionFor] = useState<string | null>(null)
  const [questionText, setQuestionText] = useState('')
  const [fbText, setFbText] = useState<Record<string, string>>({})
  const [showPublish, setShowPublish] = useState(false)
  const [draft, setDraft] = useState({ title: '', content: '', priority: 'normal', deadline: '' })

  const isManager = MANAGERS.includes(me)

  // 拉取列表（所有操作后 refetch 保持统计实时）
  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/api/office/hub'))
      const data = (await res.json()) as { notices?: Notice[] }
      setNotices(data.notices ?? [])
      setErr(null)
    } catch {
      setErr('网络波动，请刷新重试；持续出现联系管理员')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const saved = localStorage.getItem('hub_me')
    if (saved && USERS.includes(saved)) setMe(saved)
    refresh()
  }, [refresh])

  // 统一 POST 后刷新
  async function act(payload: Record<string, unknown>, busyKey: string) {
    setBusy(busyKey)
    try {
      const res = await fetch(apiUrl('/api/office/hub'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const d = (await res.json()) as { error?: string }
        throw new Error(d.error ?? `接口错误 ${res.status}`)
      }
      await refresh()
      setErr(null)
    } catch (e) {
      setErr(e instanceof Error ? e.message : '操作失败')
    }
    setBusy(null)
  }

  function switchUser(u: string) {
    setMe(u)
    localStorage.setItem('hub_me', u)
  }

  const t = PRI_CN

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-white/10 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4 text-emerald-300" /> 通知闭环传达
          </CardTitle>
          <Badge variant="outline" className="text-[10px]">
            下达→AI解读→确认→反馈 全链可追溯
          </Badge>
        </div>
        <CardDescription>AI 三段式解读 + 已读确认追踪 + 班委统计看板</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 p-4">
        {/* 身份切换（演示多角色） */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-500">当前身份：</span>
          {USERS.map((u) => (
            <button
              key={u}
              onClick={() => switchUser(u)}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                me === u
                  ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200'
                  : 'border-white/10 bg-slate-800/60 text-slate-300 hover:border-emerald-500/40'
              }`}
            >
              {u}
            </button>
          ))}
        </div>

        {err && <p className="text-xs text-amber-300">⚠️ {err}</p>}
        {loading && notices.length === 0 && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> 加载中…
          </div>
        )}

        {/* 发布入口（管理视角） */}
        {isManager && (
          <div>
            {!showPublish ? (
              <button
                onClick={() => setShowPublish(true)}
                className="flex items-center gap-1.5 rounded-lg border border-dashed border-white/15 px-3 py-1.5 text-xs text-slate-400 transition hover:border-emerald-500/40 hover:text-emerald-300"
              >
                <Megaphone className="h-3.5 w-3.5" /> 发布新通知
              </button>
            ) : (
              <div className="space-y-2 rounded-lg border border-white/10 bg-black/20 p-3">
                <input
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="通知标题"
                  className="w-full rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-500/60"
                />
                <textarea
                  value={draft.content}
                  onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                  placeholder="通知原文（发布后 AI 自动生成三段式解读）"
                  rows={3}
                  className="w-full rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-500/60"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={draft.priority}
                    onChange={(e) => setDraft({ ...draft, priority: e.target.value })}
                    className="rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-300 outline-none"
                  >
                    <option value="urgent">🔴 紧急</option>
                    <option value="high">🟠 重要</option>
                    <option value="normal">普通</option>
                    <option value="low">低</option>
                  </select>
                  <input
                    type="datetime-local"
                    value={draft.deadline}
                    onChange={(e) => setDraft({ ...draft, deadline: e.target.value })}
                    className="rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-slate-300 outline-none"
                  />
                  <button
                    onClick={() => {
                      act({ action: 'publish', ...draft, createdBy: me }, 'publish')
                      setShowPublish(false)
                      setDraft({ title: '', content: '', priority: 'normal', deadline: '' })
                    }}
                    disabled={busy === 'publish' || !draft.title.trim() || !draft.content.trim()}
                    className="ml-auto flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-40"
                  >
                    {busy === 'publish' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    发布并生成解读
                  </button>
                  <button
                    onClick={() => setShowPublish(false)}
                    className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200"
                  >
                    取消
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 通知列表 */}
        <div className="space-y-3">
          {notices.map((n) => {
            const myAck = n.acks.find((a) => a.userId === me)
            const pri = t[n.priority] ?? t.normal
            return (
              <div key={n.id} className="rounded-xl border border-white/10 bg-slate-900/50 p-3.5">
                {/* 头部 */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-slate-100">{n.title}</span>
                  <Badge variant="outline" className={`text-[10px] ${pri.cls}`}>
                    {pri.label}
                  </Badge>
                  {n.deadline && <span className="text-[10px] text-slate-500">⏰ 截止 {n.deadline.slice(5, 16).replace('T', ' ')}</span>}
                  <span className="ml-auto text-[10px] text-slate-500">
                    {n.createdBy} 发布
                  </span>
                </div>

                {/* AI 三段式解读卡 */}
                {n.aiSummary ? (
                  <div className="mt-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-emerald-300">🤖 AI 帮你解读</span>
                      <Badge variant="outline" className="text-[9px]">
                        {n.aiSummary.engine.startsWith('ollama') ? '本地模型' : '模板兜底'}
                      </Badge>
                    </div>
                    <p className="text-xs font-medium text-slate-100">{n.aiSummary.conclusion}</p>
                    <ul className="mt-1.5 space-y-0.5">
                      {n.aiSummary.keyPoints.map((p, i) => (
                        <li key={i} className="text-xs text-slate-300">
                          · {p}
                        </li>
                      ))}
                    </ul>
                    {n.aiSummary.actionItems.length > 0 && (
                      <div className="mt-1.5 border-t border-white/5 pt-1.5">
                        <span className="text-[10px] text-slate-500">你需要做的：</span>
                        <ul className="mt-0.5 space-y-0.5">
                          {n.aiSummary.actionItems.map((p, i) => (
                            <li key={i} className="text-xs text-slate-200">
                              {i + 1}. {p}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {n.aiSummary.deadlineHint && <p className="mt-1 text-[10px] text-amber-300">{n.aiSummary.deadlineHint}</p>}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">AI 解读尚未生成</p>
                )}

                {/* 原文折叠 */}
                <details className="mt-2">
                  <summary className="cursor-pointer text-[11px] text-slate-500 hover:text-slate-300">查看原文</summary>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-300">{n.content}</p>
                </details>

                {/* 同学视角：确认操作 */}
                {!isManager && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {myAck ? (
                      <Badge variant="outline" className="text-[10px]">
                        <CheckCheck className="mr-1 h-3 w-3 text-emerald-400" />
                        {myAck.ackType === 'understood' ? '已确认看懂' : '已反馈疑问'}
                      </Badge>
                    ) : (
                      <>
                        <button
                          onClick={() => act({ action: 'ack', id: n.id, userId: me, ackType: 'understood' }, `ack-${n.id}`)}
                          disabled={busy === `ack-${n.id}`}
                          className="flex items-center gap-1 rounded-lg bg-emerald-600/80 px-2.5 py-1 text-[11px] text-white transition hover:bg-emerald-500 disabled:opacity-40"
                        >
                          <CheckCheck className="h-3 w-3" /> 👍 已看懂
                        </button>
                        <button
                          onClick={() => setQuestionFor(questionFor === n.id ? null : n.id)}
                          className="flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-amber-500/40"
                        >
                          <HelpCircle className="h-3 w-3" /> ❓ 有疑问
                        </button>
                      </>
                    )}
                    {questionFor === n.id && (
                      <div className="flex w-full gap-1.5">
                        <input
                          value={questionText}
                          onChange={(e) => setQuestionText(e.target.value)}
                          placeholder="你的疑问（会反馈给班委）"
                          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-amber-500/60"
                        />
                        <button
                          onClick={() => {
                            act({ action: 'ack', id: n.id, userId: me, ackType: 'questioned', question: questionText }, `ack-${n.id}`)
                            setQuestionFor(null)
                            setQuestionText('')
                          }}
                          disabled={!questionText.trim()}
                          className="rounded-lg bg-amber-600/80 px-2.5 py-1 text-[11px] text-white disabled:opacity-40"
                        >
                          提交
                        </button>
                      </div>
                    )}
                    {/* 反馈输入（所有同学可发） */}
                    <div className="flex w-full gap-1.5">
                      <input
                        value={fbText[n.id] ?? ''}
                        onChange={(e) => setFbText({ ...fbText, [n.id]: e.target.value })}
                        placeholder="意见/建议（可选）"
                        className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-emerald-500/60"
                      />
                      <button
                        onClick={() => {
                          act({ action: 'feedback', id: n.id, userId: me, content: fbText[n.id] ?? '' }, `fb-${n.id}`)
                          setFbText({ ...fbText, [n.id]: '' })
                        }}
                        disabled={!fbText[n.id]?.trim()}
                        className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-slate-300 hover:border-emerald-500/40 disabled:opacity-40"
                      >
                        <Send className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}

                {/* 班委/导员视角：统计看板 */}
                {isManager && (
                  <div className="mt-2.5 space-y-1.5 rounded-lg border border-white/10 bg-black/25 p-2.5">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="text-slate-400">
                        确认进度 {n.stats.understood + n.stats.questioned}/{n.stats.total}
                      </span>
                      <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${((n.stats.understood + n.stats.questioned) / n.stats.total) * 100}%` }}
                        />
                      </div>
                      <span className="text-slate-500">❓{n.stats.questioned}</span>
                    </div>
                    {n.stats.pendingUsers.length > 0 && (
                      <p className="text-[11px] text-slate-500">
                        未确认：{n.stats.pendingUsers.join('、')}
                        <button
                          onClick={() => act({ action: 'feedback', id: n.id, userId: me, content: `催办：请尽快确认「${n.title}」` }, `fb-${n.id}`)}
                          disabled={busy === `fb-${n.id}`}
                          className="ml-2 rounded border border-amber-500/40 px-1.5 py-0.5 text-[10px] text-amber-300 hover:bg-amber-500/10"
                        >
                          一键催办（记录提醒）
                        </button>
                      </p>
                    )}
                    {n.acks
                      .filter((a) => a.question)
                      .map((a, i) => (
                        <p key={i} className="text-[11px] text-amber-200/80">
                          ❓ {a.userId}：{a.question}
                        </p>
                      ))}
                    {n.feedbacks.map((f, i) => (
                      <p key={i} className="text-[11px] text-slate-400">
                        💬 {f.userId}：{f.content}
                      </p>
                    ))}
                    <button
                      onClick={() => act({ action: 'interpret', id: n.id }, `it-${n.id}`)}
                      disabled={busy === `it-${n.id}`}
                      className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-emerald-300"
                    >
                      {busy === `it-${n.id}` ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                      重新生成 AI 解读
                    </button>
                  </div>
                )}
              </div>
            )
          })}
          {notices.length === 0 && !loading && (
            <p className="py-6 text-center text-xs text-slate-500">
              暂无通知{err ? '（网络波动请重试）' : ''}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
