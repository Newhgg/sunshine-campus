// 笃行楼·办公收集·表单引擎接口（单路由 action 分发，与通知闭环同构）
// GET → 表单列表 + 进度统计（班委看板）
// POST → action: create(建表) / submit(提交) / remind(催办记录)
export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { listForms, createForm, submitForm, type FormField } from '@/lib/office/form-hub'

/** 允许的字段类型（最小可用版） */
const FIELD_TYPES = ['text', 'textarea', 'number', 'date', 'select', 'radio']

export async function GET() {
  return NextResponse.json({ forms: listForms() })
}

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: '请求体必须是 JSON' }, { status: 400 })
  }
  const action = String(body.action ?? '')

  // 班委建表：字段用 JSON Schema 驱动（校验类型白名单 + label 必填）
  if (action === 'create') {
    const title = String(body.title ?? '').trim()
    if (!title) return NextResponse.json({ error: '表单标题必填' }, { status: 400 })
    const rawFields = Array.isArray(body.fields) ? (body.fields as FormField[]) : []
    const fields = rawFields
      .filter((f) => f && String(f.label ?? '').trim() && FIELD_TYPES.includes(f.type))
      .map((f) => ({
        id: String(f.id || f.label),
        label: String(f.label).trim(),
        type: f.type as FormField['type'],
        required: !!f.required,
        options: Array.isArray(f.options) ? f.options.map(String).slice(0, 10) : undefined,
      }))
    if (fields.length === 0) return NextResponse.json({ error: '至少需要一个有效字段' }, { status: 400 })
    const form = createForm({
      title,
      description: body.description ? String(body.description).slice(0, 200) : undefined,
      fields,
      deadline: body.deadline ? String(body.deadline) : undefined,
      createdBy: String(body.createdBy ?? '班长'),
    })
    return NextResponse.json({ ok: true, form })
  }

  const formId = String(body.formId ?? '')
  if (!formId) return NextResponse.json({ error: '缺少 formId' }, { status: 400 })

  // 同学提交：同用户覆盖；字段值按表单 schema 洗一遍（只保留定义过的字段，杜绝脏数据）
  if (action === 'submit') {
    const userId = String(body.userId ?? '').trim()
    if (!userId) return NextResponse.json({ error: '缺少 userId' }, { status: 400 })
    const form = listForms().find((f) => f.id === formId)
    if (!form) return NextResponse.json({ error: '表单不存在' }, { status: 404 })
    const raw = (body.data ?? {}) as Record<string, string>
    const cleaned: Record<string, string> = {}
    for (const f of form.fields) {
      const v = String(raw[f.id] ?? '').trim()
      if (f.required && !v) return NextResponse.json({ error: `字段「${f.label}」必填` }, { status: 400 })
      cleaned[f.id] = v.slice(0, 200)
    }
    submitForm(formId, userId, cleaned)
    return NextResponse.json({ ok: true })
  }

  // 催办（演示：只回执，前端显示"已提醒"）
  if (action === 'remind') {
    const form = listForms().find((f) => f.id === formId)
    if (!form) return NextResponse.json({ error: '表单不存在' }, { status: 404 })
    const names = form.stats.pendingUsers.join('、')
    return NextResponse.json({ ok: true, message: `已向 ${names || '（无人）'} 发送催办提醒（演示）` })
  }

  return NextResponse.json({ error: `未知 action：${action}` }, { status: 400 })
}
