# Brain — 所有 AI agent 的共用入口

这是 Studio M 的共享记忆库（Obsidian vault，纯 Markdown）。任何 agent（Claude Code、Hermes、Cursor、Codex…）开始工作前先读本文件。

## 读取顺序
1. `40-Agents/memory.md` — 长期事实、偏好、决定（最重要）
2. `10-Projects/` 里与当前任务相关的项目笔记
3. `20-Studio-M/`（团队、硬盘、流程）与 `30-Knowledge/`（资料）按需读

## 写入规则
- 新信息先写进 `00-Inbox/`，文件名 `YYYY-MM-DD-主题.md`；人确认后再归档。
- 长期有用的事实：追加到 `40-Agents/memory.md`，一条一行，带日期与来源。
- 每次会话结束：在 `40-Agents/log/YYYY-MM-DD.md` 追加：做了什么、改了哪些文件、未完成事项。
- 笔记之间用 `[[双链]]`；每个笔记顶部放 frontmatter（见 `_Templates/note.md`）。
- 不确定的内容标注 `(未核实)`；有来源的必须写 `来源:` 链接。
- 不要删除或改写他人笔记，除非任务明确要求；不要写入密码、API key、PIN。

## 结构
- `00-Inbox` 未整理 · `10-Projects` 进行中项目 · `20-Studio-M` 团队与流程 · `30-Knowledge` 资料 · `40-Agents` agent 记忆与日志 · `90-Archive` 归档
