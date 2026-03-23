# Design Plan Preflight Checklist

在把 `skills/design-plan` 搬到另一台 OpenClaw 机器，或者正式跑新 query 之前，先过这份清单。

---

## 一、目录与文件

- [ ] `skills/design-plan/` 已复制到目标 OpenClaw workspace
- [ ] `skills/design-plan/scripts/` 存在
- [ ] `skills/design-plan/analysis/` 存在
- [ ] `skills/design-plan/moodboard_2026/` 存在
- [ ] `skills/design-plan/README.md` 存在
- [ ] `skills/design-plan/QUICKSTART.md` 存在

---

## 二、Node / 安装环境

- [ ] `node -v` 正常
- [ ] `npm -v` 正常
- [ ] 在 `skills/design-plan/` 下执行过 `npm install`
- [ ] 在 `skills/design-plan/moodboard_2026/` 下执行过 `npm install`

---

## 三、模型配置

检查：

```bash
~/.openclaw/openclaw.json
```

确认：
- [ ] 文件存在
- [ ] `models.providers.rightcodes.baseUrl` 存在
- [ ] `models.providers.rightcodes.apiKey` 存在

如果这里不完整：
- 抓取可能还能跑
- 但分析与 `brief.json` 生成会失败

---

## 四、浏览器 / 抓取能力

- [ ] `agent-browser --help` 可执行
- [ ] 本机允许浏览器自动化
- [ ] 如果走 CDP 模式，远程调试浏览器已启动
- [ ] 预期站点没有被网络环境完全拦住

注意：
- Pinterest / Google Images / 部分设计站点可能有 login wall / captcha / consent wall
- 这属于链路内已知风险，不一定是 skill 本身损坏

---

## 五、最小验证

先做展示层验证：

```bash
cd skills/design-plan/moodboard_2026
npm run check
npm run build
```

确认：
- [ ] `npm run check` 通过
- [ ] `npm run build` 通过

如果这两步不过，不要急着跑完整链路，先修构建问题。

---

## 六、完整链路验证

```bash
cd skills/design-plan
node scripts/build-moodboard.mjs "618 海报"
```

确认：
- [ ] 创建了 `history/<runId>/`
- [ ] 生成了 `results.json`
- [ ] 生成了 `skipped.json`
- [ ] 生成了 `brief.json`
- [ ] 生成了截图目录 `screenshots/`
- [ ] 同步到了 `moodboard_2026/client/public/history/<runId>/`

---

## 七、页面验证

```bash
cd skills/design-plan/moodboard_2026
npm run dev
```

确认：
- [ ] 页面能打开
- [ ] 指定 `?run=<runId>` 时能加载对应 run
- [ ] 截图能显示
- [ ] Typography / Color Palette / Strategy 等板块能正常渲染

---

## 八、如果你要保留旧案例

默认不会自动带上的内容：
- `history/`
- `client/public/history/`

如果新机器需要“开箱就有案例”，确认：
- [ ] 已手动复制需要保留的 run 数据
- [ ] 已复制或重建 `campaign_index.json`
- [ ] 已复制需要的 `strategy-visuals.json` 与对应图片

---

## 九、迁移结论

当下面这些都满足时，可以认为迁移基本成功：

- [ ] 展示层可 build
- [ ] `build-moodboard.mjs` 能成功跑出新 run
- [ ] Web 页面能正常展示新 run

如果只满足前两项中的第一项，那么说明：
- 展示层可移植
- 但完整生成链路还没验证完成
