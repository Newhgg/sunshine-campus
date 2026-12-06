'use client'

// 轻量 Markdown 渲染器（零依赖，自研）
// 为什么自研：引入 marked/react-markdown 会增加包体积与供应链风险，且本项目只用到
//   标题 / 粗体 / 行内代码 / 列表 / 引用 / 分割线 / 表格这几类语法，自研足够且可控
// 安全：默认不解析 HTML（避免 XSS），所有文本都先转义再插入
// 排版目标：小标题有层次、要点有呼吸感、代码有底色、引用有竖线、表格有斑马纹

import { useMemo } from 'react'

type Variant = 'light' | 'dark'

interface Theme {
  h1: string
  h3: string
  body: string
  strong: string
  code: string
  codeBg: string
  quote: string
  list: string
  th: string
  td: string
  rowA: string
  rowB: string
  border: string
  softBorder: string
  hr: string
}

const LIGHT: Theme = {
  h1: 'text-[#243b36]',
  h3: 'text-[#7a4a12]',
  body: 'text-[#3f3f3a]',
  strong: 'text-slate-900',
  code: 'bg-[#f1ede3] text-[#8a4a12]',
  codeBg: 'border-[#e8e1d6] bg-[#f6f2e8]',
  quote: 'border-[#e0a04a] bg-[#faf6ee] text-[#6b5a3e]',
  list: 'marker:text-[#d98a32]',
  th: 'bg-[#faf6ee] text-[#5a4a30]',
  td: 'text-[#4a4a44]',
  rowA: 'bg-[#fdfbf7]',
  rowB: 'bg-white',
  border: 'border-[#e8e1d6]',
  softBorder: 'border-[#f1ece0]',
  hr: 'border-[#ece4d6]',
}

const DARK: Theme = {
  h1: 'text-white',
  h3: 'text-[#f0c98a]',
  body: 'text-slate-200',
  strong: 'text-white',
  code: 'bg-white/10 text-[#f0c98a]',
  codeBg: 'border-white/10 bg-white/5',
  quote: 'border-[#e0a04a] bg-white/5 text-slate-300',
  list: 'marker:text-[#e0a04a]',
  th: 'bg-white/5 text-[#f0c98a]',
  td: 'text-slate-200',
  rowA: 'bg-white/[0.03]',
  rowB: 'bg-transparent',
  border: 'border-white/10',
  softBorder: 'border-white/5',
  hr: 'border-white/10',
}

/** 去掉 LaTeX 数学分隔符：$\cos$ → cos、$\frac{a}{b}$ → a/b
 * 小模型爱写数学符号，但网页端不渲染 LaTeX，保留 $ 反而像乱码；
 * 这里只做保守清洗——去掉美元号与常见命令标记，不改内容本身
 */
function stripMath(s: string): string {
  return s
    .replace(/\$\$([\s\S]+?)\$\$/g, (_m, body: string) => body.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2').replace(/\\[a-zA-Z]+/g, ''))
    .replace(/\$([^$\n]+)\$/g, '$1')
    .replace(/\\\\([a-zA-Z]+)/g, '$1')
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** 行内语法：粗体 / 行内代码 / 斜体（先抽代码，避免代码里的符号被二次解析） */
function inline(text: string, T: Theme): string {
  const codes: string[] = []
  let t = stripMath(text).replace(/`([^`]+)`/g, (_m, c: string) => {
    codes.push(c)
    return '\u0000CODE' + (codes.length - 1) + '\u0000'
  })
  t = escapeHtml(t)
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold ' + T.strong + '">$1</strong>')
  // rank=N 排序引用：加浅色底，方便扫读
  t = t.replace(/rank=(\d+)/g, '<span class="rounded bg-[#fbe9d3] px-1 py-0.5 font-mono text-[0.85em] font-semibold text-[#a34d0d]">rank=$1</span>')
  t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em class="italic">$2</em>')
  t = t.replace(/\u0000CODE(\d+)\u0000/g, (_m, i: string) => {
    const code = escapeHtml(codes[Number(i)])
    return '<code class="rounded px-1.5 py-0.5 font-mono text-[0.9em] ' + T.code + '">' + code + '</code>'
  })
  return t
}

/** Markdown → HTML（块级 + 行内），输出交给 dangerouslySetInnerHTML */
function renderMarkdown(src: string, variant: Variant = 'light'): string {
  const T = variant === 'dark' ? DARK : LIGHT
  const lines = (src ?? '').replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let listType: 'ul' | 'ol' | null = null
  let inCode = false
  let codeBuf: string[] = []

  const closeList = () => {
    if (listType) {
      out.push('</' + listType + '>')
      listType = null
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]

    // 代码块
    if (raw.trim().startsWith('```')) {
      if (inCode) {
        out.push(
          '<pre class="my-2 overflow-x-auto rounded-lg border p-3 text-[12px] leading-relaxed ' + T.codeBg + '"><code>' +
            escapeHtml(codeBuf.join('\n')) +
            '</code></pre>',
        )
        codeBuf = []
        inCode = false
      } else {
        closeList()
        inCode = true
      }
      continue
    }
    if (inCode) {
      codeBuf.push(raw)
      continue
    }

    const line = raw.trimEnd()

    // 空行：收尾列表
    if (!line.trim()) {
      closeList()
      continue
    }

    // 分割线
    if (/^\s*([-*_])\s*(?:\1\s*){2,}$/.test(line)) {
      closeList()
      out.push('<hr class="my-3 ' + T.hr + ' border-t" />')
      continue
    }

    // 标题
    const h = line.match(/^(#{1,4})\s+(.*)$/)
    if (h) {
      closeList()
      const level = h[1].length
      const size = level === 1 ? 'text-base' : level === 2 ? 'text-[15px]' : 'text-[13.5px]'
      const color = level <= 2 ? T.h1 : T.h3
      const mark = level <= 2 ? '<span class="mr-1.5 inline-block h-3 w-1 translate-y-0.5 rounded-full bg-[#e0a04a]"></span>' : ''
      out.push(
        '<h' + level + ' class="mt-3 mb-1.5 flex items-center font-serif font-bold leading-snug ' + size + ' ' + color + ' first:mt-0">' +
          mark +
          inline(h[2], T) +
          '</h' + level + '>',
      )
      continue
    }

    // 引用
    if (/^\s*>\s?/.test(line)) {
      closeList()
      out.push(
        '<blockquote class="my-2 border-l-[3px] py-1.5 pl-3 pr-2 text-[13px] ' + T.quote + '">' +
          inline(line.replace(/^\s*>\s?/, ''), T) +
          '</blockquote>',
      )
      continue
    }

    // 有序列表
    const ol = line.match(/^\s*(\d+)[.)]\s+(.*)$/)
    if (ol) {
      if (listType !== 'ol') {
        closeList()
        out.push('<ol class="my-1.5 ml-4 list-decimal space-y-1 ' + T.list + ' marker:font-semibold">')
        listType = 'ol'
      }
      out.push('<li class="leading-relaxed pl-1">' + inline(ol[2], T) + '</li>')
      continue
    }

    // 无序列表
    const ul = line.match(/^\s*[-*+]\s+(.*)$/)
    if (ul) {
      if (listType !== 'ul') {
        closeList()
        out.push('<ul class="my-1.5 ml-4 list-disc space-y-1 ' + T.list + '">')
        listType = 'ul'
      }
      out.push('<li class="leading-relaxed pl-1">' + inline(ul[1], T) + '</li>')
      continue
    }

    // 表格：| a | b |  后接 | --- | --- |
    if (line.trim().startsWith('|') && lines[i + 1] && /^\s*\|?[\s:-]*\|[\s:|-]*$/.test(lines[i + 1])) {
      closeList()
      const headerCells = line.split('|').slice(1, -1).map((c) => c.trim())
      const bodyLines: string[] = []
      let j = i + 2
      while (j < lines.length && lines[j].trim().startsWith('|')) {
        bodyLines.push(lines[j])
        j++
      }
      const rows = bodyLines.map((r) => r.split('|').slice(1, -1).map((c) => c.trim()))
      let html =
        '<div class="my-2 overflow-x-auto rounded-lg border ' + T.border + '"><table class="w-full border-collapse text-[12.5px]">' +
        '<thead><tr class="' + T.th + '">'
      html += headerCells.map((c) => '<th class="border-b ' + T.border + ' px-2.5 py-1.5 text-left font-semibold">' + inline(c, T) + '</th>').join('')
      html += '</tr></thead><tbody>'
      rows.forEach((r, ri) => {
        html +=
          '<tr class="' + (ri % 2 ? T.rowB : T.rowA) + '">' +
          r.map((c) => '<td class="border-b ' + T.softBorder + ' px-2.5 py-1.5 align-top ' + T.td + '">' + inline(c, T) + '</td>').join('') +
          '</tr>'
      })
      html += '</tbody></table></div>'
      out.push(html)
      i = j - 1
      continue
    }

    // 普通段落
    closeList()
    out.push('<p class="my-1.5 leading-[1.85] text-[13.5px] ' + T.body + '">' + inline(line, T) + '</p>')
  }
  if (inCode && codeBuf.length) {
    out.push('<pre class="my-2 overflow-x-auto rounded-lg border p-3 text-[12px] ' + T.codeBg + '"><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>')
  }
  closeList()
  return out.join('')
}

export default function Markdown({
  text,
  className = '',
  variant = 'light',
}: {
  text: string
  className?: string
  /** light=浅色卡片（楼内页默认）；dark=深色卡片（深底场景） */
  variant?: 'light' | 'dark'
}) {
  const html = useMemo(() => renderMarkdown(text ?? '', variant), [text, variant])
  if (!html) return null
  return (
    <div
      className={`markdown-body ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}