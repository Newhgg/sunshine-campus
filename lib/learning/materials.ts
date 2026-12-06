// 学习资料共享清单（全部真实资料，无编造）
// 两类来源：
//   kb     —— 项目内 lib/data/kb/*.md（RAG 知识库，经 /api/learning/material 读全文）
//   static —— public/materials/ 下的 HTML/MD（C语言揉碎精讲/3D图谱/高数笔记，真资料迁入）
// 答辩口径：资料全来自真实学习资产（RAG 语料 + 自建讲义），非占位
export type MaterialCat = '校史' | '学习方法' | '四级' | 'C语言' | '高数' | '计导'

export interface Material {
  id: string
  cat: MaterialCat
  emoji: string
  title: string
  desc: string
  /** kb=经 API 读 md 全文；static=链接到 public/materials 文件 */
  kind: 'kb' | 'static'
  /** kb: md 文件名（不含 .md）；static: public 下相对路径 */
  file: string
}

export const MATERIALS: Material[] = [
  {
    id: 'kb-school',
    cat: '校史',
    emoji: '🏛️',
    title: '校训与校史',
    desc: '刚健笃实，辉光日新：从 2001 年闽江畔到 2026 年滨海新城',
    kind: 'kb',
    file: '06-阳光学院校训与校史',
  },
  {
    id: 'kb-method',
    cat: '学习方法',
    emoji: '📖',
    title: '学习方法论总论',
    desc: '四种经过验证的学习法，配合课表使用效果最好',
    kind: 'kb',
    file: '01-学习方法论',
  },
  {
    id: 'kb-cet4',
    cat: '四级',
    emoji: '🎧',
    title: '四级备考攻略',
    desc: '首次报考就过 425 的节奏与刷题法',
    kind: 'kb',
    file: '02-四级备考攻略',
  },
  {
    id: 'kb-cpath',
    cat: 'C语言',
    emoji: '🔧',
    title: 'C 语言学习路径',
    desc: '练到位而非看完，陡学习曲线怎么爬',
    kind: 'kb',
    file: '03-C语言学习路径',
  },
  {
    id: 'kb-math',
    cat: '高数',
    emoji: '📐',
    title: '高数学习要点',
    desc: '靠算不靠听，刷题量与方法论',
    kind: 'kb',
    file: '04-高数学习要点',
  },
  {
    id: 'kb-intro',
    cat: '计导',
    emoji: '💻',
    title: '计算机导论要点',
    desc: '建立对计算机系统的整体认知',
    kind: 'kb',
    file: '05-计算机导论要点',
  },
  {
    id: 'st-cdeep',
    cat: 'C语言',
    emoji: '📚',
    title: 'C 语言揉碎精讲',
    desc: '52 知识点逐点拆解：原理/内存图/错例/口诀/自测',
    kind: 'static',
    file: '/materials/C语言揉碎精讲.html',
  },
  {
    id: 'st-c3d',
    cat: 'C语言',
    emoji: '🧊',
    title: 'C 语言 3D 学习图谱',
    desc: 'Three.js 交互式 3D 知识图谱（10 章 52 点）',
    kind: 'static',
    file: '/materials/C语言3D学习图谱.html',
  },
  {
    id: 'st-math1',
    cat: '高数',
    emoji: '✍️',
    title: '高数笔记 · 第一章',
    desc: '函数与极限，手工整理笔记',
    kind: 'static',
    file: '/materials/高数学习笔记_第一章.md',
  },
]