'use client'

import Link from 'next/link'
import { ArrowRight, BookOpen, GraduationCap, Landmark, MapPin, Quote, Sun } from 'lucide-react'
import dynamic from 'next/dynamic'
import { BUILDINGS } from '@/lib/campus-config'
import { BUILDING_STORY, SCHOOL, TIMELINE } from '@/lib/school-config'
import RoleCard from '@/components/RoleCard'
import { useAuth } from '@/components/AuthProvider'

const CampusMap = dynamic(() => import('@/components/campus/CampusMap'), { ssr: false })

// 三栋楼与校训/学风的对应（首页卡片用短句，完整解释在 /heritage）
const BUILDING_LINE: Record<string, string> = {
  learning: '学风 · 明德弘毅 乐学善行',
  office: '校训 · 刚健笃实',
  dorm: '校训 · 辉光日新',
}

export default function Home() {
  const { user } = useAuth()
  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      {/* 晨光 3D 校园：日间场景 + 校训石 */}
      <section className="relative h-[52vh] min-h-[360px] overflow-hidden rounded-3xl border border-[#e3d6c2] bg-[#dcecf5] shadow-xl shadow-orange-900/5 sm:h-[72vh] sm:min-h-[480px]">
        <CampusMap />

        {/* 顶部标题：不遮挡建筑 */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-1.5 px-4 pt-5 text-center sm:pt-7">
          <span className="rounded-full border border-white/70 bg-white/70 px-3 py-1 text-[10px] font-medium tracking-[0.18em] text-[#8a5a2b] backdrop-blur sm:text-[11px]">
            阳光学院 · 校训主题 3D 校园
          </span>
          <h1 className="mt-1 font-serif text-[26px] font-bold tracking-[0.08em] text-[#243b36] drop-shadow-[0_1px_0_rgba(255,255,255,0.7)] sm:text-4xl">
            刚健笃实 · 辉光日新
          </h1>
          <p className="text-[11px] tracking-[0.3em] text-[#4b5f58] sm:text-sm">
            博学楼 · 笃行楼 · 辉光苑
          </p>
          <p className="text-[9px] text-[#6b7a72] sm:text-[10px]">
            拖拽旋转 · 滚轮缩放 · 点楼进入 · 广场中央是校训石
          </p>
        </div>

        <Link
          href="/heritage"
          className="absolute bottom-3 right-3 hidden items-center gap-1.5 rounded-full border border-[#d9b98f] bg-white/80 px-3 py-1.5 text-[11px] text-[#8a4a12] backdrop-blur transition hover:bg-white sm:flex"
        >
          <BookOpen className="h-3 w-3" /> 进校史馆
        </Link>
      </section>

      {/* 角色卡：登录后展示匹配结果，未登录则引导注册 */}
      <RoleCard />

      {/* 校训带：深松绿底 + 金色字 */}
      <section className="relative mt-6 overflow-hidden rounded-3xl bg-[#243631] px-6 py-8 text-[#f5ead8] shadow-lg shadow-emerald-950/10 sm:px-10 sm:py-10">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-[#f2a03d]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-52 w-52 rounded-full bg-[#f2a03d]/10 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
            <Quote className="h-6 w-6 text-[#e5b567]" />
            <h2 className="font-serif text-2xl font-bold tracking-[0.12em] sm:text-3xl">刚健笃实，辉光日新</h2>
            <span className="text-xs text-[#c9bfa8]">校训 · 出自《周易·大畜》彖辞</span>
          </div>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[#d8d0bd]">{SCHOOL.mottoReading}</p>

          <div className="mt-6 grid gap-3 sm:grid-cols-4">
            {SCHOOL.mottoWords.map((w) => (
              <div key={w.word} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="font-serif text-lg font-bold tracking-[0.18em] text-[#e5b567]">{w.word}</div>
                <p className="mt-1.5 text-[12px] leading-6 text-[#cfc7b4]">{w.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-[#b9b2a1]">
            <span>办学理念 · {SCHOOL.philosophy}</span>
            <span className="hidden h-3 w-px bg-white/15 sm:block" />
            <span>校风 · {SCHOOL.schoolSpirit}</span>
            <span className="hidden h-3 w-px bg-white/15 sm:block" />
            <span>学风 · {SCHOOL.studySpirit}</span>
          </div>
        </div>
      </section>

      {/* 三栋楼 */}
      <section className="mt-8">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#b45309]">三栋楼 · 三处日常</p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#243b36]">把校训放进每天要走的路</h2>
          </div>
          <span className="hidden text-xs text-slate-500 sm:block">点卡片或 3D 楼体进入</span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {BUILDINGS.map((b) => {
            const story = BUILDING_STORY.find((s) => s.id === b.id)
            return (
              <Link key={b.id} href={b.route} className="group relative">
                <div
                  className="absolute -inset-px rounded-2xl opacity-0 blur-sm transition duration-500 group-hover:opacity-100"
                  style={{ background: `linear-gradient(135deg, ${b.color}33, transparent)` }}
                />
                <div className="relative h-full overflow-hidden rounded-2xl border border-[#e8e1d6] bg-white p-5 shadow-sm transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-md">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{b.emoji}</span>
                      <div>
                        <h3 className="text-base font-bold text-slate-800">{b.name}</h3>
                        <p className="text-[10px] text-slate-500">{story?.real || b.realName}</p>
                      </div>
                    </div>
                    <span className="h-2 w-2 rounded-full" style={{ background: b.color }} />
                  </div>

                  <p className="mb-3 rounded-lg bg-[#faf6ee] px-2.5 py-1.5 font-serif text-[11.5px] text-[#7a5b36]">
                    {BUILDING_LINE[b.id]}
                  </p>

                  <div className="space-y-1.5">
                    {b.features.slice(0, 3).map((f) => (
                      <div key={f.title} className="flex items-center gap-2 text-[12px] text-slate-600">
                        <span className="h-1 w-1 rounded-full" style={{ background: b.color }} />
                        <span className="flex-1">{f.title}</span>
                        <span className="text-[9px] text-slate-400">{f.tech.split('·')[0].trim()}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#f0e9dc] pt-3 text-[11px] text-slate-400">
                    <span>{b.tagline}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1 group-hover:text-[#b45309]" />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* 校史时间轴 */}
      <section className="mt-10 rounded-3xl border border-[#e8e1d6] bg-[#fbf8f2] p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.24em] text-[#b45309]">
              <Landmark className="h-3.5 w-3.5" /> 校史 · 2001—2026
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#243b36]">一所从闽江畔长起来的大学</h2>
          </div>
          <Link href="/heritage" className="text-xs font-medium text-[#a34d0d] hover:underline">
            完整校史馆 →
          </Link>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TIMELINE.map((t) => (
            <div key={t.year} className="relative rounded-2xl border border-[#eee4d4] bg-white p-4">
              <div className="flex items-baseline justify-between">
                <span className="font-serif text-2xl font-bold text-[#b45309]">{t.year}</span>
                <span className="rounded-full bg-[#fbe9d3] px-2 py-0.5 text-[10px] font-medium text-[#a34d0d]">
                  {t.tag}
                </span>
              </div>
              <h3 className="mt-1 text-sm font-semibold text-slate-800">{t.title}</h3>
              <p className="mt-1 text-[12px] leading-6 text-slate-500">{t.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 一校两区 + 校园地标 */}
      <section className="mt-6 grid gap-4 lg:grid-cols-5">
        <div className="rounded-3xl border border-[#e8e1d6] bg-white p-6 lg:col-span-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.24em] text-[#b45309]">
            <MapPin className="h-3.5 w-3.5" /> 一校两区
          </p>
          <h2 className="mt-1 font-serif text-xl font-bold text-[#243b36]">马尾的船政文脉，长乐的海风新校区</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {SCHOOL.campuses.map((c) => (
              <div key={c.name} className="rounded-2xl bg-[#faf6ee] p-4">
                <h3 className="text-sm font-semibold text-slate-800">{c.name}</h3>
                <p className="mt-0.5 text-[11px] text-[#a34d0d]">{c.addr}</p>
                <p className="mt-2 text-[12px] leading-6 text-slate-500">{c.note}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {SCHOOL.landmarks.map((l) => (
              <span key={l} className="rounded-full border border-[#eee4d4] bg-white px-2.5 py-1 text-[11px] text-slate-500">
                {l}
              </span>
            ))}
          </div>
        </div>

        <div className="grid gap-4 lg:col-span-2">
          <div className="rounded-3xl border border-[#e8e1d6] bg-[#243631] p-5 text-[#f5ead8]">
            <p className="text-[10px] tracking-[0.24em] text-[#e5b567]">校徽 · 校歌</p>
            <h3 className="mt-1 font-serif text-lg font-bold">阳健不息，光华恒升</h3>
            <p className="mt-2 text-[12px] leading-6 text-[#cfc7b4]">{SCHOOL.badge}</p>
            <p className="mt-3 text-[12px] text-[#e5b567]">校歌 · {SCHOOL.song}</p>
          </div>
          <div className="rounded-3xl border border-[#e8e1d6] bg-white p-5">
            <p className="flex items-center gap-1.5 text-[10px] tracking-[0.24em] text-[#b45309]">
              <Sun className="h-3.5 w-3.5" /> 今天的阳光学院
            </p>
            <ul className="mt-2 space-y-1.5">
              {SCHOOL.facts.slice(5).map((f) => (
                <li key={f} className="flex gap-2 text-[12px] leading-6 text-slate-600">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#e0a04a]" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 页脚 */}
      <footer className="mt-8 border-t border-[#e8e1d6] pt-5 text-[11px] leading-6 text-slate-400">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <GraduationCap className="h-3.5 w-3.5 text-[#c98a3c]" />
          <span>阳光学苑 · 个人本地练习版，非阳光学院官方应用</span>
          <span className="text-slate-300">|</span>
          <span>校训/校史/校园信息取自学校官网公开资料</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-slate-400">
          {SCHOOL.sources.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="hover:text-[#a34d0d] hover:underline">
              {s.label}
            </a>
          ))}
        </div>
        <p className="mt-2 text-center text-[10px] text-slate-300">
          本地 Ollama · RAG（bge-m3）· Three.js / R3F · Next.js 14 · 数据不出本机
        </p>
      </footer>
    </main>
  )
}