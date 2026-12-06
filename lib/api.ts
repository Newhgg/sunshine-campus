// API 路径前缀 helper
// next.config 设了 basePath=/ai（普通模式）或 /ai-campus（静态导出），所有 API Routes 挂在
// /ai/api/... 下。前端 fetch('/api/...') 不带前缀会打到根 /api → 404「后端不可达」。
// 用法：fetch(apiUrl('/api/learning/agent')) → 实际打到 /ai/api/learning/agent
export function apiUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
  return `${base}${path}`
}
