# Design Plan Analysis Pipeline (B1)

## 当前状态

本次改造已将原先的单次 brief 生成，拆成 5 个独立分析维度：

- `festival-traits`
- `audience`
- `commerce-strategy`
- `color-strategy`
- `typography-strategy`

之后通过 synthesizer 合并为兼容旧格式的 `brief.json`。

当前已具备：

- 维度依赖配置化
- 中间产物落盘
- 断点续跑
- 单维重跑
- `status.json` 状态跟踪
- 结果 normalize（维度输出与 final brief）

---

## 目录结构

```txt
analysis/
  shared/knowledge/
  dimensions/
    <dimension>/
      prompt.system.md
      prompt.user.md
      schema.json
      knowledge/*.md
  synthesizer/
    prompt.system.md
    prompt.user.md
    schema.json
```

---

## 中间产物

每次 run 会在 `history/<runId>/` 下写出：

- `context.json`
- `analysis/festival-traits.json`
- `analysis/audience.json`
- `analysis/commerce-strategy.json`
- `analysis/color-strategy.json`
- `analysis/typography-strategy.json`
- `analysis/index.json`
- `brief.json`

---

## 断点续跑

如果主流程在后半段中断，可使用：

```bash
node skills/design-plan/scripts/resume-analysis.mjs <runId>
```

它会：

1. 复用已成功写出的维度结果
2. 只补跑缺失或失败的维度
3. 重新生成 `analysis/index.json`
4. 重新生成最终 `brief.json`

---

## 单维重跑

如果你只想重跑一个维度，可使用：

```bash
node skills/design-plan/scripts/run-single-dimension.mjs <runId> <dimensionId>
```

例如：

```bash
node skills/design-plan/scripts/run-single-dimension.mjs 2026-03-11_15-30-32_开工季-海报_2e6682 typography-strategy --force --with-brief
```

参数说明：

- `--force`：即使已有结果也强制重跑该维度
- `--with-brief`：维度跑完后立即刷新 `brief.json`

---

## 状态文件

每次分析会写入：

- `history/<runId>/analysis/status.json`

当前会记录：

- 每个维度的状态：`running / done / reused / error`
- 每个维度的更新时间和依赖
- `brief` 的状态：`pending / running / done / error`

---

## 当前已知限制

- `build-moodboard.mjs` 在某些长执行情况下仍可能在后半段被外部 SIGTERM。
- 当前已通过降低后半段 token + 增加 resume 能力缓解这一问题。
- 如果未来还需进一步增强稳定性，可继续做：
  - 自动跳过已完成维度
  - 更细粒度超时控制
  - 更强的 prompt 压缩/摘要
```
