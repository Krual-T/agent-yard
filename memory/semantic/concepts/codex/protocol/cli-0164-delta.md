---
type: Technical Reference
title: CLI 0.164.0 的协议增量
description: CLI 0.164.0 的生成协议新增实验性对话采样和取消方法，研究时运行的 0.163.0 daemon 与 App 工具目录均未暴露它们。接入时尤其要区分采样、追加输入和分叉对源轮次状态的要求。
tags:
- lifekernel
- reference
- curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/cli-0164-delta.md
  title: CLI 0.164.0 的协议增量（重写前全文）
- resource: "git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md"
  title: "CLI 0.164.0 的协议增量 · original-record"
---

# CLI 0.164.0 的协议增量

### 采样和追加输入要求不同的轮次状态

CLI 0.164.0 的 `thread/sample` 要传 `threadId`、`prompt` 和 `expectedTurnId`。源对话须已加载，指定轮次须是最近一轮，且已完成、失败或中断。源仍在运行或轮次已过期都会被拒绝。`turn/steer` 恰好要求 `expectedTurnId` 命中正在运行的轮次。

采样响应必含 `responseId` 和 `sourceTurnId`。尝试调用工具或结束时没有文字，`text` 可以为 `null`。输入、缓存输入和输出 token 数都可缺省或为空。`effort` 只在提供方和模型支持保留缓存调整推理强度时生效。`thread/sample/cancel` 用 `requestId` 取消，响应没有规定具体字段。研究时 daemon 自报 0.163.0，两项方法均未导出，也未实际发起请求，取消时序、忙碌处理和幂等行为仍待验证。

### 分叉时选择要继承的内容

普通分叉优先用 `threadId`，非空 `path` 会覆盖它。`beforeTurnId` 排除指定轮及以后内容，`lastTurnId` 包含指定轮且该轮须已停止运行，两者互斥。`excludeTurns` 适合随后分页读取历史。`deferGoalContinuation` 可带走原目标，等下一次显式启动轮次后再恢复自动续做。

`experimentalPredictionMode` 为复用提示缓存继承父对话的配置、工具、环境和历史，要求父对话已加载且已持久化，分叉设 `ephemeral: true`。它与路径和两种轮次截取参数互斥，继承的配置只允许改 `thread_unload_delay_secs`。

### 客户端兼容细节

跨对话代办新轮时，`parentTurnId` 指向直接来源，`rootTurnId` 沿用最初来源，省略后新轮自成根。给活动轮追加输入时两者均被忽略。`serviceTierForTurn` 只影响新开的这一轮。启动和追加输入都支持先替换客户端元数据再合并补丁，保留键不可覆盖。

审批回调可能共用 `itemId`，要靠 `approvalId` 区分并查看 `kind`。图像输入的 SHA-256 取自归一化前的文件字节。实时 V3 启动时的 `initialItems` 最多 128 项，合计不超过估算的 8192 个文本 token。

延伸阅读　[Codex 跨对话与子智能体工具全景及调用契约](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《CLI 0.164.0 的协议增量》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/cli-0164-delta.md)
