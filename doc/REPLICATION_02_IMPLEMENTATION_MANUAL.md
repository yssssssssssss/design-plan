# Design Plan 复现实施手册

## 1. 目标

复现一个完整系统，而不是单个页面。系统需要支持：

1. 接收设计主题 query
2. 抓取多站点视觉证据
3. 构建统一上下文
4. 跑多维分析
5. 合成结构化 brief
6. 生成扩展视觉策略数据
7. 发布到 Web 静态目录
8. 用 Web 页面完整呈现

最终结果必须支持：
- 单次 query 生成完整 run
- 多 run 历史浏览
- latest 浏览
- palette / typography / motion / screenshots 展示
- 主题化 motion preview
- typography art 图像展示

---

## 2. 推荐复现顺序

建议按这个顺序实现：

```text
Phase 1. 定义目录与数据协议
Phase 2. 搭建 run 产物生成链
Phase 3. 搭建 Web 展示层
Phase 4. 补 strategy visuals
Phase 5. 补 motion native preview
Phase 6. 补 typography art
Phase 7. 补自动补跑 / batch / tokens
```

---

## 3. Phase 1：基础工程与目录结构

创建目录：

```text
design-plan/
  analysis/
    config/
    dimensions/
    shared/
    synthesizer/
  scripts/
    lib/
  history/
  reports/
  moodboard_2026/
    client/
      public/
        history/
        design-plan/
      src/
        pages/
        components/
    server/
```

初始化两个工程：

### A. 脚本层
- Node.js 22+
- ESM
- 运行路径：`design-plan/`

### B. Web 层
- Vite
- React
- TypeScript
- Express
- 运行路径：`design-plan/moodboard_2026/`

---

## 4. Phase 2：实现最小 run 生成链

### 4.1 主入口
创建：`scripts/build-moodboard.mjs`

它必须负责：
1. 解析命令行参数
2. 生成 runId
3. 创建 `history/<runId>/`
4. 获取/生成 results + skipped + screenshots
5. 生成 `meta.json`
6. 生成 `brief.json`
7. 生成 `strategy-visuals.json`
8. 生成 `typography-art.json`
9. 发布到 `client/public/history/<runId>/`

### 4.2 runId 规则
格式：

```text
YYYY-MM-DD_HH-mm-ss_<slugified-query>_<sha1-6>
```

### 4.3 最小 meta.json
至少包含：
- `runId`
- `query`
- `createdAt`
- `counts`
- `sites`
- `driver`

### 4.4 最小 results/skipped
`results.json` 每条至少：
- `site`
- `name`
- `page_url`
- `image_url`

`skipped.json` 每条至少：
- `site`
- `search_url`
- `reason`

### 4.5 screenshots 目录
固定输出到：

```text
history/<runId>/screenshots/
```

建议命名：

```text
huaban.search-1.png
google_images.search-1.png
pinterest.search-1.png
```

---

## 5. Phase 3：实现 brief 生成链

### 5.1 先定义最小 brief.json
必须包括：
- `title`
- `philosophy`
- `keywords`
- `strategy`
- `analysisProcess`
- `paletteOptions`
- `selectedPaletteId`
- `palette`
- `typography`
- `_analysisPreflight`

### 5.2 推荐实现方式
拆成三个阶段：

1. `build-context.mjs`
2. `run-analysis-pipeline.mjs`
3. `synthesize-brief.mjs`

### 5.3 完整分析层目录

```text
analysis/dimensions/festival-traits/
analysis/dimensions/audience/
analysis/dimensions/commerce-strategy/
analysis/dimensions/color-strategy/
analysis/dimensions/typography-strategy/
```

每个维度建议包含：
- `prompt.system.md`
- `prompt.user.md`
- `schema.json`

### 5.4 分析执行逻辑
伪代码：

```js
for (const dimension of dimensions) {
  load system prompt
  load user prompt
  load schema
  build input from context + previous outputs + knowledge
  call model
  normalize output
  save history/<runId>/analysis/<dimension>.json
}
```

然后：

```js
load all dimension outputs
run synthesizer
write brief.json
```

---

## 6. Phase 4：实现 strategy visuals

### 6.1 必须生成 `strategy-visuals.json`
输出到：
- `history/<runId>/strategy-visuals.json`
- `client/public/history/<runId>/strategy-visuals.json`

### 6.2 必须包含的结构
- `referenceLayout`
- `shapeLanguage`
- `materialLight`
- `motion.generated[]`

### 6.3 motion type 推断器
至少支持：
- `lantern-swing`
- `badge-pop`
- `gift-open`
- `moon-halo`
- `orb-float`
- `cta-emphasis`
- `generic-motion`

建议规则：

```js
if (/灯笼|摆动/.test(text)) return 'lantern-swing'
if (/角标|红包|弹出/.test(text)) return 'badge-pop'
if (/礼盒|开启/.test(text)) return 'gift-open'
if (/月晕|扩散|呼吸/.test(text)) return 'moon-halo'
if (/浮动|漂移/.test(text)) return 'orb-float'
if (/按钮|cta|进场|强调/.test(text)) return 'cta-emphasis'
return 'generic-motion'
```

---

## 7. Phase 5：实现 Web 前端基础加载

### 7.1 创建 `Home.tsx`
作为主报告页。

### 7.2 必须读取的文件
当 URL 带 `?run=<runId>` 时，读取：
- `/history/<runId>/meta.json`
- `/history/<runId>/results.json`
- `/history/<runId>/skipped.json`
- `/history/<runId>/brief.json`
- `/history/<runId>/strategy-visuals.json`
- `/history/<runId>/typography-art.json`

### 7.3 JSON 安全读取
必须先检查：
- `res.ok`
- `content-type` 包含 `application/json`

否则静态服务 fallback 到 `index.html` 时会误读。

### 7.4 strategy visuals fallback
如果 run 级 `strategy-visuals.json` 不存在，必须 fallback 到：

```text
/design-plan/strategy-visuals.json
```

---

## 8. Phase 6：实现前端展示模块

至少要有：
1. Hero
2. Strategy
3. Motion
4. Palette
5. Typography
6. Typography Art
7. Strategy Visuals
8. Evidence / screenshots

### 8.1 Palette
必须展示：
- system name
- design intent
- seed color
- role palettes
- light/dark scheme

### 8.2 Typography
必须展示：
- pairing
- heading/body family
- why / rationale
- option cards

### 8.3 Typography Art
必须展示：
- prompt
- Gemini / Doubao 两路结果
- 错误信息

---

## 9. Phase 7：实现 motion native preview

### 9.1 区分两层 motion 数据
- 文本层：`brief.strategy.motion`
- 结构化层：`strategyVisuals.motion.generated[]`

有结构化层时，优先渲染 scene。

### 9.2 必须支持的 scene type
- `lantern-swing`
- `badge-pop`
- `gift-open`
- `moon-halo`
- `orb-float`
- `cta-emphasis`

### 9.3 每个 type 都要有 JSX 预览组件
例如：
- `moon-halo`：moon core + halo rings + title block
- `orb-float`：floating ambient elements
- `cta-emphasis`：promo card + CTA + shine

### 9.4 CSS keyframes
至少实现：
- moon breathing
- halo expansion
- orb float
- CTA float
- shine sweep

---

## 10. Phase 8：实现主题化 motion preview

### 10.1 定义 theme

```ts
type MotionTheme = 'midautumn' | 'valentine' | 'yeargoods' | 'generic'
```

### 10.2 主题识别输入
组合文本：
- `brief.title`
- `brief.philosophy`
- `brief.strategy.*`
- `brief.keywords`
- `meta.query`
- `strategyVisuals.referenceLayout.title`

### 10.3 推荐识别规则

```js
if (/(中秋|月|团圆|桂花|赏月)/.test(text)) return 'midautumn'
if (/(情人节|告白|浪漫|甜蜜|礼赠|心动|约会)/.test(text)) return 'valentine'
if (/(年货|春节|新春|红包|礼盒|灯笼|备货)/.test(text)) return 'yeargoods'
return 'generic'
```

### 10.4 各主题应支持的 scene

#### Mid-Autumn
- moon halo
- clouds
- osmanthus
- moonlit orb float
- Mid-Autumn CTA

#### Valentine
- heart pulse
- petals
- floating hearts
- romantic CTA

#### Yeargoods
- lantern
- gold particles
- red packets
- New Year CTA

---

## 11. Phase 9：实现 typography art API

### 11.1 服务端接口

```text
POST /api/typography-art
```

输入：
```json
{ "prompt": "..." }
```

输出：
```json
{
  "gemini": { "url": "..." },
  "doubao": { "url": "..." }
}
```

### 11.2 模型调用
建议支持：
- 图片 API URL
- API Key
- JSON POST
- data URL / HTTP URL 输出

---

## 12. Phase 10：实现发布层

`build-moodboard.mjs` 完成后，必须复制到：

```text
client/public/history/<runId>/
```

至少包括：
- `results.json`
- `skipped.json`
- `meta.json`
- `brief.json`
- `analysis-preflight.json`
- `strategy-visuals.json`
- `typography-art.json`
- `screenshots/`

如果支持 latest，再生成：
- `latest.json`

---

## 13. Phase 11：自动补跑与 batch

### 13.1 `auto-campaign.mjs`
作用：
- 运行 build-moodboard
- 检查截图完整性
- 补跑缺失站点

### 13.2 `auto-campaign-batch.mjs`
作用：
- 批量运行多个 query
- 生成多个 run
- 更新索引

---

## 14. 最小复现清单

### 脚本层
- `scripts/build-moodboard.mjs`
- `scripts/build-context.mjs`
- `scripts/run-analysis-pipeline.mjs`
- `scripts/synthesize-brief.mjs`

### 数据协议
- `brief.json`
- `strategy-visuals.json`
- `meta.json`
- `results.json`
- `typography-art.json`

### 前端
- `Home.tsx`
- `index.css`
- `server/index.ts`

### 能力
- 读 run 数据
- 展示 palette / typography / motion / screenshots
- strategy visuals
- 主题化 motion scene

---

## 15. 最容易做错的点

### 错误 1
只生成 `brief.json`，不生成 `strategy-visuals.json`

### 错误 2
只写 `history/<runId>/`，不复制到 `client/public/history/<runId>/`

### 错误 3
前端直接 `fetch(...).json()`，不检查 content-type

### 错误 4
只做统一 motion 卡片，不区分 type/theme

### 错误 5
palette 只给主色，不给 role palette / scheme / cssVariables

---

## 16. 最终交付要求

如果别的 AI 严格按这份手册实现，至少应交付：
- 可运行脚本层
- 可生成 run 目录产物
- 可发布到 public/history
- 可浏览的 Web 报告页
- 结构化 motion scene 和主题化 preview

这份手册负责说明“怎么做”，下一份数据规范负责说明“每个文件必须长什么样”。
