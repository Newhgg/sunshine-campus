'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { BUILDINGS } from '@/lib/campus-config'
import type { BuildingConfig, BuildingId } from '@/lib/campus-config'

// 关闭 SSR：Three.js 依赖浏览器 WebGL，服务端不渲染
const CampusScene = dynamic(() => import('./CampusScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-sm text-slate-500">
      正在搭建晨光校园……
    </div>
  ),
})

// 进楼过场：暗场浮现时长与跳转延时（enter-bar 动画同为 0.9s，globals.css）
const ENTER_MS = 900

// 3D 校园地图入口（客户端组件包装，供服务端页面安全引用）
// 交互编排：
//   ① 一键聚焦：点楼名按钮 → focusId → CameraFocus 相机平滑飞到楼前
//   ② 点击楼栋进楼（onEnter）：相机飞向该楼 + 过场（楼名+进度条）→ 0.9s 后跳转楼层页
export default function CampusMap() {
  const router = useRouter()
  const [focusId, setFocusId] = useState<string | null>(null)
  const [entering, setEntering] = useState<BuildingConfig | null>(null)
  const lock = useRef(false) // 过场期间防重复点击/重复跳转

  // 点楼进楼：锁 → 相机飞向该楼 → 过场 → 延时跳转
  function handleEnter(id: BuildingId) {
    if (lock.current) return
    const b = BUILDINGS.find((x) => x.id === id)
    if (!b) return
    lock.current = true
    setFocusId(id) // 相机先飞向楼前（过场盖住后半段，观感=走进去）
    setEntering(b)
    window.setTimeout(() => router.push(b.route), ENTER_MS)
  }

  return (
    <div className="relative h-full w-full">
      <CampusScene focusId={focusId} onEnter={handleEnter} />

      {/* 一键聚焦工具条：浮在 3D 左侧居中，不挡视野 */}
      <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
        <div className="pointer-events-auto flex flex-col items-center gap-1 rounded-2xl border border-white/70 bg-white/75 px-2 py-2 shadow-sm backdrop-blur-md">
          {BUILDINGS.map((b) => (
            <button
              key={b.id}
              onClick={() => setFocusId(b.id)}
              className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                focusId === b.id
                  ? 'bg-[#b45309] text-white'
                  : 'text-slate-600 hover:bg-[#fbe9d3] hover:text-[#8a4a12]'
              }`}
              title={`聚焦${b.name}`}
            >
              {b.emoji} {b.name}
            </button>
          ))}
          <button
            onClick={() => setFocusId(null)}
            className={`rounded-full px-2.5 py-1 text-[11px] transition ${
              focusId === null
                ? 'bg-[#b45309] text-white'
                : 'text-slate-600 hover:bg-[#fbe9d3] hover:text-[#8a4a12]'
            }`}
            title="回到全景"
          >
            🌐 全景
          </button>
        </div>
      </div>

      {/* 底部提示：拖拽视角 · 点楼进楼 */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/60 bg-white/75 px-4 py-1.5 text-[11px] text-slate-600 shadow-sm backdrop-blur">
        晨光校园 · 拖拽视角 · 点楼进入功能中枢
      </div>

      {/* 进楼过场：盖住 3D 区，浮现楼名 + 进度条，0.9s 后跳转（组件随路由卸载） */}
      <div
        className={`absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl bg-[#f7f3ea] ${
          entering ? 'enter-fade' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!entering}
      >
        {entering && (
          <>
            <div className="text-5xl">{entering.emoji}</div>
            <div className="text-lg font-bold text-[#243b36]">正在进入 {entering.name}</div>
            <div className="text-xs text-slate-500">{entering.tagline}</div>
            <div className="mt-1 h-0.5 w-40 overflow-hidden rounded-full bg-[#e8e1d6]">
              <div className="h-full w-full rounded-full bg-[#e08a2c] enter-bar" />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
