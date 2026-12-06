/** @type {import('next').NextConfig} */

// 路径策略（构建期决定，运行期不受影响）：
//   - 默认：basePath=/ai      —— 经 Caddy Funnel 公网子路径 https://域名/ai/ 访问（2026-10-11 加）
//   - NEXT_BASE_PATH=ROOT：basePath="" —— Vercel / 独立域名根路径部署
//   - NEXT_BASE_PATH=/xxx：basePath=/xxx —— 自定义子路径（如 /campus，反代保留前缀不剥）
//   - NEXT_EXPORT=1：静态导出 basePath=/sunshine-campus —— GitHub Pages 对应 https://newhgg.github.io/sunshine-campus/
// 用法见 scripts/deploy-pages.sh
const isExport = process.env.NEXT_EXPORT === "1";
const rawBase = process.env.NEXT_BASE_PATH || "";
const basePath = isExport ? "/sunshine-campus" : rawBase === "ROOT" ? "" : rawBase || "/ai";

const nextConfig = {
  ...(isExport ? { output: "export", assetPrefix: "/sunshine-campus" } : {}),
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  images: { unoptimized: isExport },
};

export default nextConfig;
