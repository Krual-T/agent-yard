# LifeKernel 待办

- [ ] **Wiki 更新后的索引同步 Hook**（2026-10-19 记录）

  在本轮 Wiki 内容发生变化后，通过 `PostToolUse` 记录待同步状态，在 `Stop` 收尾时合并执行现有的 `wiki-index sync`、`wiki-index check` 和 `wiki-retrieval sync --wiki-root wiki`。已有 `add` / `remove` 完成导航同步时复用其结果，避免重复工作。

  实现时处理并发修改和重复触发；同步失败应给出具体错误，补做次数有界。验收覆盖正常更新、同轮多次修改、并发变化和同步失败。当前仅记录待办，尚未实施或启用 Hook。

  背景：[Codex Hooks 调研](research/codex-hooks/2026-10-18/调研报告.md)；[本次讨论](conversation://codex/01a14e53-0ae2-7dd2-a1c7-f6150f53e4de)。
