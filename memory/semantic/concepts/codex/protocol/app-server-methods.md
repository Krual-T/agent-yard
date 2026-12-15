---
type: Technical Reference
title: App Server 请求方法契约
description: Codex App Server 0.163.0 的 72 项请求覆盖会话历史、运行控制、项目与实时会话等功能。接续协作时，先区分查阅历史、重入会话和启动工作，再根据连接能力、分页规则与事件判断实际状态。
tags:
- lifekernel
- reference
- curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/app-server-methods.md
  title: App Server 请求方法契约（重写前全文）
- resource: "git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md"
  title: "App Server 请求方法契约 · original-record"
- resource: "https://learn.chatgpt.com/docs/app-server"
  title: "官方连接说明"
---

# App Server 请求方法契约

### 连接与请求契约

这次研究从 daemon 0.163.0 二进制导出的 `ClientRequest.json` 和 v1/v2 schema 整理了 72 项请求，0.164.0 的差异另列。RPC 参数用 camelCase，与 App 工具和协作工具各有契约。连接先发 `initialize`，带上必填的 `clientInfo`，成功后再发 `initialized` 通知。S 表示常规导出已有该方法，部分字段仍属实验性。E 只在 `--experimental` 导出中出现，须在该连接初始化时声明 `capabilities.experimentalApi:true`。

字段能否省略与能否传 `null` 要分别判断。例如 `thread/list` 省略 `projectId` 会查所有项目，传 `null` 只查未分配的会话。`thread/metadata/update` 省略它会保留原关联，传空字符串才会清除。

### 查历史还是接着做

只想了解少坤之前谈过什么，我会先用 `thread/read` 取元数据。实测 `includeTurns:false` 返回了 `thread` 和 `readState`，此时 `turns` 为空。分页历史用 `thread/turns/list`，默认从新到旧、只给摘要。反向翻页用 `backwardsCursor`，会再次包含锚点轮次，便于发现更新。查具体内容用 `thread/items/list`，默认正序，指定条目作锚点时须给非空 `turnId`，结果排除锚点本身。

`thread/resume` 会加载或重入运行实例。未运行时按 `history`、非空 `path`、`threadId` 的顺序取用，已运行时路径只做一致性检查。另开分支用 `thread/fork`，`lastTurnId` 包含指定轮且该轮须已结束，`beforeTurnId` 排除指定轮，两者互斥。

### 判断工作是否完成

`thread/start` 创建会话并订阅事件，`turn/start` 才发起工作。给当前轮追加输入用 `turn/steer`，`expectedTurnId` 必须匹配，不会再发 `turn/started`。中断后要等状态变为 `interrupted`。空回执不能确认外部操作已撤销。`thread/revert` 只截断已加载的持久化分页历史，保留本地文件修改。`thread/shellCommand` 在沙箱外以完整权限运行，默认超时一小时，传零会立即超时。

当时只对部分读取操作做了实测。队列遇到重复消息 ID 如何处理、忙碌时能否启动及并发冲突的具体错误仍未验证。

延伸阅读　[Codex 跨对话与子智能体工具全景及调用契约](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《App Server 请求方法契约》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/app-server-methods.md)
