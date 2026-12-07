---
type: note
created: 2026-12-07
tags: [obsidian, agents, setup]
source: Claude Code 会话（2026-12-07）
verified: true
---
# 用 Obsidian 做所有 AI agent 的大脑

## 结论
- Obsidian 本体免费，个人和商用都可以；付费的只有 Sync / Publish / 可选捐助与商业授权。来源：[License](https://obsidian.md/license)、[Pricing](https://obsidian.md/pricing)、[Free for work](https://obsidian.md/blog/free-for-work/)。Sync 的具体档位说法不一致，未核实。
- vault 就是一个普通 Markdown 文件夹，agent 直接读写它，Obsidian 只是界面。

## 已做
- 模板在仓库 `brain/`（PR hang6803/studio-m-workspace#66）：`AGENTS.md`（所有 agent 的规则）、`CLAUDE.md`（引用 AGENTS.md）、`40-Agents/memory.md`、`40-Agents/log/`、`_Templates/`。

## 用法
1. 复制 `brain/` 到 `~/Brain`，Obsidian → Open folder as vault。
2. 在 `~/Brain` 运行 `claude`；其他项目的 CLAUDE.md 加 `@~/Brain/AGENTS.md`。
3. 免费同步：私有 GitHub 仓库 + 社区插件 Obsidian Git，或 iCloud / Syncthing。

## 未完成
- 云端会话无法访问 Mac Studio 的「AI project」文件夹（原因未确定）；需更新桌面 app 并在 Remote Control 允许后重试。
- 同步（Obsidian Git）尚未配置。
