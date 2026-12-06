'use client'

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { BUILDINGS } from '@/lib/campus-config'

// 神经突触粒子：沿曲线路径流动，模拟电信号在轴突中传递
export function SynapticStreams() {
  const count = 180 // 总粒子数
  const particlesRef = useRef<THREE.Points>(null!)
  
  // 每对楼栋之间的连接路径
  const connections = useMemo(() => {
    const pairs: Array<{ from: number; to: number; color: string }> = []
    for (let i = 0; i < BUILDINGS.length; i++) {
      for (let j = i + 1; j < BUILDINGS.length; j++) {
        pairs.push({ from: i, to: j, color: BUILDINGS[i].color })
      }
    }
    return pairs
  }, [])

  // 粒子数据：位置、速度、所属连接
  const data = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const speeds = new Float32Array(count)
    const connectionIdx = new Int32Array(count)
    
    const perConnection = Math.floor(count / connections.length)
    
    connections.forEach((conn, ci) => {
      const fromPos = BUILDINGS[conn.from].position
      const toPos = BUILDINGS[conn.to].position
      
      for (let i = 0; i < perConnection; i++) {
        const idx = ci * perConnection + i
        if (idx >= count) break
        
        // 沿贝塞尔曲线分布
        const t = Math.random()
        const midX = (fromPos[0] + toPos[0]) / 2 + (Math.random() - 0.5) * 2
        const midY = 1.5 + Math.random() * 1.5
        const midZ = (fromPos[2] + toPos[2]) / 2 + (Math.random() - 0.5) * 2
        
        // 二次贝塞尔插值
        const x = (1-t)*(1-t)*fromPos[0] + 2*(1-t)*t*midX + t*t*toPos[0]
        const y = (1-t)*(1-t)*0.5 + 2*(1-t)*t*midY + t*t*0.5
        const z = (1-t)*(1-t)*fromPos[2] + 2*(1-t)*t*midZ + t*t*toPos[2]
        
        positions[idx * 3] = x
        positions[idx * 3 + 1] = y
        positions[idx * 3 + 2] = z
        speeds[idx] = 0.003 + Math.random() * 0.004
        connectionIdx[idx] = ci
      }
    })
    
    return { positions, speeds, connectionIdx }
  }, [connections])

  // 动画：粒子沿路径流动
  useFrame((state) => {
    if (!particlesRef.current) return
    const positions = particlesRef.current.geometry.attributes.position.array as Float32Array
    
    connections.forEach((conn, ci) => {
      const fromPos = BUILDINGS[conn.from].position
      const toPos = BUILDINGS[conn.to].position
      
      for (let i = 0; i < positions.length / 3; i++) {
        if (data.connectionIdx[i] !== ci) continue
        
        // 当前进度（用 y 坐标编码进度）
        let progress = ((positions[i * 3 + 1] - 0.5) / 3) % 1
        if (progress < 0) progress += 1
        
        progress += data.speeds[i]
        if (progress > 1) progress -= 1
        
        // 重新计算位置
        const t = progress
        const midX = (fromPos[0] + toPos[0]) / 2 + Math.sin(ci * 2 + state.clock.elapsedTime * 0.3) * 0.8
        const midY = 1.5 + Math.cos(ci * 3 + state.clock.elapsedTime * 0.2) * 0.5
        const midZ = (fromPos[2] + toPos[2]) / 2 + Math.cos(ci * 1.5 + state.clock.elapsedTime * 0.25) * 0.8
        
        positions[i * 3] = (1-t)*(1-t)*fromPos[0] + 2*(1-t)*t*midX + t*t*toPos[0]
        positions[i * 3 + 1] = (1-t)*(1-t)*0.5 + 2*(1-t)*t*midY + t*t*0.5
        positions[i * 3 + 2] = (1-t)*(1-t)*fromPos[2] + 2*(1-t)*t*midZ + t*t*toPos[2]
      }
    })
    
    particlesRef.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[data.positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.08}
        color="#67e8f9"
        transparent
        opacity={0.7}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  )
}

// 功能粒子：环绕楼栋旋转，每个功能一个粒子
export function FeatureOrbiters({ buildingId }: { buildingId: string }) {
  const building = BUILDINGS.find(b => b.id === buildingId)
  const count = building?.features.length ?? 0
  const groupRef = useRef<THREE.Group>(null!)
  
  useFrame((state) => {
    if (!groupRef.current || !building) return
    groupRef.current.rotation.y = state.clock.elapsedTime * 0.4
  })
  
  if (!building) return null
  
  return (
    <group ref={groupRef} position={building.position}>
      {building.features.map((feature, i) => {
        const angle = (i / count) * Math.PI * 2
        const radius = 2.2
        const x = Math.cos(angle) * radius
        const z = Math.sin(angle) * radius
        const y = 1.2 + Math.sin(angle * 2) * 0.4
        
        return (
          <group key={feature.title} position={[x, y, z]}>
            {/* 功能粒子 */}
            <mesh>
              <sphereGeometry args={[0.12, 16, 16]} />
              <meshStandardMaterial
                color={building.color}
                emissive={building.color}
                emissiveIntensity={0.8}
                transparent
                opacity={0.9}
              />
            </mesh>
            
            {/* 脉冲光环 */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.18, 0.22, 32]} />
              <meshBasicMaterial
                color={building.color}
                transparent
                opacity={0.4}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}
