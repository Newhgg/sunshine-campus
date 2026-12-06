'use client'

// 我的角色卡：登录后在首页展示当前角色定位、匹配理由、推荐落点
// 未登录时展示引导卡（点一下就弹注册弹窗）
import Link from 'next/link'
import { ArrowRight, Check, LogIn, Sparkles, Target } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import { getRole, matchRole } from '@/lib/user-profile'

export default function RoleCard() {
  const { user, role, setOpen } = useAuth()

  if (!user) {
    return (
      <section className="mt-8 overflow-hidden rounded-3xl border border-[#e3d6c2] bg-white shadow-sm">
        <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#fbe9d3] text-2xl">
              🎯
            </span>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.22em] text-[#b45309]">个性化</p>
              <h2 className="mt-1 font-serif text-xl font-bold text-[#243b36]">
                填一份画像，系统给你匹配最合适的角色
              </h2>
              <p className="mt-1.5 max-w-xl text-[12.5px] leading-6 text-slate-500">
                告诉我们你的身份、目标、强弱科目和作息，系统会算出你更适合「班级掌舵人」还是「绩点攻坚手」，
                并把首页推荐、AI 回答侧重一并调成你的版本。账号只存在这台设备上。
              </p>
            </div>
          </div>
          <button
            onClick={() => setOpen(true)}
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#2f6f6a] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1f4f4b]"
          >
            <LogIn className="h-4 w-4" />
            登录 / 注册
          </button>
        </div>
      </section>
    )
  }

  const m = matchRole(user)

  return (
    <section className="mt-8 overflow-hidden rounded-3xl border border-[#e3d6c2] bg-white shadow-sm">
      <div className="grid gap-0 lg:grid-cols-5">
        {/* 左：角色卡 */}
        <div className="relative overflow-hidden p-6 lg:col-span-3 lg:p-8" style={{ background: role.bg }}>
          <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/40 blur-3xl" />
          <div className="relative">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.22em] text-[#8a5a2b]">
              <Sparkles className="h-3.5 w-3.5" /> 已为你匹配的角色定位
            </p>
            <div className="mt-3 flex items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/70 text-3xl shadow-sm">
                {role.emoji}
              </span>
              <div className="min-w-0">
                <h2 className="font-serif text-2xl font-bold text-[#243b36]">{role.name}</h2>
                <p className="mt-0.5 text-[12.5px] text-[#7a5b36]">
                  {user.nick} · {user.grade}
                  {user.major}
                </p>
              </div>
            </div>
            <p className="mt-3 text-[12.5px] leading-6 text-[#5a4a30]">{role.desc}</p>

            {user.goal && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/70 px-2.5 py-1.5 text-[12px] text-[#7a5b36]">
                <Target className="h-3.5 w-3.5" />
                当前目标：{user.goal}
              </p>
            )}
          </div>
        </div>

        {/* 右：匹配理由 + 推荐 */}
        <div className="border-t border-[#e3d6c2] p-6 lg:col-span-2 lg:border-l lg:border-t-0 lg:p-8">
          <p className="text-[11px] font-medium text-slate-500">系统这样判断的</p>
          <ul className="mt-2 space-y-1.5">
            {m.reasons.length > 0 ? (
              m.reasons.map((r, i) => (
                <li key={i} className="flex gap-2 text-[12px] leading-5 text-slate-600">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  {r}
                </li>
              ))
            ) : (
              <li className="text-[12px] text-slate-500">按你的整体画像综合判断</li>
            )}
          </ul>

          <p className="mt-4 text-[11px] font-medium text-slate-500">你的推荐落点</p>
          <Link
            href={role.home}
            className="mt-2 flex items-center justify-between rounded-xl border border-[#e8e1d6] bg-[#faf6ee] px-3.5 py-2.5 transition hover:border-[#d98a32]"
          >
            <span className="text-[12.5px] font-semibold text-[#7a4a12]">
              {role.home === '/office'
                ? '笃行楼 · 班务工具'
                : role.home === '/dorm'
                  ? '辉光苑 · 生活工具'
                  : '博学楼 · 学习工具'}
            </span>
            <ArrowRight className="h-4 w-4 text-[#d98a32]" />
          </Link>

          <button
            onClick={() => setOpen(true)}
            className="mt-2 w-full rounded-xl border border-[#e8e1d6] bg-white px-3.5 py-2 text-[12px] text-slate-600 transition hover:border-[#d98a32] hover:text-[#8a4a12]"
          >
            修改画像 / 重新匹配
          </button>
        </div>
      </div>
    </section>
  )
}
