# Design Plan 接口与数据结构规范

## 1. 文档目标

本规范定义：

1. 项目运行过程中产生的核心数据文件
2. 每个文件的字段结构、含义、来源、用途
3. 前后端如何消费这些字段
4. 哪些字段是必填，哪些可选
5. 哪些字段驱动最终 Web 呈现

---

## 2. 总体数据协议总览

每个 run 至少涉及两套目录镜像：

### 2.1 工作目录
```text
history/<runId>/
```

### 2.2 前端发布目录
```text
client/public/history/<runId>/
```

核心文件建议保持一致：
- `meta.json`
- `results.json`
- `skipped.json`
- `brief.json`
- `analysis-preflight.json`
- `strategy-visuals.json`
- `typography-art.json`
- `screenshots/*.png`

---

## 3. 文件级规范

# 3.1 meta.json

## 3.1.1 作用
描述本次 run 的基础元信息。

## 3.1.2 TypeScript 类型

```ts
type Meta = {
  runId: string;
  query: string;
  createdAt: string;
  n?: number;
  sites?: string[];
  counts?: {
    results: number;
    skipped: number;
  };
  driver?: string;
};
```

## 3.1.3 示例

```json
{
  "runId": "2026-03-19_18-50-14_中秋节-海报-设计灵感_59cbd9",
  "query": "中秋节 海报 设计灵感",
  "createdAt": "2026-03-19T10:51:01.658Z",
  "n": 1,
  "sites": ["huaban", "google_images", "pinterest", "zcool"],
  "counts": {
    "results": 4,
    "skipped": 0
  },
  "driver": "cdp"
}
```

## 3.1.4 字段要求
必填：
- `runId`
- `query`
- `createdAt`

推荐：
- `sites`
- `counts`
- `driver`

---

# 3.2 results.json

## 3.2.1 作用
保存成功抓取的站点结果。

## 3.2.2 类型

```ts
type ResultRow = {
  site: string;
  name: string;
  page_url: string;
  image_url: string;
};
```

## 3.2.3 示例

```json
[
  {
    "site": "花瓣网 (Huaban)",
    "name": "中秋海报设计搜索结果",
    "page_url": "https://huaban.com/search?q=中秋节 海报 设计灵感",
    "image_url": ""
  },
  {
    "site": "Pinterest",
    "name": "Mid Autumn poster inspiration",
    "page_url": "https://www.pinterest.com/search/pins/?q=中秋节 海报 设计灵感",
    "image_url": ""
  }
]
```

---

# 3.3 skipped.json

## 3.3.1 作用
记录抓取失败或跳过的站点。

## 3.3.2 类型

```ts
type SkippedRow = {
  site: string;
  search_url: string;
  reason: string;
};
```

## 3.3.3 示例

```json
[
  {
    "site": "ZCOOL",
    "search_url": "https://www.zcool.com.cn/search/content?word=中秋节 海报",
    "reason": "timeout"
  }
]
```

---

# 3.4 analysis-preflight.json

## 3.4.1 作用
说明分析模型是否可用。

## 3.4.2 类型

```ts
type AnalysisPreflight = {
  enabled: boolean;
  ok: boolean;
  provider: string | null;
  modelId: string | null;
  reason: string;
};
```

## 3.4.3 示例

```json
{
  "enabled": true,
  "ok": true,
  "provider": "xychatai",
  "modelId": "gpt-5.4-xhigh",
  "reason": "analysis-ready"
}
```

---

# 3.5 brief.json

## 3.5.1 顶层类型

```ts
type Brief = {
  title?: string;
  philosophy?: string;
  keywords?: string[];
  strategy?: BriefStrategy;
  analysisProcess?: AnalysisProcess;
  paletteOptions?: PaletteOption[];
  selectedPaletteId?: string;
  palette?: PaletteSystem;
  typography?: TypographySystem;
  _warning?: string;
  _analysisPreflight?: AnalysisPreflight;
};
```

---

## 3.5.2 strategy

```ts
type BriefStrategy = {
  coreMindset: string;
  visualTone: string;
  shapeLanguage: string;
  materialLight: string;
  motion: string[];
  copyTone: string;
  typographyLayout: string;
  scenarioFocus: string;
  enKeywords?: string[];
};
```

示例：

```json
{
  "coreMindset": "以明月团圆作为最高识别锚点...",
  "visualTone": "传统中式、温暖团圆、节庆明快...",
  "shapeLanguage": "以圆月、月晕、团圆围合与中式对称构图为主...",
  "materialLight": "偏暖月华感与柔和高光...",
  "motion": [
    "缓慢月晕扩散与光感呼吸",
    "圆形元素轻微浮动强化赏月意象",
    "优惠信息与行动按钮采用简洁进场强调转化"
  ],
  "copyTone": "祝福感、节庆感与销售指向并存...",
  "typographyLayout": "标题优先放大突出中秋识别...",
  "scenarioFocus": "聚焦节庆营销海报、礼赠推广...",
  "enKeywords": ["Mid-Autumn", "reunion", "moon"]
}
```

---

## 3.5.3 analysisProcess

```ts
type EvidenceAsset = {
  site: string;
  page_url: string;
  image_url?: string;
  whyRelevant: string;
};

type AnalysisProcess = {
  festivalTraits: string[];
  audience: string[];
  commerceStrategy: string[];
  colorReasoning: string[];
  typographyReasoning: string[];
  evidenceFromAssets?: EvidenceAsset[];
};
```

---

## 3.5.4 paletteOptions 与 palette

```ts
type RolePalette = {
  role?: string;
  description?: string;
  tones?: Array<{
    tone?: number;
    hex?: string;
    oklch?: string;
  }>;
};

type PaletteSystem = {
  systemName?: string;
  designIntent?: string;
  colorIntent?: {
    moods?: string[];
    brandSignals?: string[];
    direction?: string;
  };
  seedColor?: {
    name?: string;
    hex?: string;
    oklch?: string;
    reason?: string;
  };
  themeModel?: {
    method?: string;
    accessibility?: string;
  };
  rolePalettes?: RolePalette[];
  lightScheme?: Record<string, string>;
  darkScheme?: Record<string, string>;
  cssVariables?: Record<string, string>;
};

type PaletteOption = {
  id?: string;
  label?: string;
  analysisLens?: string;
  reasoning?: string[];
  palette?: PaletteSystem;
};
```

---

## 3.5.5 typography

```ts
type TypographyOption = {
  name: string;
  why: string;
  whyItFits?: string;
  pairing?: string;
  heading: {
    family: string;
    weights?: number[];
  };
  body: {
    family: string;
    weights?: number[];
  };
  googleFontsUrl: string;
};

type TypographySystem = {
  pairing?: string;
  heading?: {
    family: string;
    weights?: number[];
  };
  body?: {
    family: string;
    weights?: number[];
  };
  googleFontsUrl?: string;
  options?: TypographyOption[];
};
```

---

# 3.6 strategy-visuals.json

## 3.6.1 顶层类型

```ts
type StrategyVisualsSite = {
  query?: string;
  source?: string;
  shots?: string[];
  note?: string;
  screenIndexes?: number[];
};

type MotionGeneratedItem = {
  type: string;
  name: string;
  scene: string;
  layers: string[];
  timeline: string;
  durationMs: number;
  easing: string;
  purpose: string;
  config?: Record<string, any>;
};

type StrategyVisuals = {
  runId?: string;
  updatedAt?: string;
  referenceLayout?: {
    title?: string;
    description?: string;
  };
  shapeLanguage?: StrategyVisualsSite & {
    dribbble?: StrategyVisualsSite;
  };
  materialLight?: StrategyVisualsSite & {
    dribbble?: StrategyVisualsSite;
  };
  motion?: {
    prompt?: string;
    generated?: MotionGeneratedItem[];
  };
};
```

---

## 3.6.2 motion.generated type 规范

当前支持：
- `lantern-swing`
- `badge-pop`
- `gift-open`
- `moon-halo`
- `orb-float`
- `cta-emphasis`
- `generic-motion`

### 常见 config

#### moon-halo
```json
{
  "headline": "中秋节海报设计灵感轻量简报",
  "glowColor": "rgba(246,211,109,0.30)",
  "moonColor": "#F6D36D",
  "haloScale": 1.85
}
```

#### orb-float
```json
{
  "orbitCount": 3,
  "floatOffset": 10,
  "accent": "#CFE6FF"
}
```

#### cta-emphasis
```json
{
  "badgeText": "中秋礼遇",
  "ctaText": "立即抢购",
  "accent": "#C84A3A"
}
```

#### lantern-swing
```json
{
  "headline": "年货节",
  "subline": "Festive entrance",
  "swingDeg": 7,
  "lanternColor": "#D84B2A"
}
```

---

# 3.7 typography-art.json

## 3.7.1 类型

```ts
type GeneratedTypeImage = {
  model: string;
  label: string;
  url?: string;
  error?: string | null;
};

type TypographyArtPayload = {
  prompt?: string | null;
  generatedAt?: string;
  title?: string;
  query?: string;
  models?: GeneratedTypeImage[];
};
```

## 3.7.2 示例

```json
{
  "prompt": "请基于用户需求生成一张艺术化标题字型参考图...",
  "generatedAt": "2026-03-19T10:52:30.000Z",
  "title": "中秋节海报设计灵感轻量简报",
  "query": "中秋节 海报 设计灵感",
  "models": [
    {
      "model": "gemini",
      "label": "Gemini",
      "url": "data:image/jpeg;base64,...",
      "error": null
    },
    {
      "model": "doubao",
      "label": "Doubao",
      "url": "https://...",
      "error": null
    }
  ]
}
```

---

# 3.8 latest.json

```ts
type Latest = {
  runId: string;
  updatedAt: string;
};
```

示例：

```json
{
  "runId": "2026-03-19_18-50-14_中秋节-海报-设计灵感_59cbd9",
  "updatedAt": "2026-03-19T10:51:01.658Z"
}
```

---

## 4. Web 路由与接口规范

### 4.1 静态资源路径

#### run 级
- `/history/<runId>/meta.json`
- `/history/<runId>/results.json`
- `/history/<runId>/skipped.json`
- `/history/<runId>/brief.json`
- `/history/<runId>/analysis-preflight.json`
- `/history/<runId>/strategy-visuals.json`
- `/history/<runId>/typography-art.json`
- `/history/<runId>/screenshots/<file>.png`

#### 全局兜底
- `/design-plan/latest.json`
- `/design-plan/strategy-visuals.json`
- `/design-plan/campaign_index.json`

### 4.2 API

#### `POST /api/typography-art`
请求：
```json
{ "prompt": "..." }
```

响应：
```json
{
  "gemini": { "url": "..." },
  "doubao": { "url": "..." }
}
```

失败：
```json
{ "error": "prompt is required" }
```

---

## 5. 前端消费规范

### 5.1 必需状态

```ts
const [meta, setMeta] = useState<Meta | null>(null)
const [resultsRaw, setResultsRaw] = useState<ResultRow[]>([])
const [skipped, setSkipped] = useState<SkippedRow[]>([])
const [brief, setBrief] = useState<Brief | null>(null)
const [strategyVisuals, setStrategyVisuals] = useState<StrategyVisuals | null>(null)
const [typographyArtMeta, setTypographyArtMeta] = useState<TypographyArtPayload | null>(null)
```

### 5.2 strategy visuals 加载规范

必须做 content-type 校验：

```ts
async function readJsonIfValid(url: string) {
  const res = await fetch(url)
  if (!res.ok) return null
  const contentType = res.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) return null
  return res.json()
}
```

推荐逻辑：

```ts
const runSv = await readJsonIfValid(`/history/${runId}/strategy-visuals.json`)
const fallbackSv = runSv ? null : await readJsonIfValid('/design-plan/strategy-visuals.json')
const sv = runSv || fallbackSv
```

---

## 6. 前端模块与字段映射

### Hero
- `brief.title`
- `brief.philosophy`
- `meta.query`

### Keywords
- `brief.keywords`
- `brief.strategy.enKeywords`

### Strategy
- `brief.strategy.coreMindset`
- `brief.strategy.visualTone`
- `brief.strategy.shapeLanguage`
- `brief.strategy.materialLight`
- `brief.strategy.copyTone`
- `brief.strategy.typographyLayout`
- `brief.strategy.scenarioFocus`

### Motion
- 文本：`brief.strategy.motion`
- 结构化：`strategyVisuals.motion.generated`

### Palette
- `brief.paletteOptions`
- `brief.selectedPaletteId`
- `brief.palette.*`

### Typography
- `brief.typography`
- `brief.analysisProcess.typographyReasoning`
- `brief.strategy.typographyLayout`

### Typography Art
- `typographyArtMeta.prompt`
- `typographyArtMeta.models`
- `typographyArtMeta.title`
- `typographyArtMeta.query`

### Strategy Visuals
- `strategyVisuals.referenceLayout`
- `strategyVisuals.shapeLanguage`
- `strategyVisuals.materialLight`
- `strategyVisuals.motion.generated`

### Evidence
- `resultsRaw`
- `skipped`
- `brief.analysisProcess.evidenceFromAssets`
- `/screenshots/*.png`

---

## 7. Motion 协议

### 7.1 Theme 推断

```ts
type MotionTheme = 'midautumn' | 'valentine' | 'yeargoods' | 'generic'
```

建议根据这些文本组合推断：
- `brief.title`
- `brief.philosophy`
- `brief.strategy.*`
- `brief.keywords`
- `meta.query`
- `strategyVisuals.referenceLayout.title`

规则建议：

```js
if (/(中秋|月|团圆|桂花|赏月)/.test(text)) return 'midautumn'
if (/(情人节|告白|浪漫|甜蜜|礼赠|心动|约会)/.test(text)) return 'valentine'
if (/(年货|春节|新春|红包|礼盒|灯笼|备货)/.test(text)) return 'yeargoods'
return 'generic'
```

### 7.2 Theme preset

```ts
type ThemePreset = {
  gradients: string[];
  cardBg: string;
  subText: string;
};
```

### 7.3 type + theme 渲染规则

#### `moon-halo`
- `midautumn`：moon core + halo + clouds + osmanthus
- `valentine`：heart glow + pulse + petals
- `yeargoods`：lantern + gold particles + warm haze

#### `orb-float`
- `midautumn`：moonlit orbs + cloud layer
- `valentine`：floating hearts + petals
- `yeargoods`：red packets + gold particles

#### `cta-emphasis`
- `midautumn`：中秋礼遇 / 限时优惠 / 立即抢购
- `valentine`：甜蜜限定 / 心动礼遇 / 送给 TA
- `yeargoods`：新春礼遇 / 年货抢先囤 / 立即开抢

---

## 8. CSS 动画协议

### 必须存在的类名

#### Mid-Autumn
- `.motion-moon-core`
- `.motion-moon-halo`
- `.motion-cloud-*`
- `.motion-osmanthus-*`
- `.motion-orb-*`

#### Valentine
- `.motion-heart-core`
- `.motion-heart-glow`
- `.motion-heart-orbit-*`
- `.motion-petal-*`

#### Yeargoods
- `.motion-lantern-wrap`
- `.motion-lantern`
- `.motion-gold-particle-*`
- `.motion-redpacket-*`

#### CTA
- `.motion-cta-button`
- `.motion-cta-shine`

### 必须存在的关键帧
- `motionMoonBreath`
- `motionMoonHalo`
- `motionOrbFloatA/B/C/D`
- `motionCloudDrift`
- `motionOsmanthusDrift`
- `motionHeartOrbitA/B/C`
- `motionPetalDrift`
- `motionCoreBeat`
- `motionLanternSwing`
- `motionGoldFall`
- `motionRedPacketFloatA/B/C`
- `motionBadgePop`
- `motionPricePop`
- `motionGiftLid`
- `motionGiftRise`
- `motionShineSweep`

---

## 9. 生成端实现责任

### `build-moodboard.mjs` 完成后必须产出

```text
history/<runId>/results.json
history/<runId>/skipped.json
history/<runId>/meta.json
history/<runId>/brief.json
history/<runId>/analysis-preflight.json
history/<runId>/typography-art.json
history/<runId>/strategy-visuals.json
```

并复制到：

```text
client/public/history/<runId>/
```

### 关键生成函数建议
- `buildStrategyVisuals({ runId, meta, brief })`
- `generateTypographyArtifacts({ meta, brief })`

---

## 10. 校验规则

### 后端校验
每次 run 完成时，至少检查：
- `meta.json` 存在
- `brief.json` 存在
- `strategy-visuals.json` 存在
- public 目录中 `strategy-visuals.json` 存在
- `screenshots/` 至少有 1 张图

### 前端校验
页面加载时，检查：
- `brief !== null`
- `meta !== null`
- `resultsRaw` 为数组
- `strategyVisuals` 为对象或 fallback 有效
- `strategyVisuals.motion.generated` 为数组时可渲染 scene

---

## 11. AI 实现时最容易出错的点

1. 只生成 `brief.json`，不生成 `strategy-visuals.json`
2. 只写 `history/<runId>/`，不复制到 `client/public/history/<runId>/`
3. 前端不检查 content-type，误把 `index.html` 当 JSON
4. motion 不区分 `type` 和 `theme`
5. palette 不包含 role palette / scheme / cssVariables

---

## 12. 推荐 TypeScript 类型总表

```ts
type Meta = {
  runId: string;
  query: string;
  createdAt: string;
  n?: number;
  sites?: string[];
  counts?: { results: number; skipped: number };
  driver?: string;
};

type ResultRow = {
  site: string;
  name: string;
  page_url: string;
  image_url: string;
};

type SkippedRow = {
  site: string;
  search_url: string;
  reason: string;
};

type AnalysisPreflight = {
  enabled: boolean;
  ok: boolean;
  provider: string | null;
  modelId: string | null;
  reason: string;
};

type EvidenceAsset = {
  site: string;
  page_url: string;
  image_url?: string;
  whyRelevant: string;
};

type RolePalette = {
  role?: string;
  description?: string;
  tones?: Array<{
    tone?: number;
    hex?: string;
    oklch?: string;
  }>;
};

type PaletteSystem = {
  systemName?: string;
  designIntent?: string;
  colorIntent?: {
    moods?: string[];
    brandSignals?: string[];
    direction?: string;
  };
  seedColor?: {
    name?: string;
    hex?: string;
    oklch?: string;
    reason?: string;
  };
  themeModel?: {
    method?: string;
    accessibility?: string;
  };
  rolePalettes?: RolePalette[];
  lightScheme?: Record<string, string>;
  darkScheme?: Record<string, string>;
  cssVariables?: Record<string, string>;
};

type TypographyOption = {
  name: string;
  why: string;
  whyItFits?: string;
  pairing?: string;
  heading: { family: string; weights?: number[] };
  body: { family: string; weights?: number[] };
  googleFontsUrl: string;
};

type TypographySystem = {
  pairing?: string;
  heading?: { family: string; weights?: number[] };
  body?: { family: string; weights?: number[] };
  googleFontsUrl?: string;
  options?: TypographyOption[];
};

type Brief = {
  title?: string;
  philosophy?: string;
  keywords?: string[];
  strategy?: {
    coreMindset: string;
    visualTone: string;
    shapeLanguage: string;
    materialLight: string;
    motion: string[];
    copyTone: string;
    typographyLayout: string;
    scenarioFocus: string;
    enKeywords?: string[];
  };
  analysisProcess?: {
    festivalTraits: string[];
    audience: string[];
    commerceStrategy: string[];
    colorReasoning: string[];
    typographyReasoning: string[];
    evidenceFromAssets?: EvidenceAsset[];
  };
  paletteOptions?: Array<{
    id?: string;
    label?: string;
    analysisLens?: string;
    reasoning?: string[];
    palette?: PaletteSystem;
  }>;
  selectedPaletteId?: string;
  palette?: PaletteSystem;
  typography?: TypographySystem;
  _warning?: string;
  _analysisPreflight?: AnalysisPreflight;
};

type StrategyVisualsSite = {
  query?: string;
  source?: string;
  shots?: string[];
  note?: string;
  screenIndexes?: number[];
};

type MotionGeneratedItem = {
  type: string;
  name: string;
  scene: string;
  layers: string[];
  timeline: string;
  durationMs: number;
  easing: string;
  purpose: string;
  config?: Record<string, any>;
};

type StrategyVisuals = {
  runId?: string;
  updatedAt?: string;
  referenceLayout?: {
    title?: string;
    description?: string;
  };
  shapeLanguage?: StrategyVisualsSite & {
    dribbble?: StrategyVisualsSite;
  };
  materialLight?: StrategyVisualsSite & {
    dribbble?: StrategyVisualsSite;
  };
  motion?: {
    prompt?: string;
    generated?: MotionGeneratedItem[];
  };
};

type GeneratedTypeImage = {
  model: string;
  label: string;
  url?: string;
  error?: string | null;
};

type TypographyArtPayload = {
  prompt?: string | null;
  generatedAt?: string;
  title?: string;
  query?: string;
  models?: GeneratedTypeImage[];
};

type Latest = {
  runId: string;
  updatedAt: string;
};
```
