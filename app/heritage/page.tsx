import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, BookOpen, Landmark, MapPin, Music2, Sun } from 'lucide-react'
import { BUILDING_STORY, SCHOOL, TIMELINE } from '@/lib/school-config'

export const metadata = {
  title: '校史馆 · 阳光学苑',
  description: '刚健笃实，辉光日新——阳光学院校训、校史、校徽与一校两区。',
}

export default function HeritagePage() {
  return (
    <div className="min-h-screen bg-[#f7f3ea]">
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-[#e3d6c2] bg-white px-3 py-1 text-xs text-slate-500 shadow-sm transition hover:text-[#8a4a12]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> 返回 3D 校园
        </Link>

        {/* 题头 */}
        <header className="relative overflow-hidden rounded-3xl bg-[#243631] px-6 py-10 text-[#f5ead8] shadow-lg sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-10 -top-16 h-60 w-60 rounded-full bg-[#f2a03d]/20 blur-3xl" />
          <div className="relative">
            <p className="flex items-center gap-2 text-[11px] font-medium tracking-[0.24em] text-[#e5b567]">
              <Landmark className="h-3.5 w-3.5" /> 阳光学院 · 校史馆
            </p>
            <h1 className="mt-3 font-serif text-3xl font-bold tracking-[0.12em] sm:text-5xl">刚健笃实，辉光日新</h1>
            <p className="mt-2 text-sm text-[#c9bfa8]">校训 · 出自{SCHOOL.mottoSource}</p>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#ded6c3]">{SCHOOL.mottoReading}</p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[11.5px] text-[#b9b2a1]">
              <span>创办 · 2001</span>
              <span className="text-white/20">|</span>
              <span>转设 · 2015</span>
              <span className="text-white/20">|</span>
              <span>校歌 · {SCHOOL.song}</span>
            </div>
          </div>
        </header>

        {/* 校训四解 */}
        <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SCHOOL.mottoWords.map((w, i) => (
            <div key={w.word} className="rounded-2xl border border-[#e8e1d6] bg-white p-5">
              <div className="flex items-baseline justify-between">
                <span className="font-serif text-xl font-bold tracking-[0.18em] text-[#a34d0d]">{w.word}</span>
                <span className="font-serif text-xs text-[#d8c6a8]">0{i + 1}</span>
              </div>
              <p className="mt-2 text-[12.5px] leading-6 text-slate-500">{w.text}</p>
            </div>
          ))}
        </section>

        {/* 校史长卷 */}
        <section className="mt-8 rounded-3xl border border-[#e8e1d6] bg-[#fbf8f2] p-6 sm:p-8">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.24em] text-[#b45309]">校史 · 大事记</p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#243b36]">从闽江畔到滨海新城</h2>
            </div>
            <span className="hidden text-[11px] text-slate-400 sm:block">2001 — 2026</span>
          </div>

          <div className="relative mt-7 space-y-0">
            <div className="absolute left-[52px] top-2 bottom-2 w-px bg-gradient-to-b from-[#e0a04a]/70 via-[#e8e1d6] to-transparent sm:left-[64px]" />
            {TIMELINE.map((t) => (
              <div key={t.year} className="relative flex gap-4 pb-6 last:pb-0">
                <div className="w-[76px] shrink-0 text-right sm:w-[88px]">
                  <div className="font-serif text-2xl font-bold text-[#b45309]">{t.year}</div>
                  <div className="mt-0.5 text-[10px] tracking-wider text-slate-400">{t.tag}</div>
                </div>
                <div className="relative z-10 mt-2 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[#f7f3ea] bg-[#d98a32] ring-1 ring-[#e0a04a]" />
                <div className="flex-1 rounded-2xl border border-[#eee4d4] bg-white p-4">
                  <h3 className="text-sm font-semibold text-slate-800">{t.title}</h3>
                  <p className="mt-1 text-[12.5px] leading-6 text-slate-500">{t.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 校徽 / 校歌 / 理念 */}
        <section className="mt-6 grid gap-4 lg:grid-cols-5">
          <div className="rounded-3xl border border-[#e8e1d6] bg-white p-6 lg:col-span-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.24em] text-[#b45309]">
              <Sun className="h-3.5 w-3.5" /> 校徽
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold text-[#243b36]">桔黄底色里，一轮上升的太阳</h2>
            <p className="mt-3 text-[12.5px] leading-7 text-slate-600">{SCHOOL.badge}</p>
            <div className="mt-4 rounded-2xl bg-[#faf6ee] p-4 text-[12px] leading-6 text-slate-500">
              校徽中的波浪线，一头连着闽江三江口，一头连着马尾船政文化；三条曲线向上盘旋，组成「阳健不息，光华恒升」的旭日。
            </div>
          </div>

          <div className="grid gap-4 lg:col-span-2">
            <div className="rounded-3xl border border-[#e8e1d6] bg-[#243631] p-5 text-[#f5ead8]">
              <p className="flex items-center gap-1.5 text-[10px] tracking-[0.24em] text-[#e5b567]">
                <Music2 className="h-3.5 w-3.5" /> 校歌
              </p>
              <h3 className="mt-1 font-serif text-lg font-bold">{SCHOOL.song}</h3>
              <p className="mt-2 text-[12px] leading-6 text-[#cfc7b4]">
                一校两区同唱一首歌。歌名里有两个词，也是这所学校最朴素的两件事：有阳光，有梦想。
              </p>
            </div>
            <div className="rounded-3xl border border-[#e8e1d6] bg-white p-5">
              <p className="text-[10px] tracking-[0.24em] text-[#b45309]">办学理念</p>
              <h3 className="mt-1 font-serif text-lg font-bold text-[#243b36]">{SCHOOL.philosophy}</h3>
              <dl className="mt-3 space-y-2 text-[12px] text-slate-600">
                <div className="flex gap-2"><dt className="w-12 shrink-0 text-slate-400">校风</dt><dd>{SCHOOL.schoolSpirit}</dd></div>
                <div className="flex gap-2"><dt className="w-12 shrink-0 text-slate-400">教风</dt><dd>{SCHOOL.teachingSpirit}</dd></div>
                <div className="flex gap-2"><dt className="w-12 shrink-0 text-slate-400">学风</dt><dd>{SCHOOL.studySpirit}</dd></div>
                <div className="flex gap-2"><dt className="w-12 shrink-0 text-slate-400">目标</dt><dd>{SCHOOL.goal}</dd></div>
              </dl>
            </div>
          </div>
        </section>

        {/* 一校两区 */}
        <section className="mt-6 rounded-3xl border border-[#e8e1d6] bg-white p-6 sm:p-8">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.24em] text-[#b45309]">
            <MapPin className="h-3.5 w-3.5" /> 一校两区
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#243b36]">马尾校本部 · 长乐滨海校区</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {SCHOOL.campuses.map((c) => (
              <div key={c.name} className="rounded-2xl bg-[#faf6ee] p-5">
                <h3 className="text-sm font-semibold text-slate-800">{c.name}</h3>
                <p className="mt-0.5 text-[11px] text-[#a34d0d]">{c.addr}</p>
                <p className="mt-2 text-[12.5px] leading-6 text-slate-500">{c.note}</p>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <p className="text-[11px] font-medium text-slate-400">滨海校区地标</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SCHOOL.landmarks.map((l) => (
                <span key={l} className="rounded-full border border-[#eee4d4] bg-white px-2.5 py-1 text-[11px] text-slate-500">
                  {l}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 三栋楼的命名故事 */}
        <section className="mt-6 rounded-3xl border border-[#e8e1d6] bg-[#fbf8f2] p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.24em] text-[#b45309]">本地版 · 楼名说明</p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#243b36]">把校训写进三栋楼</h2>
            </div>
            <span className="text-[10px] text-slate-400">楼名取自滨海校区真实教学楼 / 书院，非官方命名解释</span>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {BUILDING_STORY.map((b) => (
              <Link key={b.id} href={`/${b.id === 'learning' ? 'learning' : b.id === 'office' ? 'office' : 'dorm'}`} className="group rounded-2xl border border-[#eee4d4] bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-bold text-[#a34d0d]">{b.name}</h3>
                  <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-[#a34d0d]" />
                </div>
                <p className="mt-0.5 text-[10.5px] text-slate-400">{b.real}</p>
                <p className="mt-2 border-l-2 border-[#e0a04a]/60 pl-2 font-serif text-[11.5px] leading-5 text-[#7a5b36]">{b.line}</p>
                <p className="mt-2 text-[12px] leading-6 text-slate-500">{b.note}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* 数据来源 */}
        <section className="mt-6 rounded-3xl border border-[#e8e1d6] bg-white p-6">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.24em] text-[#b45309]">
            <BookOpen className="h-3.5 w-3.5" /> 资料出处
          </p>
          <p className="mt-2 text-[12px] leading-6 text-slate-500">
            校训、校史、校徽、校歌与校园信息均取自阳光学院官网公开页面；本页为个人本地练习版，非学校官方应用，不用于任何比赛提交。
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
            {SCHOOL.sources.map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="text-[11.5px] text-[#a34d0d] hover:underline">
                {s.label} ↗
              </a>
            ))}
          </div>
        </section>

        <footer className="py-8 text-center text-[10.5px] text-slate-400">
          阳光学苑 · 刚健笃实，辉光日新 · 本地运行，数据不出本机
        </footer>
      </main>
    </div>
  )
}
