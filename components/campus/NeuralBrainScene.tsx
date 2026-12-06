'use client'

import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import Building from './Building'
import { CenterPiece, LampPost } from './decorations'
import { Tree } from './pro/Extras'
import SceneFX from './SceneFX'
import CameraFocus from './CameraFocus'
import { SynapticStreams, FeatureOrbiters } from './NeuralParticles'
import { BUILDINGS } from '@/lib/campus-config'
import type { BuildingId } from '@/lib/campus-config'

const LAMPS: [number, number, number][] = [
  [-2.1, 0, -0.2],
  [2.1, 0, -0.2],
  [0.9, 0, 2.4],
]

const TREES: Array<{ p: [number, number, number]; v: number }> = [
  { p: [-9, 0, 4], v: 0 },
  { p: [9, 0, 4], v: 1 },
  { p: [-8, 0, -6], v: 1 },
  { p: [8, 0, -6], v: 0 },
  { p: [-3, 0, 8], v: 1 },
  { p: [3, 0, 8], v: 0 },
]

function Sun() {
  return (
    <group position={[-20, 22, -26]}>
      <mesh>
        <sphereGeometry args={[2.6, 24, 24]} />
        <meshStandardMaterial color="#fffbe8" emissive="#fde68a" emissiveIntensity={0.8} />
      </mesh>
      <pointLight position={[0, 0, 6]} intensity={0.6} color="#fff1c9" distance={60} />
    </group>
  )
}

// 神经中枢场景：深色背景 + 发光粒子流 + 三栋楼作为神经节点
export default function NeuralBrainScene({
  focusId,
  onEnter,
}: {
  focusId: string | null
  onEnter?: (id: BuildingId) => void
}) {
  return (
    <Canvas shadows camera={{ position: [15, 1.7, 15], fov: 65 }} dpr={[1, 1.85]}>
      {/* 深色神经背景 */}
      <color attach="background" args={['#0a0e1a']} />
      <fog attach="fog" args={['#0a0e1a', 30, 80]} />

      {/* 环境光：微弱蓝紫调，营造神经网络氛围 */}
      <ambientLight intensity={0.3} color="#4c1d95" />
      <hemisphereLight intensity={0.5} color="#67e8f9" groundColor="#1e1b4b" />
      
      {/* 方向光：暖色补光，突出楼栋 */}
      <directionalLight position={[10, 18, 8]} intensity={1.2} color="#fef3c7" castShadow shadow-mapSize={[1024, 1024]}>
        <orthographicCamera attach="shadow-camera" args={[-15, 15, 15, -15]} />
      </directionalLight>

      <Sun />

      {/* 地面：深色半透明，不抢视觉焦点 */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <circleGeometry args={[17, 48]} />
        <meshStandardMaterial color="#1e1b4b" transparent opacity={0.6} />
      </mesh>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[2.3, 32]} />
        <meshStandardMaterial color="#312e81" transparent opacity={0.5} />
      </mesh>

      {/* 步道 */}
      {BUILDINGS.map((b) => {
        const [x, , z] = b.position
        const len = Math.hypot(x, z) - 2.8
        return (
          <mesh key={b.id} receiveShadow position={[x * 0.5, 0.02, z * 0.5]} rotation={[0, Math.atan2(x, z), 0]}>
            <boxGeometry args={[1.2, 0.04, len]} />
            <meshStandardMaterial color="#312e81" transparent opacity={0.7} />
          </mesh>
        )
      })}

      {/* 路灯 */}
      {LAMPS.map((p, i) => (
        <LampPost key={i} position={p} night={true} />
      ))}
      
      {/* 中央 AI 八面体 */}
      <CenterPiece />
      
      {/* 三栋楼：作为神经中枢节点 */}
      {BUILDINGS.map((b) => (
        <Building key={b.id} config={b} night={true} onEnter={onEnter} />
      ))}
      
      {/* 路边树 */}
      {TREES.map((t, i) => (
        <Tree key={i} position={t.p} variant={t.v} />
      ))}

      {/* 突触粒子流：楼栋间流动连接 */}
      <SynapticStreams />
      
      {/* 功能粒子：环绕每栋楼旋转 */}
      {BUILDINGS.map((b) => (
        <FeatureOrbiters key={b.id} buildingId={b.id} />
      ))}

      {/* 相机控制 */}
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={9}
        maxDistance={34}
        minPolarAngle={0.15}
        maxPolarAngle={1.5}
        target={[0, 1.4, 0]}
      />
      <CameraFocus focusId={focusId} />

      {/* 后期处理：Bloom 辉光增强粒子效果 */}
      <SceneFX />
    </Canvas>
  )
}
