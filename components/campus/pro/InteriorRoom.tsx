'use client'

import { useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import type { BuildingConfig } from '@/lib/campus-config'
import {
  Bookshelf,
  Desk,
  BunkBed,
  Wardrobe,
  Figure,
  Chair,
  PodiumBoard,
  MeetingTable,
  Plant,
  WallClock,
} from './InteriorFurniture'

// 楼层切片层高（室内每层抬升量，InteriorRig 同步用）
export const ROOM_STEP = 1.3

/** 室内可点家具：悬停放大 + 浮标签，点击深链到楼层页对应功能模块锚点（router 自动带 basePath） */
function Clickable({
  label,
  route,
  position = [0, 0, 0],
  labelY = 0.95,
  children,
}: {
  label: string
  route: string
  position?: [number, number, number]
  /** 浮标签相对物件原点的高度（不同家具高度不同） */
  labelY?: number
  children: ReactNode
}) {
  const router = useRouter()
  const [hovered, setHovered] = useState(false)
  const g = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (!g.current) return
    const s = THREE.MathUtils.lerp(g.current.scale.x, hovered ? 1.1 : 1, Math.min(1, delta * 10))
    g.current.scale.setScalar(s)
  })
  return (
    <group
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = 'auto'
      }}
      onClick={(e) => {
        e.stopPropagation()
        document.body.style.cursor = 'auto'
        router.push(route)
      }}
    >
      <group ref={g}>{children}</group>
      {hovered && (
        <Html position={[0, labelY, 0]} center distanceFactor={6} zIndexRange={[40, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-full border border-cyan-400/60 bg-slate-950/90 px-2.5 py-0.5 text-[11px] text-cyan-200 shadow-lg">
            {label} →
          </div>
        </Html>
      )}
    </group>
  )
}

// 单层室内场景：开放前墙 + 天花板灯 + 按楼型布置家具；切楼层时整层平滑升降
// 数据流：floor 变化 → 楼层切片 y 抬升（电梯感）→ InteriorRig 视线跟随
// 交互：家具按"物件↔功能"映射可点击（电脑→AI速查、书架→资料、床位→在线状态、会议桌→通知…）
export default function InteriorRoom({
  building,
  floor,
  isNight,
}: {
  building: BuildingConfig
  floor: number
  isNight: boolean
}) {
  const group = useRef<THREE.Group>(null)
  const router = useRouter()
  const wall = '#243244'
  const floorColor = isNight ? '#1a2536' : '#b8c4d4'

  useFrame((_, delta) => {
    if (!group.current) return
    const targetY = (floor - 1) * ROOM_STEP
    group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, targetY, 1 - Math.exp(-delta * 4))
  })

  return (
    <group ref={group}>
      {/* 地板 + 地毯 */}
      <mesh receiveShadow position={[0, 0, -1.4]}>
        <boxGeometry args={[6, 0.08, 6.2]} />
        <meshStandardMaterial color={floorColor} />
      </mesh>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, -1.6]}>
        <circleGeometry args={[1.1, 32]} />
        <meshStandardMaterial color={building.color} transparent opacity={0.35} />
      </mesh>

      {/* 背墙 + 楼型主屏 */}
      <mesh receiveShadow position={[0, 0.6, -4.5]}>
        <boxGeometry args={[6, 1.2, 0.12]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      <mesh position={[0, 0.72, -4.42]}>
        <boxGeometry args={[3.4, 0.55, 0.04]} />
        <meshStandardMaterial color="#0f172a" emissive={building.color} emissiveIntensity={0.5} />
      </mesh>

      {/* 侧墙 + 窗光 */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh receiveShadow position={[s * 3, 0.6, -1.4]}>
            <boxGeometry args={[0.12, 1.2, 6.2]} />
            <meshStandardMaterial color={wall} />
          </mesh>
          {[-3.4, -2.2].map((z) => (
            <mesh key={z} position={[s * 2.94, 0.72, z]} rotation={[0, (-s * Math.PI) / 2, 0]}>
              <planeGeometry args={[0.8, 0.5]} />
              <meshStandardMaterial
                color={isNight ? '#1e3a5f' : '#bfe3ff'}
                emissive={isNight ? '#123252' : '#bfe3ff'}
                emissiveIntensity={isNight ? 0.4 : 0.7}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* 天花板 + 三排顶灯 */}
      <mesh position={[0, 1.22, -1.4]}>
        <boxGeometry args={[6, 0.08, 6.2]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {[-3, -1.5, 0.5].map((z) => (
        <group key={z}>
          <mesh position={[0, 1.17, z]}>
            <boxGeometry args={[1.4, 0.04, 0.3]} />
            <meshStandardMaterial color="#fff7e0" emissive="#ffe9b0" emissiveIntensity={1.6} />
          </mesh>
          <pointLight position={[0, 1.05, z]} intensity={2.2} distance={4.5} color="#ffe9c0" />
        </group>
      ))}

      {/* 立柱 */}
      {[-2.2, 2.2].map((x) => (
        <mesh key={x} castShadow position={[x, 0.6, 0.9]}>
          <cylinderGeometry args={[0.1, 0.1, 1.2, 8]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
      ))}

      {/* 按楼型布置家具（教室 / 宿舍 / 会议室），物件=功能入口，点击深链对应模块 */}
      {building.id === 'learning' && (
        <>
          {/* 讲台黑板 → 今日课表；课桌电脑 → AI 知识库速查；书架 → 学习资料共享 */}
          <Clickable label="今日课表" route={`${building.route}#schedule`} position={[0, 0.04, -4.1]} labelY={1.35}>
            <PodiumBoard />
          </Clickable>
          {([
            [-1.1, -2.5],
            [1.1, -2.5],
            [-1.1, -0.9],
            [1.1, -0.9],
          ] as const).map(([x, z]) => (
            <Clickable key={`d${x}${z}`} label="AI 知识库速查" route={`${building.route}#kb`} position={[x, 0.04, z]} labelY={0.85}>
              <Desk screen="#38bdf8" />
            </Clickable>
          ))}
          {([
            [-1.1, -2.05],
            [1.1, -2.05],
            [-1.1, -0.45],
            [1.1, -0.45],
          ] as const).map(([x, z]) => (
            <Chair key={`c${x}${z}`} position={[x, 0.04, z]} rotY={Math.PI} />
          ))}
          <Figure position={[-1.1, 0.2, -2.05]} color="#38bdf8" />
          <Figure position={[1.1, 0.2, -0.45]} color="#a78bfa" />
          {[-3.4, -2.2].map((z) => (
            <Clickable key={`b${z}`} label="学习资料共享" route={`${building.route}#materials`} position={[-2.5, 0.04, z]} labelY={0.85}>
              <Bookshelf />
            </Clickable>
          ))}
          <Plant position={[2.55, 0.04, 0.7]} />
          <Plant position={[-2.55, 0.04, 0.7]} />
        </>
      )}
      {building.id === 'dorm' && (
        <>
          {/* 双层床 → 在线状态；衣柜 → 归寝打卡；书桌 → 用电安全 */}
          {[-1.8, 1.8].map((x) => (
            <Clickable key={`bed${x}`} label="宿舍在线状态" route={`${building.route}#status`} position={[x, 0.04, -3.4]} labelY={1.15}>
              <BunkBed />
            </Clickable>
          ))}
          {[-0.5, 0.5].map((x) => (
            <Clickable key={`w${x}`} label="归寝打卡" route={`${building.route}#return`} position={[x, 0.04, -4.15]} labelY={0.85}>
              <Wardrobe />
            </Clickable>
          ))}
          <Clickable label="用电安全监测" route={`${building.route}#power`} position={[-2.3, 0.04, -1.3]} labelY={0.95}>
            <Desk rotY={1.1} screen="#fbbf24" />
          </Clickable>
          <Chair position={[-1.85, 0.04, -1.5]} rotY={1.1 + Math.PI} color="#7c6a55" />
          <Figure position={[-2.0, 0.2, -1.4]} color="#facc15" />
          <Plant position={[2.5, 0.04, -0.5]} />
          <Plant position={[2.5, 0.04, 0.7]} />
        </>
      )}
      {building.id === 'office' && (
        <>
          {/* 会议桌 → 通知闭环；工位电脑 → AI 写作；挂钟 → 值班排班 */}
          <Clickable label="通知闭环传达" route={`${building.route}#notice`} position={[0, 0.04, -2.4]} labelY={0.75}>
            <MeetingTable />
          </Clickable>
          {([
            [-0.45, -1.45, 0],
            [0.45, -1.45, 0],
            [-0.45, -3.35, Math.PI],
            [0.45, -3.35, Math.PI],
          ] as const).map(([x, z, r]) => (
            <Chair key={`${x}${z}`} position={[x, 0.04, z]} rotY={r} color="#0ea5e9" />
          ))}
          <Figure position={[-0.45, 0.2, -1.45]} color="#34d399" />
          <Figure position={[0.45, 0.2, -3.35]} color="#fb923c" />
          <Clickable label="AI 写作助手" route={`${building.route}#write`} position={[2.3, 0.04, -1.2]} labelY={0.95}>
            <Desk rotY={-1.1} screen="#34d399" />
          </Clickable>
          <Chair position={[1.85, 0.04, -1.4]} rotY={-1.1 + Math.PI} color="#7c6a55" />
          <Clickable label="值班排班" route={`${building.route}#duty`} position={[0, 1.0, -4.38]} labelY={0.35}>
            <WallClock />
          </Clickable>
          <Plant position={[-2.5, 0.04, 0.7]} />
          <Plant position={[2.55, 0.04, -3.9]} />
        </>
      )}
      {/* 全楼型通用：背墙挂钟（教室→学习工具箱，宿舍装饰不点击） */}
      {building.id === 'learning' && (
        <Clickable label="学习工具箱" route={`${building.route}#tools`} position={[0, 1.0, -4.38]} labelY={0.35}>
          <WallClock />
        </Clickable>
      )}
      {building.id === 'dorm' && <WallClock position={[0, 1.0, -4.38]} />}

      {/* 楼层号屏（HTML 覆盖层）+ 进入本层功能按钮（router.push 自动带 basePath） */}
      <Html position={[0, 1.02, -4.4]} center distanceFactor={7}>
        <div className="flex flex-col items-center gap-1.5">
          <div className="whitespace-nowrap rounded-lg bg-slate-950/90 px-3 py-1 text-xs font-bold text-cyan-300">
            {building.emoji} {building.name} · {floor}F
          </div>
          <button
            onClick={() => router.push(building.route)}
            className="whitespace-nowrap rounded-full border border-cyan-400/50 bg-cyan-500/20 px-3 py-0.5 text-[11px] text-cyan-100 transition hover:bg-cyan-500/40"
          >
            进入本层功能 →
          </button>
        </div>
      </Html>
    </group>
  )
}
