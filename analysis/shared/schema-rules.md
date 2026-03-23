# Schema Rules for Analysis Outputs

## 通用原则

- 每个维度输出都必须尽量是稳定的 JSON 结构，不依赖自由发挥字段名。
- 如果某字段是数组，就优先输出数组，不要有时输出字符串、有时输出数组。
- 如果某字段是对象，就保持 key 语义固定，不要换同义字段名。
- 如果模型信息不足，应输出保守结论，而不是改结构。

## 维度输出约束

- `festival-traits`：应聚焦节点/主题特征，不输出配色或字体方案。
- `audience`：应聚焦用户特征、阅读场景、信息优先级，不输出视觉方案。
- `commerce-strategy`：应聚焦转化逻辑和信息层级，不输出具体颜色/字体 token。
- `color-strategy`：应输出 `colorReasoning[]` 和 `palette`，并保证 `palette.colors` 是稳定数组。
- `typography-strategy`：应输出 `typographyReasoning[]` 和 `typography`，并保证 `options` 为稳定数组。

## Synthesizer 约束

- 最终 `brief.json` 必须保持兼容旧结构。
- `analysisProcess` 应主要来自各维度结果，而不是重新自由生成一套新结构。
- `strategy` 可以综合多维推理，但字段名必须稳定。
- `palette` 与 `typography` 应优先复用对应维度结果，而不是重新改写结构。
