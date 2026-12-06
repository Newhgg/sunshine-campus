'use client'

// 主场景后期处理：Bloom 辉光 + Vignette 暗角（从 /pro 版下沉到首页 hero）
// 效果：白日模式只保留中央 AI 八面体/太阳的轻微光晕（高阈值低强度），避免白天画面发灰
// 答辩口径：postprocessing 库标准 Bloom（亮度阈值提取→高斯模糊→叠加），非自定义 shader
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'

export default function SceneFX() {
  return (
    <EffectComposer>
      <Bloom mipmapBlur luminanceThreshold={0.75} intensity={0.35} radius={0.5} />
      <Vignette offset={0.3} darkness={0.35} />
    </EffectComposer>
  )
}
