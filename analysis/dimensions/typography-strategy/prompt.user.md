分析该设计查询的字体策略。

Context:
{{contextJson}}

Knowledge:
{{knowledgeText}}

按此 schema 返回严格 JSON：
{{schemaJson}}

规则：
- 用中文填写 value，key 与 schema 保持完全一致。
- 只输出当前维度允许的字段，不要补充配色系统建议。
- 优先依据 context / assets / upstream；无充分证据时做低置信保守推断。
- 聚焦字体逻辑、阅读效率、信息层级，优先适配中文电商场景。
- `typographyReasoning`：1-3 条，说明受众阅读行为、信息密度、活动语气如何影响字体策略；每条尽量不超过 28 个字。
- 输出 1 组 base pairing 和 3 个 options。
- 每个 option 必须说明 why/whyItFits，单项尽量不超过 20 个字。
- 仅填写 schema 已有字段，不扩展新字段。
