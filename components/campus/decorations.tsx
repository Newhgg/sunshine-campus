'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Html } from '@react-three/drei'
import * as THREE from 'three'

// 博学楼旁的书堆：三本彩书叠起缓慢旋转
export function Books({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.6
  })
  return (
    <group position={position}>
      <Float speed={2} floatIntensity={0.6}>
        <group ref={ref}>
          <mesh castShadow position={[0, 0.12, 0]}>
            <boxGeometry args={[0.8, 0.16, 0.55]} />
            <meshStandardMaterial color="#ef4444" />
          </mesh>
          <mesh castShadow position={[0.05, 0.3, 0.04]}>
            <boxGeometry args={[0.7, 0.16, 0.5]} />
            <meshStandardMaterial color="#3b82f6" />
          </mesh>
          <mesh castShadow position={[-0.04, 0.48, -0.03]}>
            <boxGeometry args={[0.6, 0.16, 0.45]} />
            <meshStandardMaterial color="#22c55e" />
          </mesh>
        </group>
      </Float>
    </group>
  )
}

// 笃行楼旁漂浮的信封 ×2
export function Envelopes({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {[0, 1].map((i) => (
        <Float key={i} speed={2.2} floatIntensity={1.2} rotationIntensity={1.2}>
          <mesh castShadow position={[i * 0.7 - 0.3, 0.6 + i * 0.5, i * 0.4]}>
            <boxGeometry args={[0.5, 0.32, 0.04]} />
            <meshStandardMaterial color="#f8fafc" emissive="#64748b" emissiveIntensity={0.15} />
          </mesh>
        </Float>
      ))}
    </group>
  )
}

// 路灯：灯杆 + 发光灯球 + 暖色点光源（night=false 白天熄灯变灰球）
export function LampPost({ position, night = true }: { position: [number, number, number]; night?: boolean }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.05, 0.07, 1.4, 8]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh position={[0, 1.5, 0]}>
        <sphereGeometry args={[0.14, 12, 12]} />
        {night ? (
          <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={1.6} />
        ) : (
          <meshStandardMaterial color="#e2e8f0" />
        )}
      </mesh>
      <pointLight position={[0, 1.6, 0]} intensity={night ? 3 : 0} distance={6} color="#fcd34d" />
    </group>
  )
}

// 中央广场的 AI 八面体：悬浮呼吸（上下浮动，不自转），代表平台核心
export function CenterPiece() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.position.y = 1.6 + Math.sin(clock.elapsedTime * 1.4) * 0.15
  })
  return (
    <mesh ref={ref} position={[0, 1.6, 0]}>
      <octahedronGeometry args={[0.55, 0]} />
      <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.8} wireframe />
    </mesh>
  )
}

// 广场中央的校训石：低多边形石碑 + 竖排校训（HTML 覆盖层，中文不用加载 3D 字体）
// 本地版新增：把「刚健笃实 辉光日新」立进 3D 校园，点开首页第一眼就能读到
export function MottoStone() {
  return (
    <group position={[0, 0, 0]}>
      {/* 两级石座 */}
      <mesh castShadow receiveShadow position={[0, 0.09, 0]}>
        <boxGeometry args={[3.4, 0.18, 1.5]} />
        <meshStandardMaterial color="#b9b2a2" roughness={0.95} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.26, 0]}>
        <boxGeometry args={[2.9, 0.18, 1.2]} />
        <meshStandardMaterial color="#cec6b4" roughness={0.95} />
      </mesh>
      {/* 碑体 */}
      <mesh castShadow position={[0, 1.12, 0]}>
        <boxGeometry args={[2.2, 1.55, 0.46]} />
        <meshStandardMaterial color="#b8ad97" roughness={0.9} />
      </mesh>
      {/* 碑顶压沿 */}
      <mesh castShadow position={[0, 1.94, 0]}>
        <boxGeometry args={[2.42, 0.14, 0.58]} />
        <meshStandardMaterial color="#a99d86" roughness={0.9} />
      </mesh>
      {/* 碑面凹槽 */}
      <mesh position={[0, 1.12, 0.235]}>
        <planeGeometry args={[1.9, 1.28]} />
        <meshStandardMaterial color="#c4baa4" roughness={1} />
      </mesh>

      <Html position={[0, 1.14, 0.26]} center distanceFactor={6} zIndexRange={[15, 0]} style={{ pointerEvents: 'none', userSelect: 'none' }}>
        <div style={{ display: 'flex', gap: 18, fontFamily: '"Songti SC","STSong","Noto Serif SC",serif', color: '#5a4a30' }}>
          <div style={{ writingMode: 'vertical-rl', letterSpacing: '0.18em', fontSize: 22, fontWeight: 700 }}>刚健笃实</div>
          <div style={{ writingMode: 'vertical-rl', letterSpacing: '0.18em', fontSize: 22, fontWeight: 700 }}>辉光日新</div>
        </div>
      </Html>

      <Html position={[0, 0.45, 0.62]} center distanceFactor={12} zIndexRange={[15, 0]} style={{ pointerEvents: 'none', userSelect: 'none' }}>
        <div style={{ whiteSpace: 'nowrap', borderRadius: 999, background: 'rgba(255,255,255,0.78)', padding: '2px 10px', fontSize: 10, color: '#7a6a4d', border: '1px solid rgba(255,255,255,0.8)' }}>
          校训石 · 《周易·大畜》
        </div>
      </Html>
    </group>
  )
}

// 思恩亭：滨海校区真实地标，放在草坪一角，给 3D 校园一个可停留的记忆点
export function Pavilion({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* 台基 */}
      <mesh castShadow receiveShadow position={[0, 0.12, 0]}>
        <boxGeometry args={[2.4, 0.24, 2.4]} />
        <meshStandardMaterial color="#cfc3ad" roughness={0.95} />
      </mesh>
      {/* 四根柱子 */}
      {[[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]].map(([x, z], i) => (
        <mesh key={i} castShadow position={[x, 1.15, z]}>
          <cylinderGeometry args={[0.09, 0.1, 1.8, 8]} />
          <meshStandardMaterial color="#8a5a36" roughness={0.85} />
        </mesh>
      ))}
      {/* 座凳 */}
      <mesh castShadow position={[0, 0.52, -0.72]}>
        <boxGeometry args={[1.4, 0.12, 0.28]} />
        <meshStandardMaterial color="#9a6a42" roughness={0.9} />
      </mesh>
      {/* 攒尖顶（四棱锥） */}
      <mesh castShadow position={[0, 2.34, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.55, 0.72, 4]} />
        <meshStandardMaterial color="#5c4a3a" roughness={0.8} />
      </mesh>
      <mesh castShadow position={[0, 2.76, 0]}>
        <cylinderGeometry args={[0.03, 0.06, 0.34, 8]} />
        <meshStandardMaterial color="#d9a441" metalness={0.4} roughness={0.4} />
      </mesh>

      <Html position={[0, 3.1, 0]} center distanceFactor={12} zIndexRange={[15, 0]} style={{ pointerEvents: 'none', userSelect: 'none' }}>
        <div style={{ whiteSpace: 'nowrap', borderRadius: 999, background: 'rgba(255,255,255,0.82)', padding: '2px 10px', fontSize: 10, color: '#6b5a3e', border: '1px solid rgba(255,255,255,0.85)' }}>
          思恩亭
        </div>
      </Html>
    </group>
  )
}