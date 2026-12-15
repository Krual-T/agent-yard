---
type: ResearchReport
title: Codex 三个跨对话只读工具与 AI4SS 最小合同
description: Codex 的跨对话读取能力取决于实际宿主和历史视图。Codex Yard 8fd428bf 的历史读取会忽略分页和输出预算，AI4SS 可以利用已有公开历史服务，分别解决历史翻页、长文本补读和访问权限问题。
tags:
- Codex
- AI4SS
- 跨对话
- 只读工具
- API契约
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/cross-conversation-read-contract.md
  title: Codex 三个跨对话只读工具与 AI4SS 最小合同（重写前全文）
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/worktrees/datgs-backend/application-runtime-assembly"
  title: "DATGS 后端 9b88a1b1 的研究项目、任务与公开历史服务"
- resource: "https://learn.chatgpt.com/docs/app-server"
  title: "OpenAI Codex App Server 官方文档"
- resource: "https://learn.chatgpt.com/docs/app-server#read-a-stored-thread-without-resuming"
  title: "官方说明"
---

# Codex 三个跨对话只读工具与 AI4SS 最小合同

## 跨对话能读到什么

完整的持久化历史可以包括用户输入、助手过程消息与最终答复、工具参数与结果、文件修改、执行状态和子线程引用。原生协议还支持图片、音频等附件引用，这次没有采到附件实例。

在 Codex Yard `8fd428bf` 上，`list_projects` 返回工作台添加的本地目录，`list_threads` 分页列出未归档的交互式对话。实测跨页和页内都出现过重复线程 ID，消费时需要去重。列表没发现子智能体，却能凭父线程中的 `agentThreadId` 直接读取子线程。工作台也没有按调用方所属项目校验目标。

`read_thread` 的服务端只传递 `threadId` 和 `includeTurns:true`。两次都要求只读一轮，实际分别返回 18 轮、745 和 746 项。关闭输出后仍有 12,656 字符的命令结果，单项限为 128 字符时仍有 26,054 字符。宿主超过 8 MiB 会断开连接。官方桌面 App 的历史样本则有倒序分页，单项上限为 20,000 字符，具体裁剪和补读方式尚未查清。

## 怎样控制读取成本

原生 daemon 0.163.0 可用 `thread/read` 取元数据，`thread/turns/list` 翻轮次，`thread/items/list` 翻执行项，无需恢复会话。同一进行中轮次的 `notLoaded`、`summary`、`full` 分别返回 0、1、43 项。看进展可用摘要，追查操作要读完整项。进行中的历史随持久化进度变化，缺少最终答复时先看状态。

## 给 AI4SS 的建议

DATGS `9b88a1b1` 已有研究项目、主任务和当前修订的公开 Cell 查询。我建议沿用三个工具名，列表默认每页 20 条，历史默认 3 轮、允许 1–10 轮，每页最多 60 项。默认给公开消息、工具名称与状态、输入摘要、子线程和附件引用，按需开启结果正文。每项默认 2,000、最高 20,000，全页内容合计 32,000 个 Unicode 码点。

历史翻页无法补回裁短的字符串。建议另发绑定线程、轮次、Cell、修订、字段和偏移的内容游标，修订变化时返回 `cursor_stale`，每次重验权限。先读数据库公开快照，暂不合并 Redis 实时文本。功能当时已后置，跨域范围、实时性和补读方案仍待决定。

[现场记录《DATGS 后端 9b88a1b1 的研究项目、任务与公开历史服务》](ssh://fayu-dev-tsk/home/tsk/projects/datgs/worktrees/datgs-backend/application-runtime-assembly) · [OpenAI Codex App Server 官方文档](https://learn.chatgpt.com/docs/app-server)

延伸阅读　[跨对话与子智能体工具调查](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [AI4SS 初期范围与架构讨论](/semantic/entities/projects/datgs/ai4ss/scope-2026-10-27.md) · [AI4SS 新页面模块与 API 清单](/semantic/entities/projects/datgs/ai4ss-page-api-inventory.md) · [App 工具返回样本与证据范围](/episodic/2026/10/27/experiments/codex-tools/response-samples.md)

[《Codex 三个跨对话只读工具与 AI4SS 最小合同》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/cross-conversation-read-contract.md)
