# Design Plan 项目完整能力总览

## 1. 项目定义

Design Plan 是一个“从用户设计主题出发，自动抓取多站点视觉证据，运行多维设计分析，生成结构化 brief，并以 Web moodboard 形式展示”的完整系统。

核心链路：

1. 输入 query
2. 抓取多站点搜索页视觉证据
3. 构建统一分析上下文
4. 跑多维分析管线
5. 合成 `brief.json`
6. 生成扩展视觉策略数据（如 `strategy-visuals.json`、`typography-art.json`、tokens）
7. 发布到 Web public 目录
8. 通过 `moodboard_2026` Web 页面可视化展示

---

## 2. 项目目标

系统目标不是简单生成一份文案，而是生成一套可浏览、可解释、可延展到设计系统与动效预览的设计策略结果。

输入示例：

- `中秋节 海报 设计灵感`
- `情人节 海报`
- `年货节 年度大促 视觉风格 配色 海报 banner`
- `618 海报`

输出包括两类：

### A. 结构化产物
保存在 `history/<runId>/`：

- `meta.json`
- `results.json/csv`
- `skipped.json/csv`
- `brief.json`
- `analysis-preflight.json`
- `strategy-visuals.json`
- `typography-art.json`
- `analysis/*.json`
- `tokens/*.json`
- `screenshots/*.png`

### B. Web 报告
发布到 `moodboard_2026/client/public/history/<runId>/`，并在浏览器中展示：

- Hero / 标题
- Philosophy / 设计哲学
- Keywords / 关键词
- Strategy / 核心策略
- Motion / 动效
- Color Palette / 配色系统
- Typography / 字体系统
- Typography Art / 艺术字参考
- Strategy Visuals / 视觉策略板
- Evidence / 搜索截图与站点证据

---

## 3. 总体架构

项目分为三层：

### 3.1 证据采集层
位于：`skills/design-plan/scripts/`

负责：
- 搜索多个站点
- 抓结果
- 截图
- 记录失败站点

核心脚本：
- `run.mjs`
- `build-moodboard.mjs`
- `auto-campaign.mjs`
- `auto-campaign-batch.mjs`
- `scrape-cdp.mjs`
- `playwright-cdp-scrape.mjs`

产物：
- `results.json/csv`
- `skipped.json/csv`
- `screenshots/*.png`

### 3.2 分析生成层
位于：`skills/design-plan/analysis/` 与 `skills/design-plan/scripts/`

负责：
- 构建上下文
- 跑多维分析
- 合成最终 brief

核心脚本：
- `build-context.mjs`
- `run-analysis-pipeline.mjs`
- `run-analysis-dimension.mjs`
- `run-single-dimension.mjs`
- `resume-analysis.mjs`
- `synthesize-brief.mjs`

当前五个分析维度：
- `festival-traits`
- `audience`
- `commerce-strategy`
- `color-strategy`
- `typography-strategy`

### 3.3 Web 展示层
位于：`skills/design-plan/moodboard_2026/`

技术栈：
- Vite
- React
- TypeScript
- Express
- Node HTTP server

核心文件：
- `client/src/pages/Home.tsx`
- `client/src/index.css`
- `server/index.ts`

作用：
- 运行时从 `public/history/<runId>/` 读取 JSON
- 渲染设计报告页面
- 提供 `/api/typography-art` 接口

---

## 4. 整体流程

### Step 1. 输入 query
例如：

```bash
node scripts/build-moodboard.mjs "中秋节 海报 设计灵感"
```

### Step 2. 生成 runId
格式：

```text
YYYY-MM-DD_HH-mm-ss_<slugified-query>_<sha1-6>
```

例如：

```text
2026-03-19_18-50-14_中秋节-海报-设计灵感_59cbd9
```

### Step 3. 抓取证据
输出：
- `results.json`
- `skipped.json`
- `screenshots/*.png`

### Step 4. 构建 context
脚本：`build-context.mjs`

输出：
- `context.json`

### Step 5. preflight 检查分析模型
如果模型不可用：
- 生成 fallback brief
- 保留截图与基础上下文

### Step 6. 跑 5 个分析维度
输出：
- `analysis/<dimension>.json`
- `analysis/index.json`
- `analysis/status.json`

### Step 7. 合成 `brief.json`
脚本：`synthesize-brief.mjs`

### Step 8. 生成扩展产物
- `strategy-visuals.json`
- `typography-art.json`
- `tokens/theme.tokens.json`
- `tokens/figma.tokens.json`

### Step 9. 发布到 public/history
复制到：
- `moodboard_2026/client/public/history/<runId>/`

### Step 10. Web 展示
访问：
- `http://localhost:3000/?run=<runId>`

---

## 5. 分析层设计

分析层不是一个大 prompt 一次输出全部内容，而是分维度处理，然后由 synthesizer 合成。

优势：
- 更稳定
- 更容易局部重跑
- 更容易调整单个维度 prompt
- 更容易加知识库
- 输出结构更容易约束

### 5.1 festival-traits
作用：提取节日/活动的文化语义、情绪核、视觉气质。

### 5.2 audience
作用：识别目标受众、使用场景、决策逻辑。

### 5.3 commerce-strategy
作用：把节庆视觉需求和电商转化逻辑结合。

### 5.4 color-strategy
作用：输出完整色彩系统，而不是只给主色。

### 5.5 typography-strategy
作用：输出字体系统、标题/正文组合、阅读层级建议。

---

## 6. 关键扩展能力

### 6.1 strategy visuals
`strategy-visuals.json` 是把文本策略转换成更可视化的结构层。

它包含：
- `referenceLayout`
- `shapeLanguage`
- `materialLight`
- `motion.generated[]`

当前 motion 类型包括：
- `lantern-swing`
- `badge-pop`
- `gift-open`
- `moon-halo`
- `orb-float`
- `cta-emphasis`

### 6.2 typography art
通过图片生成模型生成“艺术字参考图”，不是整张海报。

当前走两路：
- Gemini
- Doubao/Jimeng

### 6.3 theme tokens
从 palette 导出 token，供设计系统/Figma 使用。

---

## 7. Motion Web 呈现

### 7.1 数据来源
- `brief.strategy.motion`：动效文本建议
- `strategyVisuals.motion.generated[]`：结构化 scene 数据

### 7.2 当前前端优先级
1. 优先使用 run 级 `strategy-visuals.json`
2. 缺失时 fallback 到 `/design-plan/strategy-visuals.json`
3. 再退化为 motion 文本展示

### 7.3 当前主题化预览
前端会自动推断 theme：
- `midautumn`
- `valentine`
- `yeargoods`
- `generic`

并渲染对应 scene：

#### Mid-Autumn
- 月晕呼吸
- 云层缓动
- 桂花粒子
- 月光圆形浮动
- 中秋 CTA

#### Valentine
- 心跳 glow
- 花瓣漂浮
- 浮动爱心
- 浪漫 CTA

#### Yeargoods / Spring Festival
- 灯笼摆动
- 金粉粒子
- 红包浮动
- 新春 CTA

---

## 8. Web 最终呈现结果

最终页面不是 JSON dump，而是一份完整的设计策略报告页面，介于：
- moodboard
- design system brief
- campaign visual strategy board

之间。

用户可以看到：
- 设计哲学
- 为什么这样设计
- 配色系统
- 字体系统
- 动效策略与预览
- 艺术字图像
- 站点截图证据
- 结构化 visual strategy

---

## 9. 关键技术要点

### 9.1 运行时 public 数据加载
前端运行时从 `public/history/<runId>/` 读取数据，而不是构建时写死。

### 9.2 run 级 strategy visuals 必须发布
否则 motion scene 无法正常显示。

### 9.3 读取 JSON 时必须检查 content-type
防止静态服务 fallback 到 `index.html` 时误判为 JSON。

### 9.4 motion 不能只显示文字
必须有结构化 `motion.generated[]` 和 native preview scene，才能接近当前项目结果。

---

## 10. 关键运行命令

### 安装
```bash
cd skills/design-plan
npm install

cd moodboard_2026
npm install
```

### 单次完整构建
```bash
node scripts/build-moodboard.mjs "中秋节 海报 设计灵感"
```

### 自动补跑
```bash
node scripts/auto-campaign.mjs "618 海报"
```

### 批量运行
```bash
node scripts/auto-campaign-batch.mjs "3.8节 海报" "出游季 海报"
```

### 启动 Web
```bash
cd moodboard_2026
npm run dev
# 或 npm run build && npm run start
```

---

## 11. 当前状态总结

当前项目已经具备：
- 多站点抓取
- 多维分析
- brief 生成
- run 级 strategy visuals
- typography art
- theme token 导出
- Web 报告页面
- 主题化 motion native preview

如果要继续工程化，下一步最值得做的是：
- 把 motion theme / scene 逻辑抽成配置层与 preset 层
- 减少 `Home.tsx` 中不断增长的分支判断
