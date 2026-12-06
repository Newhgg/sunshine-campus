/** @type {import('next').NextConfig} */

// GitHub Pages 静态导出开关：NEXT_EXPORT=1 时启用（本地/Vercel 正常模式不受影响）
// 用法见 scripts/deploy-pages.sh
// 路径策略：
//   - 默认（dev/prod 本地）：basePath=/ai —— 经 Caddy Funnel 公网子路径 https://域名/ai/ 访问（2026-10-11 加）
//   - NEXT_BASE_PATH=ROOT：basePath="" —— Vercel 项目根路径部署（2026-10-14 W6）
//     只影响构建期；Vercel 上设置该变量即可，本地不设则行为完全不变
//   - 静态导出：basePath=/ai-campus —— GitHub Pages 对应 https://newhgg.github.io/ai-campus/
const isExport = process.env.NEXT_EXPORT === "1";
const isRoot = process.env.NEXT_BASE_PATH === "ROOT";
const basePath = isExport ? "/ai-campus" : isRoot ? "" : "/ai";

const nextConfig = {
  ...(isExport ? { output: "export", assetPrefix: "/ai-campus" } : {}),
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  images: { unoptimized: isExport },
};

export default nextConfig;
