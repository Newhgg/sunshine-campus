# 阳光学苑 · YANGO Campus

> 刚健笃实，辉光日新。
> 一个把「3D 校园漫游 + 本地大模型 AI 助手 + 班级事务」缝在一起的校园智能体练手项目。

[![CI](https://github.com/Newhgg/sunshine-campus/actions/workflows/ci.yml/badge.svg)](https://github.com/Newhgg/sunshine-campus/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-14-000)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)
![License](https://img.shields.io/badge/license-MIT-green)

**完全本地运行**：对话走本机 Ollama（`qwen3.5:9b` + `bge-m3` 向量检索），不需要任何云端订阅；
Ollama 不可达时自动降级为离线规则引擎，不会白屏、不会硬报错。

![首页 3D 校园](docs/screenshots/01_首页3D校园.png)

---

## 它是什么

校园被拆成三栋楼，每栋楼是一个功能区，点进去就是一个真实可用的工具集：

| 建筑 | 定位 | 里面有什么 |
| --- | --- | --- |
| 📖 **博学楼** | 学习 | 今日课表（真实教学周）、学习 Agent（结构化回答 + 来源）、知识库速查、课程资料导航、GPA 计算、四级打卡、番茄钟、每日一题 |
| 🏛️ **笃行楼** | 班委事务 | 通知闭环（发布 → 已读 → 未读催办）、收集表单引擎、AI 任务优先级排序、公文写作、班费台账、值班表、班级投票、签到系统嵌入 |
| 🌅 **辉光苑** | 生活 | 生活指南、宿舍在线状态、用电安全监测、归寝打卡、报修单 AI 分级、公告板 |
| 🏛 **校史馆** | 校史 | 校训释义、时间线、校徽校歌、一校两区 |

另外还有两个独立的 3D 场景：

- **首页**：可拖拽旋转、点楼进入的校园沙盘（React Three Fiber）
- **进阶版**（`/pro`）：Bloom 辉光、昼夜切换、镜头导演、行人、湖面倒影

还有一个**单文件离线版**：`阳光学苑·漫游校园.html`——内嵌 three.js（base64），双击即开，
第一人称 WASD 漫游、点地标自动寻路，**完全断网可用**。

## AI 是怎么接的

```
浏览器 → Next.js Route Handler → lib/llm.ts ─┬→ Ollama /api/chat（主轨，流式 NDJSON）
                                            └→ 商汤 SenseNova（兜底，可选，OpenAI 兼容）
```

- **Agent 调度**：Function Calling 调本地工具（课表 / 知识库 / 任务排序 / 公文模板），
  回答带「结论 + 依据 + 下一步」三段式结构，并标注资料来源。
- **知识库 RAG**：`lib/data/kb/` 下的 Markdown 切片 → `bge-m3` 向量 → 余弦召回 → 拼进上下文。
  向量缓存 `.vector-cache.json` 不入仓，首次提问会自动重建。
- **不编造**：检索不到就明确说「知识库里没有」，不硬答。

## 快速开始

前置：Node.js 18+、[Ollama](https://ollama.com/)。

```bash
# 1. 拉模型（约 7GB，只需一次）
ollama pull qwen3.5:9b
ollama pull bge-m3

# 2. 装依赖
npm ci

# 3. 配置
cp .env.example .env.local
#   默认指向 127.0.0.1:11434，本机跑 Ollama 的话不用改

# 4. 起服务
npm run dev
# → http://127.0.0.1:3000
```

只想看 3D 漫游？直接双击 `阳光学苑·漫游校园.html`，零依赖、零联网。

## 环境变量

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `OLLAMA_BASE_URL` | Ollama 地址 | `http://127.0.0.1:11434` |
| `OLLAMA_CHAT_MODEL` | 对话模型 | `qwen3.8:27b-q4_K_M` |
| `OLLAMA_EMBED_MODEL` | 嵌入模型 | `bge-m3` |
| `SENSENOVA_API_KEY` | 可选，云端兜底密钥 | 空（关闭兜底） |
| `NEXT_PUBLIC_CHECKIN_URL` | 签到系统地址（iframe 嵌入） | `http://127.0.0.1:9010/` |
| `NEXT_BASE_PATH` | 子路径部署；`ROOT` 表示根路径 | `/ai` |

`.env` / `.env.local` 已在 `.gitignore` 中，密钥不会入库。

## 部署

**根路径（Vercel / 独立域名）**：设 `NEXT_BASE_PATH=ROOT`。

**子路径（Nginx / Caddy 反代 `https://example.com/campus/`）**：设 `NEXT_BASE_PATH=/campus`，
反代**不要**剥掉前缀，Next 自己认 `basePath`：

```nginx
location /campus/ {
    proxy_pass http://127.0.0.1:3210;   # 保留 /campus 前缀
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_buffering off;                # 流式回答必须关缓冲
}
```

生产模式建议 `npm run build && npm start`，并给进程配一个开机自启（launchd / systemd / pm2）。
本仓库参考部署：Next 生产构建 → Caddy 子路径反代（**保留前缀不剥**），配合 launchd 开机自启。

## 目录结构

```
app/                  # App Router 页面 + Route Handler（api/*）
components/campus/    # three.js 场景（首页沙盘 + /pro 进阶版）
components/modules/   # 三栋楼里的功能模块
lib/agent/            # Agent 调度：规划器、工具、上下文、回答规范
lib/llm.ts            # 双轨 LLM（Ollama 主轨 + 云端兜底）
lib/data/             # 课表、通知、知识库、演示数据（全部脱敏）
docs/                 # 截图 + 迭代记录
```

## 数据、隐私与免责

- 仓库内所有班级数据（名单、通知、表单提交）均为**演示数据**，姓名一律「同学 A/B/C」「班长」占位，
  不含真实姓名、学号、手机号、身份证。
- 画像 / 账号只存在浏览器 `localStorage`，不上传服务器。
- 校训、校史、校徽、校区信息取自阳光学院官网公开页面（2026-12 核对）：
  [学校简介](https://www.ygu.edu.cn/xxgk/xxjj.htm) ·
  [理念与标识](https://www.ygu.edu.cn/xxgk/xxlnybs.htm) ·
  [滨海校区](https://www.ygu.edu.cn/bhxq.htm)
- 本项目是**个人练习项目**，非阳光学院官方应用。

## 迭代记录

从「三栋楼」到「阳光学苑」的每一轮改版、踩过的坑、实测数据，
都记在 [docs/ITERATIONS.md](docs/ITERATIONS.md)。

## License

[MIT](LICENSE) © 2026 Newhgg
