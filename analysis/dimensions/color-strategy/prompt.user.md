分析该设计查询的色彩系统。

Context:
{{contextJson}}

Knowledge:
{{knowledgeText}}

按此 schema 返回严格 JSON：
{{schemaJson}}

规则：
- 用中文填写 value，key 与 schema 保持完全一致。
- 只输出当前维度允许的字段，不要补充字体搭配、版式建议、海报映射或旧式电商功能角色说明。
- 优先依据 context / assets / upstream；无充分证据时做低置信保守推断。
- 色彩分析重点是：两种分析视角 -> 两套主种子色推荐 -> 两套 HCT / Material 风格主题系统。
- `colorReasoning`：1-3 条，总结为什么需要同时提供两套主色分析路径；每条尽量不超过 32 个字。
- `paletteOptions` 必须输出两项：
  1. `user-intent`：完全从用户需求出发
  2. `commerce-intent`：用户需求结合电商销售特征
- 两项都必须包含：`id`、`label`、`analysisLens`、`reasoning`、`palette`。
- `reasoning`：1-3 条，说明该视角下为什么会导向这个种子色与主题结构。
- 两套方案的分析角度必须明显不同，但都不能违背用户需求本身。
- `palette.colorIntent` 需要总结：情绪关键词、品牌信号、总体方向。
- `palette.seedColor` 必须给出：名称、hex、可选 oklch、推荐原因。
- `palette.seedColor.hex` 必须是稳定、可直接使用的 7 位十六进制格式（`#RRGGBB`）。不要输出渐变、色号范围、近似描述或带透明度的值。
- 每套方案都只输出一个主种子色，不要在单个方案里再给多个候选色。
- `palette.seedColor.name` 需要是清晰可读的颜色名称，不要只写抽象风格词。
- `palette.seedColor.reason` 需要明确说明：为什么这个颜色适合作为后续主题系统生成的输入。
- `palette.themeModel` 需要明确说明采用的是 HCT / Material Theme Builder 风格逻辑，以及该系统如何强调可读性与一致性。
- `palette.rolePalettes`、`lightScheme`、`darkScheme`、`cssVariables` 按 schema 填写。
- `selectedPaletteId` 默认输出 `user-intent`。
- 不要输出 `previewZones`、`applyTo`、`combinations` 这类旧结构。
- 不要把结果缩减成少量离散色卡；要强调“系统”而不是“几张色片”。
