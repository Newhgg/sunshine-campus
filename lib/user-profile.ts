// 用户画像与角色匹配引擎（本地版，纯前端 + 本机存储）
// 目标：注册/登录后填写个性化画像，系统自动把用户匹配到最合适的「角色定位」，
//       并据此调整首页推荐、AI 回答侧重、默认落地页面。
// 设计原则：
//   ① 画像 → 角色是"打分 + 匹配"而不是硬分类：多个标签可叠加，按得分取最优角色
//   ② 角色不是身份歧视，而是「服务侧重」：不同角色进入平台后被推荐的内容不同
//   ③ 全部数据存本机（localStorage），不上传、不注册真实服务器账号

export type Identity = 'student' | 'monitor' | 'cadre' | 'dorm' | 'guest'

export interface UserProfile {
  id: string
  /** 昵称（用户自填，非真实姓名也可） */
  nick: string
  /** 登录账号（用户名） */
  username: string
  identity: Identity
  grade: string
  major: string
  /** 目标：如"高数期末 85 分" */
  goal: string
  /** 强项科目 */
  strengths: string[]
  /** 薄弱科目 */
  weaknesses: string[]
  /** 兴趣方向 */
  interests: string[]
  /** 作息：早鸟 / 夜猫 */
  rhythm: 'morning' | 'night'
  /** 每日可用学习时长（小时） */
  dailyHours: number
  /** 是否愿意担任班委事务 */
  wantsDuty: boolean
  /** 是否住校 */
  livesOnCampus: boolean
  createdAt: number
}

/** 角色定义：每个角色有匹配条件、服务侧重、默认落地页、专属提示 */
export interface RoleProfile {
  id: string
  name: string
  emoji: string
  /** 一句话定位 */
  tagline: string
  /** 详细说明 */
  desc: string
  /** 默认落地页 */
  home: string
  /** 首页推荐模块（按顺序） */
  recommended: string[]
  /** AI 回答时的侧重提示（注入 Agent 上下文） */
  aiFocus: string
  /** 主题色 */
  color: string
  bg: string
}

export const IDENTITIES: Array<{ id: Identity; name: string; desc: string }> = [
  { id: 'student', name: '普通同学', desc: '以学习为主，关注课程与绩点' },
  { id: 'cadre', name: '班委', desc: '负责班级事务，需要通知、表单、班费工具' },
  { id: 'monitor', name: '学习委员', desc: '盯作业收缴与成绩，需要催办与统计' },
  { id: 'dorm', name: '宿舍骨干', desc: '管寝室事务，关注用电安全与报修' },
  { id: 'guest', name: '访客', desc: '只想随便看看，先不填画像' },
]

export const ROLES: RoleProfile[] = [
  {
    id: 'duty_leader',
    name: '班级掌舵人',
    emoji: '🧭',
    tagline: '通知、收集、催办一条龙',
    desc: '你负责班级的信息流转，平台会把笃行楼的班务工具排到最前面：通知闭环、动态表单、催办追踪、班费账本、值班排班。',
    home: '/office',
    recommended: ['notice', 'forms', 'sort', 'write', 'fund', 'duty'],
    aiFocus: '用户是班委骨干，回答应偏向"班务落地"：给可执行的模板、时间节点与催办话术，而不是学习知识点讲解。',
    color: '#2f6f6a',
    bg: '#e7efee',
  },
  {
    id: 'study_starter',
    name: '绩点攻坚手',
    emoji: '📈',
    tagline: '高数 · C 语言 · 四级，一条龙',
    desc: '你当前的主要压力在课程成绩，平台会把博学楼的知识点速查、学习计划、错题本、公式速查排到最前面。',
    home: '/learning',
    recommended: ['agent', 'kb', 'schedule', 'mistakes', 'tools', 'cet4'],
    aiFocus: '用户当前在冲绩点，回答应偏向"提分"：先给知识点本质，再给做题步骤与易错点，最后给复习节奏建议。',
    color: '#d97a2b',
    bg: '#fbe9d3',
  },
  {
    id: 'cert_runner',
    name: '证书冲刺手',
    emoji: '🎯',
    tagline: '四级 / 竞赛 / 证书倒计时',
    desc: '你有一场硬仗要打（四级、竞赛、证书），平台会把倒计时、四级词卡、每日一题、材料库排到最前面。',
    home: '/learning',
    recommended: ['cet4', 'tools', 'problem', 'kb', 'materials', 'schedule'],
    aiFocus: '用户有明确考试目标，回答应给出倒计时视角的安排：分阶段计划、每日固定项、临考冲刺策略，并标注时间节点。',
    color: '#c2410c',
    bg: '#fde8d5',
  },
  {
    id: 'life_keeper',
    name: '生活掌控者',
    emoji: '🌿',
    tagline: '作息 · 用电 · 报修，都有着落',
    desc: '你在意日常状态与作息，平台会把辉光苑的用电安全监测、归寝提醒、报修分级、生活指南排到最前面。',
    home: '/dorm',
    recommended: ['power', 'return', 'repair', 'status', 'guide', 'noticeboard'],
    aiFocus: '用户关注日常生活，回答应偏向"可操作"：给具体步骤、应急处理、风险提醒，避免长篇理论。',
    color: '#6b7a3c',
    bg: '#eef1e0',
  },
  {
    id: 'steady_walker',
    name: '稳步前行派',
    emoji: '🌱',
    tagline: '每天进步一点点',
    desc: '你还没定下明确目标，平台会给你一个温和的起点：一周计划、每日一题、知识点速查，先从今天能做的一小步开始。',
    home: '/learning',
    recommended: ['agent', 'schedule', 'problem', 'kb', 'tools', 'life'],
    aiFocus: '用户尚未明确目标，回答应温和且低门槛：给 1~3 个今天就能做的小动作，不要堆砌任务。',
    color: '#5a7d9a',
    bg: '#e6eef4',
  },
]

/** 科目关键词归一：把用户填的文本映射到标准科目名 */
function normalizeSubjects(list: string[]): string[] {
  const rules: Array<[RegExp, string]> = [
    [/高数|高等数学|数学/, '高数'],
    [/c语言|c 语言|指针|编程/, 'C语言'],
    [/四级|英语|cet/i, '四级'],
    [/计导|计算机导论/, '计导'],
    [/思政|习概|毛概|新时代/, '思政'],
    [/体育/, '体育'],
    [/人工智能|ai|机器学习/, '人工智能'],
  ]
  const out = new Set<string>()
  for (const raw of list) {
    for (const [re, name] of rules) if (re.test(raw)) out.add(name)
  }
  return Array.from(out)
}

/** 角色匹配打分：返回 { roleId, scores }，得分最高者为推荐角色 */
export function matchRole(p: Partial<UserProfile>): { roleId: string; scores: Record<string, number>; reasons: string[] } {
  const scores: Record<string, number> = {}
  const add = (id: string, n: number) => {
    scores[id] = (scores[id] ?? 0) + n
  }
  const reasons: string[] = []

  const strengths = normalizeSubjects(p.strengths ?? [])
  const weaknesses = normalizeSubjects(p.weaknesses ?? [])
  const interests = normalizeSubjects(p.interests ?? [])
  const goal = String(p.goal ?? '')

  // ① 班委身份 → 掌舵人
  if (p.identity === 'cadre') {
    add('duty_leader', 6)
    reasons.push('你选择了「班委」身份')
  }
  if (p.wantsDuty) {
    add('duty_leader', 3)
    reasons.push('你愿意承担班级事务')
  }
  // ② 学习委员 → 掌舵人（次之）
  if (p.identity === 'monitor') {
    add('duty_leader', 4)
    add('study_starter', 2)
    reasons.push('你选择了「学习委员」身份')
  }

  // ③ 目标里有考试/证书 → 证书冲刺手
  if (/四级|cet|证书|竞赛|考研|专升本|雅思|托福/i.test(goal)) {
    add('cert_runner', 5)
    reasons.push('你的目标里有明确考试（' + goal.slice(0, 18) + '）')
  }
  // ④ 目标里有绩点/分数 → 绩点攻坚手
  if (/绩点|分数|85|90|挂科|绩点排名/i.test(goal)) {
    add('study_starter', 4)
    reasons.push('你的目标是提升课程成绩')
  }
  if (/保研|绩点排名|专业前/i.test(goal)) {
    add('study_starter', 3)
  }

  // ⑤ 弱科多 → 绩点攻坚手
  if (weaknesses.length >= 2) {
    add('study_starter', 2 + weaknesses.length)
    reasons.push('你填了 ' + weaknesses.join('、') + ' 作为薄弱科目')
  }
  // ⑥ 强科明确 + 目标高 → 绩点攻坚手
  if (strengths.length && !weaknesses.length) {
    add('study_starter', 1)
  }

  // ⑦ 住宿 + 关注作息 → 生活掌控者
  if (p.identity === 'dorm') {
    add('life_keeper', 6)
    reasons.push('你选择了「宿舍骨干」身份')
  }
  if (p.livesOnCampus && (p.rhythm === 'night' || weaknesses.length >= 2)) {
    add('life_keeper', 2)
  }
  if (/作息|睡眠|早八|失眠|精力/i.test(goal + ' ' + (p.interests ?? []).join(' '))) {
    add('life_keeper', 2)
    reasons.push('你关注作息与精力管理')
  }

  // ⑧ 兜底：信息太少 → 稳步前行派
  const infoCount =
    (p.goal ? 1 : 0) +
    strengths.length +
    weaknesses.length +
    (p.interests?.length ?? 0) +
    (p.rhythm ? 1 : 0)
  if (infoCount <= 1) {
    add('steady_walker', 4)
    reasons.push('你的信息还比较少，先给你一个温和的起点')
  } else {
    add('steady_walker', 1)
  }
  // 绩点攻坚手与证书冲刺手的兜底分，避免完全没被选中
  add('study_starter', 1)
  add('cert_runner', 1)

  const roleId = Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0]
  return { roleId, scores, reasons }
}

/** 取角色详情 */
export function getRole(id: string): RoleProfile {
  return ROLES.find((r) => r.id === id) ?? ROLES[ROLES.length - 1]
}

/** 生成给 AI 用的个性化上下文（注入 Agent，让回答更贴合这个人） */
export function buildUserContext(p: UserProfile): string {
  const role = getRole(matchRole(p).roleId)
  const strengths = normalizeSubjects(p.strengths)
  const weaknesses = normalizeSubjects(p.weaknesses)
  const parts: string[] = []
  parts.push('用户画像：' + p.nick + '（' + p.grade + p.major + '）')
  if (p.goal) parts.push('当前目标：' + p.goal)
  if (strengths.length) parts.push('擅长：' + strengths.join('、'))
  if (weaknesses.length) parts.push('薄弱：' + weaknesses.join('、'))
  parts.push('作息：' + (p.rhythm === 'night' ? '夜猫型（晚间效率高）' : '早鸟型（上午效率高）'))
  parts.push('每日可投入：' + p.dailyHours + ' 小时')
  parts.push('匹配角色：' + role.name + '（' + role.tagline + '）')
  parts.push('回答侧重：' + role.aiFocus)
  return parts.join('；')
}