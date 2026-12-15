---
type: Engineering Note
title: Yard 侧边对话与 Summary
description: Yard 将持久侧聊集中在父对话右上角 Summary 的原生 Side chats 中，点击后在右侧恢复。侧聊归属由 App Server 保存，模型身份需要单独写入历史，标题先取首条消息，再由模型按话题调整。
tags:
- codex-yard
- app-server
- sidebar
- side-chat
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/codex-yard/sidebar-thread-tree.md
  title: Yard 侧边对话与 Summary（重写前全文）
---

# Yard 侧边对话与 Summary

少坤最初希望父对话像目录一样容纳侧聊。看过展开按钮的实际效果后，他选择保留左侧原有列表，在右上角 Summary 中只显示一处原生 `Side chats`，样式跟随 `Sources`，文案随界面语言变化。区块有内容才出现，按父对话每页读取 50 条直接子项，与打开的标签按 ID 去重。点击后在右侧打开，主区保留父对话。关闭标签后任务可继续运行，重新打开沿用原会话。

## 持久归属与模型身份

CLI `0.169.1` 的实验协议支持持久附属关系。连接时启用 `experimentalApi`，对已有历史、采用本地 `paginated` 存储的父对话调用 `thread/fork`，设置 `attachToSource: true`、`ephemeral: false`、`excludeTurns: true`。普通列表隐藏附属会话，按 `attachedToThreadId` 查询可恢复子项。`forkedFromId` 表示历史复制来源，`parentThreadId` 用于子智能体的派生关系。`0.164.0` 缺少附属字段，空父对话尚无历史时也无法直接 fork。

少坤发现侧聊似乎不知道自己的身份。我核对了 React 创建入口和两版 CLI 的实际模型请求。入口漏了官方角色说明，且 `0.169.1`、`0.172.0` 即使收到 fork 指令覆盖，模型请求仍保留父指令和历史，缺少侧聊说明。修复版 `c318fc79` 在首发前通过 `thread/inject_items` 写入开发者说明，明确父历史供参考、勿继续父任务，修改工作区须由用户在侧聊中提出。隔离环境的 18 次脚本模型请求均收到说明，真实模型的遵循效果仍需实际使用观察。

## 标题与产出预览

React 新建侧聊时通过 `thread/name/set` 取首条消息首行，最多 240 字符，纯附件消息取首个附件名。后续可调用 `codex_app.set_thread_title` 自主改名，优先采用用户指定名称。省略 `threadId` 时只改调用者，Summary 与右侧标签同步。首发失败重试保留已有改名，旧侧聊未批量补写。

正式 8765 的 `54774d0e` 将 `Outputs` 默认预览从 50 项改为 5 项，超出时显示 `Show more (剩余数量)`。展开、追加产出、刷新和窄屏键盘操作均通过隔离 CLI `0.172.0` 验收，正式共享后端仍为 `0.169.1`。独立 GitHub `main` 对应 `48b24d6e`，CI 通过。

[对话《要求Summary的Outputs超过5项显示Show more及具体数量，并部署和同步GitHub》](conversation://codex/01a2187c-2f50-72e0-93f5-4e9d6bd98cbb) · [对话《删除重复的侧边对话区块，沿用原生英文Side chats和Sources样式，点击在右侧打开，并考虑侧边对话的名称》](conversation://codex/01a1ec52-0e6c-7960-9cd6-ec57d127b577)

[《Yard 侧边对话与 Summary》的完整记录和引用](/archive/records/semantic/entities/projects/codex-yard/sidebar-thread-tree.md)
