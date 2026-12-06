'use client'

// 手机底部导航（sm 以下显示，桌面隐藏）：首页 / 博学楼 / 笃行楼 / 辉光苑 / 校史馆
// 桌面端 sm:hidden 不占位；安全区适配 iPhone 底部横条
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BedDouble, BookOpen, Building2, GraduationCap, Home } from 'lucide-react'

const TABS = [
  { href: '/', label: '首页', icon: Home },
  { href: '/learning', label: '博学楼', icon: GraduationCap },
  { href: '/office', label: '笃行楼', icon: Building2 },
  { href: '/dorm', label: '辉光苑', icon: BedDouble },
  { href: '/heritage', label: '校史馆', icon: BookOpen },
] as const

export default function MobileNav() {
  const path = usePathname() ?? ''
  const seg = '/' + path.split('/').filter(Boolean).slice(-1)[0]
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-[#e8e1d6] bg-[#fbf8f2]/95 backdrop-blur sm:hidden">
      <ul
        className="mx-auto flex max-w-md items-stretch justify-around px-2"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.25rem)' }}
      >
        {TABS.map((t) => {
          const active = seg === t.href || (t.href === '/' && (seg === '/ai' || seg === '/'))
          const Icon = t.icon
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] transition ${
                  active ? 'text-[#b45309] font-semibold' : 'text-slate-400 active:text-slate-700'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'scale-110' : ''} transition`} />
                <span>{t.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
