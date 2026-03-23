# Design Plan 项目框架总结

这份文档面向维护者 / 二次开发者，重点说明：

1. 项目整体框架怎么运作
2. 各个分析维度是怎么实现的
3. 如果要针对单个维度添加知识库、修改 prompt，应该怎么做

---

## 一、项目整体结构

当前 `skills/design-plan` 可以理解为一个三层系统：

### 1. 证据采集层
负责从设计站点抓搜索结果、截图、产出原始证据。

主要文件：
- `scripts/run.mjs`
- `scripts/build-moodboard.mjs`
- `scripts/auto-campaign.mjs`
- `scripts/auto-campaign-batch.mjs`
- `scripts/scrape-cdp.mjs`
- `scripts/playwright-cdp-scrape.mjs`

主要产物：
- `history/<runId>/results.json`
- `history/<runId>/skipped.json`
- `history/<runId>/screenshots/*.png`

---

### 2. 分析生成层
负责把：
- query
- 抓取证据
- 维度知识
- prompt 模板

组合起来，逐维分析，再合成为最终 `brief.json`。

主要文件：
- `analysis/`
- `scripts/build-context.mjs`
- `scripts/run-analysis-pipeline.mjs`
- `scripts/run-analysis-dimension.mjs`
- `scripts/run-single-dimension.mjs`
- `scripts/resume-analysis.mjs`
- `scripts/resume-analysis-lib.mjs`
- `scripts/synthesize-brief.mjs`
- `scripts/lib/normalize-analysis.mjs`
- `scripts/lib/brief-model.mjs`

---

### 3. 展示层
负责把结果展示成 moodboard web 页面。

主要目录：
- `moodboard_2026/`

它消费的数据包括：
- `history/<runId>/...`
- `moodboard_2026/client/public/history/<runId>/...`
- `campaign_index.json`
- `strategy-visuals.json`

---

## 二、分析层的核心设计

分析层不是“一个大 prompt 直接生成所有结果”，而是：

> 先拆成多个独立维度分析，再由 synthesizer 汇总成最终 brief。

这种设计的优势：
- 每个维度职责更清晰
- 更容易局部重跑
- 更容易调 prompt
- 更容易给单个维度加专属知识库
- 更容易控制输出格式与稳定性

---

## 三、当前分析维度

当前已有 5 个维度：

- `festival-traits`
- `audience`
- `commerce-strategy`
- `color-strategy`
- `typography-strategy`

### 维度总配置
位于：
- `analysis/config/dimensions.json`

这个文件用于定义：
- 有哪些维度
- 维度顺序 / 依赖关系
- 是否启用
- 编排层面的约束

### 每个维度的目录结构

路径模式：

```txt
analysis/dimensions/<dimension-id>/
  prompt.system.md
  prompt.user.md
  schema.json
```

每个维度至少有三件套：

#### `prompt.system.md`
定义该维度的：
- 系统角色
- 任务边界
- 输出约束
- 禁止事项

#### `prompt.user.md`
定义该维度的实际输入模板，通常会把：
- query
- nodeName
- 证据摘要
- 上游维度结果
- 知识库摘要

拼成 user prompt。

#### `schema.json`
定义该维度期望输出的数据结构。

它直接影响：
- 模型输出稳定性
- normalize 可行性
- synthesizer 是否容易消费

---

## 四、共享知识与 synthesizer

### 共享知识库
位于：

```txt
analysis/shared/knowledge/
```

当前包含：
- `color-systems.compact.md`
- `ecommerce-design-principles.compact.md`
- `typography.compact.md`

适合放：
- 跨维度共用的设计原则
- 电商设计通用认知
- 配色 / 字体的基础方法论

### 共享规则
- `analysis/shared/schema-rules.md`

适合放：
- JSON 输出约束
- 字段完整性要求
- 统一风格边界

### synthesizer
位于：

```txt
analysis/synthesizer/
  prompt.system.md
  prompt.user.md
  schema.json
```

它的作用不是重新分析，而是：

> 把多个维度输出整合成最终 `brief.json`

通常会汇总出：
- `strategy`
- `analysisProcess`
- `palette`
- `typography`
- `keywords`
- `philosophy`
- `title`

---

## 五、运行链路

### Step 1：构建上下文
- `scripts/build-context.mjs`

负责：
- 读取 query
- 读取抓取结果
- 组织证据样本
- 生成统一分析输入

典型产物：
- `history/<runId>/context.json`

### Step 2：逐维执行
- `scripts/run-analysis-pipeline.mjs`
- `scripts/run-analysis-dimension.mjs`

执行逻辑大致是：
1. 读取 `dimensions.json`
2. 按依赖顺序执行维度
3. 每个维度加载自己的 prompt / schema / 知识
4. 调模型生成 JSON
5. 写入中间结果

典型中间产物：
- `history/<runId>/analysis/<dimension>.json`
- `history/<runId>/analysis/index.json`
- `history/<runId>/analysis/status.json`

### Step 3：合成最终 brief
- `scripts/synthesize-brief.mjs`

读取：
- `context.json`
- 各维度输出
- synthesizer 的 prompt/schema

最终写出：
- `history/<runId>/brief.json`

### Step 4：发布到前端目录
- `scripts/build-moodboard.mjs`

会把：
- `brief.json`
- `meta.json`
- `results.json`
- `skipped.json`
- `screenshots/`

同步到：
- `moodboard_2026/client/public/history/<runId>/`

---

## 六、各维度的实现职责

### 1. `festival-traits`
作用：
- 抽取节日 / 活动的情绪核、文化语义、视觉气质基础

主要回答：
- 这个节日的情绪是什么？
- 它的视觉天然联想是什么？

通常影响：
- `philosophy`
- `strategy.coreMindset`
- `strategy.visualTone`
- `keywords`

本质上，它在建立整条设计方向的“风格基座”。

---

### 2. `audience`
作用：
- 定义目标人群、阅读方式、审美偏好、信息接受习惯

主要回答：
- 这套设计是给谁看的？
- 用户更吃情绪氛围还是利益点命中？

通常影响：
- 文案语气
- 信息密度
- 字体可读性
- CTA 强度
- 版式疏密

本质上，它让“视觉方向”真正指向具体用户。

---

### 3. `commerce-strategy`
作用：
- 定义电商转化策略，而不只是做漂亮图

主要回答：
- 应该强调价格、赠礼、品质感还是场景感？
- 页面该快读还是沉浸？

通常影响：
- `strategy.scenarioFocus`
- `strategy.copyTone`
- `strategy.typographyLayout`
- palette 强调色角色
- typography 的转化结构

本质上，它把设计方向与商业目标绑定。

---

### 4. `color-strategy`
作用：
- 生成可执行的配色系统

主要回答：
- 主色 / 辅色 / CTA 色 / 正文色如何分工？
- 为什么是这组色？

通常影响：
- `palette.name`
- `palette.colors`
- `palette.combinations`
- `palette.previewZones`
- `analysisProcess.colorReasoning`

本质上，它把节日情绪与电商功能翻译成色彩系统。

---

### 5. `typography-strategy`
作用：
- 生成字体与版式策略，而不只是推荐字体名

主要回答：
- 标题 / 正文字体为什么这么配？
- 更适合 editorial、conversion、premium 还是别的版式结构？

通常影响：
- `typography.heading/body/options`
- `analysisProcess.typographyReasoning`
- `strategy.typographyLayout`
- 前端 Typography 展示模块

本质上，它把视觉语气、信息效率、场景需求翻译成字体与排版策略。

---

## 七、如果要给单个维度添加知识库，应该怎么做

### 情况 A：增加维度专属知识
例如：
- 想让 `typography-strategy` 更懂中文电商排版
- 想让 `color-strategy` 更懂节日电商 CTA 配色

推荐做法：

```txt
analysis/dimensions/<dimension-id>/knowledge/
  xxx.compact.md
```

例如：

```txt
analysis/dimensions/typography-strategy/knowledge/
  chinese-ecommerce-typography.compact.md
  banner-layout-patterns.compact.md
```

然后在该维度的 `prompt.user.md` 或维度执行逻辑里把这些知识拼进去。

### 原则
- 维度专属知识放维度目录
- 跨维度通用知识放 `analysis/shared/knowledge/`
- 知识尽量结构化、压缩，不要写成长篇散文

### 推荐知识写法

```md
# Chinese Ecommerce Typography

## Goals
- Fast scan
- Strong hierarchy
- Mobile readability

## Patterns
- Title: short, high contrast, large weight
- Subtitle: benefits / timing / gift hook
- Body: stable Chinese sans or serif depending on tone

## Avoid
- Decorative heading + decorative body together
- Too many weight jumps
- Thin strokes for small mobile text
```

---

## 八、如果要修改某个维度的 prompt，应该怎么做

### 改 `prompt.system.md`
适用于你想改：
- 角色定义
- 任务边界
- 输出风格
- 禁止事项
- 结构化要求

例如：
- 更强调不要泛泛而谈
- 更强调必须输出可执行设计策略
- 更强调电商转化优先

### 改 `prompt.user.md`
适用于你想改：
- 输入组织方式
- 哪些上下文喂给模型
- 证据如何呈现
- 知识如何拼接
- 模型应该重点关注什么

例如：
- 增加 evidence 摘要
- 增加上游维度结果
- 加入新的知识片段
- 增加具体输出任务说明

---

## 九、如果要新增一个维度，应该怎么做

假设新增：
- `motion-strategy`
- `shape-language`
- `material-light`

基本步骤：

### 1. 新建维度目录

```txt
analysis/dimensions/<new-dimension>/
  prompt.system.md
  prompt.user.md
  schema.json
```

### 2. 在 `analysis/config/dimensions.json` 中注册
定义：
- id
- 顺序
- 依赖关系

### 3. 给维度准备 schema
确保输出结构稳定，不要太松。

### 4. 如有必要，加入维度专属知识

```txt
analysis/dimensions/<new-dimension>/knowledge/
```

### 5. 确认 pipeline 会执行它
检查：
- `run-analysis-pipeline.mjs`
- `run-analysis-dimension.mjs`
- 状态写入逻辑

### 6. 修改 synthesizer
让 synthesizer 知道如何消费该维度输出，并映射到最终 `brief.json`。

这是新增维度时最容易漏的一步。

---

## 十、推荐的单维修改工作流

如果你要调某个维度，例如 `typography-strategy`，推荐这样做：

### 1. 修改知识 / prompt / schema
改：
- `analysis/dimensions/typography-strategy/prompt.system.md`
- `analysis/dimensions/typography-strategy/prompt.user.md`
- 需要时新增 `knowledge/*.md`
- 需要时调整 `schema.json`

### 2. 对已有 run 做单维重跑

```bash
node skills/design-plan/scripts/run-single-dimension.mjs <runId> typography-strategy --force --with-brief
```

这样无需从抓取层重跑。

### 3. 检查结果
重点看：
- `history/<runId>/analysis/typography-strategy.json`
- `history/<runId>/brief.json`
- 前端 Typography 板块效果

### 4. 必要时调整 synthesizer
如果维度输出已经变好，但最终 brief 没吸收好，则需要改：
- `analysis/synthesizer/prompt.user.md`
- `analysis/synthesizer/schema.json`

---

## 十一、维护建议

### 1. 不要把所有知识都塞进 shared
shared 只放通用原则。太具体的知识应放到维度目录。

### 2. schema 比 prompt 更重要
如果 schema 太松，输出会漂。想要稳定结果，schema 必须清晰。

### 3. 优先使用单维重跑
项目已经支持单维重跑，应优先利用，而不是每次都从抓取开始。

### 4. synthesizer 是最终落地层
如果单维结果很好，但页面效果一般，问题不一定在维度本身，也可能在 synthesizer 映射不充分。

---

## 十二、推荐的后续方向

如果要继续强化该项目，推荐优先：

### Typography 方向
- 增加维度专属知识库
- 强化中文电商排版 / banner 结构知识
- 单维重跑验证
- 必要时同步调 synthesizer

### Color 方向
- 增加节日电商 CTA / 价格色规则知识
- 强化配色角色与 preview zones 的一致性

### 新维度方向
- 新建维度目录
- 注册 config
- 接入 pipeline
- 接入 synthesizer
- 最后再接前端展示
