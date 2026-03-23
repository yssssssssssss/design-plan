# design-plan 浏览器驱动改造方案

## 目标
将 `design-plan` 从以 `agent-browser` / Chrome for Testing 为主的抓取模式，升级为优先支持 OpenClaw 新版真实浏览器附着能力，从而尽量复用用户当前 Chrome 的登录态，减少 Pinterest / 花瓣 / Google Images 等站点的 login wall。

## 背景判断
基于当前 OpenClaw 文档：
- `profile="user"`：首选。附着到真实、已登录的用户 Chrome。
- `profile="chrome-relay"`：适用于用户明确希望通过扩展按钮 attach 当前 tab 的场景。
- 对登录态敏感任务，官方建议优先 `user`，仅在明确需要 attach-tab 时使用 `chrome-relay`。

## 当前 design-plan 的驱动现状

### 现有驱动
1. `agent` → `scripts/run.mjs`
   - 使用 `agent-browser`
   - 启动测试浏览器
   - 不复用用户登录态

2. `cdp` → `scripts/scrape-cdp.mjs`
   - 使用 Playwright CDP 连接真实 Chrome
   - 需要手动打开 `--remote-debugging-port`
   - 是“真实浏览器思路”的旧版雏形

## 建议的目标驱动矩阵

### A. `agent`（保留）
- 作为兼容旧流程的 fallback。
- 适合无需登录态的网站。

### B. `cdp`（当前过渡主方案）
- 作为当前最可用的真实登录态方案。
- 直接连接 OpenClaw 已启动并登录过的 Chrome CDP 端口（例如 `http://127.0.0.1:18800`）。
- 当前已调整为 screenshot-first 路径，而不是旧的 item-extraction-first 路径。

### C. `user`（新增，建议未来默认）
- 语义：使用 OpenClaw `browser` 能力，`profile="user"`
- 优点：
  - 复用真实 Chrome 登录态
  - 更符合新版 OpenClaw 官方建议
  - 无需单独 Chrome for Testing
- 风险：
  - 需要用户在场接受附着提示
  - 脚本化方式需要新增一个 OpenClaw browser bridge

### D. `chrome-relay`（新增）
- 语义：使用 OpenClaw `browser` 能力，`profile="chrome-relay"`
- 优点：
  - 适合显式 attach 当前 tab
  - 对已手动打开目标页的截图工作流很友好
- 风险：
  - 需要浏览器扩展
  - 需要用户点击扩展图标 attach

## 分阶段实施建议

### Phase 1：先统一驱动语义（本轮开始）
- `build-moodboard.mjs` 支持：
  - `--driver agent`
  - `--driver cdp`
  - `--driver user`
  - `--driver chrome-relay`
- 对 `user/chrome-relay`：
  - 先给出明确错误/提示，而不是静默不支持
  - 为后续 browser bridge 留接口

### Phase 2：加入 browser bridge
新增桥接层，例如：
- `scripts/openclaw-browser-scrape.mjs`
- 或 `scripts/lib/browser-driver-openclaw.mjs`

桥接层职责：
1. 调用 OpenClaw browser 能力
2. 用 `profile=user|chrome-relay` 打开/附着浏览器
3. 导航到搜索页
4. 截 3 张搜索页截图
5. 写出 `results.csv` / `skipped.csv`

### Phase 3：将截图型工作流迁移为真实 Chrome 优先
- 默认 driver 可从 `agent` 切到 `user`
- `chrome-relay` 作为显式 attach-tab 模式
- `agent` 退为 fallback

## 为什么这个方向比继续强化 agent-browser 更合理
- design-plan 当前是截图型产品，不再依赖 item-page 抓取
- 对截图型工作流来说，登录态 > 干净测试浏览器
- 新版 OpenClaw 已明确提供真实用户浏览器附着能力
- 这比继续和 login wall 对抗更符合系统能力演进方向

## 当前轮的改造目标
1. 增加 driver 语义：`user` / `chrome-relay`
2. 更新命令帮助与文档
3. 在代码里预留 browser bridge 接口
4. 不破坏现有 `agent` / `cdp` 可用性
