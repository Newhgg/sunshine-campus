// RAG 检索评测（50 条 Q&A，测召回质量，对应 RAG 6% + 方案有效 5% + 评测报告提交物）
// 数据流：加载 rag-qa.json → 逐条 retrieveKb(q,3) → 判定期望来源是否在 Top-3 → 汇总 recall@3
// 只测检索（不跑 LLM 生成），快、零云端额度；答辩可现场演示"检索准确率"
export const runtime = 'nodejs'

import { readFileSync } from 'fs'
import { join } from 'path'
import { retrieveKb } from '@/lib/agent/kb-retriever'

interface QA {
  q: string
  src: string
}

export async function GET() {
  const qa = JSON.parse(readFileSync(join(process.cwd(), 'lib/data/eval/rag-qa.json'), 'utf-8')) as QA[]

  let hit = 0
  const bySrc: Record<string, { total: number; hit: number }> = {}
  const modes: Record<string, number> = {}
  const perQ: Array<{ q: string; expect: string; got: string[]; hit: boolean }> = []

  for (const item of qa) {
    const got = await retrieveKb(item.q, 3)
    const sources = got.map((g) => g.source)
    const isHit = sources.includes(item.src)
    if (isHit) hit += 1
    got.forEach((g) => {
      modes[g.mode] = (modes[g.mode] ?? 0) + 1
    })
    bySrc[item.src] ??= { total: 0, hit: 0 }
    bySrc[item.src].total += 1
    if (isHit) bySrc[item.src].hit += 1
    perQ.push({ q: item.q, expect: item.src, got: sources, hit: isHit })
  }

  return Response.json({
    total: qa.length,
    hit,
    recallAt3: Number(((hit / qa.length) * 100).toFixed(1)),
    bySource: Object.fromEntries(
      Object.entries(bySrc).map(([k, v]) => [k, { ...v, recall: Number(((v.hit / v.total) * 100).toFixed(0)) }]),
    ),
    modeDistribution: modes,
    perQuestion: perQ,
  })
}
