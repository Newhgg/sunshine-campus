// 学习资料全文读取（仅 kb 类型，按清单白名单，杜绝路径穿越）
// 数据流：GET ?id=xxx → 查 MATERIALS 白名单(kind=kb) → 读 lib/data/kb/<file>.md → {title,content}
// static 类型不走此接口（直接链 public/materials/）
export const runtime = 'nodejs'

import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import { MATERIALS } from '@/lib/learning/materials'

const KB_DIR = join(process.cwd(), 'lib/data/kb')

export async function GET(req: Request) {
  const url = new URL(req.url)
  const id = url.searchParams.get('id') ?? ''
  // 白名单查找（id 必须命中清单且 kind=kb，否则 404）
  const m = MATERIALS.find((x) => x.id === id && x.kind === 'kb')
  if (!m) return Response.json({ error: '资料不存在' }, { status: 404 })

  const path = join(KB_DIR, `${m.file}.md`)
  if (!existsSync(path)) return Response.json({ error: '文件缺失' }, { status: 404 })

  try {
    const content = readFileSync(path, 'utf-8')
    return Response.json({ id: m.id, title: m.title, content })
  } catch {
    return Response.json({ error: '读取失败' }, { status: 500 })
  }
}
