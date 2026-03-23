# Color System Refactor Spec

这份文档用于定义 `design-plan` 色彩板块的下一轮重构方向。

目标不是微调现有色卡，而是把当前偏“电商功能映射 / 模拟海报应用”的色彩板块，重构为一个基于**用户需求语义 + 种子色推荐 + HCT / Material Theme Builder 逻辑**的动态色彩系统。

---

## 一、重构目标

### 新目标
色彩板块需要实现：

1. 基于用户需求（query / brief 语义）分析色彩意图
2. 推荐一个主色调 / 种子色（seed color）
3. 参考 **Material Theme Builder** 的方法，用种子色生成完整主题系统
4. 输出结构从“颜色列表 + 电商映射”改为“种子色 + 主题角色 + tone 系统 + 可访问性说明”
5. Web 页面展示重点从“模拟海报映射”改为“色彩系统架构展示”

---

## 二、明确不再作为核心目标的内容

这次重构后，色彩板块**不再以以下内容为核心**：

- 将颜色映射到模拟海报 / 模拟电商 UI
- CTA / 价格 / 标题 / 信息块等电商功能映射
- `previewZones` 作为主要展示方式
- “用在按钮 / 用在 price / 用在 card” 这类应用导向型说明

这些内容如果未来保留，也应该降为附属说明，而不是色彩系统本体。

---

## 三、理论框架

本次重构采用的理论框架：

### 1. 用户需求驱动
从 query 或需求描述中抽取：
- 情绪关键词
- 品牌气质
- 场景语义
- 视觉预期

### 2. 种子色驱动
根据语义分析，优先推荐：
- 一个主种子色（seed color）
- 必要时可扩展为多个候选种子色，但默认以单种子色为主

### 3. HCT / Material Theme Builder 逻辑
采用 Google Material Theme Builder 的系统性思路：
- 从种子色派生完整调色板
- 以角色化 palette 替代离散色卡
- 保证系统一致性与可读性

### 4. OKLCH 作为实现层描述
在逻辑上以 HCT / Material 主题生成方式为主，必要时使用 OKLCH 作为：
- 输出解释
- CSS 实现层描述
- 色值参考表达

---

## 四、重构后的色彩板块逻辑

新色彩板块建议拆成 4 层：

### Layer 1：Color Intent
从用户需求中提取色彩意图。

输出重点：
- 情绪关键词
- 品牌信号
- 风格方向
- 主色推荐原因

### Layer 2：Seed Color Recommendation
基于 Color Intent 推荐一个主种子色。

输出重点：
- 种子色名称
- Hex
- 可选 OKLCH
- 推荐原因

### Layer 3：Theme Role System
基于种子色生成完整主题角色。

建议至少包含：
- primary
- secondary
- tertiary
- neutral
- neutral-variant
- error

### Layer 4：Accessibility / System Notes
提供系统层说明，而不是功能映射说明。

输出重点：
- 该主题如何保证层次与可读性
- 为什么 neutral / on-colors / role palettes 是必要的
- 为什么这是一套可扩展系统，而不是孤立色卡

---

## 五、目标数据结构（新 palette 方向）

建议将 `brief.palette` 从旧结构迁移为更接近下面的结构：

```json
{
  "palette": {
    "systemName": "Calm Trust HCT Theme",
    "designIntent": "以冷静可信的青蓝色为种子色，构建稳定、现代、无障碍的动态主题系统。",
    "seedColor": {
      "name": "Cool Teal",
      "hex": "#2F6F6D",
      "oklch": "oklch(...)",
      "reason": "兼具理性可信与现代感，适合作为主种子色"
    },
    "themeModel": {
      "method": "Material Theme Builder / HCT-inspired",
      "accessibility": "system-generated accessible color roles"
    },
    "rolePalettes": [
      {
        "role": "primary",
        "description": "主题主色族，承担品牌识别与主要操作强调",
        "tones": [
          { "tone": 0, "hex": "#..." },
          { "tone": 10, "hex": "#..." },
          { "tone": 20, "hex": "#..." },
          { "tone": 30, "hex": "#..." },
          { "tone": 40, "hex": "#..." },
          { "tone": 50, "hex": "#..." },
          { "tone": 60, "hex": "#..." },
          { "tone": 70, "hex": "#..." },
          { "tone": 80, "hex": "#..." },
          { "tone": 90, "hex": "#..." },
          { "tone": 95, "hex": "#..." },
          { "tone": 99, "hex": "#..." },
          { "tone": 100, "hex": "#..." }
        ]
      },
      {
        "role": "secondary",
        "description": "辅助色族，用于支撑层次与次重点",
        "tones": []
      },
      {
        "role": "tertiary",
        "description": "补充表达色族，用于增加视觉丰富度",
        "tones": []
      },
      {
        "role": "neutral",
        "description": "中性色族，用于背景与大面积界面结构",
        "tones": []
      },
      {
        "role": "neutral-variant",
        "description": "带轻微色相倾向的中性色族，用于边框与容器区分",
        "tones": []
      },
      {
        "role": "error",
        "description": "错误语义色族",
        "tones": []
      }
    ],
    "lightScheme": {
      "primary": "#...",
      "onPrimary": "#...",
      "primaryContainer": "#...",
      "onPrimaryContainer": "#...",
      "secondary": "#...",
      "onSecondary": "#...",
      "surface": "#...",
      "onSurface": "#..."
    },
    "darkScheme": {
      "primary": "#...",
      "onPrimary": "#...",
      "primaryContainer": "#...",
      "onPrimaryContainer": "#...",
      "secondary": "#...",
      "onSecondary": "#...",
      "surface": "#...",
      "onSurface": "#..."
    },
    "cssVariables": {
      "--md-sys-color-primary": "#...",
      "--md-sys-color-on-primary": "#...",
      "--md-sys-color-surface": "#..."
    }
  }
}
```

---

## 六、分析层重构要求

### 1. `color-strategy` 维度需要从“功能映射”转向“系统生成”
应重点输出：
- 用户需求语义对应的色彩意图
- 种子色建议
- HCT / Material 风格主题角色
- 系统说明

不应再把重点放在：
- 价格色
- CTA 色
- headline / body / info block 角色映射
- 电商 UI 区域用色说明

### 2. 建议增加维度专属知识库
建议新增目录：

```txt
analysis/dimensions/color-strategy/knowledge/
```

建议加入的知识方向：
- Material Theme Builder / HCT 基础说明
- 种子色与主题角色关系
- neutral / neutral-variant 的作用
- light / dark scheme 的基本逻辑
- 系统化主题生成与可访问性原则

### 3. schema 要支持 richer theme fields
新的 `color-strategy/schema.json` 应支持：
- color intent
- seed color
- role palettes
- tone arrays
- light/dark schemes
- css token export（可选）

---

## 七、synthesizer 重构要求

synthesizer 需要从旧的 palette 承接方式转向新的 palette 结构。

重点是：
- 不要再把色彩结果压扁回“少量 token + usage + previewZones”
- 要保留 seed color、role palettes、schemes 这些 richer fields
- `brief.palette` 应成为“动态主题系统”对象，而不是“应用提示集合”

需要同步检查：
- `analysis/synthesizer/prompt.user.md`
- `analysis/synthesizer/schema.json`
- `scripts/synthesize-brief.mjs`
- `scripts/lib/normalize-analysis.mjs`

---

## 八、前端展示重构要求

### 新展示目标
Web 页面中的色彩板块应展示：

1. **Color Strategy Summary**
   - 用户需求 → 主色调推荐 → 设计意图

2. **Seed Color**
   - 种子色名称 / Hex / 推荐原因

3. **Theme Role Palettes**
   - primary / secondary / tertiary / neutral / neutral-variant / error
   - 每个 role 下的 tone scale

4. **Light / Dark Scheme Preview（结构展示即可）**
   - 不需要映射到模拟海报
   - 只需要清晰展示 token 关系

5. **CSS Variables / Export（可选）**
   - 作为工程化输出能力

### 不再作为主展示方式
- 模拟海报区
- 电商卡片映射
- `previewZones`
- CTA / headline / price 用色演示

---

## 九、实施顺序（推荐）

### Phase 1：定义与对齐
- 完成这份 spec
- 对齐新的 palette 数据结构

### Phase 2：改 `color-strategy`
- 增加知识库
- 重写 `prompt.system.md`
- 重写 `prompt.user.md`
- 重写 `schema.json`

### Phase 3：改 synthesizer
- 改 palette 承接结构
- 保留 richer fields

### Phase 4：改前端展示
- 去掉模拟海报式映射
- 改为 HCT / Material 主题系统展示

### Phase 5：单维验证
- 使用已有 run
- 只重跑 `color-strategy`
- 检查 `brief.json`
- 再看前端效果

---

## 十、单维验证方式

修改 `color-strategy` 后，优先使用：

```bash
node skills/design-plan/scripts/run-single-dimension.mjs <runId> color-strategy --force --with-brief
```

重点检查：
- `history/<runId>/analysis/color-strategy.json`
- `history/<runId>/brief.json`
- `moodboard_2026` 的色彩板块渲染结果

---

## 十一、重构成功的判断标准

本轮重构完成后，色彩板块应满足：

1. 能从用户需求中明确推荐一个主种子色
2. 色彩结果不再是离散色卡，而是主题角色系统
3. 输出结构能体现 HCT / Material Theme Builder 思路
4. Web 页面展示重点是系统架构，而不是模拟海报用途
5. 不再依赖电商功能映射作为色彩板块的核心价值

---

## 十二、后续扩展空间

未来如果还要继续增强，可以考虑：
- 在 palette 中加入多种种子色候选比较
- 加入更细的 tone explanation
- 引入 APCA 级别的更细粒度无障碍说明
- 输出更完整的 Web / Android / Flutter theme token
