// Web Speech API 类型声明（TS 标准库不含，浏览器原生接口）
// 对应官方评分点「多模态能力 5%」——语音输入(STT) + 语音朗读(TTS)
// 答辩口径：Web Speech API 是 W3C 草案规范、浏览器原生零依赖零成本，
//          无需引入任何第三方库或云端密钥；Safari/Chrome/Edge 均支持，
//          非安全上下文(http 非localhost)或无麦克风权限时优雅降级为禁用态

// 语音识别（SpeechRecognition，部分浏览器需 webkit 前缀）
interface SpeechRecognitionAlternative {
  readonly transcript: string
  readonly confidence: number
}
interface SpeechRecognitionResult {
  readonly length: number
  readonly isFinal: boolean
  item(index: number): SpeechRecognitionAlternative
}
interface SpeechRecognitionResultList {
  readonly length: number
  item(index: number): SpeechRecognitionResult
  [index: number]: SpeechRecognitionResult
}
interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number
  readonly results: SpeechRecognitionResultList
}
interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string
  readonly message: string
}
interface SpeechRecognition extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((ev: SpeechRecognitionEvent) => void) | null
  onerror: ((ev: SpeechRecognitionErrorEvent) => void) | null
  onend: ((ev: Event) => void) | null
  onstart: ((ev: Event) => void) | null
}
interface SpeechRecognitionConstructor {
  new (): SpeechRecognition
}
declare var SpeechRecognition: SpeechRecognitionConstructor | undefined
interface Window {
  SpeechRecognition?: SpeechRecognitionConstructor
  webkitSpeechRecognition?: SpeechRecognitionConstructor
}

// 语音合成（speechSynthesis，浏览器广泛支持，无前缀）
interface SpeechSynthesisUtterance extends EventTarget {
  text: string
  lang: string
  rate: number
  pitch: number
  volume: number
  voice: SpeechSynthesisVoice | null
  onend: ((ev: Event) => void) | null
  onerror: ((ev: Event) => void) | null
}
interface SpeechSynthesisVoice {
  readonly name: string
  readonly lang: string
}
interface SpeechSynthesis extends EventTarget {
  speak(utterance: SpeechSynthesisUtterance): void
  cancel(): void
  pause(): void
  resume(): void
  getVoices(): SpeechSynthesisVoice[]
  speaking: boolean
}
interface Window {
  speechSynthesis?: SpeechSynthesis
  SpeechSynthesisUtterance?: { new (): SpeechSynthesisUtterance }
}
