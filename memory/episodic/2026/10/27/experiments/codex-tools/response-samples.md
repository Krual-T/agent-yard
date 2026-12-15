---
type: Technical Reference
title: App 工具返回样本与证据范围
description: Codex App 工具、MCP 调用回执和底层 App Server RPC 使用不同的返回结构。实测中，发送回执只有 threadId，轮次是否启动或接收补充需要通过 read 和 wait 判断，完成唤醒还可能附带截断的答复。
tags:
- lifekernel
- reference
- curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/27/experiments/codex-tools/response-samples.md
  title: App 工具返回样本与证据范围（重写前全文）
- resource: "git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md"
  title: "App 工具返回样本与证据范围 · original-record"
---

# App 工具返回样本与证据范围

我在研究 Codex 跨对话工具时，把主控转交的实际调用与自己读取的 daemon 结果分开比较。六个 App 只读工具成功时传回 JSON 字符串，需要先解析；动态入口失效时也可能返回普通迁移提示，处理程序应先辨认返回内容。

### 从列表追到实际轮次

`list_projects` 返回项目、路径、宿主和 Git 属性。`list_threads` 的样本为 schemaVersion 4，置顶与普通会话分列，带侧栏偏好、未读状态和不可用来源。归档列表另有分页游标。`list_artifacts` 当时返回空数组。

`read_thread` 的 schemaVersion 1 样本按 `newest_first` 分页。线程可以处于 `active`，最新轮次同时为 `inProgress`，完成时间和耗时均为 null。另一份样本中轮次为 `interrupted`，两项时间已有数字，且 `nextCursor` 为 null、`hasMore` 为 false。

`wait_threads` 超时时仍可返回带游标、修订号、最新消息及工具标记的 `polls`。主控曾同时等待两个目标，设置 45000 毫秒后提前收到 `turnCompleted`。该次只返回完成目标的一个 poll，线程已空闲，轮次耗时 527881 毫秒。最终答复原长 3284 字符，摘要标记 `truncated:true`，需要完整内容时应继续读取。

### 回执与实际执行

主控已有授权发送的 MCP 回执中，`content[].text` 解开后只有 `threadId`。后续读取确认，目标空闲时启动了新轮，运行中补充资料仍由同一轮接收。等待审批、压缩、交接等状态尚缺样本。四次历史 `create_thread` 成功调用均属本地项目就绪分支，返回内容含 `threadId` 和 `hostId`，未观察到排队分支。

我通过现有 0.163.0 daemon 只读查询时，RPC 直接返回 result 对象。`includeTurns:false` 和 `itemsView:"notLoaded"` 会分别留下空的轮次或条目数组，实际内容尚未加载。当时队列为空，智能体树只有运行中的 `/root`。此次没有为采样新建会话、发送消息或创建子智能体。

延伸阅读　[Codex 跨对话与子智能体工具全景及调用契约](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《App 工具返回样本与证据范围》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/27/experiments/codex-tools/response-samples.md)
