# AI Pulse · 海内外 AI 动态与重置雷达

- **在线访问（GitHub Pages）**：<https://houzy2429.github.io/ai-pulse/>
- **代码仓库**：<https://github.com/houzy2429/ai-pulse>

参考 **Apple 官网 / Apple Newsroom** 视觉语言构建的海内外 AI 情报聚合站，聚焦 **Google / OpenAI / Anthropic (Claude) / DeepSeek / Qwen / MiniMax / 腾讯混元** 等厂商的新模型发布、额度重置福利与峰谷定价动态。

## 特性亮点
- **零依赖运行**：仅需本机已安装的 Node.js（当前环境 `v26.13.1`），无需 `npm install`。
- **Apple 极简设计语言**：44px 毛玻璃全局导航、声明丝带、Hero 循环发布短片舞台、深色黑曜石「重置与福利雷达」、2×2 产品风 Bento 聚光区（7 张影棚级无文字配图）、「影像馆」官方视频与 B 站实测合集、Newsroom 资讯流、模型横向对比矩阵，以及完整的 **浅色 / 深色模式**。
- **实时倒计时与北京时段判断**：
  - 自动倒计时跟踪 **Anthropic 2× 节日倍增**、**GitHub Copilot 年底 7 折**。
  - 实时依据北京时间判断 **DeepSeek 峰谷半价窗口**。
- **联网实时刷新 + 官方视频同步 + 离线兜底**：
  - 后端并行抓取 OpenAI News、Google AI Blog、GitHub Changelog、Hugging Face、Hacker News AI 与 量子位 QbitAI 快讯，以及 OpenAI / Google Developers / Google DeepMind / Anthropic 4 个官方 YouTube 视频频道。
  - 原生支持 HTTP `Range` (`206 Partial Content`) 本地 MP4 分段流媒体播放。
  - 即使无网络或直接双击打开 `public/index.html`，也会平滑回退到内置的 `fallback-data.js` 精选数据。

## 启动方式

### 方式一：一键脚本（Windows）
双击运行 [start.bat](start.bat)

### 方式二：命令行启动
```powershell
cd C:\Users\hello\.gemini\antigravity\scratch\ai-pulse-apple
node server.mjs
```
浏览器打开：<http://127.0.0.1:3456>

### 方式三：GitHub Pages 自主成长引擎（每 3 小时增量归档）
项目内置 `.github/workflows/deploy-pages.yml` 工作流：
- 每 **3 小时**（UTC `0 */3 * * *`）、代码推送到 `main`（已配置 `paths-ignore` 避免自动提交循环）或手动点击 Actions `Run workflow` 时，自动并行采集 **21 个海内外权威图文与官方 YouTube 视频信源**。
- 自动去重并增量写入持久化存档 `data/archive.json`（保留最多 1,500 条图文与 300 个官方视频，记录 `firstSeenAt` 入库时间、近 14 天收录趋势及自动捕获的额度/重置/降价信号 `autoPromos`），并由 `github-actions[bot]` 回写 `main` 分支后重新发布 GitHub Pages。
- 前端支持 **自定义关注关键词（Watchlist，本地持久化）**、**时间窗口筛选（24h / 7d / 30d）**、**分页加载更多**、**14 天成长趋势图** 与 **自动雷达信号区**。

## 目录结构
- `server.mjs` — 零依赖 Node.js ESM 服务（静态资源托管 + HTTP `Range` 视频流 + `/api/health` + `/api/data` + `/api/refresh`）
- `scripts/build_static_snapshot.mjs` — 生成 GitHub Pages 静态快讯快照与离线兜底数据
- `scripts/build_keynote_reel.py` — 合成 720p H.264 4 篇章发布回顾短片
- `.github/workflows/deploy-pages.yml` — GitHub Pages 自动部署与 6 小时定时刷新工作流
- `data/curated.json` — 精选核验的 2026 年 12 月海内外 AI 模型与重置活动数据
- `data/live_cache.json` — 本地联网同步生成的实时信源缓存
- `public/index.html` — 主页面结构
- `public/styles.css` — Apple 官网级视觉样式（含浅色/深色主题）
- `public/app.js` — 交互逻辑、实时倒计时、影像馆、筛选检索与双模式刷新
- `public/data/latest.json` — 供 GitHub Pages 读取的完整最新快讯快照
- `public/fallback-data.js` — 与最新快照同步的离线兜底数据
- `public/media/images/` — 7 张 Apple 影棚风格 16:9 无文字配图
- `public/media/videos/ai-pulse-keynote-reel.mp4` — 本地 720p H.264 循环短片
- `start.bat` — Windows 一键启动脚本
