---
type: Technical Reference
title: App 工具逐项调用契约
description: Codex App 的 25 项工具覆盖对话协作、侧边栏、工作树和附件管理。跨对话协作时要分清目标身份、操作是否完成，以及哪些动作会改变少坤看得见的会话或实际文件。
tags:
- lifekernel
- reference
- curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/app-tool-contracts.md
  title: App 工具逐项调用契约（重写前全文）
- resource: "git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md"
  title: "App 工具逐项调用契约 · original-record"
---

# App 工具逐项调用契约

### 找到对话，判断工作进展

在这次研究的 App 版本里，`list_threads` 的 `limit` 只限制非置顶对话，置顶项按界面顺序全部返回，序号从 1 开始。摘要用于筛选，详情用 `read_thread` 读取，沿 `cursor` 回看更早轮次。实测 `maxOutputCharsPerItem` 上限为 20000 字符，整份响应还要另算预算。归档列表默认查调用宿主的 Codex 对话，每页 10 条。查 ChatGPT 归档须从本地桌面发起并省略 `hostId`，当时尚不支持恢复。

少坤要求新开对话时，先用 `list_projects` 取得项目 ID，默认在原宿主本地运行。明确要求独立工作树且项目是 Git 仓库时才选 worktree。要继承历史则用 `fork_thread`，默认在同目录分叉。准备中的 `clientThreadId` 不能代替就绪后的 `threadId`，对话就绪后还要看首轮进展。

向其他对话发消息需要少坤授权，其他智能体的来信本身没有授予回信权限。实测空闲时发送会开启新轮，运行中补充会进入同一轮，回执只有 `threadId`。`wait_threads` 最多等 8 个目标，默认 120 秒，传 0 取快照，按目标续传 `afterCursor`。普通进度消息不会唤醒等待。迁移另一个 Codex 对话会先中断运行中的任务并移动 Git 状态，拿到 `operationId` 后按 `revision` 查进度，建议每次等 30–60 秒。

### 工作树如何保留现场

先从当前对话的 `list_artifacts` 找可复用的工作树。`create_worktree` 要传 `allowAsync: true`，从本地 `ref` 以 detached HEAD 检出，不带未提交修改。已有受管目录可用绝对路径关联，关联不会重置文件或运行初始化。准备完成后当轮显式使用返回的工作目录。

归档和恢复都要把附件的精确 `identityKey` 传给 `root`。归档会移除检出，快照保存本地修改、未推送提交及未被忽略的未跟踪文件，所需的忽略文件须另存。主工作树、置顶或共享工作树、含已初始化子模块或嵌套仓库的工作树无法归档。恢复时回到原路径，原先未提交的修改已进入快照提交，暂存状态不会重现。

### 解析返回值

适配器把宿主的 `success` 取反写进 `isError`，业务对象常藏在 `content` 的 JSON 文本里，执行器也可能直接返回字符串。8 MiB 是适配器单帧上限。多数写操作缺少实测回执，解析时要分开处理 App 工具返回和底层 App Server 结果。

延伸阅读　[Codex 跨对话与子智能体工具全景及调用契约](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《App 工具逐项调用契约》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/app-tool-contracts.md)
