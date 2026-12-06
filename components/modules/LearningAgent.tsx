'use client'

import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Bot, CheckCircle2, Loader2, Mic, Send, Sparkles, Square, Terminal, Volume2, VolumeX, Wrench, User } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useVoice } from '@/lib/hooks/useVoice'
import { apiUrl } from '@/lib/api'
import Markdown from '@/components/Markdown'
import { useAuth } from '@/components/AuthProvider'

// 对话消息
type Msg = { role: 'user' | 'agent'; text: string }
// Agent 执行过程步骤（前端可视化的"推理轨迹"，答辩时展示工具调用链）
type Step = { kind: 'status' | 'tool' | 'toolResult'; text: string; detail?: string }

// 示例问题（降低使用门槛，也让评委一眼看懂能力边界）
const EXAMPLES = [
  '帮我安排这周高数和四级的学习计划',
  '查一下明天的课表',
  '高数的不定积分怎么学？',
  'C 语言指针到底该怎么理解',
]

// 离线演示模式兜底文案（GitHub Pages 静态站点无 API 时使用，明确标注不伪装成模型输出）
function offlineDemo(q: string): string {
  return [
    '⚠️ 当前为**离线演示模式**（GitHub Pages 静态站点不提供后端 API，学习规划 Agent 需本地运行 `pnpm dev` 访问）。',
    '',
    `收到你的需求：「${q}」`,
    '',
    '实际运行时的处理流程：',
    '1️⃣ 调用 get_schedule 查真实课表，找出本周空闲时段；',
    '2️⃣ 调用 search_kb 检索学习知识库（四级 / C语言 / 高数 / 计导）；',
    '3️⃣ 调用 generate_plan 按科目优先级排出一周计划；',
    '4️⃣ 输出逐字流式回答，并在下方展示完整工具调用日志。',
    '',
    '本地启动后可看到真实的 Agent 推理轨迹与工具调用。',
  ].join('\n')
}

export default function LearningAgent() {
  const [input, setInput] = useState('')
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: 'agent',
      text: '我是学习规划 Agent。可以帮你安排学习计划、查课表、找学习资源。本地大模型驱动，可解释每一步工具调用。',
    },
  ])
  const [steps, setSteps] = useState<Step[]>([])
  const [loading, setLoading] = useState(false)
  const [engine, setEngine] = useState<string | null>(null)
  const [rounds, setRounds] = useState<Array<{ name?: string }>>([])
  const [err, setErr] = useState<string | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  // 流式正文累积器（applyEvent 与 send 共用，避免闭包问题）
  const agentTextRef = useRef('')

  // 多模态语音（官方评分点「多模态能力 5%」）：STT 语音提问 + TTS 朗读答案
  const { sttSupported, listening, startListening, stopListening, ttsSupported, speaking, speak, stopSpeaking } =
    useVoice()
  // 登录用户的画像上下文 → 传给后端，让 AI 按这个人的角色侧重回答
  const { aiContext } = useAuth()
  // 自动朗读开关：开 → Agent 回答流完即朗读；关 → 仅显示文字
  const [autoRead, setAutoRead] = useState(false)
  // 一轮结束标记：send 开始时置 false，流式 done/降级完成时置 true，触发朗读
  const [roundDone, setRoundDone] = useState(false)

  // 流式结束（loading: true→false）时若开自动朗读，朗读最后一条 Agent 回复
  useEffect(() => {
    if (autoRead && !loading && roundDone && agentTextRef.current.trim()) {
      // 朗读纯文本（去掉 markdown 符号与 emoji，避免读成"井号")
      const plain = agentTextRef.current.replace(/[#*`>_|]/g, '').replace(/\s+/g, ' ').trim()
      speak(plain)
    }
  }, [autoRead, loading, roundDone, speak])

  // 朗读中切页/卸载时停止，避免跨页继续发声
  useEffect(() => {
    return () => stopSpeaking()
  }, [stopSpeaking])

  // 新消息自动滚到底部
  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollTop + boxRef.current.scrollHeight, behavior: 'smooth' })
  }, [msgs, steps, loading])

  // 发送并消费 SSE 流
  async function send(q?: string) {
    const question = (q ?? input).trim()
    if (!question || loading) return
    setMsgs((m) => [...m, { role: 'user', text: question }])
    setInput('')
    setLoading(true)
    setErr(null)
    setSteps([])
    setRounds([])
    setEngine(null)
    setRoundDone(false) // 新一轮开始，朗读标记重置
    stopSpeaking() // 新问题打断上一轮朗读
    // 先占位一个空 agent 消息，流式返回时逐字填充
    setMsgs((m) => [...m, { role: 'agent', text: '' }])
    agentTextRef.current = ''

    try {
      const res = await fetch(apiUrl('/api/learning/agent'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: question, userContext: aiContext || undefined }),
      })
      if (!res.ok || !res.body) throw new Error(`接口错误（${res.status}）`)

      const reader = res.body.getReader()
      const dec = new TextDecoder()
      let buf = ''
      // SSE 帧格式：data: {json}\n\n —— 按双换行切帧，最后一块留在 buf 等下次拼接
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
            continue // 半帧或心跳，忽略
          }
          applyEvent(e, (t) => {
            agentTextRef.current = t
            setMsgs((m) => {
              const c = [...m]
              c[c.length - 1] = { role: 'agent', text: t }
              return c
            })
          })
        }
      }
      if (!agentTextRef.current.trim()) throw new Error('Agent 未返回内容')
    } catch {
      // 兜底：静态导出/后端不可达时切离线演示，不白屏、不假装有模型输出
      setErr('网络波动或服务重启中，请刷新重试')
      agentTextRef.current = offlineDemo(question)
      setMsgs((m) => {
        const c = [...m]
        c[c.length - 1] = { role: 'agent', text: agentTextRef.current }
        return c
      })
    }
    setRoundDone(true) // 一轮结束（含降级），触发自动朗读 useEffect
    setLoading(false)
  }

  // 按事件类型更新 UI 状态。delta 事件携带增量，累加后交给 onDelta（完整正文）
  function applyEvent(e: Record<string, unknown>, onDelta: (fullText: string) => void) {
    if (e.type === 'status') setSteps((s) => [...s, { kind: 'status', text: e.text as string }])
    else if (e.type === 'tool') {
      setSteps((s) => [
        ...s,
        { kind: 'tool', text: `调用 ${e.name as string}`, detail: JSON.stringify(e.args ?? {}) },
      ])
    } else if (e.type === 'toolResult') {
      setSteps((s) => [
        ...s,
        { kind: 'toolResult', text: `返回：${e.name as string}`, detail: (e.result as string).slice(0, 160) },
      ])
    } else if (e.type === 'delta') {
      const t = (e.text as string) ?? ''
      if (t) {
        agentTextRef.current += t // 逐字累加，保持打字机效果
        onDelta(agentTextRef.current)
      }
    } else if (e.type === 'done') {
      setEngine(e.engine as string)
      setRounds((r) => [...r, ...((e.rounds as Array<{ name?: string }>) ?? [])])
    } else if (e.type === 'error') setErr(e.message as string)
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-white/10 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-[#d98a32]" /> AI 学习规划 Agent
          </CardTitle>
          <div className="flex items-center gap-1.5">
            {engine ? (
              <Badge variant="outline" className="text-[10px]">
                {engine === 'ollama' ? '🤖 本地模型' : '⚡ 离线规则'}
              </Badge>
            ) : loading ? (
              <Badge variant="outline" className="text-[10px]">
                <Loader2 className="mr-1 h-3 w-3 animate-spin" /> 运行中
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px]">
                Function Calling × 6 工具
              </Badge>
            )}
          </div>
        </div>
        <CardDescription>查课表 → 找资源 → 排计划 · 支持语音提问与朗读</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 p-4">
        {/* 对话区 */}
        <div ref={boxRef} className="max-h-80 space-y-3 overflow-y-auto pr-1">
          {msgs.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
              <div
                className={
                  m.role === 'user'
                    ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-[#2f6f6a] px-3.5 py-2 text-sm text-white'
                    : 'max-w-[92%] rounded-2xl rounded-bl-sm border border-[#e8e1d6] bg-white px-4 py-3 shadow-sm'
                }
              >
                <div className={`mb-1 flex items-center gap-1 text-[10px] ${m.role === 'user' ? 'opacity-75' : 'text-[#a08a63]'}`}>
                  {m.role === 'user' ? <User className="h-3 w-3" /> : <Bot className="h-3 w-3" />}
                  {m.role === 'user' ? '你' : 'Agent'}
                </div>
                {m.text ? (
                  <Markdown text={m.text} />
                ) : (
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> 思考中…
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Agent 推理轨迹：工具调用链可视化 */}
        {steps.length > 0 && (
          <div className="rounded-lg border border-[#e8e1d6] bg-[#faf6ee] p-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#a08a63]">
              <Terminal className="h-3 w-3" /> 推理轨迹（工具调用链）
            </div>
            <div className="max-h-28 space-y-1 overflow-y-auto">
              {steps.map((s, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[11px] leading-snug">
                  <Wrench className="mt-0.5 h-3 w-3 shrink-0 text-[#d98a32]" />
                  <span className="text-[#6b5a3e]">
                    {s.text}
                    {s.detail ? <span className="ml-1 text-[#a49a80]">{s.detail}</span> : null}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 工具调用日志：done 后展示，答辩可复现"调了哪些工具" */}
        {rounds.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#a08a63]">本轮工具调用：</span>
            {rounds.map((r, i) => (
              <Badge key={i} variant="outline" className="text-[10px]">
                <CheckCircle2 className="mr-1 h-3 w-3 text-emerald-400" />
                {(r as { name?: string }).name}
              </Badge>
            ))}
          </div>
        )}

        {err && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              已自动降级为离线演示模式：{err}
            </span>
          </div>
        )}

        {/* 示例问题 */}
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => send(ex)}
              disabled={loading}
              className="rounded-full border border-[#e8e1d6] bg-white px-2.5 py-1 text-[11px] text-[#6b5a3e] transition hover:border-[#d98a32] hover:text-[#8a4a12] disabled:opacity-40"
            >
              {ex}
            </button>
          ))}
        </div>

        {/* 多模态语音工具条：朗读开关 + 能力/状态提示（官方评分点「多模态 5%」） */}
        <div className="flex flex-wrap items-center gap-2">
          {ttsSupported && (
            <button
              type="button"
              onClick={() => {
                if (speaking) stopSpeaking()
                setAutoRead((v) => !v)
              }}
              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] transition ${
                autoRead || speaking
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : 'border-[#e8e1d6] bg-white text-[#8a8070] hover:text-[#5a4a30]'
              }`}
              title={autoRead ? '点击关闭自动朗读' : '点击开启：Agent 回答完自动朗读'}
            >
              {speaking ? (
                <Volume2 className="h-3 w-3 animate-pulse" />
              ) : autoRead ? (
                <Volume2 className="h-3 w-3" />
              ) : (
                <VolumeX className="h-3 w-3" />
              )}
              {speaking ? '正在朗读…' : autoRead ? '自动朗读·开' : '自动朗读'}
            </button>
          )}
          {listening && (
            <span className="flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2 py-1 text-[11px] text-red-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" />
              录音中…
            </span>
          )}
          {sttSupported && ttsSupported && (
            <span className="text-[10px] text-slate-600">🎤语音提问 + 🔊朗读 · 浏览器原生</span>
          )}
        </div>

        {/* 输入区（含语音麦克风按钮） */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? '正在聆听…' : '例如：帮我安排这周高数和四级学习'}
            className="flex-1 rounded-lg border border-[#e8e1d6] bg-white px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-[#b8ad95] focus:border-[#d98a32] focus:ring-1 focus:ring-[#d98a32]/30"
          />
          {/* 语音输入按钮：不支持时禁用并提示 */}
          <button
            type="button"
            onClick={() => {
              if (listening) {
                stopListening()
                return
              }
              startListening({
                // 实时临时转写回显到输入框
                onInterim: (t) => setInput(t),
                // 一句说完落定，填入输入框供用户确认后发送（不自动发，避免误触发）
                onFinal: (t) => setInput(t),
              })
            }}
            disabled={!sttSupported || loading}
            title={!sttSupported ? '当前浏览器不支持语音识别（需 Chrome/Edge/Safari）' : listening ? '点击停止录音' : '点击语音提问'}
            className={`flex items-center justify-center rounded-lg border px-3 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-30 ${
              listening
                ? 'border-red-500/60 bg-red-500/20 text-red-200 animate-pulse'
                : 'border-[#e8e1d6] bg-white text-[#6b5a3e] hover:border-[#d98a32] hover:text-[#8a4a12]'
            }`}
          >
            {listening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="flex items-center gap-1.5 rounded-lg bg-[#d98a32] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#c0761f] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            发送
          </button>
        </form>
      </CardContent>
    </Card>
  )
}