import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { BUILDINGS, type BuildingId } from '@/lib/campus-config'

// 明亮学院风主题（每栋楼一个色相：博学楼晨光橙 / 辉光苑暖金 / 笃行楼松石绿）
const THEMES: Record<BuildingId, { bar: string; chip: string; title: string; badge: string }> = {
  learning: { bar: 'bg-orange-500', chip: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200', title: 'text-orange-700', badge: 'bg-orange-50 text-orange-700' },
  dorm: { bar: 'bg-amber-500', chip: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', title: 'text-amber-700', badge: 'bg-amber-50 text-amber-700' },
  office: { bar: 'bg-teal-600', chip: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200', title: 'text-teal-700', badge: 'bg-teal-50 text-teal-700' },
}

// 楼层页通用骨架（明亮学院风）：浅色画布 + 白卡 + 楼栋彩色点缀；.campus-light 作用域把模块内暗色类翻转为浅色
export default function BuildingPage({ id, children }: { id: BuildingId; children?: React.ReactNode }) {
  const b = BUILDINGS.find((x) => x.id === id)
  if (!b) return null
  const t = THEMES[id]

  return (
    <div className="campus-light min-h-screen bg-[#f7f3ea]">
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-500 shadow-sm transition hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> 返回 3D 校园
        </Link>

        {/* 页头：白卡 + 楼栋色条 + 色相徽章 */}
        <header className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className={`absolute inset-y-0 left-0 w-1.5 ${t.bar}`} />
          <div className="flex items-center gap-4 p-6 sm:p-8">
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-3xl ${t.chip}`}>{b.emoji}</span>
            <div>
              <h1 className={`text-2xl font-bold sm:text-3xl ${t.title}`}>{b.name}</h1>
              <p className="mt-1 text-sm text-slate-500">{b.tagline}</p>
              <p className="mt-1 text-[11px] text-slate-400">{b.realName} · 校训意象：{b.mottoLine}</p>
            </div>
          </div>
        </header>

        {/* 功能卡片区：白卡 + 悬浮微抬 */}
        <section className="mt-5 grid gap-4 sm:grid-cols-2">
          {b.features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <h3 className="text-base font-semibold text-slate-800">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{f.desc}</p>
              <div className="mt-3 flex items-center gap-2 text-xs">
                <span className={`rounded-full px-2.5 py-0.5 font-medium ${t.badge}`}>{f.tech}</span>
              </div>
            </div>
          ))}
        </section>

        {/* 模块区：实装功能（.campus-light 让模块卡片自动转浅色） */}
        {children && (
          <section className="mt-8">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-400">
              <span className={`h-1.5 w-1.5 rounded-full ${t.bar}`} />
              功能模块
            </h2>
            {children}
          </section>
        )}
      </main>
    </div>
  )
}