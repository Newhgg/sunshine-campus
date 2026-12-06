// 课程资料导航数据（来自三班学习平台课程库升级 + 2026-12 逐条检索验证的高质量课程）
// 原则：只选名师 / 国家级精品课 / 官方平台，链接均经 Bilibili / 平台核对，可直接跳转

export interface CourseLink {
  title: string
  teacher: string
  platform: string
  quality: string
  play: string
  desc: string
  url: string
}

export interface CourseGroup {
  id: string
  name: string
  emoji: string
  subtitle: string
  courses: CourseLink[]
}

export const COURSE_GROUPS: CourseGroup[] = [
  {
    id: 'freshman',
    name: '大一核心课',
    emoji: '🎓',
    subtitle: '计科三班在读 · 这学期直接跟着学',
    courses: [
      {
        title: '计算机导论（大神之路·起始篇）',
        teacher: 'JZStudio 计算机编程',
        platform: 'B 站',
        quality: '系统入门',
        play: '126 万',
        desc: '从计算机科学整体图景讲起，适合计科新生建立学科认知。',
        url: 'https://www.bilibili.com/video/BV13V41117xc',
      },
      {
        title: 'C 语言程序设计（翁恺）',
        teacher: '浙江大学 翁恺',
        platform: 'B 站',
        quality: '国家级精品课',
        play: '2252 万',
        desc: '浙大翁恺老师主讲，代码规范、例题清晰，零基础学 C 的首选。',
        url: 'https://www.bilibili.com/video/BV1dr4y1n7vA',
      },
      {
        title: 'C 语言入门与进阶（全 129 讲）',
        teacher: '浙江大学 翁恺',
        platform: 'B 站',
        quality: '系统完整',
        play: '375 万',
        desc: '翁恺 C 语言完整版，从入门到进阶，配套练习齐全。',
        url: 'https://www.bilibili.com/video/BV1XZ4y1S7e1',
      },
      {
        title: 'C 语言零基础入门到精通',
        teacher: '黑马程序员',
        platform: 'B 站',
        quality: '实战向',
        play: '751 万',
        desc: '零基础友好，含源码、笔记、软件，适合课后动手练。',
        url: 'https://www.bilibili.com/video/BV1Xa4y1k7LU',
      },
      {
        title: '高等数学全程教学视频 2.0 版',
        teacher: '宋浩老师',
        platform: 'B 站',
        quality: '亿级播放',
        play: '1.44 亿',
        desc: '大一高数公认顶流，讲解慢、例子多，零基础也能跟。',
        url: 'https://www.bilibili.com/video/BV1CAxaeHEeH',
      },
      {
        title: '大学英语四级词汇精讲（25 天）',
        teacher: '刘晓艳',
        platform: 'B 站',
        quality: '词根记忆',
        play: '1150 万',
        desc: '词根词缀记忆法，25 天系统过四级词汇，配合真题更稳。',
        url: 'https://www.bilibili.com/video/BV1oYiDBbEsb',
      },
    ],
  },
  {
    id: '408',
    name: '四大核心课（408 / 专业基础）',
    emoji: '🧱',
    subtitle: '数据结构 · 计组 · 操作系统 · 计网，考研与面试必修',
    courses: [
      {
        title: '数据结构与算法（浙大·合 149 讲）',
        teacher: '陈越 / 何钦铭',
        platform: 'B 站',
        quality: '国家级精品课',
        play: '19.8 万',
        desc: '浙大陈越、何钦铭数据结构，408 核心科目标准课，习题质量高。',
        url: 'https://www.bilibili.com/video/BV1qU4y1v7p2',
      },
      {
        title: '计算机组成原理（王道考研）',
        teacher: '王道计算机教育',
        platform: 'B 站',
        quality: '408 权威',
        play: '1916 万',
        desc: '计组考研标准讲解，体系清晰，配套真题训练。',
        url: 'https://www.bilibili.com/video/BV1ps4y1d73V',
      },
      {
        title: '计算机组成原理微课堂',
        teacher: '湖科大教书匠',
        platform: 'B 站',
        quality: '细致入门',
        play: '340 万',
        desc: '分知识点精讲，动画 + 字幕，适合先建立计组底层概念。',
        url: 'https://www.bilibili.com/video/BV1qG41197E4',
      },
      {
        title: '操作系统（王道考研）',
        teacher: '王道计算机教育',
        platform: 'B 站',
        quality: '408 权威',
        play: '2497 万',
        desc: '操作系统 408 标准课，进程调度、内存管理讲得清楚。',
        url: 'https://www.bilibili.com/video/BV1YE411D7nH',
      },
      {
        title: '计算机网络（王道考研）',
        teacher: '王道计算机教育',
        platform: 'B 站',
        quality: '408 权威',
        play: '1978 万',
        desc: '计网 408 标准课，IP / TCP / DNS / HTTP 核心协议全覆盖。',
        url: 'https://www.bilibili.com/video/BV19E411D78Q',
      },
      {
        title: '计算机网络微课堂',
        teacher: '湖科大教书匠',
        platform: 'B 站',
        quality: '细致入门',
        play: '917 万',
        desc: '逐层讲解网络协议，有字幕，适合先建立分层模型理解。',
        url: 'https://www.bilibili.com/video/BV1c4411d7jb',
      },
    ],
  },
  {
    id: 'ai',
    name: 'AI 与前沿',
    emoji: '🤖',
    subtitle: '人工智能技术与应用课的优质补充',
    courses: [
      {
        title: '吴恩达机器学习（官方中英）',
        teacher: '吴恩达 Andrew Ng',
        platform: 'B 站',
        quality: 'AI 入门第一课',
        play: '488 万',
        desc: '机器学习经典入门，附课件、代码与实战项目，零基础友好。',
        url: 'https://www.bilibili.com/video/BV1owrpYKEtP',
      },
    ],
  },
  {
    id: 'platforms',
    name: '学习平台与刷题',
    emoji: '🧰',
    subtitle: '找课、刷题、查文档、跑模型的一站式入口',
    courses: [
      {
        title: '中国大学 MOOC',
        teacher: '高教社 · 网易',
        platform: '官方平台',
        quality: '名校公开课',
        play: '海量课程',
        desc: '国内最大慕课平台，名校课程与认证证书一站检索。',
        url: 'https://www.icourse163.org',
      },
      {
        title: '学堂在线',
        teacher: '清华大学发起',
        platform: '官方平台',
        quality: '名校慕课',
        play: '海量课程',
        desc: '清华等高校慕课平台，课程质量高，可拿认证。',
        url: 'https://www.xuetangx.com',
      },
      {
        title: 'Bilibili 知识区',
        teacher: '官方平台',
        platform: 'B 站',
        quality: '免费公开课',
        play: '海量课程',
        desc: '免费编程 / 数学 / 英语课程最全的平台，按播放量排序找好课。',
        url: 'https://search.bilibili.com/all?keyword=C%E8%AF%AD%E8%A8%80&from_source=webtop_search&order=click',
      },
      {
        title: 'LeetCode 力扣',
        teacher: '官方平台',
        platform: '刷题',
        quality: '面试必备',
        play: '1000+ 题',
        desc: '算法刷题主站，支持多语言，技术面试必刷。',
        url: 'https://leetcode.cn',
      },
      {
        title: '洛谷 OJ',
        teacher: '官方平台',
        platform: '刷题',
        quality: '竞赛入门',
        play: '题单丰富',
        desc: '算法竞赛入门首选，题单分类清晰，含题解讨论区。',
        url: 'https://www.luogu.com.cn',
      },
      {
        title: 'GitHub',
        teacher: '官方平台',
        platform: '开源',
        quality: '源码学习',
        play: '海量项目',
        desc: '全球最大开源社区，搜优秀项目学源码，积累项目经验。',
        url: 'https://github.com',
      },
      {
        title: 'Hugging Face',
        teacher: '官方平台',
        platform: 'AI 模型',
        quality: '模型最全',
        play: '海量模型',
        desc: '全球最大 AI 模型社区，模型、数据集、Spaces 免费使用。',
        url: 'https://huggingface.co',
      },
      {
        title: 'ModelScope 魔搭',
        teacher: '阿里达摩院',
        platform: 'AI 模型',
        quality: '国内访问快',
        play: '中文模型多',
        desc: '国内 AI 模型平台，中文模型丰富，访问无需代理。',
        url: 'https://modelscope.cn',
      },
      {
        title: 'Coze 扣子',
        teacher: '字节跳动',
        platform: 'AI 应用',
        quality: '零代码',
        play: '免费使用',
        desc: '零代码搭建 AI Bot 的入门平台，可发布到多平台。',
        url: 'https://www.coze.cn',
      },
      {
        title: '学习通（超星）',
        teacher: '超星学习通',
        platform: '校园平台',
        quality: '课程与作业',
        play: '校内必用',
        desc: '高校在线学习平台，上课签到、课程视频、作业与考试都在这完成，与课堂同步。',
        url: 'https://app.chaoxing.com',
      },
      {
        title: '到梦空间',
        teacher: '第二课堂平台',
        platform: '校园平台',
        quality: '第二课堂学分',
        play: '活动与实践',
        desc: '第二课堂 / 实践平台，报名校园活动、记录第二课堂学分与实践经历。',
        url: 'https://www.5idream.net',
      },
      {
        title: '菜鸟教程',
        teacher: '官方平台',
        platform: '文档',
        quality: '语法手册',
        play: '多语言',
        desc: '多语言在线编程教程，适合碎片时间快速查语法。',
        url: 'https://www.runoob.com',
      },
      {
        title: 'MDN Web Docs',
        teacher: 'Mozilla',
        platform: '文档',
        quality: '前端权威',
        play: '权威文档',
        desc: 'Web 前端开发权威文档，HTML / CSS / JS 查询首选。',
        url: 'https://developer.mozilla.org',
      },
    ],
  },
]