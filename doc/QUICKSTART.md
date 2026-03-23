# Design Plan Quickstart

给未来自己或另一台 OpenClaw 机器的最短上手版。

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

### 抓取 / 分析层

```bash
cd ~/.openclaw/workspace/skills/design-plan
npm install
```

### 展示层

```bash
cd ~/.openclaw/workspace/skills/design-plan/moodboard_2026
npm install
```

---

## 2. 最小验证：先看前端能不能 build

```bash
cd ~/.openclaw/workspace/skills/design-plan/moodboard_2026
npm run check
npm run build
```

如果这一步通过，说明：
- 展示层源码正常
- TypeScript 正常
- 前端构建正常

---

## 3. 完整验证：生成一个新 run

在跑之前，先确认：
- `~/.openclaw/openclaw.json` 中有 RightCodes 配置
- 本机可执行 `agent-browser`

然后运行：

```bash
cd ~/.openclaw/workspace/skills/design-plan
node scripts/build-moodboard.mjs "618 海报"
```

成功后你会看到：
- `skills/design-plan/history/<runId>/`
- `skills/design-plan/moodboard_2026/client/public/history/<runId>/`

---

## 4. 启动 Web 查看

### 开发模式

```bash
cd ~/.openclaw/workspace/skills/design-plan/moodboard_2026
npm run dev
```

### 生产构建

```bash
cd ~/.openclaw/workspace/skills/design-plan/moodboard_2026
npm run publish
```

---

## 5. 最常用命令

### 单次完整流程

```bash
node scripts/build-moodboard.mjs "618 海报"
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
cd moodboard_2026
npm run check
```

### 生成 brief 失败
先检查：
- `~/.openclaw/openclaw.json`
- `models.providers.rightcodes.baseUrl`
- `models.providers.rightcodes.apiKey`

### 抓取失败
先检查：
- `agent-browser --help`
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
