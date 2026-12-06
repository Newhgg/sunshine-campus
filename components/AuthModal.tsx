'use client'

// 注册 / 登录 / 画像弹窗（本地版）
// 流程：
//   未登录 → 顶栏「登录 / 注册」→ 弹窗第一步选「注册」填账号密码
//        → 第二步填个性化画像（昵称/身份/年级专业/目标/强弱科/兴趣/作息/时长）
//        → 提交后系统自动匹配「角色定位」，展示匹配结果与理由
//   已登录 → 顶栏显示头像 + 昵称 + 角色徽章；点开可改画像（重新匹配角色）
// 所有数据只存本机 localStorage。

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Eye, EyeOff, LogIn, Sparkles, UserPlus, X } from 'lucide-react'
import {
  getRole,
  IDENTITIES,
  matchRole,
  ROLES,
  type Identity,
  type UserProfile,
} from '@/lib/user-profile'
import {
  clearSession,
  getSessionProfile,
  listAccounts,
  loginUser,
  registerUser,
  updateProfile,
} from '@/lib/auth-store'
import { useAuth } from '@/components/AuthProvider'

const GRADES = ['大一', '大二', '大三', '大四', '考研/二战', '其他']
const SUBJECTS = ['高数', 'C语言', '四级', '计导', '思政', '体育', '人工智能', '大学英语']
const INTERESTS = ['编程开发', '刷题竞赛', '英语提升', '考研保研', '摄影剪辑', '社团活动', '运动健身', '阅读写作', '音乐']
const RHYTHMS: Array<{ id: 'morning' | 'night'; name: string; desc: string }> = [
  { id: 'morning', name: '早鸟型', desc: '上午脑子最清醒' },
  { id: 'night', name: '夜猫型', desc: '晚上效率更高' },
]

export default function AuthModal({
  open,
  onClose,
  onLogin,
  onSkip,
}: {
  open: boolean
  onClose: () => void
  /** 登录/注册成功回调，通知外层刷新顶栏 */
  onLogin: (p: UserProfile) => void
  /** 跳过引导（记住不再自动弹） */
  onSkip?: () => void
}) {
  // 步骤：'account'（登录或注册账号）→ 'profile'（填画像）→ 'done'（匹配结果）
  const [step, setStep] = useState<'account' | 'profile' | 'done'>('account')
  const [mode, setMode] = useState<'login' | 'register'>('register')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [accounts, setAccounts] = useState<Array<{ username: string; nick: string }>>([])

  // 画像表单
  const [nick, setNick] = useState('')
  const [identity, setIdentity] = useState<Identity>('student')
  const [grade, setGrade] = useState('大一')
  const [major, setMajor] = useState('计算机科学与技术')
  const [goal, setGoal] = useState('')
  const [strengths, setStrengths] = useState<string[]>([])
  const [weaknesses, setWeaknesses] = useState<string[]>([])
  const [interests, setInterests] = useState<string[]>([])
  const [rhythm, setRhythm] = useState<'morning' | 'night'>('night')
  const [dailyHours, setDailyHours] = useState(3)
  const [wantsDuty, setWantsDuty] = useState(false)
  const [livesOnCampus, setLivesOnCampus] = useState(true)

  // 匹配结果
  const [result, setResult] = useState<{ roleId: string; reasons: string[]; profile: UserProfile } | null>(null)

  // 已登录用户打开弹窗 → 直接进"编辑画像"模式（而不是重新注册）
  const { user: currentUser, saveProfile } = useAuth()
  // 只在弹窗打开的瞬间初始化一次；currentUser 变化（保存画像后）不重置步骤
  const openedRef = useRef(false)
  const userRef = useRef<UserProfile | null>(null)
  userRef.current = currentUser

  useEffect(() => {
    if (!open) {
      openedRef.current = false
      return
    }
    if (openedRef.current) return
    openedRef.current = true
    const cu = userRef.current
    setAccounts(listAccounts())
    setErr(null)
    setResult(null)
    if (cu) {
      // 编辑模式：回填已有画像
      setMode('login')
      setStep('profile')
      setUsername(cu.username)
      setNick(cu.nick)
      setIdentity(cu.identity)
      setGrade(cu.grade)
      setMajor(cu.major)
      setGoal(cu.goal)
      setStrengths(cu.strengths)
      setWeaknesses(cu.weaknesses)
      setInterests(cu.interests)
      setRhythm(cu.rhythm)
      setDailyHours(cu.dailyHours)
      setWantsDuty(cu.wantsDuty)
      setLivesOnCampus(cu.livesOnCampus)
    } else {
      setStep('account')
      setMode(listAccounts().length ? 'login' : 'register')
    }
  }, [open])

  // 预览匹配（表单变化时实时更新，让用户看到"系统怎么判断"）
  const preview = useMemo(
    () =>
      matchRole({
        identity,
        goal,
        strengths,
        weaknesses,
        interests,
        rhythm,
        dailyHours,
        wantsDuty,
        livesOnCampus,
      }),
    [identity, goal, strengths, weaknesses, interests, rhythm, dailyHours, wantsDuty, livesOnCampus],
  )

  function toggle(list: string[], set: (v: string[]) => void, v: string) {
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  }

  function doLogin() {
    setErr(null)
    const r = loginUser(username, password)
    if (!r.ok) {
      setErr(r.error ?? '登录失败')
      return
    }
    if (r.profile) {
      onLogin(r.profile)
      onClose()
    }
  }

  function doRegister() {
    setErr(null)
    // 已登录 → 走"保存画像"分支（不重新注册、不改密码）
    if (currentUser) {
      const updated: UserProfile = {
        ...currentUser,
        nick: nick.trim() || currentUser.nick,
        identity,
        grade,
        major: major.trim(),
        goal: goal.trim(),
        strengths,
        weaknesses,
        interests,
        rhythm,
        dailyHours,
        wantsDuty,
        livesOnCampus,
      }
      saveProfile(updated)
      const m = matchRole(updated)
      setResult({ roleId: m.roleId, reasons: m.reasons, profile: updated })
      setStep('done')
      onLogin(updated)
      return
    }
    const r = registerUser(username, password, {
      nick: nick.trim() || username.trim(),
      identity,
      grade,
      major: major.trim(),
      goal: goal.trim(),
      strengths,
      weaknesses,
      interests,
      rhythm,
      dailyHours,
      wantsDuty,
      livesOnCampus,
    })
    if (!r.ok) {
      setErr(r.error ?? '注册失败')
      return
    }
    const p = getSessionProfile()
    if (p) {
      const m = matchRole(p)
      setResult({ roleId: m.roleId, reasons: m.reasons, profile: p })
      setStep('done')
      // 通知外层更新登录态（弹窗保持打开，让用户看到匹配结果）
      onLogin(p)
    }
  }

  function goProfile() {
    setErr(null)
    if (username.trim().length < 2) {
      setErr('用户名至少 2 个字符')
      return
    }
    if (password.length < 4) {
      setErr('密码至少 4 位')
      return
    }
    setStep('profile')
  }

  if (!open) return null
  const role = getRole(preview.roleId)

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-[#2b2418]/45 p-4 backdrop-blur-sm sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-[#e3d6c2] bg-[#fbf8f2] shadow-2xl shadow-amber-900/15">
        {/* 头部 */}
        <div className="relative overflow-hidden bg-[#243631] px-6 py-5 text-[#f5ead8]">
          <div className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full bg-[#f2a03d]/20 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-medium tracking-[0.24em] text-[#e5b567]">阳光学苑 · 本地账号</p>
              <h2 className="mt-1 font-serif text-xl font-bold">
                {currentUser
                  ? step === 'profile'
                    ? '调整你的画像'
                    : '角色已更新'
                  : step === 'account'
                    ? mode === 'register'
                      ? '创建你的学苑档案'
                      : '欢迎回来'
                    : step === 'profile'
                      ? '认识你一下'
                      : '已为你匹配角色'}
              </h2>
              <p className="mt-1 text-[11.5px] text-[#c9bfa8]">
                {step === 'account'
                  ? mode === 'register'
                    ? '账号只存在这台设备上，不上传、不联网'
                    : '用你在这台设备上注册过的账号登录'
                  : step === 'profile'
                    ? '填得越准，系统给的推荐越贴合你'
                    : '之后每次打开，首页都会按这个角色排布'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-full bg-white/10 p-1.5 text-white/70 transition hover:bg-white/20 hover:text-white"
              aria-label="关闭"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 步骤条 */}
          <div className="relative mt-4 flex items-center gap-2 text-[10.5px]">
            {(currentUser
              ? [
                  { k: 'profile', n: '1 画像' },
                  { k: 'done', n: '2 匹配' },
                ]
              : [
                  { k: 'account', n: '1 账号' },
                  { k: 'profile', n: '2 画像' },
                  { k: 'done', n: '3 匹配' },
                ]
            ).map((s, i) => {
              const order = currentUser ? ['profile', 'done'] : ['account', 'profile', 'done']
              const cur = order.indexOf(step)
              const mine = order.indexOf(s.k)
              const active = mine <= cur
              return (
                <div key={s.k} className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 ${
                      active ? 'bg-[#e0a04a] text-[#2b2418] font-semibold' : 'bg-white/10 text-white/50'
                    }`}
                  >
                    {s.n}
                  </span>
                  {i < (currentUser ? 2 : 3) - 1 && <span className="h-px w-6 bg-white/15" />}
                </div>
              )
            })}
          </div>
        </div>

        {/* 内容 */}
        <div className="max-h-[65vh] overflow-y-auto px-6 py-5">
          {step === 'account' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                {(['register', 'login'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setMode(m)
                      setErr(null)
                    }}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      mode === m
                        ? 'bg-[#2f6f6a] text-white'
                        : 'border border-[#e3d6c2] bg-white text-slate-600 hover:border-[#d98a32]'
                    }`}
                  >
                    {m === 'register' ? <UserPlus className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5" />}
                    {m === 'register' ? '注册' : '登录'}
                  </button>
                ))}
              </div>

              {!currentUser && (
              <>
              <div className="field">
                <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">用户名</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="起一个名字，之后用它登录"
                  className="w-full rounded-lg border border-[#e3d6c2] bg-white px-3 py-2 text-sm outline-none focus:border-[#d98a32] focus:ring-1 focus:ring-[#d98a32]/25"
                />
              </div>

              <div className="field">
                <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">密码</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !(e.nativeEvent as KeyboardEvent).isComposing) {
                        if (mode === 'register') goProfile()
                        else doLogin()
                      }
                    }}
                    placeholder="至少 4 位"
                    className="w-full rounded-lg border border-[#e3d6c2] bg-white px-3 py-2 pr-10 text-sm outline-none focus:border-[#d98a32] focus:ring-1 focus:ring-[#d98a32]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPass ? '隐藏密码' : '显示密码'}
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              </>
              )}

              {err && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{err}</div>}

              {mode === 'register' ? (
                <button
                  onClick={goProfile}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d98a32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c0761f]"
                >
                  下一步：填写画像 <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={doLogin}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2f6f6a] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1f4f4b]"
                >
                  登录 <LogIn className="h-4 w-4" />
                </button>
              )}

              {mode === 'login' && accounts.length > 0 && (
                <div className="rounded-xl border border-[#e8e1d6] bg-white p-3">
                  <p className="text-[11px] text-slate-500">这台设备上已注册的账号（点击填入用户名）</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {accounts.map((a) => (
                      <button
                        key={a.username}
                        onClick={() => setUsername(a.username)}
                        className="rounded-full border border-[#e8e1d6] bg-[#faf6ee] px-2.5 py-1 text-[11px] text-[#6b5a3e] transition hover:border-[#d98a32]"
                      >
                        {a.nick} · {a.username}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <p className="text-[10.5px] leading-5 text-slate-400">
                  隐私说明：账号、密码与画像全部存在浏览器 localStorage，不上传服务器、不联网。
                  这是本地练习版，不具备真实鉴权强度，密码仅做了简单哈希避免明文可见。
                </p>
                {onSkip && (
                  <button
                    onClick={onSkip}
                    className="shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] text-slate-400 transition hover:bg-[#f3ede2] hover:text-slate-600"
                  >
                    稍后再说
                  </button>
                )}
              </div>
            </div>
          )}

          {step === 'profile' && (
            <div className="space-y-4">
              {/* 昵称 / 身份 */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="field">
                  <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">昵称</label>
                  <input
                    value={nick}
                    onChange={(e) => setNick(e.target.value)}
                    placeholder="怎么称呼你"
                    className="w-full rounded-lg border border-[#e3d6c2] bg-white px-3 py-2 text-sm outline-none focus:border-[#d98a32]"
                  />
                </div>
                <div className="field">
                  <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">年级</label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full rounded-lg border border-[#e3d6c2] bg-white px-3 py-2 text-sm outline-none focus:border-[#d98a32]"
                  >
                    {GRADES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">专业</label>
                <input
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  placeholder="计算机科学与技术"
                  className="w-full rounded-lg border border-[#e3d6c2] bg-white px-3 py-2 text-sm outline-none focus:border-[#d98a32]"
                />
              </div>

              {/* 身份 */}
              <div className="field">
                <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">你的身份</label>
                <div className="grid gap-2 sm:grid-cols-3">
                  {IDENTITIES.map((it) => (
                    <button
                      key={it.id}
                      onClick={() => setIdentity(it.id)}
                      className={`rounded-xl border px-3 py-2 text-left transition ${
                        identity === it.id
                          ? 'border-[#2f6f6a] bg-[#e7efee] ring-1 ring-[#2f6f6a]/30'
                          : 'border-[#e3d6c2] bg-white hover:border-[#d98a32]'
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold text-slate-700">{it.name}</div>
                      <div className="mt-0.5 text-[10.5px] leading-4 text-slate-500">{it.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 目标 */}
              <div className="field">
                <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">
                  当前最想达成的事
                </label>
                <input
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="例如：高数期末 85 分 / 四级一次过 425 / 顺利拿到奖学金"
                  className="w-full rounded-lg border border-[#e3d6c2] bg-white px-3 py-2 text-sm outline-none focus:border-[#d98a32]"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {['高数期末 85 分', '四级一次过 425', '保研上岸', '拿到奖学金', '把 C 语言学扎实'].map((g) => (
                    <button
                      key={g}
                      onClick={() => setGoal(g)}
                      className="rounded-full border border-[#e8e1d6] bg-white px-2.5 py-1 text-[11px] text-[#6b5a3e] transition hover:border-[#d98a32] hover:text-[#8a4a12]"
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* 强弱科 */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="field">
                  <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">擅长科目</label>
                  <div className="flex flex-wrap gap-1.5">
                    {SUBJECTS.map((s) => (
                      <button
                        key={s}
                        onClick={() => toggle(strengths, setStrengths, s)}
                        className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                          strengths.includes(s)
                            ? 'bg-[#2f6f6a] text-white'
                            : 'border border-[#e3d6c2] bg-white text-slate-600 hover:border-[#2f6f6a]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">薄弱科目</label>
                  <div className="flex flex-wrap gap-1.5">
                    {SUBJECTS.map((s) => (
                      <button
                        key={s}
                        onClick={() => toggle(weaknesses, setWeaknesses, s)}
                        className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                          weaknesses.includes(s)
                            ? 'bg-[#d98a32] text-white'
                            : 'border border-[#e3d6c2] bg-white text-slate-600 hover:border-[#d98a32]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 兴趣 */}
              <div className="field">
                <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">兴趣方向</label>
                <div className="flex flex-wrap gap-1.5">
                  {INTERESTS.map((s) => (
                    <button
                      key={s}
                      onClick={() => toggle(interests, setInterests, s)}
                      className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                        interests.includes(s)
                          ? 'bg-[#b45309] text-white'
                          : 'border border-[#e3d6c2] bg-white text-slate-600 hover:border-[#b45309]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* 作息 + 时长 */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="field">
                  <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">你的作息</label>
                  <div className="flex gap-2">
                    {RHYTHMS.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => setRhythm(r.id)}
                        className={`flex-1 rounded-xl border px-3 py-2 text-left transition ${
                          rhythm === r.id
                            ? 'border-[#2f6f6a] bg-[#e7efee] ring-1 ring-[#2f6f6a]/30'
                            : 'border-[#e3d6c2] bg-white hover:border-[#d98a32]'
                        }`}
                      >
                        <div className="text-[12.5px] font-semibold text-slate-700">{r.name}</div>
                        <div className="text-[10.5px] text-slate-500">{r.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <label className="mb-1.5 block text-[12.5px] font-semibold text-[#454239]">
                    每天能投入学习：{dailyHours} 小时
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    step={1}
                    value={dailyHours}
                    onChange={(e) => setDailyHours(Number(e.target.value))}
                    className="mt-2 w-full accent-[#d98a32]"
                  />
                </div>
              </div>

              {/* 开关 */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setWantsDuty((v) => !v)}
                  className={`rounded-full px-3 py-1.5 text-[11.5px] transition ${
                    wantsDuty
                      ? 'bg-[#2f6f6a] text-white'
                      : 'border border-[#e3d6c2] bg-white text-slate-600'
                  }`}
                >
                  {wantsDuty ? '✓ ' : ''}愿意承担班级事务
                </button>
                <button
                  onClick={() => setLivesOnCampus((v) => !v)}
                  className={`rounded-full px-3 py-1.5 text-[11.5px] transition ${
                    livesOnCampus
                      ? 'bg-[#2f6f6a] text-white'
                      : 'border border-[#e3d6c2] bg-white text-slate-600'
                  }`}
                >
                  {livesOnCampus ? '✓ ' : ''}住校
                </button>
              </div>

              {/* 实时匹配预览 */}
              <div className="rounded-xl border border-[#e3d6c2] bg-white p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] text-[#a08a63]">
                  <Sparkles className="h-3.5 w-3.5" /> 系统实时预览（随填写变化）
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: role.bg }}>
                    {role.emoji}
                  </span>
                  <div className="min-w-0">
                    <div className="font-serif text-base font-bold text-[#243b36]">{role.name}</div>
                    <div className="text-[11.5px] text-slate-500">{role.tagline}</div>
                  </div>
                </div>
                {preview.reasons.length > 0 && (
                  <ul className="mt-2.5 space-y-1">
                    {preview.reasons.slice(0, 3).map((r, i) => (
                      <li key={i} className="flex gap-1.5 text-[11px] text-slate-500">
                        <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                        {r}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {err && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{err}</div>}

              <div className="flex gap-2">
                {!currentUser && (
                  <button
                    onClick={() => setStep('account')}
                    className="rounded-xl border border-[#e3d6c2] bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-[#d98a32]"
                  >
                    上一步
                  </button>
                )}
                <button
                  onClick={doRegister}
                  className="flex-1 rounded-xl bg-[#d98a32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c0761f]"
                >
                  {currentUser ? '保存并重新匹配' : '完成注册并匹配角色'}
                </button>
              </div>
            </div>
          )}

          {step === 'done' && result && (
            <div className="space-y-4">
              <div
                className="relative overflow-hidden rounded-2xl p-5"
                style={{ background: getRole(result.roleId).bg }}
              >
                <div className="pointer-events-none absolute -right-6 -top-8 h-32 w-32 rounded-full bg-white/40 blur-2xl" />
                <div className="relative flex items-center gap-4">
                  <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/70 text-3xl shadow-sm">
                    {getRole(result.roleId).emoji}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10.5px] tracking-[0.2em] text-[#8a5a2b]">你的角色定位</p>
                    <h3 className="font-serif text-2xl font-bold text-[#243b36]">
                      {getRole(result.roleId).name}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-[#7a5b36]">{getRole(result.roleId).tagline}</p>
                  </div>
                </div>
                <p className="relative mt-3 text-[12.5px] leading-6 text-[#5a4a30]">
                  {getRole(result.roleId).desc}
                </p>
              </div>

              <div className="rounded-xl border border-[#e8e1d6] bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500">系统这样判断的</p>
                <ul className="mt-2 space-y-1.5">
                  {result.reasons.map((r, i) => (
                    <li key={i} className="flex gap-2 text-[12px] text-slate-600">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      {r}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 border-t border-[#f0e9dc] pt-2.5">
                  <p className="text-[11px] text-slate-400">各角色匹配得分</p>
                  <div className="mt-1.5 space-y-1">
                    {Object.entries(preview.scores)
                      .sort((a, b) => b[1] - a[1])
                      .map(([id, sc]) => (
                        <div key={id} className="flex items-center gap-2">
                          <span className="w-20 shrink-0 text-[11px] text-slate-600">
                            {getRole(id).name}
                          </span>
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#f0e9dc]">
                            <div
                              className="h-full rounded-full bg-[#d98a32]"
                              style={{ width: `${Math.min(100, (sc / 12) * 100)}%` }}
                            />
                          </div>
                          <span className="w-6 shrink-0 text-right text-[10.5px] tabular-nums text-slate-400">
                            {sc}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#e8e1d6] bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500">首页会为你优先推荐</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {getRole(result.roleId).recommended.map((r) => (
                    <span
                      key={r}
                      className="rounded-full bg-[#faf6ee] px-2.5 py-1 text-[11px] text-[#7a5b36]"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={onClose}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2f6f6a] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1f4f4b]"
              >
                开始使用 <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}