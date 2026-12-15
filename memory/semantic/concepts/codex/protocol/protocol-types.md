---
type: Technical Reference
title: App Server 协议引用类型字典
description: Codex App Server 的 daemon 0.163.0 实验导出包含 427 个传递引用类型。实现客户端时，最容易出错的是历史加载范围、事件关联、字段缺省语义和配置生效范围。
tags:
- lifekernel
- reference
- curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/protocol-types.md
  title: App Server 协议引用类型字典（重写前全文）
- resource: "git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md"
  title: "App Server 协议引用类型字典 · original-record"
---

# App Server 协议引用类型字典

daemon 0.163.0 的实验导出沿请求、响应、通知和服务端发起的请求逐层展开，共有 427 个引用类型。读 TypeScript 类型时，`?` 表示字段可省略，`| null` 表示允许显式传空值，`unknown` 表示 Schema 未限定值。联合类型合并展示了 `oneOf` 和 `anyOf`，校验时仍要区分分支是否互斥，并检查整数范围和额外属性限制。

### 接续线程时怎样取全历史

`Thread` 包含多轮 `Turn`，每轮中的 `ThreadItem` 按 `type` 区分消息、计划、命令、文件变更和工具调用等。多数响应里的 `thread.turns` 固定为空。遇到 `paginated` 线程，先读元数据，再用 `thread/turns/list` 和 `thread/items/list` 分页。前者默认倒序、只给摘要，后者默认正序。用条目作锚点须指定非空 `turnId`，结果排除锚点本身。实验接口 `thread/items/read` 每次可取同一轮的 1 至 100 个条目，按存储顺序返回。

恢复线程优先用 `threadId`。分叉时，`lastTurnId` 包含指定轮且要求该轮已结束，`beforeTurnId` 排除指定轮，两者互斥。`thread/revert` 截短持久化对话历史，本地文件改动仍保留。

### 怎样避免把更新发错对象

流式消息和命令输出用 `threadId`、`turnId`、`itemId` 关联。同一命令下可能有多次子命令或终端输入审批，需用 `approvalId` 区分回调。自动审查用 `reviewId` 串起开始和完成事件，网络审查没有目标条目。

追加输入时，`turn/steer` 要求 `expectedTurnId` 与活动轮一致。修改已读状态也要提交用户实际看到的 `expectedRevision`，冲突后需用户重新操作。`readState` 为空表示持久化回执不可用，回执内 `firstUnread` 为空才表示已读。

`turn/start` 指定的模型、推理强度和审批策略会延续到后续轮次。实验性的 `turn/settings/update` 只改正在运行的一轮，已提交的审批仍交原审查者处理。只想为新一轮调整服务档位时用 `serviceTierForTurn`。

延伸阅读　[Codex 跨对话与子智能体工具全景及调用契约](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《App Server 协议引用类型字典》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/protocol-types.md)
