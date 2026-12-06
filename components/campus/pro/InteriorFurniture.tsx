'use client'

// 室内家具小件：全部用简单几何体拼装，方便队友理解和替换
// 本轮升级：椅子（原来小人悬空坐）+ 电脑屏显内容（代码行/键盘鼠标）
//          + 讲台黑板（柱状图呼应学习统计）+ 会议长桌 + 绿植 + 床梯枕头 + 挂钟
//          ——房间更像真教室 / 宿舍 / 会议室，答辩可讲"场景化叙事"

// 书架：木框 + 两排彩书
export function Bookshelf({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  const books = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a78bfa', '#f472b6']
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.28, 0]}>
        <boxGeometry args={[0.9, 0.56, 0.24]} />
        <meshStandardMaterial color="#6b4a2f" />
      </mesh>
      {[0.18, 0.38].map((y, r) =>
        books.slice(r * 3, r * 3 + 3).map((c, i) => (
          <mesh key={`${r}-${i}`} position={[-0.28 + i * 0.28, y, 0.13]}>
            <boxGeometry args={[0.16, 0.14, 0.05]} />
            <meshStandardMaterial color={c} />
          </mesh>
        ))
      )}
    </group>
  )
}

// 书桌 + 开着的电脑：发光屏上三行彩色"代码条"，桌面键盘 + 鼠标
export function Desk({
  position,
  rotY = 0,
  screen = '#38bdf8',
}: {
  position?: [number, number, number]
  rotY?: number
  /** 屏幕主题色（不同楼层可换色） */
  screen?: string
}) {
  // 三行"代码"：长度/颜色/高度错落，远看就是打开的 IDE
  const LINES: Array<[number, string]> = [
    [0.05, '#22d3ee'],
    [-0.01, '#a78bfa'],
    [0.07, '#4ade80'],
  ]
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* 桌面 + 桌腿 */}
      <mesh castShadow position={[0, 0.22, 0]}>
        <boxGeometry args={[0.8, 0.06, 0.45]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[0.1, 0.2, 0.4]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
      {/* 显示器边框 + 发光屏 */}
      <mesh position={[0, 0.4, -0.06]}>
        <boxGeometry args={[0.46, 0.3, 0.03]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0, 0.4, -0.043]}>
        <planeGeometry args={[0.4, 0.24]} />
        <meshStandardMaterial color="#0b1220" emissive={screen} emissiveIntensity={0.35} />
      </mesh>
      {/* 屏上代码行 */}
      {LINES.map(([w, c], i) => (
        <mesh key={i} position={[-0.03, 0.44 - i * 0.055, -0.04]}>
          <planeGeometry args={[w, 0.025]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.3} />
        </mesh>
      ))}
      {/* 键盘 + 鼠标 */}
      <mesh position={[-0.05, 0.26, 0.09]}>
        <boxGeometry args={[0.3, 0.015, 0.1]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[0.22, 0.26, 0.09]}>
        <sphereGeometry args={[0.022, 8, 8]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
    </group>
  )
}

// 椅子：座面 + 靠背 + 四腿（原来桌子没椅子，小人悬空——补上）
export function Chair({ position, rotY = 0, color = '#475569' }: { position?: [number, number, number]; rotY?: number; color?: string }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh castShadow position={[0, 0.2, 0]}>
        <boxGeometry args={[0.3, 0.04, 0.3]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh castShadow position={[0, 0.36, -0.13]}>
        <boxGeometry args={[0.3, 0.3, 0.04]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {[
        [-0.12, -0.12],
        [0.12, -0.12],
        [-0.12, 0.12],
        [0.12, 0.12],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.09, z]}>
          <cylinderGeometry args={[0.015, 0.015, 0.18, 6]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      ))}
    </group>
  )
}

// 讲台 + 黑板（博学楼正面）：板上 emissive 柱状图呼应"学习统计可视化"评分点
export function PodiumBoard({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  const BARS: Array<[number, string]> = [
    [0.12, '#38bdf8'],
    [0.2, '#a78bfa'],
    [0.16, '#4ade80'],
    [0.26, '#fbbf24'],
    [0.1, '#f472b6'],
  ]
  return (
    <group position={position}>
      {/* 讲台 */}
      <mesh castShadow position={[0, 0.3, 0.85]}>
        <boxGeometry args={[0.6, 0.6, 0.5]} />
        <meshStandardMaterial color="#7c6a55" />
      </mesh>
      {/* 黑板（深底发光字面板） */}
      <mesh position={[0, 0.62, 0]}>
        <boxGeometry args={[2.2, 0.8, 0.05]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* 板上柱状图：底边 y=0.28，柱高 h，中心 = 0.28 + h/2 */}
      {BARS.map(([h, c], i) => (
        <mesh key={c} position={[-0.8 + i * 0.4, 0.28 + h / 2, 0.032]}>
          <boxGeometry args={[0.14, h, 0.01]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.8} />
        </mesh>
      ))}
    </group>
  )
}

// 会议长桌：桌面 + 双板凳腿 + 两台打开的笔记本（笃行楼）
export function MeetingTable({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.32, 0]}>
        <boxGeometry args={[1.9, 0.06, 0.9]} />
        <meshStandardMaterial color="#8a6b4f" />
      </mesh>
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[x, 0.15, 0]}>
          <boxGeometry args={[0.08, 0.3, 0.7]} />
          <meshStandardMaterial color="#6b4a2f" />
        </mesh>
      ))}
      {/* 桌上两台笔记本：底座 + 掀开的发光屏 */}
      {[-0.45, 0.45].map((x) => (
        <group key={x} position={[x, 0.35, 0]}>
          <mesh position={[0, 0.01, 0.07]}>
            <boxGeometry args={[0.26, 0.015, 0.18]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 0.07, -0.02]} rotation={[-0.5, 0, 0]}>
            <planeGeometry args={[0.26, 0.17]} />
            <meshStandardMaterial color="#0b1220" emissive="#38bdf8" emissiveIntensity={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

// 绿植：陶盆 + 三团叶（每个房间角落一盆，添生气）
export function Plant({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.09, 0.07, 0.18, 8]} />
        <meshStandardMaterial color="#b5654a" />
      </mesh>
      {[
        [0, 0.28, 0],
        [0.06, 0.36, 0.03],
        [-0.05, 0.34, -0.04],
      ].map((p, i) => (
        <mesh key={i} castShadow position={p as [number, number, number]}>
          <sphereGeometry args={[0.09 - i * 0.015, 8, 8]} />
          <meshStandardMaterial color="#2f9e57" />
        </mesh>
      ))}
    </group>
  )
}

// 挂钟：白盘 + 时针分针（背墙装饰，笃行楼/教室通用）
export function WallClock({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.12, 0.12, 0.03, 16]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      {/* 时针 + 分针（静态摆设角度） */}
      <mesh position={[0, 0.025, 0]} rotation={[0, 0, -0.7]}>
        <boxGeometry args={[0.015, 0.07, 0.006]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.022, 0.035, 0]} rotation={[0, 0, 0.4]}>
        <boxGeometry args={[0.012, 0.09, 0.006]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
    </group>
  )
}

// 双层床（辉光苑）+ 爬梯 + 枕头（升级：原版光板床）
export function BunkBed({ position, rotY = 0 }: { position?: [number, number, number]; rotY?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {[0.12, 0.5].map((y) => (
        <group key={y}>
          <mesh castShadow position={[0, y, 0]}>
            <boxGeometry args={[0.55, 0.07, 1.1]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
          {/* 枕头 + 被子色块 */}
          <mesh position={[-0.18, y + 0.08, -0.35]}>
            <boxGeometry args={[0.3, 0.08, 0.25]} />
            <meshStandardMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[0.12, y + 0.075, 0.25]}>
            <boxGeometry args={[0.36, 0.06, 0.5]} />
            <meshStandardMaterial color="#7dd3fc" />
          </mesh>
        </group>
      ))}
      {[-0.24, 0.24].map((x) => (
        <mesh key={x} position={[x, 0.3, 0]}>
          <boxGeometry args={[0.06, 0.6, 0.06]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
      ))}
      {/* 爬梯：双竖轨 + 两级横蹬（床尾） */}
      {[0.3, 0.52].map((y) => (
        <mesh key={y} position={[0.34, y, 0]}>
          <boxGeometry args={[0.04, 0.04, 0.2]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>
      ))}
      {[0.31, 0.53].map((y) => (
        <mesh key={`r${y}`} position={[0.34, y, -0.1]}>
          <boxGeometry args={[0.03, y > 0.4 ? 0.44 : 0.4, 0.03]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
      ))}
    </group>
  )
}

// 衣柜（辉光苑）
export function Wardrobe({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.3, 0]}>
        <boxGeometry args={[0.8, 0.6, 0.3]} />
        <meshStandardMaterial color="#7c6a55" />
      </mesh>
      <mesh position={[0, 0.3, 0.16]}>
        <boxGeometry args={[0.02, 0.5, 0.02]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
    </group>
  )
}

// 坐着的小人（胶囊身体 + 球头）——配合椅子摆位
export function Figure({ position, color = '#f472b6' }: { position?: [number, number, number]; color?: string }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.16, 0]}>
        <capsuleGeometry args={[0.09, 0.2, 4, 8]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh castShadow position={[0, 0.36, 0]}>
        <sphereGeometry args={[0.08, 10, 10]} />
        <meshStandardMaterial color="#fcd9b8" />
      </mesh>
    </group>
  )
}
