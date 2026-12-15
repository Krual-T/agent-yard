---
type: Note
title: Codex Context Management Notes 架构与缓存研究
description: Codex 的 notes/history 用于跨上下文窗口保留语义状态，与传输增量和 Prompt/KV 缓存各有不同职责。少坤的两台 API Key 环境临时启用实验开关后仍未获得相关工具，机制研究已写成飞书报告交付。
tags:
- codex
- context-management
- notes
- prompt-cache
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/context-notes.md
  title: Codex Context Management Notes 架构与缓存研究（重写前全文）
- resource: "conversation://lifekernel/2026-09-06/codex-context-notes"
  title: "Codex Context Management Notes 架构与缓存研究 · owner-research-request"
- resource: "https://lawftech.feishu.cn/docx/LNOZd2MKSoPCZ2xkYqKcQXDlnIf"
  title: "Codex Context Management Notes 架构与缓存研究 · delivered-research-report"
- resource: "https://github.com/openai/codex/tree/rust-v0.153.4"
  title: "Codex Context Management Notes 架构与缓存研究 · codex-versioned-source"
---

# Codex Context Management Notes 架构与缓存研究

少坤的本机和开发机都使用 API Key。他关心 Codex 如何保存 notes、切换上下文窗口，以及切换后还能复用哪些缓存。我对照官方 `rust-v0.153.4` 源码和测试研究了这套机制，并在两台机器临时启用 `features.context_management.experimental_mode=true`。普通模型请求成功，notes/history 工具均未出现。该版本启动时会检查登录方式和后端配置，条件不满足时会静默跳过功能，所以 feature list 显示 true 仍需核对实际工具。

理解窗口切换时要分清三件事。

- **语义状态**由窗口外的 notes/history 保存。构建完整上下文时获取 hint，窗口内的常规更新以追加为主。
- **传输增量**通过 `previous_response_id` 利用前一次响应。rollover 会重建 active history，原有的增量前缀关系随之失效。
- **Prompt/KV 缓存**由服务端管理。客户端重建历史后，服务端具体保留或淘汰了哪些 KV，公开源码没有说明。

客户端工具契约能说明一致性、容量、作用域和字面搜索行为。服务端物理存储、索引与保留周期仍未知，也缺少成功启用 notes 后的缓存命中率、成本和任务准确率数据。

八章飞书报告《Codex Context Management Notes：架构、上下文切换与缓存机制》已交付少坤，含架构图、切换流程、九个工具的协议和任务示例。此次未改变持久配置、登录方式或服务。若另行设计 API Key 环境的类似能力，需要分别确定存储、历史检索、窗口控制和评测方案，少坤当时委托的工作止于机制研究。

[《Codex Context Management Notes 架构与缓存研究》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/context-notes.md)
