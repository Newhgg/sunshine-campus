'use client'

// 全站登录态 Hook（Context）
// 负责：读取/保存当前登录用户、开关登录弹窗、把画像传给 AI
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { UserProfile } from '@/lib/user-profile'
import { buildUserContext, getRole, matchRole } from '@/lib/user-profile'
import { clearSession, getSessionProfile, setSession, updateProfile } from '@/lib/auth-store'

const SKIP_TOUR_KEY = 'yango_tour_skipped_v1'

interface AuthCtx {
  user: UserProfile | null
  role: ReturnType<typeof getRole>
  open: boolean
  setOpen: (v: boolean) => void
  login: (p: UserProfile) => void
  logout: () => void
  saveProfile: (p: UserProfile) => void
  /** 给 AI 用的个性化上下文（未登录返回空串） */
  aiContext: string
  /** 关闭弹窗并记住"不再自动弹出" */
  skipTour: () => void
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)

  // 首次挂载读一次会话
  useEffect(() => {
    const p = getSessionProfile()
    setUser(p)
    setReady(true)
    // 首次访问（没登录过、也没跳过引导）→ 自动弹出注册弹窗
    if (!p && !localStorage.getItem(SKIP_TOUR_KEY)) {
      const t = setTimeout(() => setOpen(true), 900)
      return () => clearTimeout(t)
    }
  }, [])

  const login = useCallback((p: UserProfile) => {
    setSession(p.username)
    setUser(p)
  }, [])

  const skipTour = useCallback(() => {
    try {
      localStorage.setItem(SKIP_TOUR_KEY, '1')
    } catch {
      /* ignore */
    }
    setOpen(false)
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const saveProfile = useCallback((p: UserProfile) => {
    updateProfile(p)
    setUser(p)
  }, [])

  const value = useMemo<AuthCtx>(() => {
    const m = user ? matchRole(user) : null
    return {
      user,
      role: getRole(m?.roleId ?? 'steady_walker'),
      open,
      setOpen,
      login,
      logout,
      saveProfile,
      aiContext: user ? buildUserContext(user) : '',
      skipTour,
    }
  }, [user, open, login, logout, saveProfile, skipTour])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth(): AuthCtx {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth 必须在 AuthProvider 内使用')
  return c
}