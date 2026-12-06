// 课表接口（供小程序端调用）：返回当前教学周 + 今日课程 + 本周全部课程
// 数据源：lib/data/wakeup-schedule.json（真实课表）
// 时间计算统一走 lib/time（本地零点日期差，避免时区偏移）
export const runtime = 'nodejs'

import { readFileSync } from 'fs'
import { join } from 'path'
import { currentWeek, isoWeekday, localShortDate, weekRange } from '@/lib/time'

interface Course {
  name: string
  teacher: string
  room: string
  day: number
  startTime: string
  endTime: string
  weeks: number[]
  weeksStr: string
}

/** 教室名清洗：去掉"（原A2）"这类注释，只留真实教室号 */
function cleanRoom(room: unknown): string {
  const raw = String(room ?? '').trim()
  if (!raw) return '教室待定'
  const all = raw.match(/[\u4e00-\u9fa5]+\d{2,4}/g)
  if (all && all.length) return all[all.length - 1]
  return raw.replace(/[（(][^）)]*[）)]/g, '').trim() || raw
}

export async function GET() {
  try {
    const raw = JSON.parse(readFileSync(join(process.cwd(), 'lib/data/wakeup-schedule.json'), 'utf-8')) as {
      courses: Course[]
    }
    const now = new Date()
    const week = currentWeek(now)
    const weekday = isoWeekday(now)
    const { start, end } = weekRange(week)

    // 同一天同一时间段的课程去重（课表 JSON 有重复行）
    const seen = new Set<string>()
    const courses: Array<Course & { room: string }> = []
    for (const c of raw.courses) {
      if (!Array.isArray(c.weeks) || !c.weeks.includes(week)) continue
      const key = c.day + '|' + c.startTime + '|' + c.name
      if (seen.has(key)) continue
      seen.add(key)
      courses.push({ ...c, room: cleanRoom(c.room) })
    }
    courses.sort((a, b) => a.day - b.day || a.startTime.localeCompare(b.startTime))

    return Response.json({
      week,
      weekStart: localShortDate(start),
      weekEnd: localShortDate(end),
      todayWeekday: weekday,
      todayDate: localShortDate(now),
      courses,
      today: courses.filter((c) => c.day === weekday),
    })
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : '课表读取失败' }, { status: 500 })
  }
}
