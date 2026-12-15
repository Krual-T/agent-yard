---
type: Research Report
title: DeerFlow 2.1：发布内容与可借鉴机制
description: DeerFlow 2.1 最值得 DARPA 借鉴的是用执行证据验收子任务、整理后按需找回原文，以及在真实批量业务中逐项恢复工作。DARPA 当时已有增量正文传输和 DeltaChannel，性能改进更值得从文件读取和浏览器计算入手。
tags:
- deerflow
- agent-harness
- darpa
- lifekernel
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/deerflow-v2.1.md
  title: DeerFlow 2.1：发布内容与可借鉴机制（重写前全文）
- resource: "https://github.com/bytedance/deer-flow/releases/tag/v2.1.0"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/blob/v2.1.0/CHANGELOG_zh.md"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/4659"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/5076"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/5109"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/4998"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/5289"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/5382"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/3592"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/5159"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/3824"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/4425"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/4292"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/5443"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/4955"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/5209"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/blob/v2.1.0/backend/packages/harness/deerflow/subagents/acceptance_checks.py"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/blob/v2.1.0/docs/task-continuity.md"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/blob/v2.1.0/config.example.yaml"
  title: "DeerFlow 2.1：发布内容与可借鉴机制"
- resource: "https://github.com/bytedance/deer-flow/pull/3824/files"
  title: "具体代码差异"
---

# DeerFlow 2.1：发布内容与可借鉴机制

DeerFlow v2.1.0 延续2.0的多助手框架，官方统计合并772个 PR，扩展了执行核验、持久调度、项目资料、权限和沙箱支持。我会优先看三类能减少返工的机制。

## 子助手说完成了，父助手能核对什么

运行时给工具调用生成执行记录，父助手可核对引用、工具、状态和输出。`acceptance_criteria` 能检查指定文件是否存在、非空或确实写入，也能把测试结论绑定到实际命令和退出状态。证据不足时返回 `UNVERIFIED`。批次执行即使显示 `succeeded`，文件验收仍可能失败，也不会自动重试。

DARPA 可从已有调用 ID、成果引用和 `delivery:true` 入手，先试两例，检查指定报告是否写入且非空，以及能否识别没跑测试却声称通过的汇报。报告的来源覆盖和论证质量另行判断。

## 摘要遗漏后怎样找回原话

可选的 `task_note` 保存约束、决定和进展，`history_search`、`history_read` 用 SQLite FTS5 搜索和分页读取当前会话及压缩归档，支持中文二元组。历史可能过期或截断，分支继承笔记时也未必有权读取父会话原文。DARPA 宜先复核旧段仅末尾约4K token 进入摘要的问题，再考虑历史检索。LifeKernel 当时用旧 Wiki 保存跨会话知识，现由 Mneme 维护。明确纠正可单独预留注入空间，任务内检索则负责找回具体措辞。

## 批量工作如何从中断处继续

默认关闭的 `batch_task` 将独立条目写入 SQL，支持租约、有限重试、暂停、恢复和导出，与普通委派共用并发额度。适合逐篇提取论文或逐项研究项目。恢复时条目可能重复执行，外部写入需能安全重做。

## 性能要看开销发生在哪一层

核对 DARPA 前端 `0cea261e`、后端 `034c401b` 时，正文已用 `cell_delta` 增量发送，也已有 DeltaChannel。按行读取仍先载入全文，借鉴 DeerFlow 的逐行截取可省内存，返回相同行时模型输入量不变。前端约30帧每秒控制文字动画，DeerFlow 约80毫秒合并一次消息快照，节省的是重复计算。两项收益均未实测。项目资料架解决同一所有者跨会话复用附件，按问题检索仍需另接 RAGFlow 或 LightRAG。

延伸阅读　[DARPA Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md) · [DARPA 对话容量与上下文整理](/semantic/entities/projects/darpa/agent/context-memory.md) · [DARPA 异步子智能体与消息投递](/semantic/entities/projects/darpa/agent/async-messaging.md) · [LangGraph State 与存储机制：DARPA 实查](/semantic/concepts/agents/langgraph-state-storage.md)

[《DeerFlow 2.1：发布内容与可借鉴机制》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/deerflow-v2.1.md)
