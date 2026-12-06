// 笃行楼·办公收集·表单引擎数据层（任务书 §4 最小可用版）
// 能力：预置模板（运动会报名/班会投票）+ 动态字段表单 + 提交管理 + 进度统计（完成率/未提交名单）
// 存储：种子 JSON + 进程内存单例；变更写回文件（只读盘环境静默降级内存态）
// 隐私：演示数据全脱敏——表单字段与提交值均不含真实姓名/手机号/学号
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const STORE_FILE = join(process.cwd(), 'lib/data/office/forms.json')

/** 表单字段（任务书 FormField 子集：最小可用版先支持文本类） */
export interface FormField {
  id: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'radio'
  required: boolean
  options?: string[] // select/radio 的选项
}

/** 收集表单定义 */
export interface HubForm {
  id: string
  title: string
  description?: string
  fields: FormField[]
  deadline?: string
  createdBy: string
  createdAt: string
}

/** 一条提交记录（data 的键=字段 id） */
export interface Submission {
  formId: string
  userId: string
  data: Record<string, string>
  submittedAt: string
}

/** 演示用户（与通知闭环共用口径，脱敏） */
export const FORM_USERS = ['班长', '同学A', '同学B', '同学C', '同学D', '同学E']

/** 预置模板：运动会方阵报名（无敏感字段） */
const T_INFO: HubForm = {
  id: 'form-20261011-01',
  title: '运动会方阵报名确认',
  description: '运动会开幕式方阵，请确认是否参加（截止周三前）',
  deadline: '2026-10-14T23:59:00+08:00',
  createdBy: '班长',
  createdAt: '2026-10-11T10:00:00+08:00',
  fields: [
    { id: 'join', label: '是否参加方阵', type: 'radio', required: true, options: ['参加', '不参加'] },
    { id: 'shoes', label: '是否统一穿白色运动鞋', type: 'radio', required: true, options: ['是', '否'] },
    { id: 'note', label: '备注（身体状况/请假原因等）', type: 'textarea', required: false },
  ],
}

/** 预置模板：班会时间投票 */
const T_VOTE: HubForm = {
  id: 'form-20261011-02',
  title: '下周班会时间投票',
  description: '选一个大家都方便的时间开班会',
  deadline: '2026-10-13T12:00:00+08:00',
  createdBy: '班长',
  createdAt: '2026-10-11T11:00:00+08:00',
  fields: [
    { id: 'time', label: '可选时间', type: 'select', required: true, options: ['周一晚 21:00', '周二晚 21:00', '周三晚 21:00'] },
  ],
}

const SEED: { forms: HubForm[]; submissions: Submission[] } = {
  forms: [T_INFO, T_VOTE],
  submissions: [
    { formId: T_INFO.id, userId: '同学A', data: { join: '参加', shoes: '是', note: '' }, submittedAt: '2026-10-11T15:20:00+08:00' },
    { formId: T_INFO.id, userId: '同学B', data: { join: '不参加', shoes: '否', note: '膝盖旧伤' }, submittedAt: '2026-10-11T16:05:00+08:00' },
    { formId: T_VOTE.id, userId: '同学A', data: { time: '周二晚 21:00' }, submittedAt: '2026-10-11T15:21:00+08:00' },
  ],
}

let cache: { forms: HubForm[]; submissions: Submission[] } | null = null

function load(): { forms: HubForm[]; submissions: Submission[] } {
  if (cache) return cache
  let loaded: { forms: HubForm[]; submissions: Submission[] } = JSON.parse(JSON.stringify(SEED))
  try {
    if (existsSync(STORE_FILE)) loaded = JSON.parse(readFileSync(STORE_FILE, 'utf-8'))
  } catch {
    /* 坏文件回退种子 */
  }
  cache = loaded
  save(loaded)
  return loaded
}

/** 写回文件（目录自动建；只读盘静默） */
function save(d: { forms: HubForm[]; submissions: Submission[] }): void {
  try {
    mkdirSync(join(process.cwd(), 'lib/data/office'), { recursive: true })
    writeFileSync(STORE_FILE, JSON.stringify(d, null, 2))
  } catch {
    /* 静默 */
  }
}

/** 全量表单（含进度统计，班委看板数据） */
export function listForms(): Array<HubForm & { stats: ReturnType<typeof formStats> }> {
  const d = load()
  return d.forms.map((f) => ({ ...f, stats: formStats(d.submissions, f.id) }))
}

/** 进度统计：完成率 + 未提交名单 + 已提交数 */
export function formStats(submissions: Submission[], formId: string): {
  total: number
  submitted: number
  rate: number
  pendingUsers: string[]
} {
  const done = new Set(submissions.filter((s) => s.formId === formId).map((s) => s.userId))
  const pendingUsers = FORM_USERS.filter((u) => !done.has(u))
  return {
    total: FORM_USERS.length,
    submitted: done.size,
    rate: Math.round((done.size / FORM_USERS.length) * 100),
    pendingUsers,
  }
}

/** 新建表单（班委，字段由 JSON Schema 驱动，无硬编码字段） */
export function createForm(input: { title: string; description?: string; fields: FormField[]; deadline?: string; createdBy: string }): HubForm {
  const f: HubForm = { id: `form-${Date.now()}`, createdAt: new Date().toISOString(), ...input }
  load().forms.unshift(f)
  save(load())
  return f
}

/** 提交（同一用户重复提交=覆盖，符合"一人一次"口径） */
export function submitForm(formId: string, userId: string, data: Record<string, string>): void {
  const d = load()
  d.submissions = d.submissions.filter((s) => !(s.formId === formId && s.userId === userId))
  d.submissions.push({ formId, userId, data, submittedAt: new Date().toISOString() })
  save(d)
}

/** 某人某表单是否已提交 */
export function hasSubmitted(formId: string, userId: string): boolean {
  return load().submissions.some((s) => s.formId === formId && s.userId === userId)
}

/** 提交详情（班委查看/导出用） */
export function getSubmissions(formId: string): Submission[] {
  return load().submissions.filter((s) => s.formId === formId)
}
