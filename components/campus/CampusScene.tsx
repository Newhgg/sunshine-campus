'use client'

import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import Building from './Building'
import { LampPost, MottoStone, Pavilion } from './decorations'
import { Tree } from './pro/Extras'
import SceneFX from './SceneFX'
import CameraFocus from './CameraFocus'
import { BUILDINGS } from '@/lib/campus-config'
import type { BuildingId } from '@/lib/campus-config'

// 三盏路灯位置（沿步道）
const LAMPS: [number, number, number][] = [
  [-2.1, 0, -0.2],
  [2.1, 0, -0.2],
  [0.9, 0, 2.4],
]

// 路边树（点缀校园边缘，从 /pro 的 Tree 组件复用，低多边形一致风格）
const TREES: Array<{ p: [number, number, number]; v: number }> = [
  { p: [-7.2, 0, 3.4], v: 0 },
  { p: [7.2, 0, 3.4], v: 1 },
  { p: [-6.4, 0, -6.2], v: 1 },
  { p: [6.4, 0, -6.2], v: 0 },
  { p: [-2.8, 0, 8.2], v: 1 },
  { p: [2.8, 0, 8.2], v: 0 },
]

// 太阳：高空暖色发光球 + 暖色补光，白日氛围
function Sun() {
  return (
    <group position={[18, 21, -28]}>
      <mesh>
        <sphereGeometry args={[2.6, 24, 24]} />
        <meshStandardMaterial color="#fffbe8" emissive="#fde68a" emissiveIntensity={0.8} />
      </mesh>
      <pointLight position={[0, 0, 6]} intensity={0.6} color="#fff1c9" distance={60} />
    </group>
  )
}

// 3D 校园主场景：晨光学院风低多边形（Bloom 轻辉光 + 太阳 + 校训石 + 思恩亭 + 路边树 + 人眼视角）
// 本地版改动：从神经中枢夜景切到日间晨光，广场中央立校训石，左侧草坪加思恩亭（滨海校区真实地标）
// 视角设计：相机降到一楼人眼高度（y≈1.7）+ 广角 FOV 65，像站在校园广场平视三栋楼与校训石，
//          而非高空俯视；固定机位不自转，3D 交互（拖拽/缩放/点击）全由用户手动；
//          maxPolarAngle 限制不让视角飞到正上方
// 交互：拖拽视角 / 滚轮缩放 / 点击建筑（onEnter 过场后跳转）/ 顶栏一键聚焦某楼（CameraFocus）
export default function CampusScene({
  focusId,
  onEnter,
}: {
  focusId: string | null
  /** 点击楼栋上报：CampusMap 编排"相机飞入+暗场过场→跳转" */
  onEnter?: (id: BuildingId) => void
}) {
  return (
    <Canvas shadows gl={{ alpha: false, antialias: true }} camera={{ position: [0, 1.9, 6.6], fov: 56 }} dpr={[1, 1.85]}>
      {/* 白日天空 + 浅雾（远景拉远，全景不被雾截断） */}
      <color attach="background" args={['#cfe4f2']} />
      <fog attach="fog" args={['#cfe4f2', 45, 110]} />

      {/* 灯光：日光半球环境光 + 暖阳方向光（带阴影） */}
      <hemisphereLight intensity={0.95} color="#ffffff" groundColor="#e3dcc6" />
      <directionalLight position={[12, 20, 10]} intensity={1.45} color="#ffe9c4" castShadow shadow-mapSize={[1024, 1024]}>
        <orthographicCamera attach="shadow-camera" args={[-15, 15, 15, -15]} />
      </directionalLight>

      {/* 太阳（白日无星空） */}
      <Sun />

      {/* 草地 + 中央广场 */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <circleGeometry args={[12.5, 48]} />
        <meshStandardMaterial color="#a8c489" />
      </mesh>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[2.3, 32]} />
        <meshStandardMaterial color="#efe5d1" />
      </mesh>

      {/* 三条步道 + 跑道灯（步道两侧小发光点，夜景指引路径） */}
      {BUILDINGS.map((b) => {
        const [x, , z] = b.position
        const len = Math.hypot(x, z) - 2.8
        return (
          <mesh key={b.id} receiveShadow position={[x * 0.5, 0.02, z * 0.5]} rotation={[0, Math.atan2(x, z), 0]}>
            <boxGeometry args={[1.2, 0.04, len]} />
            <meshStandardMaterial color="#e7dcc4" />
          </mesh>
        )
      })}
      {/* 跑道灯：每条步道 5 颗，沿步道等距排布，emissive 蓝绿 */}
      {BUILDINGS.map((b) => {
        const [x, , z] = b.position
        const steps = 5
        // 步道方向 (x,z) 的垂直方向 (z,-x)，归一化后两侧偏移
        const ln = Math.hypot(x, z) || 1
        const perpX = z / ln
        const perpZ = -x / ln
        return Array.from({ length: steps }, (_, i) => {
          const t = (i + 1) / (steps + 1)
          const px = x * t + perpX * 0.7
          const pz = z * t + perpZ * 0.7
          return (
            <mesh key={`${b.id}-${i}`} position={[px, 0.12, pz]}>
              <sphereGeometry args={[0.06, 8, 8]} />
              <meshStandardMaterial color="#f8fafc" emissive="#e2e8f0" emissiveIntensity={0.35} />
            </mesh>
          )
        })
      })}

      {/* 路灯 / 校训石 / 思恩亭 / 三栋楼（辉光苑窗户闪烁） / 路边树 */}
      {LAMPS.map((p, i) => (
        <LampPost key={i} position={p} night={false} />
      ))}
      <MottoStone />
      <Pavilion position={[-6.8, 0, 2.2]} />
      {BUILDINGS.map((b) => (
        <Building key={b.id} config={b} night={false} onEnter={onEnter} />
      ))}
      {TREES.map((t, i) => (
        <Tree key={i} position={t.p} variant={t.v} />
      ))}

      {/* 相机控制：固定机位不自转——拖拽/缩放/点击全由用户手动；极角限制防飞到正上方俯瞰 */}
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={6}
        maxDistance={22}
        minPolarAngle={0.15}
        maxPolarAngle={1.5}
        target={[0, 1.3, -1.2]}
      />
      {/* 一键聚焦：按钮传 focusId → 平滑飞到某楼前（人眼高度） */}
      <CameraFocus focusId={focusId} />

      {/* 后期处理：Bloom 辉光 + 暗角 */}
      <SceneFX />
    </Canvas>
  )
}