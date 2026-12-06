// 文档写作引擎（W4 Day4 建，W5 扩容：4 种 → 10 种文档类型）
// 双轨（与 /api/office/rewrite 同构）：
//   A. Ollama 润色：把要点扩写成正式文档（保留全部要点，禁止编造）
//   B. 模板兜底：Ollama 不可达时纯字符串拼装（零幻觉，离线可演示）
// 数据流：POST {type,title,points} → docPrompt(模板指令) → Ollama 生成 → 失败降级 docTemplate
// 人名/日期类敏感字段一律用占位符（XXX/待补充），模板不预填任何真实信息

/** 支持的文档类型 */
export type DocType =
  | 'notice' // 班级通知
  | 'summary' // 活动总结
  | 'reminder' // 催办提醒
  | 'weekly' // 工作周报
  | 'leave' // 请假条
  | 'event_plan' // 活动策划案
  | 'meeting_minutes' // 会议纪要
  | 'award_application' // 评优申请书
  | 'proposal' // 倡议书
  | 'host_script' // 活动主持稿

export const DOC_TYPES: Array<{ id: DocType; name: string; hint: string }> = [
  { id: 'notice', name: '班级通知', hint: '活动/事项通知，发班级群' },
  { id: 'summary', name: '活动总结', hint: '活动后复盘总结' },
  { id: 'reminder', name: '催办提醒', hint: '任务截止前催办' },
  { id: 'weekly', name: '工作周报', hint: '班委本周工作汇报' },
  { id: 'leave', name: '请假条', hint: '向老师/学院请假' },
  { id: 'event_plan', name: '活动策划案', hint: '班级活动完整策划' },
  { id: 'meeting_minutes', name: '会议纪要', hint: '班会/班委例会记录' },
  { id: 'award_application', name: '评优申请', hint: '奖学金/评优个人申请' },
  { id: 'proposal', name: '倡议书', hint: '班级倡议/号召' },
  { id: 'host_script', name: '主持稿', hint: '活动主持串词' },
]

/** 通用分条工具：要点列表 → "· x" 行（空要点给占位，保证骨架完整） */
function bullets(ps: string[]): string {
  return ps.map((p) => `· ${p}`).join('\n') || '· 待补充'
}

/** 各类型的结构骨架（模板兜底直接按骨架拼装，格式对齐真实班级公文习惯） */
const SKELETON: Record<DocType, (title: string, points: string[]) => string> = {
  notice: (title, ps) =>
    `【${title || '通知'}】\n@全体同学\n${bullets(ps)}\n\n收到请回复 ✅，有疑问随时联系。\n——班委会`,
  summary: (title, ps) =>
    `【${title || '活动总结'}】\n一、活动概况：${ps[0] ?? '待补充'}\n二、主要成果：\n${bullets(ps.slice(1))}\n三、存在不足：待补充\n四、改进方向：待补充`,
  reminder: (title, ps) =>
    `【⚠️ 催办：${title || '任务'}】\n同学们：\n${bullets(ps)}\n请尽快处理，谢谢配合 ⏰`,
  weekly: (title, ps) =>
    `【${title || '本周工作周报'}】\n一、本周完成：\n${bullets(ps.slice(0, Math.ceil(ps.length / 2)))}\n二、下周计划：\n${bullets(ps.slice(Math.ceil(ps.length / 2)))}\n三、问题与需求：待补充`,
  leave: (title, ps) =>
    `请${title ? `（${title}）` : '假条'}\n尊敬的老师：\n您好！我是本班学生 XXX，因${ps[0] ?? '（请假原因）'}，需请假${ps[1] ?? '（请假时长/起止时间）'}。\n请假期间我会保持通讯畅通，及时补上落下的课程内容。\n恳请批准。\n此致\n敬礼\n请假人：XXX\n日期：待填`,
  event_plan: (title, ps) =>
    `【${title || '活动'}策划案】\n一、活动目的：${ps[0] ?? '待补充'}\n二、活动时间：${ps[1] ?? '待定'}\n三、活动地点：${ps[2] ?? '待定'}\n四、参与人员：\n${bullets(ps.slice(3, 5))}\n五、活动流程：\n${bullets(ps.slice(5))}\n六、物资与预算：待补充\n七、注意事项：待补充`,
  meeting_minutes: (title, ps) =>
    `【${title || '班会'}会议纪要】\n时间：待补充　地点：待补充　主持：XXX　记录：XXX\n出席情况：应到 X 人，实到 X 人\n一、会议议题：\n${bullets(ps.slice(0, Math.ceil(ps.length / 2)))}\n二、讨论与决议：\n${bullets(ps.slice(Math.ceil(ps.length / 2)))}\n三、后续跟进：待补充`,
  award_application: (title, ps) =>
    `【${title || '评优'}申请书】\n尊敬的学院领导、老师：\n您好！我是本班学生 XXX。本学期我在各方面表现如下：\n一、学习方面：${ps[0] ?? '待补充'}\n二、工作方面：${ps[1] ?? '待补充'}\n三、生活与集体活动：\n${bullets(ps.slice(2))}\n四、获奖情况：待补充\n恳请领导老师审核批准。\n此致\n敬礼\n申请人：XXX\n日期：待填`,
  proposal: (title, ps) =>
    `【${title || '倡议'}倡议书】\n亲爱的同学们：\n${ps[0] ?? '（背景与缘由）'}\n为此，我们倡议：\n${bullets(ps.slice(1))}\n让我们从现在做起、从自身做起，共同营造良好的班级氛围。\n倡议人：班委会\n日期：待填`,
  host_script: (title, ps) =>
    `【${title || '活动'}主持稿】\n【开场】尊敬的老师、亲爱的同学们，大家好！欢迎来到${title || '本次活动'}现场。${ps[0] ?? ''}\n【环节串场】\n${bullets(ps.slice(1, -1).length > 0 ? ps.slice(1, -1) : ['（环节一）…', '（环节二）…'])}\n【结束语】感谢大家的热情参与，${title || '本次活动'}到此结束，期待下次再见！`,
}

/** 模板兜底：纯字符串拼装，一个字都不编造 */
export function docTemplate(type: DocType, title: string, points: string[]): string {
  const fn = SKELETON[type] ?? SKELETON.notice
  return fn(title, points.length > 0 ? points : ['待补充'])
}

/** 润色指令：通知走专项结构（升级文字质量）；其余群发型/正式型分两档风格 */
export function docPrompt(type: DocType, title: string, points: string[]): string {
  const t = DOC_TYPES.find((x) => x.id === type)
  const typeName = t?.name ?? '班级通知'
  const CASUAL: DocType[] = ['reminder', 'proposal', 'weekly'] // notice 已走专项，从通用群发里移出

  // 通知专项结构（升级）：开头总起+@对象 → 主体分条带 emoji 标注 → 结尾回复提示 → 落款
  const noticeSpec =
    type === 'notice'
      ? [
          '通知结构（务必严格遵循）：',
          '- 开头一行：一句话点明事由 + @对象（如 @全体同学 / @相关同学），不写「同学们好」等空话铺垫；',
          '- 主体分条：每条只说一件事，行首用一个 emoji 标注信息类型——⏰时间 📍地点 👤对象/负责 ⚠️截止或注意 💰费用 📱联系；',
          '- 信息完整：要点里出现的时间/地点/对象/金额必须明写，不能含糊；没有的就别编；',
          '- 结尾一行：「收到请回复 ✅，有疑问随时联系」；',
          '- 最后一行落款：「——班委会」；',
          '- emoji 适度（全文 3-5 个，只在关键信息处用，不堆砌）；全文 140 字以内，分条独立成行。',
        ].join('\n')
      : null

  const isCasual = CASUAL.includes(type)
  const style =
    noticeSpec ??
    (isCasual
      ? [
          '输出要求（班级群传播风格）：',
          '1) 全文 120 字以内，能一句说清绝不用两句，不写客套铺垫；',
          '2) 分条排版，一条只说一件事，每条独立成行；',
          '3) 关键信息用 emoji 开头标注：时间⏰ 地点📍 金额💰 截止/风险⚠️ 联系方式📱 负责人👤；',
          '4) 最重要的一条放最前面；',
          '5) 语气亲切有温度，像班委当面和同学说话——开头或结尾带一句关心/鼓励（如"辛苦大家了""谢谢配合"），让通知有人情味，但不影响简洁；',
          '6) 只基于给定要点，禁止编造。',
        ].join('\n')
      : [
          '输出要求（正式文书风格）：',
          '1) 全文 250 字以内，结构清晰分条；',
          '2) 语气正式庄重、诚恳得体，用"恳请批准""感谢理解"等敬语表达态度，但不加 emoji；',
          '3) 人名/学号用 XXX 占位，日期用"待填"，不编造真实个人信息；',
          '4) 只基于给定要点，禁止编造。',
        ].join('\n'))
  return [
    `你是阳光学院计科三班的班委，写一份${typeName}。`,
    `标题：${title || '（自拟简洁标题）'}`,
    '必须包含的要点（一条都不能丢）：',
    ...points.map((p, i) => `${i + 1}. ${p}`),
    style,
    '写作要求：',
    '- 直接输出正文，不要任何解释、不要重复标题、不要"以下是通知"这类开场白；',
    '- 不要出现「作为AI」「希望对你有帮助」「综上所述」等套话；',
    '- 只基于给定要点，禁止编造人名、金额、时间、联系方式等未提供的信息；',
    '- 语气像班委当面跟同学说话，具体、干脆、不空泛。',
  ].join('\n')
}