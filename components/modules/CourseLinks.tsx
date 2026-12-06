'use client'

// 课程资料导航（三班学习平台「课程库 / 编程库」升级版接入）
// 只收录名师 / 国家级精品课 / 官方平台，链接逐条检索验证，点击直接跳转
import { useMemo, useState } from 'react'
import { ArrowUpRight, BookOpen, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { COURSE_GROUPS } from '@/lib/data/course-links'

const PLATFORM_TONE: Record<string, { chip: string; icon: string }> = {
  'B 站': { chip: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200', icon: '📺' },
  '官方平台': { chip: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200', icon: '🏛️' },
  '刷题': { chip: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200', icon: '💻' },
  '开源': { chip: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200', icon: '📦' },
  'AI 模型': { chip: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', icon: '🧠' },
  'AI 应用': { chip: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200', icon: '🤖' },
  '文档': { chip: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200', icon: '📖' },
  '校园平台': { chip: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200', icon: '🏫' },
}

// 分组标签词，用于搜索/筛选
const ALL_TAGS = ['全部', 'B 站', '官方平台', '刷题', '开源', 'AI 模型', 'AI 应用', '文档', '校园平台']

export default function CourseLinks() {
  const [platform, setPlatform] = useState('全部')

  const groups = useMemo(() => {
    return COURSE_GROUPS.map((g) => ({
      ...g,
      courses: g.courses.filter((c) => platform === '全部' || c.platform === platform),
    })).filter((g) => g.courses.length > 0)
  }, [platform])

  const total = groups.reduce((n, g) => n + g.courses.length, 0)

  return (
    <div className="rounded-2xl border border-[#e8e1d6] bg-white p-5 shadow-sm">
      {/* 头部 */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-[#a34d0d]">
            <BookOpen className="h-4 w-4" /> 课程资料导航
          </h3>
          <p className="mt-0.5 text-[12px] text-slate-500">
            三班课程库升级接入 · 名师 / 国家级精品课 / 官方平台 · 点击直达
          </p>
        </div>
        <Badge variant="outline" className="border-[#e0a04a]/50 text-[10px] text-[#8a4a12]">
          <Sparkles className="mr-1 h-2.5 w-2.5" />共 {total} 门
        </Badge>
      </div>

      {/* 平台筛选 */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {ALL_TAGS.map((t) => (
          <button
            key={t}
            onClick={() => setPlatform(t)}
            className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
              platform === t
                ? 'border-[#e08a2c] bg-[#fbe9d3] font-semibold text-[#8a4a12]'
                : 'border-[#eee4d4] bg-white text-slate-500 hover:border-[#e0a04a]/50 hover:text-[#8a4a12]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* 分组卡片 */}
      <div className="mt-4 space-y-5">
        {groups.map((g) => (
          <div key={g.id}>
            <div className="mb-2 flex items-center gap-2">
              <span className="text-lg">{g.emoji}</span>
              <h4 className="text-sm font-semibold text-slate-800">{g.name}</h4>
              <span className="text-[10px] text-slate-400">{g.subtitle}</span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {g.courses.map((c) => {
                const tone = PLATFORM_TONE[c.platform] || PLATFORM_TONE['官方平台']
                return (
                  <a
                    key={c.title}
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col rounded-xl border border-[#eee4d4] bg-[#faf7f1] p-3.5 transition hover:-translate-y-0.5 hover:border-[#e0a04a]/60 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h5 className="text-[13px] font-semibold leading-5 text-slate-800">{c.title}</h5>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:text-[#a34d0d]" />
                    </div>

                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="text-[12px]">{tone.icon}</span>
                      <span className="truncate">{c.teacher}</span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 ${tone.chip}`}>{c.platform}</span>
                      <span className="rounded-full bg-[#f0e9dc] px-2 py-0.5 text-[10px] text-[#8a6a45]">{c.quality}</span>
                      <span className="rounded-full bg-[#f7f3ea] px-2 py-0.5 text-[10px] text-slate-400">{c.play}</span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-[11.5px] leading-5 text-slate-500">{c.desc}</p>
                  </a>
                )
              })}
            </div>
          </div>
        ))}
        {total === 0 && (
          <div className="py-10 text-center text-[13px] text-slate-400">该平台下暂无课程</div>
        )}
      </div>

      <p className="mt-4 rounded-lg bg-[#faf7f1] px-3 py-2 text-[11px] text-slate-400">
        链接均来自官方平台 / 名师课程，点击在新标签打开；课程资料仅作学习导航，视频版权归原作者所有。
      </p>
    </div>
  )
}