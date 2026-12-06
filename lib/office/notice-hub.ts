// 笃行楼·闭环传达数据层（任务书 §三 闭环七步的最小可用实现）
// 闭环链路：①下达(publish) → ③理解(interpret AI 解读) → ④确认(ack) → ⑥反馈(feedback) → 班委统计
// 存储：种子 JSON + 进程内存单例；变更尝试写回文件（dev 可持久，只读盘环境静默降级为内存态）
// 隐私：演示数据全部用角色名（导员/班长/同学A…），不出现真实姓名
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const STORE_FILE = join(process.cwd(), 'lib/data/office/notifications.json')

/** AI 三段式解读（任务书 §5.1 精简版：结论/要点/行动项/时间提示） */
export interface AiSummary {
  conclusion: string // 一句话结论 ≤50 字
  keyPoints: string[] // 要点（动词开头，≤5 条）
  actionItems: string[] // 需要做什么
  deadlineHint?: string // 时间/地点提示
  engine: string // ollama:模型名 / template（降级来源，答辩可解释）
}

/** 确认记录（任务书 AckStatus：已懂 / 有疑问） */
export interface AckRecord {
  userId: string
  ackType: 'understood' | 'questioned'
  question?: string
  at: string
}

/** 反馈记录 */
export interface FeedbackRecord {
  userId: string
  content: string
  at: string
}

/** 通知（闭环追踪主体） */
export interface HubNotice {
  id: string
  title: string
  content: string
  priority: 'urgent' | 'high' | 'normal' | 'low'
  deadline?: string
  requireAck: boolean
  createdBy: string
  createdAt: string
  aiSummary?: AiSummary
  acks: AckRecord[]
  feedbacks: FeedbackRecord[]
}

/** 演示用户（角色名脱敏；统计基数） */
export const DEMO_USERS = ['导员', '班长', '同学A', '同学B', '同学C', '同学D', '同学E']

/** 种子数据：2 条演示通知（1 条预置部分确认进度，演示统计效果） */
const SEED: HubNotice[] = [
  {
    id: 'hub-20261011-01',
    title: '高数第一次月考安排',
    content:
      '各位同学：高数第一次月考定于 10 月 18 日（周六）14:00-16:00 在教学楼 B301 举行，范围是第 1-3 章。请携带学生证和计算器，提前 10 分钟到场。因故不能参加的需提前向导员提交书面请假申请，无故缺考将影响平时成绩。',
    priority: 'high',
    deadline: '2026-10-18T14:00:00+08:00',
    requireAck: true,
    createdBy: '导员',
    createdAt: '2026-10-11T09:00:00+08:00',
    acks: [
      { userId: '班长', ackType: 'understood', at: '2026-10-11T09:10:00+08:00' },
      { userId: '同学A', ackType: 'understood', at: '2026-10-11T10:02:00+08:00' },
      { userId: '同学C', ackType: 'questioned', question: '计算器是科学计算器都可以吗？', at: '2026-10-11T10:30:00+08:00' },
    ],
    feedbacks: [],
  },
  {
    id: 'hub-20261011-02',
    title: '10 月班费收取通知',
    content:
      '本学期 10 月班费每人 50 元，用于班级活动和集体物资。请在本周五（10 月 17 日）前交给生活委员，转账时备注姓名。班费收支明细每月末在班级公示。',
    priority: 'normal',
    deadline: '2026-10-17T23:59:00+08:00',
    requireAck: true,
    createdBy: '班长',
    createdAt: '2026-10-11T12:00:00+08:00',
    acks: [{ userId: '同学B', ackType: 'understood', at: '2026-10-11T12:40:00+08:00' }],
    feedbacks: [{ userId: '同学D', content: '可以微信转账给生活委员吗？', at: '2026-10-11T13:05:00+08:00' }],
  },
]

// 进程内单例：首次访问读种子，之后走内存（变更尝试持久化）
let hubCache: HubNotice[] | null = null

function loadHub(): HubNotice[] {
  if (hubCache) return hubCache
  // 局部变量承接（模块级变量经函数调用后 TS narrowing 失效，用局部量保证非空）
  let loaded: HubNotice[] = JSON.parse(JSON.stringify(SEED))
  try {
    if (existsSync(STORE_FILE)) loaded = JSON.parse(readFileSync(STORE_FILE, 'utf-8')) as HubNotice[]
  } catch {
    /* 坏文件回退种子 */
  }
  hubCache = loaded
  saveHub(loaded)
  return loaded
}

/** 尝试写回文件（先确保目录存在；只读盘/静态环境静默失败，演示仍在内存态可用） */
function saveHub(notices: HubNotice[]): void {
  try {
    mkdirSync(join(process.cwd(), 'lib/data/office'), { recursive: true })
    writeFileSync(STORE_FILE, JSON.stringify(notices, null, 2))
  } catch {
    /* 静默 */
  }
}

/** 全量通知列表 */
export function listNotices(): HubNotice[] {
  return loadHub()
}

/** 按 id 取单条 */
export function getNotice(id: string): HubNotice | undefined {
  return loadHub().find((n) => n.id === id)
}

/** 新建通知（闭环①下达） */
export function publishNotice(input: {
  title: string
  content: string
  priority: HubNotice['priority']
  deadline?: string
  requireAck: boolean
  createdBy: string
}): HubNotice {
  const notice: HubNotice = {
    id: `hub-${Date.now()}`,
    ...input,
    createdAt: new Date().toISOString(),
    acks: [],
    feedbacks: [],
  }
  loadHub().unshift(notice)
  saveHub(loadHub())
  return notice
}

/** 回写 AI 解读（闭环③理解） */
export function setAiSummary(id: string, summary: AiSummary): void {
  const n = getNotice(id)
  if (n) {
    n.aiSummary = summary
    saveHub(loadHub())
  }
}

/** 确认（闭环④确认；同一用户重复确认取最新） */
export function ackNotice(id: string, userId: string, ackType: AckRecord['ackType'], question?: string): void {
  const n = getNotice(id)
  if (!n) return
  n.acks = n.acks.filter((a) => a.userId !== userId)
  n.acks.push({ userId, ackType, question, at: new Date().toISOString() })
  saveHub(loadHub())
}

/** 反馈（闭环⑥反馈） */
export function addFeedback(id: string, userId: string, content: string): void {
  const n = getNotice(id)
  if (!n) return
  n.feedbacks.push({ userId, content, at: new Date().toISOString() })
  saveHub(loadHub())
}

/** 确认统计（班委视角看板数据） */
export function ackStats(notice: HubNotice): {
  total: number
  understood: number
  questioned: number
  pending: number
  pendingUsers: string[]
} {
  const acked = new Map(notice.acks.map((a) => [a.userId, a]))
  const pendingUsers = DEMO_USERS.filter((u) => !acked.has(u))
  const ackList = Array.from(acked.values())
  return {
    total: DEMO_USERS.length,
    understood: ackList.filter((a) => a.ackType === 'understood').length,
    questioned: ackList.filter((a) => a.ackType === 'questioned').length,
    pending: pendingUsers.length,
    pendingUsers,
  }
}

/** 规则降级模板：Ollama 不可用时的三段式兜底（正则抽取，零幻觉） */
export function templateSummary(n: HubNotice): AiSummary {
  const text = n.title + n.content
  const time = text.match(/(\d{1,2}\s*月\s*\d{1,2}\s*日|周[一二三四五六日天])[^，。;；]*/)?.[0]
  const place = text.match(/[\u4e00-\u9fa5A-Za-z\d]{0,6}(楼|教室|操场|会议室|图书馆|实验室)[\u4e00-\u9fa5\d]*/)?.[0]
  const amount = text.match(/\d+\s*元/)?.[0]
  const keyPoints: string[] = []
  if (time) keyPoints.push(`⏰ 时间：${time.trim()}`)
  if (place) keyPoints.push(`📍 地点：${place}`)
  if (amount) keyPoints.push(`💰 金额：${amount}`)
  keyPoints.push('⚠️ 请仔细阅读原文要求，按时间节点执行')
  return {
    conclusion: `${n.title}——${n.content.slice(0, 40)}…`,
    keyPoints: keyPoints.slice(0, 5),
    actionItems: [n.deadline ? `在截止时间前完成相关事项` : '按要求完成相关事项', '有疑问及时联系班委'],
    deadlineHint: n.deadline ? `截止：${n.deadline.slice(0, 16).replace('T', ' ')}` : undefined,
    engine: 'template',
  }
}
