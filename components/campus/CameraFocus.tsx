'use client'

// 相机快速聚焦（实用核心）：点按钮 → 相机平滑飞到某楼前；点"全景" → 回默认机位
// 从 /pro 的 CameraRig 思路简化：用 from→goal 过渡动画，过渡期相机平滑飞行
// 相机恒不自转：3D 交互（拖拽/缩放/点击）全由用户手动
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { BUILDINGS } from '@/lib/campus-config'

const OVERVIEW_POS = new THREE.Vector3(15, 1.7, 15)
const OVERVIEW_TGT = new THREE.Vector3(0, 1.4, 0)
const DURATION = 1.1 // 过渡秒数

export default function CameraFocus({ focusId }: { focusId: string | null }) {
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null
  const camera = useThree((s) => s.camera)
  // 过渡状态：上一帧 focusId（检测变化）+ 起止点 + 进度
  const lastFocus = useRef<string | null>(focusId)
  const fromPos = useRef(OVERVIEW_POS.clone())
  const fromTgt = useRef(OVERVIEW_TGT.clone())
  const goalPos = useRef(OVERVIEW_POS.clone())
  const goalTgt = useRef(OVERVIEW_TGT.clone())
  const progress = useRef(1) // 1=已就位，<1=过渡中

  // focusId 变化时重设过渡起点终点
  useEffect(() => {
    if (!controls) return
    fromPos.current.copy(camera.position)
    fromTgt.current.copy(controls.target)
    if (focusId) {
      const b = BUILDINGS.find((x) => x.id === focusId)
      if (b) {
        const [bx, , bz] = b.position
        const dir = new THREE.Vector3(bx, 0, bz).normalize()
        // 人眼高度走近楼前（y≈1.7），视线落在楼身中下段，平视而非俯瞰
        goalPos.current.set(bx + dir.x * 6.2, 1.7, bz + dir.z * 6.2)
        goalTgt.current.set(bx, 2.2, bz)
      }
    } else {
      goalPos.current.copy(OVERVIEW_POS)
      goalTgt.current.copy(OVERVIEW_TGT)
    }
    progress.current = 0
    lastFocus.current = focusId
  }, [focusId, controls, camera])

  useFrame((_, delta) => {
    if (!controls) return
    if (progress.current < 1) {
      // 过渡期：缓动 lerp 飞行；相机恒不自转，静止后交给用户拖拽
      progress.current = Math.min(1, progress.current + delta / DURATION)
      const e = 1 - Math.pow(1 - progress.current, 3) // easeOutCubic
      camera.position.lerpVectors(fromPos.current, goalPos.current, e)
      controls.target.lerpVectors(fromTgt.current, goalTgt.current, e)
    }
  })

  return null
}
