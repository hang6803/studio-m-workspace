# 用 Obsidian 做 AI 大脑（免费方案，不需要订阅）

Obsidian 本体免费，个人和商用都可以；Sync / Publish 才是付费，这里都不用。
核实来源：[Obsidian License](https://obsidian.md/license)、[Pricing](https://obsidian.md/pricing)、[Free for work](https://obsidian.md/blog/free-for-work/)。

## 原理
vault = 一个普通文件夹里的 .md 文件。Claude Code / 任何 agent 直接读写这个文件夹；Obsidian 只是你看和编辑它的界面。所以不需要插件或订阅就能接通。

## 步骤
1. 从 https://obsidian.md 下载安装 Obsidian（免费）。
2. 把整个 `brain/` 文件夹复制到电脑上你想放的位置（如 `~/Brain`）。Obsidian → Open folder as vault → 选它。
3. 让 agent 用它：
   - Claude Code：在 `~/Brain` 里运行 `claude`（自动读 `CLAUDE.md` → `AGENTS.md`），或在其他项目的 CLAUDE.md 加一行 `@~/Brain/AGENTS.md`。
   - Hermes / 其他 agent：把工作目录或系统提示指向 `~/Brain/AGENTS.md`。
4. 免费同步（代替 Obsidian Sync）：把 `~/Brain` 放进私有 GitHub 仓库，装社区插件 *Obsidian Git* 自动 commit/push；多台电脑 pull 即可。或用 iCloud / Syncthing。
5. 日常：随手记到 `00-Inbox`，agent 会按 AGENTS.md 写日志和 memory。

## 注意
- 私有仓库里不要放密码、API key、客户隐私。
- 云端会话（claude.ai/code）只能读 GitHub 上的内容，所以想让云端 Claude 也读到，就要 push。
