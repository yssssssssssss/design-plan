# Design Plan 独立运行改造基线审计

更新时间：2026-03-23

## 1. 目标冻结

本轮改造的唯一主目标：

> 在 **macOS + Linux** 上，让项目以“源码工程”而非“个人 skill 环境碎片”的形式独立运行，且完整保留抓取、分析、图片生成、Web 展示能力，最终结果语义兼容旧项目。

约束：

- 不允许功能降级
- 必须保留 `agent-browser`
- 图片生成接口必须保留
- 允许目录与工程结构重组
- 允许迁移脚本，但旧数据必须可读
- 不引入 Docker

## 2. 当前系统拓扑估计

### 2.1 控制面

- 根目录 `scripts/*.mjs`
- `moodboard_2026/package.json` 中的 Web 构建/启动脚本
- `env.local`
- `~/.openclaw/openclaw.json`
- 浏览器 driver 参数（`agent` / `cdp` / `user` / `chrome-relay`）

### 2.2 数据面

- 抓取：`scripts/run.mjs`、`scripts/scrape-cdp-screenshot.mjs`、`scripts/scrape-openclaw-browser.mjs`
- 分析：`scripts/build-context.mjs`、`scripts/run-analysis-pipeline.mjs`、`scripts/synthesize-brief.mjs`
- 图片生成：`scripts/build-moodboard.mjs` 中内嵌逻辑、`moodboard_2026/server/typographyArt.ts`
- 展示：`moodboard_2026/client/*`、`moodboard_2026/server/index.ts`

### 2.3 状态面

- `history/<runId>/`
- `moodboard_2026/client/public/history/<runId>/`
- `moodboard_2026/client/public/design-plan/*.json`
- `reports/*`
- 环境配置与模型配置

## 3. 已确认的系统性问题

## 3.1 工程身份混乱：skill、应用、运行产物混杂

根目录既是 skill 目录，又承担实际应用代码与运行数据：

- 文档描述仍然把它当 `skills/design-plan`
- 运行结果直接写入本工程目录
- Web 发布目录与运行历史目录耦合

后果：

- 无法区分“源码事实源”和“运行态镜像”
- 新机器迁移时容易复制错对象
- 构建、发布、历史浏览职责混在一起

## 3.2 依赖管理双真相

当前依赖管理存在明显冲突：

- 根目录只有一个极简 `package.json`，仅声明 `playwright`
- `moodboard_2026/` 内部又是另一套完整 Node 应用
- 文档大量写 `npm install`
- Web 子项目却声明 `packageManager: pnpm`
- 当前本地 `node_modules` 状态与 lock 文件不一致，导致 Rollup 原生包缺失

直接表现：

- `npm run check` 可过
- `npm run build` 失败
- 构建对 shell 中实际 Node 版本敏感

## 3.3 运行时版本不稳定

已观察到同一机器上出现两套 Node 解析结果：

- 登录 shell：Node `v20.18.1`
- 非登录/另一环境：Node `v22.10.0`

而当前 Vite 版本要求：

- `20.19+` 或 `22.12+`

因此系统当前不是“稳定不可移植”，而是“连本机都存在版本歧义”。

## 3.4 配置耦合到个人目录

分析链路默认读取：

- `~/.openclaw/openclaw.json`

图片生成默认读取：

- 根目录 `env.local`

问题：

- 工程本身无法自描述
- 新环境没有你的 home 目录配置时，行为不确定
- 文档、脚本、运行时没有统一 preflight

## 3.5 主链中存在影子实现和重复逻辑

已确认至少存在以下重复：

- 图片生成逻辑同时出现在：
  - `scripts/build-moodboard.mjs`
  - `scripts/resume-generate-typography-art.mjs`
  - `moodboard_2026/server/typographyArt.ts`
- 浏览器能力同时存在：
  - `agent-browser`
  - Playwright CDP
  - `openclaw browser` bridge

这些能力没有统一 adapter/interface，意味着：

- 行为难以稳定
- 修一个入口，另一个入口可能继续坏
- 独立运行改造时容易出现“表面兼容，内部裂开”

## 3.6 发布镜像与历史数据紧耦合

当前 `build-moodboard.mjs` 会把 `history/<runId>` 同步复制到：

- `moodboard_2026/client/public/history/<runId>`

这虽然方便静态浏览，但副作用明显：

- 历史事实源与 Web 镜像双份存储
- 镜像是否新鲜无校验
- 迁移时必须同时考虑两份数据

## 3.7 构建验证不构成独立运行门禁

当前门禁只是一些散落命令：

- `npm run check`
- `npm run build`
- `node scripts/build-moodboard.mjs "<query>"`

缺失：

- 统一 `check`
- 配置 preflight
- 浏览器能力 preflight
- 模型 provider preflight
- 历史数据兼容验证
- 新环境一键自检入口

## 4. 已知有效资产

这些资产可保留并作为重构锚点：

1. `history/` 数据形态基本稳定
2. `analysis/` 维度化设计已经成型
3. `scripts/build-moodboard.mjs` 已经具备完整链路编排雏形
4. `moodboard_2026/client/public/design-plan/runs.json` + `campaign_index.json` 已形成索引协议
5. Web 侧已经支持：
   - 首页 run 浏览
   - 历史索引
   - campaign 索引

## 5. 必须冻结的不变量

本轮禁止随手改坏以下契约：

1. `history/<runId>/` 基本产物语义
   - `results.json`
   - `skipped.json`
   - `meta.json`
   - `brief.json`
   - `typography-art.json`
   - `strategy-visuals.json`

2. 旧 Web 浏览路径仍可读
   - `/history/<runId>/...`
   - `/design-plan/runs.json`
   - `/design-plan/campaign_index.json`

3. 图片生成接口语义保留
   - Gemini
   - Jimeng / 豆包

4. 浏览器抓取能力保留 `agent-browser` 主通路

## 6. 总体改造方向

采用“**控制面重构优先，数据面最小搬迁，状态面兼容桥接**”策略：

### Phase A：控制面收口

- 初始化版本控制
- 统一根工程脚本入口
- 固化 Node / package manager / preflight 规则

### Phase B：工程拓扑重组

拆出清晰边界：

- `runtime/`：配置、preflight、路径、provider adapter
- `pipeline/`：抓取、分析、图片生成编排
- `web/`（保留在 `moodboard_2026/` 或重命名为更清晰的 app 名）
- `migrations/`：旧数据兼容与迁移

### Phase C：外部依赖显式化

- `agent-browser` 检测标准化
- 模型 provider 改为项目内配置 + 兼容读取旧配置
- 图片生成 API 改为统一 provider 模块

### Phase D：门禁化

新增统一命令：

- `bootstrap`
- `check`
- `start`
- `run-pipeline`

并让它们真正可作为新环境入口。

## 7. 本阶段结论

当前项目**不是“不能修”**，而是**缺少一个单一的工程控制面**。

因此本轮不是做零碎修补，而是要把系统改造成：

> “一份源码 + 一套显式配置 + 一组统一入口脚本 + 一套历史兼容协议”

这是后续所有改造的总边界。
