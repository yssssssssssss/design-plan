# Extending Dimensions

这份文档专门说明如何扩展 `analysis/` 里的维度系统，包括：

1. 如何理解当前维度架构
2. 如何给单个维度添加知识库
3. 如何修改单个维度的 prompt
4. 如何新增一个维度
5. 如何安全测试单维修改

目标不是重写整条链路，而是让你可以在**不破坏现有系统**的前提下，稳定扩维。

---

## 一、当前维度系统怎么运作

当前设计不是“一个大 prompt 直接产出所有 brief 字段”，而是：

1. 根据 `context.json` 准备统一输入
2. 按配置依次执行多个维度
3. 每个维度独立产出自己的 JSON
4. 最后由 synthesizer 合成为 `brief.json`

当前已有维度：
- `festival-traits`
- `audience`
- `commerce-strategy`
- `color-strategy`
- `typography-strategy`

相关目录：

```txt
analysis/
  config/
    dimensions.json
  dimensions/
    <dimension-id>/
      prompt.system.md
      prompt.user.md
      schema.json
  shared/
    knowledge/
    schema-rules.md
  synthesizer/
    prompt.system.md
    prompt.user.md
    schema.json
```

---

## 二、每个维度的最小组成

一个维度至少应有：

```txt
analysis/dimensions/<dimension-id>/
  prompt.system.md
  prompt.user.md
  schema.json
```

### `prompt.system.md`
用于定义：
- 角色
- 职责边界
- 输出要求
- 风格限制
- 禁止事项

### `prompt.user.md`
用于定义：
- 具体输入结构
- 使用哪些上下文
- 使用哪些知识
- 重点分析什么
- 具体输出任务

### `schema.json`
用于定义：
- 这个维度输出的数据结构
- 必填字段
- 字段类型
- 层级关系

推荐优先保证 schema 清晰，再优化 prompt。

---

## 三、什么时候应该加“维度专属知识库”

如果某些知识：
- 只对一个维度特别重要
- 放到 shared 会让别的维度变重
- 是某个维度需要长期稳定调用的背景知识

那就应该放成维度专属知识。

例如：

### 适合给 `typography-strategy` 的专属知识
- 中文电商标题结构
- banner 层级排版模式
- 中文字体气质与适用场景
- 移动端标题可读性规则

### 适合给 `color-strategy` 的专属知识
- 电商 CTA 色角色分工
- 价格色/促销色策略
- 节日活动中的主辅色配比规则

### 适合给 `commerce-strategy` 的专属知识
- 活动利益点表达框架
- 电商场景中的转化钩子模式
- 节点型 campaign 的信息组织策略

---

## 四、如何给单个维度添加知识库

### 推荐目录结构

```txt
analysis/dimensions/<dimension-id>/knowledge/
  xxx.compact.md
  yyy.compact.md
```

例如：

```txt
analysis/dimensions/typography-strategy/knowledge/
  chinese-ecommerce-typography.compact.md
  banner-layout-patterns.compact.md
```

---

### 推荐写法
知识文件建议写成：
- 结构化
- 短小
- 可直接嵌入 prompt
- 避免长篇背景叙事

推荐格式：

```md
# Chinese Ecommerce Typography

## Goals
- Fast scan
- Strong hierarchy
- Mobile readability

## Patterns
- Title: short, high contrast, large weight
- Subtitle: benefit / timing / gift hook
- Body: stable Chinese sans or serif depending on tone

## Avoid
- Decorative heading + decorative body together
- Too many weight jumps
- Thin strokes for small mobile text
```

---

### 添加后的接入方式

通常有两种接入方法：

#### 方法 A：直接在 `prompt.user.md` 中引用
适合当前 prompt 组装逻辑已经会把该知识注入模板。

#### 方法 B：在维度执行逻辑里显式拼接
如果当前实现没有自动读取维度知识目录，就需要在：
- `scripts/run-analysis-dimension.mjs`
- 或相关 prompt 组装逻辑

里把这些文件读出来并拼进 user prompt。

推荐原则：
- 通用知识走 shared
- 维度知识走 dimension-local
- 不要把所有知识都塞进一个大 prompt

---

## 五、什么时候改 `prompt.system.md`

当你要调整的是“这个维度应该如何思考”时，改 system prompt。

典型场景：
- 想强化角色定位
- 想限制分析边界
- 想要求更强结构化
- 想禁止空话、泛话、审美废话
- 想强调商业优先 / 转化优先 / 节日语义优先

例如：
- 不要只说“高级、时尚、温暖”
- 必须输出可执行设计策略
- 结论必须对电商场景有落地性

---

## 六、什么时候改 `prompt.user.md`

当你要调整的是“给模型喂什么信息、让它重点看什么”时，改 user prompt。

典型场景：
- 想新增输入字段
- 想让模型看到更多证据摘要
- 想把上游维度结果带进来
- 想加入新知识块
- 想要求更具体的输出任务

例如：
- 加入截图证据摘要
- 加入 query 的语义拆解
- 加入上游 `festival-traits` 或 `audience` 结果
- 加入维度专属知识块

---

## 七、改单个维度时的推荐顺序

推荐顺序如下：

### 1. 先看 schema 是否合理
先问自己：
- 当前输出结构是否足够承载我想要的新结论？
- 有没有字段太松或太少？

如果 schema 不合理，先改 schema，再改 prompt。

### 2. 再补知识
如果问题是模型“知识不够”或“判断不稳”，先补知识库。

### 3. 再调 prompt
如果问题是模型方向不对、废话多、重点不准，再调：
- `prompt.system.md`
- `prompt.user.md`

### 4. 最后检查 synthesizer
如果单维结果已经很好，但最终 `brief.json` 没反映出来，就去看 synthesizer。

---

## 八、如何安全测试单个维度修改

不要每次都从抓取开始。

优先使用单维重跑：

```bash
node skills/design-plan/scripts/run-single-dimension.mjs <runId> <dimensionId> --force --with-brief
```

例如：

```bash
node skills/design-plan/scripts/run-single-dimension.mjs 2026-03-11_15-30-32_开工季-海报_2e6682 typography-strategy --force --with-brief
```

这会带来几个好处：
- 不用重新抓图
- 不用整条链路重跑
- 能快速验证某个 prompt / 知识改动是否有效
- 能直接看到 `brief.json` 是否同步变好

---

## 九、单维修改后应该检查什么

修改后建议至少检查三层结果：

### 1. 维度原始输出
看：

```txt
history/<runId>/analysis/<dimension-id>.json
```

重点检查：
- 是否符合 schema
- 是否更具体
- 是否减少空话
- 是否真正体现新知识

### 2. 最终 brief
看：

```txt
history/<runId>/brief.json
```

重点检查：
- synthesizer 是否吸收了该维度结果
- 是否映射到了正确字段

### 3. 前端页面效果
最终还应在 `moodboard_2026` 页面中看：
- 是否真正改善了展示模块
- 是否更符合预期视觉方向

---

## 十、如果要新增一个维度，推荐步骤

假设你要新增：
- `motion-strategy`
- `shape-language`
- `material-light`

推荐步骤如下：

### Step 1：创建维度目录

```txt
analysis/dimensions/<new-dimension>/
  prompt.system.md
  prompt.user.md
  schema.json
```

### Step 2：在 `analysis/config/dimensions.json` 注册
定义：
- `id`
- 执行顺序
- 依赖关系
- 启用状态

### Step 3：补维度专属知识（可选）

```txt
analysis/dimensions/<new-dimension>/knowledge/
```

### Step 4：确认 pipeline 能执行
检查：
- `scripts/run-analysis-pipeline.mjs`
- `scripts/run-analysis-dimension.mjs`
- 中间产物写入逻辑
- status/index 更新逻辑

### Step 5：接入 synthesizer
这是新增维度最关键的一步。

需要确保 synthesizer：
- 能读取新维度输出
- 能把它映射到 `brief.json`
- 不会把新维度结果丢掉

### Step 6：如有需要，再接前端展示
如果该维度最终需要 UI 展示，还要同步改：
- 前端消费逻辑
- 模块布局
- 视图映射

---

## 十一、shared knowledge 和 dimension knowledge 怎么取舍

### 放到 shared 的情况
当知识：
- 多个维度都需要
- 是通用原则
- 会长期跨维复用

例如：
- 电商设计通用原则
- 通用字体原则
- 通用色彩系统原则

### 放到单维 knowledge 的情况
当知识：
- 非常具体
- 只对一个维度有意义
- 放到 shared 会让别的维度噪音变大

例如：
- 中文促销标题排版
- 价格色策略
- 节点 campaign 结构套路

---

## 十二、维护时的几个关键原则

### 1. 不要把复杂度全推给 prompt
优先把结构做清楚：
- schema
- 维度边界
- 知识组织

### 2. schema 比 prompt 更稳定
如果 schema 太松，模型很容易漂；如果 schema 清晰，prompt 更容易收敛。

### 3. 单维可测试是这个架构最大的价值之一
既然已经有：
- 单维重跑
- 断点续跑
- 中间产物落盘

就应该优先利用它们，而不是每次全链路重跑。

### 4. synthesizer 是最终落地层
很多时候不是单维分析弱，而是 synthesizer 没有把单维结果正确转成最终 brief。

### 5. shared 不要无限膨胀
shared knowledge 过大，会让所有维度都变重；尽量保持 shared 精简。

---

## 十三、推荐的实际操作模式

### 如果你要增强 Typography
建议：
1. 在 `analysis/dimensions/typography-strategy/knowledge/` 增加中文电商排版知识
2. 微调 `prompt.user.md`
3. 单维重跑 `typography-strategy`
4. 检查 `brief.json` 是否吸收
5. 必要时调整 synthesizer

### 如果你要增强 Color
建议：
1. 在 `analysis/dimensions/color-strategy/knowledge/` 增加节日电商配色规则
2. 微调 `prompt.user.md`
3. 单维重跑 `color-strategy`
4. 检查 `palette` 与 `colorReasoning`
5. 必要时调整 synthesizer

### 如果你要新增维度
建议：
1. 先定义职责边界
2. 再设计 schema
3. 再写 prompt
4. 再补知识
5. 再接入 synthesizer
6. 最后接前端

顺序不要反过来。
