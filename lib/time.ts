// 时间与教学周计算（单一数据源，前后端共用）
// 修复的三个日期 bug：
//   ① 时区 bug：用毫秒差算教学周，遇到非整周会对不上；且 new Date('YYYY-MM-DDT00:00:00')
//      在部分时区解析成 UTC，本地时间会偏一天。统一用「本地零点的日期差」计算。
//   ② 跨年 bug：教学周若跨年（秋学期 9 月起、跨到次年 1 月），
//      单纯按"今年第几周"会算错。这里用"开学日 + N×7 天"逐周比对，天然跨年安全。
//   ③ 相对日期 bug：Agent 回答"明天/今天"时不知道今天星期几，
//      需要一个能解析「明天/下周一/本周三」并换算成真实日期+星期的工具。
import schedule from '@/lib/data/wakeup-schedule.json'

export const WEEK_CN = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日']
export const WEEK_CN_SHORT = ['一', '二', '三', '四', '五', '六', '日']

/** 本地时区的日期零点（避免 toISOString 的 UTC 偏移） */
export function startOfLocalDay(d: Date = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

/** 两个本地日期零点之间的整天数（跨月跨年都正确） */
export function diffDays(a: Date, b: Date): number {
  const ms = startOfLocalDay(b).getTime() - startOfLocalDay(a).getTime()
  return Math.round(ms / 86400000)
}

/** 解析 yyyy-mm-dd 为本地日期（不走 UTC 解析） */
export function parseLocalDate(s: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  if (!m) return startOfLocalDay()
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

/** 本地 yyyy-mm-dd */
export function localDateStr(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 本地 mm-dd（展示用） */
export function localShortDate(d: Date = new Date()): string {
  return `${d.getMonth() + 1}/${d.getDate()}`
}

/** 星期几：周一=1 … 周日=7 */
export function isoWeekday(d: Date = new Date()): number {
  return ((d.getDay() + 6) % 7) + 1
}

/** 当前教学周：以 startDate 为第 1 周，每满 7 天 +1，封顶 maxWeek */
export function currentWeek(now: Date = new Date()): number {
  const start = parseLocalDate(schedule.startDate)
  const weeks = Math.floor(diffDays(start, now) / 7) + 1
  return Math.min(schedule.maxWeek, Math.max(1, weeks))
}

/** 某个具体日期属于第几教学周 */
export function weekOfDate(d: Date): number {
  const start = parseLocalDate(schedule.startDate)
  const weeks = Math.floor(diffDays(start, d) / 7) + 1
  return Math.min(schedule.maxWeek, Math.max(1, weeks))
}

/** 某教学周的起止日期（周一 → 周日） */
export function weekRange(week: number): { start: Date; end: Date } {
  const start = parseLocalDate(schedule.startDate)
  const monday = new Date(start.getFullYear(), start.getMonth(), start.getDate() + (week - 1) * 7)
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
  return { start: monday, end: sunday }
}

/** 教学周的中文描述，如「第 13 教学周（11/30 - 12/6）」 */
export function weekLabel(week: number): string {
  const { start, end } = weekRange(week)
  return `第 ${week} 教学周（${localShortDate(start)} - ${localShortDate(end)}）`
}

/** 相对日期解析：把「今天/明天/后天/昨天/周一/下周三/本周五/周五」解析成真实日期
 * 返回 null 表示无法识别（例如"下个月初"这种模糊说法）
 */
export function resolveRelativeDate(input: string, now: Date = new Date()): Date | null {
  const s = input.trim()
  const today = startOfLocalDay(now)

  // 相对日：今天 / 明天 / 后天 / 昨天 / 大后天
  const relMap: Record<string, number> = {
    今天: 0,
    今日: 0,
    本日: 0,
    明天: 1,
    明日: 1,
    后天: 2,
    大后天: 3,
    昨天: -1,
    昨日: -1,
  }
  for (const [k, v] of Object.entries(relMap)) {
    if (s.includes(k)) return new Date(today.getFullYear(), today.getMonth(), today.getDate() + v)
  }

  // 「本周/这周/下周/下下周」等整周表述 → 返回该周周一（供查课表用）
  const weekWord = /(这|本|下下|下)?\s*周(?!末|日|一|二|三|四|五|六|天)/.exec(s)
  if (weekWord && !/[一二三四五六日天]\s*[日号]/.test(s)) {
    const prefix = weekWord[1] ?? ''
    const today = startOfLocalDay(now)
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (isoWeekday(today) - 1))
    if (prefix === '下') return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7)
    if (prefix === '下下') return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 14)
    return monday // 本周/这周 → 本周一
  }

  // 星期几：可能带「本周/这周/下周/下下周/周」前缀
  const wdMatch = /(这|本|下下|下)?\s*(?:周|星期|礼拜)([一二三四五六日天])/.exec(s)
  if (wdMatch) {
    const prefix = wdMatch[1] ?? ''
    const target = WEEK_CN_SHORT.indexOf(wdMatch[2]) + 1 // 周一=1 … 周日=7
    if (target === 0) return null
    const currentWd = isoWeekday(today)
    let offset = target - currentWd
    if (prefix === '下') {
      /* 下周X：本周对应日的 +7 天 */
      offset += 7
    } else if (prefix === '下下') {
      offset += 14
    } else if (prefix === '这' || prefix === '本') {
      /* 本周X：以本周一为基准，落在本周内（即使已过去也不跳到下周） */
      const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (currentWd - 1))
      return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + (target - 1))
    } else {
      /* 裸"周五"：最近的周五（含今天）；若已过则指向下周 */
      if (offset < 0) offset += 7
    }
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset)
  }

  // 明确日期：2026-12-08 / 12月8日 / 12/8
  const md = /(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/.exec(s)
  if (md) {
    const m = Number(md[1])
    const d = Number(md[2])
    let y = today.getFullYear()
    if (m < today.getMonth() + 1) y += 1 // 月份已过 → 视为明年
    return new Date(y, m - 1, d)
  }
  const ymd = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s)
  if (ymd) return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]))
  const slash = /(\d{1,2})\/(\d{1,2})/.exec(s)
  if (slash) {
    const m = Number(slash[1])
    const d = Number(slash[2])
    let y = today.getFullYear()
    if (m < today.getMonth() + 1) y += 1
    return new Date(y, m - 1, d)
  }
  return null
}

/** 把解析出的日期描述成自然语言：「12 月 8 日（周二）」 */
export function describeDate(d: Date): string {
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日（${WEEK_CN[isoWeekday(d)]}）`
}

/** 本周（当前教学周）的日期上下文，供 Agent 准确理解"今天/明天/本周" */
export function buildDateContext(now: Date = new Date()): string {
  const week = currentWeek(now)
  const { start, end } = weekRange(week)
  const today = startOfLocalDay(now)
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  return [
    `现在是 ${describeDate(today)}（${localDateStr(today)}）。`,
    `今天：${describeDate(today)}；明天：${describeDate(tomorrow)}；昨天：${describeDate(yesterday)}。`,
    `当前教学周：${weekLabel(week)}（第 ${week} 周，本周从 ${localShortDate(start)} 到 ${localShortDate(end)}）。`,
    `本周各天的日期：${WEEK_CN.slice(1).map((w, i) => w + ' ' + localShortDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))).join('、')}。`,
    `今天是本周的${WEEK_CN[isoWeekday(today)]}；周一到周日里，今天之前的日子已经过去。`,
    '课表只有周一至周五有课，周六周日为空。回答涉及日期时必须用上面给出的真实日期，不要自己推算星期。',
  ].join('\n')
}