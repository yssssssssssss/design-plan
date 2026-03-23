# Design Plan Quickstart

给未来自己或另一台 OpenClaw 机器的最短上手版。

> 2026-03-23 独立运行改造说明  
> 现在优先使用**项目根目录**作为控制面入口，不再要求先理解 skill 内部脚本分布。  
> 推荐命令：
>
> ```bash
> pnpm run bootstrap
> pnpm run check
> pnpm run start
> pnpm run run-pipeline -- "618 海报"
> ```

---

## 目标

你想要的是两种结果之一：

### A. 先确认展示层能跑
适合快速验证迁移是否成功。

### B. 跑出一个新的 design-plan run
适合验证完整链路是否可用。

---

## 0. 放到哪里

把整个目录放到：

```bash
~/.openclaw/workspace/skills/design-plan
```

---

## 1. 安装依赖

### 推荐：根目录统一入口

```bash
cd /path/to/design-plan
pnpm run bootstrap
```

这会负责：

- 根目录依赖
- `moodboard_2026/` Web 依赖
- 统一到 `pnpm`
- 安装 Playwright 所需浏览器（如尚未安装）

---

## 2. 最小验证：先看前端能不能 build

```bash
cd /path/to/design-plan
pnpm run check
```

如果这一步通过，说明：
- 展示层源码正常
- TypeScript 正常
- 前端构建正常

---

## 3. 完整验证：生成一个新 run

在跑之前，先确认：
- 已在项目根目录 `env.local` 或 `.env.local` 配好模型与图片生成配置
- 本机可执行 `agent-browser`，或使用独立 Playwright / CDP / skills browser 能力

然后运行：

```bash
cd /path/to/design-plan
pnpm run run-pipeline -- "618 海报"
```

成功后你会看到：
- `skills/design-plan/history/<runId>/`
- `skills/design-plan/moodboard_2026/client/public/history/<runId>/`

如果你只是迁移了旧的 `history/` 数据，需要重建前端可读镜像，再执行：

```bash
node scripts/migrate-history.mjs
```

### 推荐：先手动登录，再用 CDP 跑抓取

如果你需要尽量减少 login wall，推荐先启动一个专用 Chrome：

```bash
pnpm run start-cdp-chrome
```

它会启动带 `--remote-debugging-port=9222` 的 Chrome/Chromium，并使用独立 profile。

然后：

1. 在这个 Chrome 窗口里手动登录目标站点
2. 保持窗口不要关闭
3. 回到项目目录执行：

```bash
pnpm run run-pipeline -- "618 海报" --driver cdp --cdp http://127.0.0.1:9222
```

---

## 4. 启动 Web 查看

### 开发模式

```bash
cd /path/to/design-plan
pnpm run start -- --dev
```

### 生产构建

```bash
cd /path/to/design-plan
pnpm run start
```

---

## 5. 最常用命令

### 单次完整流程

```bash
pnpm run run-pipeline -- "618 海报"
```

### 自动补跑直到截图尽量完整

```bash
node scripts/auto-campaign.mjs "618 海报"
```

### 批量跑多个 campaign

```bash
node scripts/auto-campaign-batch.mjs "3.8节 海报" "出游季 海报" "放价季 海报"
```

### 分析断点续跑

```bash
node scripts/resume-analysis.mjs <runId>
```

### 单维重跑

```bash
node scripts/run-single-dimension.mjs <runId> typography-strategy --force --with-brief
```

---

## 6. 出问题时先看什么

### 前端 build 失败
先跑：

```bash
pnpm run check
```

### 生成 brief 失败
先检查：
- `env.local` / `.env.local`
- `DESIGN_PLAN_MODEL_BASE_URL`
- `DESIGN_PLAN_MODEL_API_KEY`
- `DESIGN_PLAN_MODEL_ID`

### 抓取失败
先检查：
- `agent-browser --help`
- `node scripts/run.mjs "<query>" --driver playwright --headed`
- 浏览器 / 自动化环境是否可用
- 是否遇到 login wall / captcha

---

## 7. 哪些文件别指望自动带过去
这些默认是运行时产物，不是源码本体：

- `history/`
- `moodboard_2026/client/public/history/`
- `moodboard_2026/dist/`
- `node_modules/`

如果你想让新机器上“打开就有旧案例”，需要手动带部分 history 数据。

---

## 8. 读哪份完整文档

更完整说明见：

```txt
skills/design-plan/README.md
```
