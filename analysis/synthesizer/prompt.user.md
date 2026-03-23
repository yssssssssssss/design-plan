将以下分析结果合成为最终设计简报。

Context:
{{contextJson}}

Dimension outputs:
{{outputsJson}}

按此 schema 返回严格 JSON：
{{schemaJson}}

规则：
- 用中文填写 value，key 与既有 brief.json / schema 保持完全一致。
- 必需顶层 key：`title`、`strategy`、`analysisProcess`、`palette`、`typography`、`keywords`、`philosophy`。
- 不新增、不改名顶层 key。
- `analysisProcess.festivalTraits` 来自 festival-traits。
- `analysisProcess.audience` 来自 audience。
- `analysisProcess.commerceStrategy` 来自 commerce-strategy。
- `analysisProcess.colorReasoning` 来自 color-strategy。
- `analysisProcess.typographyReasoning` 来自 typography-strategy。
- `paletteOptions` 保持 color-strategy 的双方案结构，优先保留：
  - `id`
  - `label`
  - `analysisLens`
  - `reasoning`
  - `palette`
- `selectedPaletteId` 优先沿用 color-strategy 的当前默认值。
- `palette` 保持当前默认选中方案对应的对象结构，优先保留：
  - `systemName`
  - `designIntent`
  - `colorIntent`
  - `seedColor`
  - `themeModel`
  - `rolePalettes`
  - `lightScheme`
  - `darkScheme`
  - `cssVariables`
- 不要把 `palette` 或 `paletteOptions` 压缩回旧的 token 色卡 / previewZones / 电商功能映射结构。
- `typography` 保持 typography-strategy 的对象结构。
- `strategy` 需要跨维度综合，不要机械拷贝上游原句。
- `analysisProcess.*` 优先沿用上游要点，不再无谓扩写。
- `evidenceFromAssets` 从 context.resultsSample 中尽力提炼，最多 3 条。
- `keywords` 最多 8 个短词。
- `strategy.motion` 最多 3 条。
- `strategy.enKeywords` 最多 6 个短词。
- `philosophy` 仅 1 句，尽量不超过 32 个字。
- 输出 JSON only。
