'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, Boxes, Building2, GraduationCap, Home, LogIn, LogOut, Moon, Settings2 } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import AuthModal from '@/components/AuthModal'

// 全站顶栏：阳光学院本地版（暖白底 + 校训橙）
// 桌面粘性吸顶；手机隐藏（手机走 MobileNav 底栏，避免顶底双重占位）
const NAV: Array<{ href: string; label: string; icon: typeof Home }> = [
  { href: '/', label: '首页', icon: Home },
  { href: '/learning', label: '博学楼', icon: GraduationCap },
  { href: '/office', label: '笃行楼', icon: Building2 },
  { href: '/dorm', label: '辉光苑', icon: Boxes },
  { href: '/heritage', label: '校史馆', icon: BookOpen },
]

export default function AppBar() {
  const path = usePathname() ?? ''
  // 取末段做高亮判定（basePath 不影响末段匹配）
  const seg = '/' + path.split('/').filter(Boolean).slice(-1)[0]
  const { user, role, open, setOpen, login, logout, skipTour } = useAuth()

  return (
    <>
      <header className="sticky top-0 z-40 hidden border-b border-[#e8e1d6] bg-[#fbf8f2]/85 backdrop-blur-md sm:block">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5 text-sm font-bold text-slate-800">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-[#f2a03d] to-[#d9701f] text-[11px] font-black text-white shadow-sm shadow-orange-500/30">
              阳光
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-[15px] tracking-wide">阳光学苑</span>
              <span className="text-[9px] font-normal tracking-[0.18em] text-slate-400">YANGO · 三栋楼</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <nav className="flex items-center gap-0.5">
              {NAV.map((n) => {
                const active = seg === n.href || (n.href === '/' && (seg === '/ai' || seg === '/'))
                const Icon = n.icon
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition ${
                      active
                        ? 'bg-[#fbe9d3] text-[#a34d0d] font-semibold'
                        : 'text-slate-500 hover:bg-[#f3ede2] hover:text-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {n.label}
                  </Link>
                )
              })}
              <Link
                href="/pro"
                className="ml-1 flex items-center gap-1 rounded-lg border border-[#e8c9a6] px-2.5 py-1.5 text-xs text-[#a34d0d] transition hover:bg-[#fbe9d3]"
              >
                <Moon className="h-3.5 w-3.5" />
                进阶 3D
              </Link>
            </nav>

            {/* 登录区：未登录显示按钮，已登录显示头像+昵称+角色 */}
            {user ? (
              <div className="flex items-center gap-2 border-l border-[#e8e1d6] pl-3">
                <button
                  onClick={() => setOpen(true)}
                  className="group flex items-center gap-2 rounded-lg px-1.5 py-1 transition hover:bg-[#f3ede2]"
                  title="点击修改画像（会重新匹配角色）"
                >
                  <span
                    className="grid h-7 w-7 place-items-center rounded-lg text-sm"
                    style={{ background: role.bg }}
                  >
                    {role.emoji}
                  </span>
                  <span className="flex flex-col items-start leading-tight">
                    <span className="text-[12px] font-semibold text-slate-700">{user.nick}</span>
                    <span className="text-[9.5px]" style={{ color: role.color }}>
                      {role.name}
                    </span>
                  </span>
                  <Settings2 className="h-3.5 w-3.5 text-slate-400 opacity-0 transition group-hover:opacity-100" />
                </button>
                <button
                  onClick={logout}
                  title="退出登录"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-[#f3ede2] hover:text-slate-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-[#2f6f6a] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1f4f4b]"
              >
                <LogIn className="h-3.5 w-3.5" />
                登录 / 注册
              </button>
            )}
          </div>
        </div>
      </header>

      <AuthModal
        open={open}
        onClose={() => setOpen(false)}
        onLogin={login}
        onSkip={skipTour}
      />
    </>
  )
}