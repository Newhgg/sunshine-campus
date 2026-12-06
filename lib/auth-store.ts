'use client'

// 本地账号存储（localStorage，不连服务器、不上传任何数据）
// 数据结构：yango_users_v1 = { [username]: { passwordHash, profile } }
// 密码只做本地哈希（简单摘要），只为避免明文躺在 localStorage 里，不承担安全职责。
// 说明：这是本地练习版，没有真正的服务端认证，任何人都能打开浏览器开发者工具查看。

import type { UserProfile } from '@/lib/user-profile'

const USERS_KEY = 'yango_users_v1'
const SESSION_KEY = 'yango_session_v1'

export interface StoredUser {
  username: string
  /** 简单哈希（非安全，仅防明文） */
  passHash: string
  profile: UserProfile
}

/** 简易字符串哈希（FNV-1a 变体）——只为避免明文存储 */
export function hashPass(pass: string): string {
  let h = 0x811c9dc5
  const s = pass + '::yango'
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = (h * 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

function readUsers(): Record<string, StoredUser> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(USERS_KEY)
    return raw ? (JSON.parse(raw) as Record<string, StoredUser>) : {}
  } catch {
    return {}
  }
}

function writeUsers(u: Record<string, StoredUser>) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(u))
  } catch {
    /* 只读环境忽略 */
  }
}

export function getUserCount(): number {
  return Object.keys(readUsers()).length
}

export function userExists(username: string): boolean {
  return !!readUsers()[username.trim().toLowerCase()]
}

export function registerUser(username: string, password: string, profile: Omit<UserProfile, 'id' | 'username' | 'createdAt'>): { ok: boolean; error?: string } {
  const key = username.trim().toLowerCase()
  if (key.length < 2) return { ok: false, error: '用户名至少 2 个字符' }
  if (password.length < 4) return { ok: false, error: '密码至少 4 位' }
  const users = readUsers()
  if (users[key]) return { ok: false, error: '这个用户名已经注册过了，换一个或直接登录' }
  const full: UserProfile = {
    ...profile,
    id: 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    username: username.trim(),
    createdAt: Date.now(),
  }
  users[key] = { username: full.username, passHash: hashPass(password), profile: full }
  writeUsers(users)
  setSession(full.username)
  return { ok: true }
}

export function loginUser(username: string, password: string): { ok: boolean; error?: string; profile?: UserProfile } {
  const key = username.trim().toLowerCase()
  const users = readUsers()
  const u = users[key]
  if (!u) return { ok: false, error: '没有这个用户名，先注册一个吧' }
  if (u.passHash !== hashPass(password)) return { ok: false, error: '密码不对，再想想' }
  setSession(u.username)
  return { ok: true, profile: u.profile }
}

export function setSession(username: string) {
  try {
    localStorage.setItem(SESSION_KEY, username.trim())
  } catch {
    /* ignore */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    /* ignore */
  }
}

/** 读取当前登录用户（未登录返回 null） */
export function getSessionProfile(): UserProfile | null {
  if (typeof window === 'undefined') return null
  try {
    const key = localStorage.getItem(SESSION_KEY)
    if (!key) return null
    return readUsers()[key]?.profile ?? null
  } catch {
    return null
  }
}

/** 更新当前用户画像（改完自动保存） */
export function updateProfile(profile: UserProfile): void {
  const users = readUsers()
  const key = profile.username.trim().toLowerCase()
  if (!users[key]) return
  users[key].profile = { ...profile, updatedAt: Date.now() } as UserProfile
  writeUsers(users)
  setSession(profile.username)
}

/** 列出本机已注册的账号（只给昵称，用于登录页快速切换） */
export function listAccounts(): Array<{ username: string; nick: string }> {
  return Object.values(readUsers()).map((u) => ({ username: u.username, nick: u.profile.nick }))
}
