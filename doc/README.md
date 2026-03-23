# Design Plan

一个可迁移的 OpenClaw skill，用于把“节日 / 活动设计方向”做成一条完整链路：

1. 抓取多个站点的搜索页视觉证据
2. 跑多维分析管线，生成结构化 `brief.json`
3. 发布到 `moodboard_2026` Web 界面中查看

这份 README 按**安全模式**编写：只补说明，不改现有功能逻辑。

> 2026-03-23 起，项目新增“独立运行控制面”。  
> 推荐从项目根目录运行，而不是直接手敲分散脚本：
>
> ```bash
> pnpm run bootstrap
> pnpm run check
> pnpm run start
> pnpm run run-pipeline -- "618 海报"
> ```

> 项目内配置优先读取：
>
> - `.env.local`
> - `env.local`
>
> 仍兼容读取旧的 `~/.openclaw/openclaw.json`，但它不再是唯一前提。

---

## 现在包含什么

本 skill 目前主要由 3 层组成：

### 1) 抓取层
位于：`scripts/`

核心脚本：
- `scripts/run.mjs`：基础抓取器
- `scripts/build-moodboard.mjs`：抓取 + 分析 + 发布到 web public
- `scripts/auto-campaign.mjs`：自动重试直到截图尽量完整
- `scripts/auto-campaign-batch.mjs`：批量跑多个 query
- `scripts/scrape-cdp.mjs` / `scripts/playwright-cdp-scrape.mjs`：CDP 方案

### 2) 分析层
位于：`analysis/`

当前分析已拆成 5 个维度：
- `festival-traits`
- `audience`
- `commerce-strategy`
- `color-strategy`
- `typography-strategy`

之后通过 synthesizer 合并为最终 `brief.json`。

补充说明见：`analysis/README.md`

### 3) 展示层
位于：`moodboard_2026/`

这是一个 Vite + React + Node server 的展示应用，用来浏览：
- `history/<runId>/` 生成的 JSON 与截图
- `campaign_index.json`
- `strategy-visuals.json`

---

## 目录结构

```txt
skills/design-plan/
  analysis/
  scripts/
  reports/
  history/                         # 运行时生成（默认不纳入版本库）
  moodboard_2026/
    client/public/history/         # 发布镜像数据（默认不纳入版本库）
    client/public/design-plan/
    client/src/
    server/
```

---

## 迁移到另一台 OpenClaw 机器时，哪些内容必须带走

### 必带：源码与配置
- `skills/design-plan/SKILL.md`
- `skills/design-plan/README.md`
- `skills/design-plan/package.json`
- `skills/design-plan/pnpm-lock.yaml`
- `skills/design-plan/scripts/`
- `skills/design-plan/analysis/`
- `skills/design-plan/moodboard_2026/`
- `skills/design-plan/Color Systems Reference - Universal Format.md`
- `skills/design-plan/Typography Reference - Universal Format.md`
- `skills/design-plan/design-moodboard-builder-universal.md`

### 可选：示例 / 默认展示数据
如果你希望新机器上**一启动就能看到默认页面内容**，建议同时带走：
- `skills/design-plan/moodboard_2026/client/public/design-plan/campaign_index.json`
- `skills/design-plan/moodboard_2026/client/public/design-plan/strategy-visuals.json`
- `skills/design-plan/moodboard_2026/client/public/design-plan/strategy-visuals/`
- 以及你想保留的部分 `history/<runId>` 与对应 `client/public/history/<runId>`

### 默认不建议直接带走
这些通常是本地运行痕迹或运行时产物：
- `skills/design-plan/history/`
- `skills/design-plan/moodboard_2026/client/public/history/`
- `skills/design-plan/moodboard_2026/dist/`
- `node_modules/`
- `out/*.csv`

---

## 环境要求

### 基础环境
建议至少具备：
- Node.js 20.18.1+
- pnpm
- 可选：OpenClaw / skills 运行环境（仅在你要复用旧配置或桥接 skills 能力时需要）

### 抓取相关
如果要使用抓取能力，还需要以下能力之一：

- `agent-browser`
- 独立 Playwright（推荐独立运行时默认）
- CDP 模式连接本地可调试浏览器
- skills / browser bridge

`skills/design-plan/package.json` 当前包含：
- `playwright`

### 分析相关
分析链路优先读取项目内配置：

- `.env.local`
- `env.local`

关键字段：

- `DESIGN_PLAN_MODEL_BASE_URL`
- `DESIGN_PLAN_MODEL_API_KEY`
- `DESIGN_PLAN_MODEL_ID`

兼容旧路径：

- `~/.openclaw/openclaw.json`

如果缺少这些配置，分析阶段会失败。

---

## 安装步骤（新机器）

下面是保守、安全的迁移步骤。

### 1. 拷贝 skill 目录
将整个 `skills/design-plan` 复制到目标机器的 OpenClaw workspace 中。

例如目标路径：

```bash
~/.openclaw/workspace/skills/design-plan
```

### 2. 安装依赖

推荐直接在项目根目录执行：

```bash
cd skills/design-plan
pnpm run bootstrap
```

如果你仍要手动装，才分成下面两步：

#### 抓取层 / 根目录依赖

```bash
cd skills/design-plan
pnpm install
```

#### 展示层依赖
在 `skills/design-plan/moodboard_2026/` 下：

```bash
cd skills/design-plan/moodboard_2026
pnpm install
```

### 4. 检查模型配置
优先推荐在项目根目录执行：

```bash
cp .env.example .env.local
```

并填写模型与图片生成所需字段。

如果你希望复用旧配置，也仍兼容：

```bash
~/.openclaw/openclaw.json
```

其中可包含历史 `rightcodes` provider 的 `baseUrl` 与 `apiKey`。

### 5. 如需抓取，检查 browser 依赖
确保目标机器上可执行：

```bash
agent-browser --help
```

如果你走 CDP 模式，则需要本机已有启用远程调试端口的浏览器。

项目已提供一键脚本：

```bash
pnpm run start-cdp-chrome
```

它会启动一个带独立 profile 的 Chrome/Chromium，方便你先手动登录再执行 `--driver cdp`。

---

## 常用运行方式

### A. 只跑基础抓取

```bash
cd skills/design-plan
node scripts/run.mjs "618 海报" --n 3
```

可选参数：
- `--sites a,b,c`
- `--out out/results.csv`
- `--skipped out/skipped.csv`
- `--screenshots out/screenshots`
- `--interactive`
- `--no-pkill`

---

### B. 跑完整单次链路（推荐）

这会执行：
- 抓取
- 分析
- 生成 `brief.json`
- 发布到 `moodboard_2026/client/public/history/<runId>`
- 更新 `latest.json`

```bash
cd skills/design-plan
node scripts/build-moodboard.mjs "618 海报"
```

常用参数：

```bash
node scripts/build-moodboard.mjs "618 海报" --n 3 --sites huaban,google_images,pinterest,zcool
node scripts/build-moodboard.mjs "618 海报" --interactive
node scripts/build-moodboard.mjs "618 海报" --driver cdp --cdp http://127.0.0.1:9222
```

---

### C. 自动补跑直到截图尽量完整

```bash
cd skills/design-plan
node scripts/auto-campaign.mjs "618 海报"
```

它会：
1. 跑 build-moodboard
2. 检查 4 个站点是否都有 `search-1/2/3`
3. 自动只补跑缺失站点
4. 更新 `campaign_index.json`

---

### D. 批量跑多个 campaign

```bash
cd skills/design-plan
node scripts/auto-campaign-batch.mjs "3.8节 海报" "出游季 海报" "放价季 海报"
```

---

## 分析管线相关命令

### 断点续跑

```bash
node skills/design-plan/scripts/resume-analysis.mjs <runId>
```

### 单维重跑

```bash
node skills/design-plan/scripts/run-single-dimension.mjs <runId> <dimensionId>
```

例如：

```bash
node skills/design-plan/scripts/run-single-dimension.mjs 2026-03-11_15-30-32_开工季-海报_2e6682 typography-strategy --force --with-brief
```

更多说明见：`analysis/README.md`

---

## 启动 Web 展示

### 开发模式

```bash
cd skills/design-plan
pnpm run start -- --dev
```

### 构建检查

```bash
cd skills/design-plan
pnpm run check
```

### 本机发布脚本

```bash
cd skills/design-plan/moodboard_2026
pnpm run publish
```

当前发布脚本会：
1. build
2. 将 `client/public` 同步到 `dist/public`
3. 杀掉旧的 `node dist/index.js`
4. 在本机启动生产服务

注意：这更像**本机发布脚本**，不是 npm registry 发布流程。

---

## 数据产物说明

### 运行时主目录
每次运行会创建：

```txt
skills/design-plan/history/<runId>/
```

典型内容：
- `meta.json`
- `results.json`
- `skipped.json`
- `brief.json`
- `screenshots/*.png`
- `analysis/*`
- `context.json`

### 发布镜像目录
同时会同步到：

```txt
skills/design-plan/moodboard_2026/client/public/history/<runId>/
```

用于前端直接读取。

---

## 当前可移植性结论

### 可以 reasonably 迁移的部分
- `moodboard_2026` 展示应用
- `scripts/` 抓取与编排逻辑
- `analysis/` 多维分析管线

### 仍然依赖目标机器环境的部分
- `agent-browser` 是否可用
- 浏览器 / CDP 能否正常运行
- 模型配置是否完整（项目内 `.env.local` / `env.local` 优先，旧 `~/.openclaw/openclaw.json` 兼容）
- 系统对 Playwright / 浏览器自动化的支持情况

所以更准确地说：

> 这个 skill 现在已经可以迁移，但“完整功能是否开箱即用”仍取决于目标机器是否具备相同环境。

---

## 推荐迁移验证流程

在新机器上，建议按下面顺序验证：

### 最小验证
1. `cd skills/design-plan`
2. `pnpm run bootstrap`
3. `pnpm run check`

如果这一步通过，说明展示层基本可用。

### 完整验证
1. `cd skills/design-plan`
2. 检查 `.env.local` / `env.local`（或兼容的 `~/.openclaw/openclaw.json`）
4. 运行：

```bash
pnpm run run-pipeline -- "618 海报"
```

如果成功生成新的 `history/<runId>/` 与 `client/public/history/<runId>/`，说明核心链路也可用。

### 旧数据补齐 / 重建 public 镜像

如果只迁移了 `history/` 原始数据，或者希望重新生成 `latest.json` / `runs.json`，执行：

```bash
node scripts/migrate-history.mjs
```

只做核对不落盘：

```bash
node scripts/migrate-history.mjs --dry-run
```

---

## 已知限制

- 某些站点会遇到 login wall / captcha / consent wall
- Pinterest / 部分站点的截图质量与页面结构可能不稳定
- 当前发布脚本偏向本机使用，而不是跨平台服务部署脚本
- 新机器如果没有模型配置，分析链路不会工作
- 新机器如果不带历史数据，页面不会自动拥有你这台机器的旧 run 记录

---

## 迁移原则

本 README 的目的不是重构 design-plan，而是：

- 保留当前功能
- 明确依赖
- 让另一台 OpenClaw 机器可以按步骤复现

如果后续要继续提升可移植性，建议优先做：
1. 补更细的环境自检脚本
2. 把外部依赖检测（RightCodes / agent-browser）做成 preflight check
3. 把示例数据与运行时数据分层得更清楚
