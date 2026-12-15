---
type: Technical Reference
title: 线程状态、错误、游标与事件
description: 判断 Codex 任务是否成功要追到具体轮次的终态。等待输入、线程装载、目标续行、跨宿主交接各有独立状态，恢复操作和消息回应也各有对应通道。
tags:
- lifekernel
- reference
- curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/state-and-events.md
  title: 线程状态、错误、游标与事件（重写前全文）
- resource: "git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md"
  title: "线程状态、错误、游标与事件 · original-record"
---

# 线程状态、错误、游标与事件

## 怎样判断工作是否完成

App 调用成功、App Server 接受请求、模型完成任务是三个判定点。发送回执若只有 `threadId`，就继续用 read 或 wait 找到对应轮次。`turn/completed` 通知可能携带 `completed`、`interrupted` 或 `failed`，其中只有 `completed` 表示成功。执行出错还要看 `error` 通知中的 `willRetry` 和轮次的 `turn.error`。

线程 `notLoaded` 表示尚未装载，`idle` 表示当时没有活动运行。等待审批或用户输入时，线程可处于 `active`，带 `waitingOnApproval` 或 `waitingOnUserInput` 标志，轮次仍为 `inProgress`。客户端应按服务端原请求 ID 和对应结构返回审批决定、答案或获准权限。用户提问是否阻塞看 `isBlocking`，普通消息无法保证解除等待。

在 daemon 0.163.0 中，`thread/resume` 加载或重入会话，`turn/start` 发起工作，`turn/steer` 补充活动轮，`turn/interrupt` 终止活动轮。目标可处于 `paused`，轮次没有对应的暂停和原轮续接接口。

## 怎样等待和读取历史

App `wait_threads` 最多等 8 个目标，各自传 `afterCursor`，默认 120000 毫秒，传 0 取快照。进度说明不会唤醒等待，一次返回可能只有最先唤醒的目标。交接另用 `operationId` 和 `afterRevision`，准备中的 `clientThreadId` 尚不能用于执行。

游标原样保存，按接口分别续页。`thread/turns/list` 默认倒序、摘要视图，反向翻页可能重复锚点轮次。`thread/items/list` 默认正序，排除锚点项。当时自有 Web 宿主的 `readThread` 回调丢弃了分页和输出限制，实际调用 `thread/read` 加载全部轮次，注入 stub 的单测未覆盖这一差异。

写请求超时或断线时，操作可能已经生效。自有宿主将结果标为 `uncertain`，避免自动重发。App 发送没有幂等键，队列的 `clientUserMessageId` 也缺少全链路去重验证。

延伸阅读　[Codex 跨对话与子智能体工具全景及调用契约](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《线程状态、错误、游标与事件》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/state-and-events.md)
