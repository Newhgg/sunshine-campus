// 三栋楼统一配置：3D 场景、首页卡片、楼层页面共用这一份数据（单一数据源）
// 本地「阳光学院」版：楼名取自滨海校区真实教学楼/书院，并向校训靠拢
//   博学楼（原 A1 教学楼） / 笃行楼（原 A2 综合楼） / 辉光苑（书院·宿舍）
export type BuildingId = 'learning' | 'dorm' | 'office'

export interface BuildingFeature {
  title: string
  desc: string
  tech: string
}

export interface BuildingConfig {
  id: BuildingId
  name: string
  realName: string
  mottoLine: string
  emoji: string
  color: string
  roofColor: string
  route: string
  position: [number, number, number]
  floors: number
  tagline: string
  features: BuildingFeature[]
}

export const BUILDINGS: BuildingConfig[] = [
  {
    id: 'learning',
    name: '博学楼',
    realName: '滨海校区 A1 教学楼',
    mottoLine: '博学之，审问之，慎思之，明辨之，笃行之',
    emoji: '📖',
    color: '#e07a33',
    roofColor: '#b45309',
    route: '/learning',
    position: [-5.6, 0, -3.4],
    floors: 4,
    tagline: '教学楼 · 课程知识库 · AI 学习助教',
    features: [
      { title: '课程知识库', desc: 'C 语言 / 高数 / 四级 / 计导真资料分块入库，语义检索即问即答', tech: 'RAG · bge-m3 混合召回' },
      { title: 'AI 学习助教', desc: '基于知识库流式回答，答案末尾标注引用来源', tech: 'LLM 流式输出' },
      { title: '学习规划 Agent', desc: '查课表 → 排一周计划 → 设提醒，三步自动编排', tech: 'Function Calling' },
      { title: '真实课表', desc: '2026-2027 秋季学期，博学楼 / 笃行楼教室与时间节点', tech: '教务课表数据' },
      { title: '学习工具集', desc: '四级词卡、高数公式、番茄钟、绩点计算、错题复习', tech: '前端集成' },
    ],
  },
  {
    id: 'dorm',
    name: '辉光苑',
    realName: '滨海校区书院 · 学生宿舍',
    mottoLine: '辉光日新——每天在修养与本领上都有所长进',
    emoji: '🌅',
    color: '#d9a441',
    roofColor: '#a16207',
    route: '/dorm',
    position: [5.6, 0, -3.4],
    floors: 5,
    tagline: '书院 · 生活管家 · 用电安全 · 归寝提醒',
    features: [
      { title: '书院生活指南', desc: '报到、军训、宿舍生活与校园服务，一页看完', tech: '校园生活' },
      { title: '在线状态板', desc: '在寝 / 外出 / 就寝状态，室友一眼可见', tech: '状态板' },
      { title: '用电安全监测', desc: '功率阈值规则引擎 + AI 异常检测，防跳闸', tech: '规则引擎 + AI' },
      { title: '归寝提醒', desc: '门禁时间前定时提醒，晚归有记录', tech: '定时任务' },
      { title: '报修 AI 分级', desc: '描述故障，AI 判紧急 / 一般 / 低并生成报修单', tech: 'AI 分级' },
    ],
  },
  {
    id: 'office',
    name: '笃行楼',
    realName: '滨海校区 A2 综合楼',
    mottoLine: '刚健笃实——脚踏实地，把每件小事做到位',
    emoji: '🏛️',
    color: '#2f6f6a',
    roofColor: '#1f4f4b',
    route: '/office',
    position: [0, 0, -3.4],
    floors: 3,
    tagline: '综合楼 · 班委事务 · 通知闭环 · AI 写作',
    features: [
      { title: '通知中心', desc: '发布 → 确认 → 催办 → 归档，一条通知走完闭环', tech: '消息系统' },
      { title: '资料收集', desc: '动态表单、提交统计、一键导出，班委少跑腿', tech: '表单引擎' },
      { title: 'AI 写作助手', desc: '通知、总结、汇报按结构起草，可改可复制', tech: 'LLM 文档生成' },
      { title: '班费与值班', desc: '收支流水、余额自动计算、每周值班排班', tech: '班级事务' },
      { title: '班级签到', desc: '嵌入班级真实签到系统，出勤数据不搬家', tech: 'iframe 集成' },
    ],
  },
]