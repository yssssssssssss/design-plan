# Design Plan 给其他 AI 的最终交付 Prompt

## 1. 文档目标

这份文档不是项目说明书，而是“可直接丢给其他 AI 工具使用”的 prompt 集合。

适用对象：
- Claude
- Codex
- Gemini
- 其他代码生成型 AI

用途：
- 从 0 到 1 复现项目
- 按阶段实施
- 让不同 AI 分工协作
- 做验收与回归检查

---

## 2. 使用方法

推荐顺序：

1. 先把 `REPLICATION_01_PROJECT_FULL_SUMMARY.md` 给 AI
2. 再把 `REPLICATION_02_IMPLEMENTATION_MANUAL.md` 给 AI
3. 再把 `REPLICATION_03_DATA_SCHEMA_AND_INTERFACES.md` 给 AI
4. 最后把本文件中的对应 prompt 发给 AI 执行

如果目标 AI 上下文有限：
- 优先发本文件里的“总 Prompt + 当前阶段 Prompt + 验收 Prompt”

---

## 3. 总 Prompt（完整版）

把下面这段作为主任务 prompt：

---

你要构建一个名为 Design Plan 的完整项目。它不是单页网页，而是一个多阶段设计策略生成系统。

系统输入是一个设计主题 query，例如“中秋节 海报 设计灵感”“情人节 海报”“年货节 年度大促 视觉风格 配色 海报 banner”。

系统输出应包括两层：

1. 结构化 run 产物
2. 可浏览的 Web 报告页面

你必须实现以下完整链路：

1. 接收 query
2. 生成唯一 runId
3. 抓取多站点视觉证据，产出 `results.json`、`skipped.json` 和 `screenshots/*.png`
4. 构建统一上下文
5. 运行五个分析维度：`festival-traits`、`audience`、`commerce-strategy`、`color-strategy`、`typography-strategy`
6. 合成 `brief.json`
7. 生成 `strategy-visuals.json`
8. 生成 `typography-art.json`
9. 生成 tokens（至少 `theme.tokens.json`）
10. 把所有 run 级产物发布到 `client/public/history/<runId>/`
11. 用 React + TypeScript + Vite 构建一个 Web 页面，运行时从 `/history/<runId>/` 读取 JSON 并渲染报告页面
12. Motion 部分必须支持结构化 scene 渲染，而不是只显示文本
13. Motion 至少支持这些 type：`lantern-swing`、`badge-pop`、`gift-open`、`moon-halo`、`orb-float`、`cta-emphasis`
14. 前端必须根据 `brief + meta.query + keywords + strategyVisuals.referenceLayout.title` 自动推断 theme：`midautumn`、`valentine`、`yeargoods`、`generic`
15. 不同 theme 下，motion preview 必须差异化渲染：
   - `midautumn`：月晕、云层、桂花、月光浮动、Mid-Autumn CTA
   - `valentine`：心跳、花瓣、浮动爱心、礼赠 CTA
   - `yeargoods`：灯笼、金粉、红包、新春 CTA
16. 前端读取 `strategy-visuals.json` 时，必须检查 response content-type，防止将 `index.html` 误判为 JSON
17. 如果 run 级 `strategy-visuals.json` 不存在，必须 fallback 到 `/design-plan/strategy-visuals.json`

必须输出并维护以下核心文件结构：

- `history/<runId>/meta.json`
- `history/<runId>/results.json`
- `history/<runId>/skipped.json`
- `history/<runId>/brief.json`
- `history/<runId>/analysis-preflight.json`
- `history/<runId>/strategy-visuals.json`
- `history/<runId>/typography-art.json`
- `history/<runId>/screenshots/*.png`
- `client/public/history/<runId>/...` 的镜像副本

请严格按照提供的类型规范与数据结构实现，不要只做近似功能。

---

## 4. 后端/脚本层 Prompt

如果让 AI 专门做脚本层，使用下面这段：

---

请实现 Design Plan 的脚本层，使用 Node.js ESM。

目标：给定一个 query，生成完整 run 产物并发布到 public 目录。

必须实现这些脚本：

- `scripts/build-moodboard.mjs`
- `scripts/build-context.mjs`
- `scripts/run-analysis-pipeline.mjs`
- `scripts/run-analysis-dimension.mjs`
- `scripts/synthesize-brief.mjs`
- `scripts/auto-campaign.mjs`
- `scripts/auto-campaign-batch.mjs`

必须满足：

1. `build-moodboard.mjs` 是主入口
2. 它要负责解析参数、生成 runId、创建 `history/<runId>/`
3. 生成 `meta.json`、`results.json`、`skipped.json`、`brief.json`
4. 生成 `strategy-visuals.json`，其中包含 `referenceLayout`、`shapeLanguage`、`materialLight`、`motion.generated[]`
5. `motion.generated[]` 至少支持这些 type：`lantern-swing`、`badge-pop`、`gift-open`、`moon-halo`、`orb-float`、`cta-emphasis`
6. 生成 `typography-art.json`
7. 将所有核心文件复制到 `client/public/history/<runId>/`
8. 生成或更新 `latest.json`
9. 如果分析模型不可用，生成 fallback brief，而不是直接失败
10. 至少提供最小 token 导出能力

请按模块化方式实现，不要把所有逻辑塞进一个文件。

---

## 5. 分析层 Prompt

如果让 AI 专门做分析层，使用下面这段：

---

请实现 Design Plan 的分析层。要求不是一个大 prompt 直接输出全部结果，而是“多维分析 + synthesizer 合成”。

请创建以下分析维度：
- `festival-traits`
- `audience`
- `commerce-strategy`
- `color-strategy`
- `typography-strategy`

每个维度目录应包含：
- `prompt.system.md`
- `prompt.user.md`
- `schema.json`

请创建：
- `analysis/config/dimensions.json`
- `analysis/shared/knowledge/*`
- `analysis/synthesizer/prompt.system.md`
- `analysis/synthesizer/prompt.user.md`
- `analysis/synthesizer/schema.json`

要求：
1. 每个维度单独输出结构化 JSON
2. 输出保存在 `history/<runId>/analysis/<dimension>.json`
3. `synthesize-brief.mjs` 汇总各维度结果生成 `brief.json`
4. `brief.json` 必须包含 `strategy`、`analysisProcess`、`paletteOptions`、`palette`、`typography`、`keywords`、`philosophy`、`title`
5. `color-strategy` 需要输出完整的 palette system，而不是只给颜色名称
6. `typography-strategy` 需要输出标题/正文系统和多个 option

请优先保证 schema 稳定和结果可消费性。

---

## 6. strategy visuals Prompt

如果让 AI 专门做扩展视觉策略层，使用下面这段：

---

请实现 Design Plan 的 `strategy-visuals.json` 生成层。它的作用是把 `brief.json` 中的文本策略扩展为可视化展示层。

请实现函数：
- `buildStrategyVisuals({ runId, meta, brief })`

输出结构必须包含：
- `referenceLayout`
- `shapeLanguage`
- `materialLight`
- `motion.generated[]`

要求：
1. `shapeLanguage.shots` 和 `materialLight.shots` 应引用 `/history/<runId>/screenshots/*.png`
2. `motion.generated[]` 每项必须包含：
   - `type`
   - `name`
   - `scene`
   - `layers`
   - `timeline`
   - `durationMs`
   - `easing`
   - `purpose`
   - `config`
3. 必须实现从 `brief.strategy.motion` 自动推断 `type` 的逻辑
4. 当前至少支持：
   - `lantern-swing`
   - `badge-pop`
   - `gift-open`
   - `moon-halo`
   - `orb-float`
   - `cta-emphasis`
5. 生成后的 `strategy-visuals.json` 必须同时写入：
   - `history/<runId>/strategy-visuals.json`
   - `client/public/history/<runId>/strategy-visuals.json`

请确保这个文件可直接被 React 前端消费，而不是需要二次复杂转换。

---

## 7. 前端 Prompt

如果让 AI 专门做前端，使用下面这段：

---

请实现 Design Plan 的 Web 前端，技术栈为 React + TypeScript + Vite。

你要创建一个主页面 `Home.tsx`，在运行时从静态 public 目录加载 run 数据并渲染完整设计报告页面。

必须实现：

1. 读取 run 参数：`?run=<runId>`
2. 按 run 读取：
   - `/history/<runId>/meta.json`
   - `/history/<runId>/results.json`
   - `/history/<runId>/skipped.json`
   - `/history/<runId>/brief.json`
   - `/history/<runId>/strategy-visuals.json`
   - `/history/<runId>/typography-art.json`
3. 如果 run 级 `strategy-visuals.json` 不存在或返回的不是 JSON，则 fallback 到 `/design-plan/strategy-visuals.json`
4. 页面必须展示：
   - Hero
   - Philosophy
   - Keywords
   - Strategy
   - Motion
   - Palette
   - Typography
   - Typography Art
   - Strategy Visuals
   - Evidence / screenshots
5. Motion 区块不能只显示文本，必须支持 `motion.generated[]` 的 native scene 渲染
6. Motion scene 至少支持：
   - `lantern-swing`
   - `badge-pop`
   - `gift-open`
   - `moon-halo`
   - `orb-float`
   - `cta-emphasis`
7. 前端必须自动推断 motion theme：`midautumn`、`valentine`、`yeargoods`、`generic`
8. 不同 theme 下，同样的 type 必须使用不同场景预览：
   - `midautumn`：月晕、云层、桂花、月光浮动、Mid-Autumn CTA
   - `valentine`：心跳、花瓣、浮动爱心、礼赠 CTA
   - `yeargoods`：灯笼、金粉、红包、新春 CTA
9. 需要在 `index.css` 中定义配套关键帧与类名，不要只做静态块
10. 页面整体视觉必须像一份设计策略报告 / moodboard，而不是原始 JSON 表格

请输出清晰、可维护的前端结构。

---

## 8. Motion 场景专项 Prompt

如果让 AI 专门做 motion scene，使用下面这段：

---

请为 Design Plan 前端实现 motion native preview 系统。

输入数据来自：
- `brief.strategy.motion`
- `strategyVisuals.motion.generated[]`

你需要：
1. 优先使用 `strategyVisuals.motion.generated[]` 渲染 scene
2. 在缺少结构化数据时，退回到 motion 文本提示
3. 支持 type：
   - `lantern-swing`
   - `badge-pop`
   - `gift-open`
   - `moon-halo`
   - `orb-float`
   - `cta-emphasis`
4. 支持主题：
   - `midautumn`
   - `valentine`
   - `yeargoods`
   - `generic`
5. 实现主题推断函数 `inferMotionTheme(...)`
6. 实现 scene 渲染逻辑，使 `moon-halo` / `orb-float` / `cta-emphasis` 在不同主题下呈现不同视觉：
   - Mid-Autumn：月晕、云层、桂花、月光浮动
   - Valentine：心跳、花瓣、浮动爱心
   - Yeargoods：灯笼、金粉、红包
7. 在 CSS 中实现相关 keyframes 与动效类名

目标不是做简单插画，而是做“设计策略层面的动效预览卡片”。

---

## 9. typography art API Prompt

如果让 AI 专门做 typography art，使用下面这段：

---

请实现 Design Plan 的 typography art 图像生成链路。

要求：
1. 在 Node/Express 服务端提供 `POST /api/typography-art`
2. 请求体为：
   ```json
   { "prompt": "..." }
   ```
3. 服务端需调用两路模型：
   - Gemini 图像生成
   - Doubao/Jimeng 图像生成
4. 返回结构：
   ```json
   {
     "gemini": { "url": "..." },
     "doubao": { "url": "..." }
   }
   ```
5. 在脚本层生成 `typography-art.json`
6. 前端必须展示：
   - prompt
   - title
   - query
   - 各模型图像结果
   - 错误信息

请保证输出既能用于离线 run 发布，也能用于前端交互调用。

---

## 10. 验收 Prompt

当项目做完后，把这段发给 AI 做验收：

---

请对当前 Design Plan 项目做完整验收。验收标准如下：

1. 是否存在脚本层、分析层、Web 层三层结构
2. 是否可以输入 query 生成唯一 runId
3. 是否会输出：
   - `meta.json`
   - `results.json`
   - `skipped.json`
   - `brief.json`
   - `analysis-preflight.json`
   - `strategy-visuals.json`
   - `typography-art.json`
4. 是否会同步复制到 `client/public/history/<runId>/`
5. Web 页面是否运行时从 `/history/<runId>/` 读取 JSON
6. 前端读取 `strategy-visuals.json` 时是否检查了 content-type
7. run 级 `strategy-visuals.json` 缺失时是否 fallback 到 `/design-plan/strategy-visuals.json`
8. 是否渲染了完整模块：
   - Hero
   - Strategy
   - Motion
   - Palette
   - Typography
   - Typography Art
   - Strategy Visuals
   - Evidence
9. Motion 是否支持这些 type：
   - `lantern-swing`
   - `badge-pop`
   - `gift-open`
   - `moon-halo`
   - `orb-float`
   - `cta-emphasis`
10. 是否支持主题推断：
   - `midautumn`
   - `valentine`
   - `yeargoods`
   - `generic`
11. 不同主题下的 motion preview 是否存在差异化 scene
12. 是否具备最小 typography art 接口与展示能力
13. Palette 是否包含 role palettes / scheme / cssVariables，而不只是单色值
14. 页面最终是否像设计策略报告 / moodboard，而不是 JSON 调试页

请逐项给出“通过 / 未通过 / 风险 / 建议修复”。

---

## 11. 回归修复 Prompt

如果实现后某些能力缺失，使用下面这段：

---

请检查当前 Design Plan 项目中以下高风险问题，并逐项修复：

1. `strategy-visuals.json` 是否已在 run 级生成并发布到 public/history
2. 前端是否可能将 `index.html` 错当成 `strategy-visuals.json`
3. Motion 区块是否只显示文本，没有结构化 scene
4. `moon-halo` / `orb-float` / `cta-emphasis` 是否已经接入 native preview
5. theme 推断是否影响 motion 卡片背景、文案和 scene
6. Typography Art 是否已完整展示模型结果与错误状态
7. Palette 是否展示完整系统而不是单个 seed color

请不要只描述问题，要直接修改代码并验证构建通过。

---

## 12. 分工建议

如果你让多个 AI 并行工作，推荐拆成：

### AI 1：脚本/数据生成
- runId
- build-moodboard
- brief
- strategy-visuals
- publish

### AI 2：分析层
- dimensions
- prompts
- schemas
- synthesizer

### AI 3：前端页面
- Home.tsx
- palette/typography/report modules

### AI 4：motion 场景专项
- scene rendering
- theme inference
- CSS keyframes

### AI 5：验收
- 数据文件校验
- 前端回归
- fallback 检查

---

## 13. 最终建议

如果只给别的 AI 一份材料，优先给：
1. 本文件
2. `REPLICATION_03_DATA_SCHEMA_AND_INTERFACES.md`

如果上下文足够，四份一起给最好。
