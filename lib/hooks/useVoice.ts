'use client'

// 多模态语音 Hook（对应官方评分点「多模态能力 5%」）
// STT 语音转文字 = Web Speech API SpeechRecognition（浏览器原生，zh-CN）
// TTS 文字转语音 = window.speechSynthesis（浏览器原生，无前缀）
// 设计要点（答辩可讲）：
//   1. 零依赖零成本——不引第三方库、不调云端 API，全部浏览器原生能力
//   2. SSR 安全——能力检测放进 useEffect，首屏渲染不碰 window
//   3. 能力降级——不支持时 supported=false，UI 禁用麦克风按钮而非报错
//   4. 实时转写——interimResults=true，用户边说边看到文字填入输入框
//   5. 静默自动停——onend 兜底重置 listening，避免录音因静默超时卡在"录音中"
import { useCallback, useEffect, useRef, useState } from 'react'

interface ListenHandlers {
  /** 完整一句识别完成（isFinal）回调，参数为清洗后转写文本 */
  onFinal: (text: string) => void
  /** 边说边出的临时文字回调（interim），用于实时回显输入框 */
  onInterim?: (text: string) => void
}

interface UseVoiceResult {
  // STT
  sttSupported: boolean
  listening: boolean
  startListening: (h: ListenHandlers) => void
  stopListening: () => void
  // TTS
  ttsSupported: boolean
  speaking: boolean
  speak: (text: string) => void
  stopSpeaking: () => void
  // 通用
  error: string | null
}

export function useVoice(): UseVoiceResult {
  const [sttSupported, setSttSupported] = useState(false)
  const [ttsSupported, setTtsSupported] = useState(false)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const recRef = useRef<SpeechRecognition | null>(null)
  // 把外部回调暂存 ref，避免 SpeechRecognition 实例重建（start 后改 onresult 无效）
  const handlersRef = useRef<ListenHandlers>({ onFinal: () => {} })

  // 首屏后做能力检测（SSR 安全：window 只在 client 存在）
  useEffect(() => {
    const SR = typeof window !== 'undefined' ? window.SpeechRecognition ?? window.webkitSpeechRecognition : undefined
    setSttSupported(!!SR)
    setTtsSupported(typeof window !== 'undefined' && 'speechSynthesis' in window)
  }, [])

  // 监听 speechSynthesis 全局 speaking 状态，兜底同步（部分浏览器 onend 不触发）
  useEffect(() => {
    if (!ttsSupported) return
    const id = setInterval(() => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        setSpeaking(window.speechSynthesis.speaking)
      }
    }, 300)
    return () => clearInterval(id)
  }, [ttsSupported])

  /** 开始语音识别。onFinal 收到完整转写后回调；onInterim 收到实时临时文字 */
  const startListening = useCallback(
    (h: ListenHandlers) => {
      if (!sttSupported) return
      const SR = window.SpeechRecognition ?? window.webkitSpeechRecognition
      if (!SR) return
      handlersRef.current = h
      setError(null)
      // 每次新建实例（复用旧实例在部分浏览器会抛 'already started'）
      const rec = new SR()
      rec.lang = 'zh-CN'
      rec.continuous = false // 单句模式，说一句自动停，贴合问答场景
      rec.interimResults = true // 边说边出字，体验好
      rec.maxAlternatives = 1
      rec.onstart = () => setListening(true)
      rec.onend = () => setListening(false)
      rec.onerror = (ev) => {
        // 'no-speech' 'aborted' 属正常停止，不算错误；其余提示用户
        if (ev.error && ev.error !== 'no-speech' && ev.error !== 'aborted') {
          setError(`语音识别失败：${ev.error}`)
        }
        setListening(false)
      }
      rec.onresult = (ev) => {
        let interim = ''
        let finalText = ''
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i]
          if (r.isFinal) finalText += r[0].transcript
          else interim += r[0].transcript
        }
        if (interim) handlersRef.current.onInterim?.(interim)
        if (finalText.trim()) handlersRef.current.onFinal(finalText.trim())
      }
      recRef.current = rec
      try {
        rec.start()
      } catch {
        // 浏览器策略/权限问题，setListening 已被 onend 兜底
        setListening(false)
      }
    },
    [sttSupported],
  )

  const stopListening = useCallback(() => {
    recRef.current?.stop()
    setListening(false)
  }, [])

  /** 朗读一段文本（中文），打断上一段避免叠音 */
  const speak = useCallback(
    (text: string) => {
      if (!ttsSupported || !text.trim()) return
      const synth = window.speechSynthesis
      if (!synth) return
      synth.cancel() // 先停掉正在读的，避免排队叠音
      const u = new (window.SpeechSynthesisUtterance!)()
      u.text = text
      u.lang = 'zh-CN'
      u.rate = 1.05 // 略快于默认，问答场景不拖沓
      u.pitch = 1
      u.onstart = () => setSpeaking(true)
      u.onend = () => setSpeaking(false)
      u.onerror = () => setSpeaking(false)
      synth.speak(u)
    },
    [ttsSupported],
  )

  const stopSpeaking = useCallback(() => {
    if (!ttsSupported) return
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }, [ttsSupported])

  // 组件卸载时清理，避免朗读/录音遗留
  useEffect(() => {
    return () => {
      recRef.current?.abort?.()
      if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel()
    }
  }, [])

  return {
    sttSupported,
    listening,
    startListening,
    stopListening,
    ttsSupported,
    speaking,
    speak,
    stopSpeaking,
    error,
  }
}
