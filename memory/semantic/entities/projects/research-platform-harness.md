---
type: Project
title: Research Platform 的 Harness 与内容处理改造
description: 'Research Platform 的 Harness 改造已在隔离环境验收，云效 PR #19 推至 `20c114cc`，当时尚未合并或部署。改造统一了三应用的输入与执行机制，编辑最新轮时会清除被替换内容带入的隐藏提示和工具结果。'
tags:
- research-platform
- agent
- harness
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/research-platform-harness.md
  title: Research Platform 的 Harness 与内容处理改造（重写前全文）
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/research_platform/research_backend/change/19"
  title: "云效 PR #19"
---

# Research Platform 的 Harness 与内容处理改造

## 编辑一次对话意味着什么

在 AI4SS 上传笔记 A 和论文 B，续聊应保留有效历史。若首轮仍是最新轮，把输入改成只引用 C，模型就只应看到新消息和 C 的提示。旧修订与物理文件仍按原权限保存，已发生的外部写入也会保留。非最新轮拒绝编辑。遇到归属不明的旧提示或缺少消息 ID 的历史后缀，评审版会拒绝编辑，尚未实现从更早检查点自动重建。

Chat、Write、AI4SS 共用原有 LangGraph 循环和数据库，各自保留助手、工具、授权及确认流程。Sessions 管轮次、修订、执行和附件可见性，普通输入与 Mailbox 共用读取逻辑。Harness 首次写入完整环境，此后只追加变化。时间距上次报时满 3600 秒才补发，中途换附件不会重置计时。Sandbox 管挂载、路径和文件操作。

`core/content/parsing` 统一解析入口，DOCX、PPTX 默认复用上传实现，知识信源保留原 PDF、OCR 和表格策略。`modules/resources` 管原件和绑定，长期副本写后读回校验 SHA-256。`modules/knowledge` 管信源、索引和后台任务，项目权限与写锁仍在原事务内校验。少坤决定聊天暂不接收录音，评审版已移除 WAV 试验入口，知识信源沿用原转写流程。

## 评审版验证到了哪里

`fayu-dev-tsk` 上的 `user/tangshaokun/harness-refactor` 从 `develop@13ba2873` 分出，15 个提交推至云效 PR #19。线程类改名 `AgentThreadModel`，表仍为 `agent_sessions_thread`。工作树 `tmp/prfollow.log` 的 107 项全部通过，含拒绝 WAV 和 TXT、PDF 编辑回放。

隔离验收使用临时 PostgreSQL、Redis 和容器。文件编辑 13 项、知识相关 18 项失败在基线也能复现。新旧版本交替读写会话成功，169 条 API 路径的 OpenAPI 快照一致。报告与部分工具结果用受控消息模拟，未跑线上模型完整报告，真实缓存命中、费用变化和副本校验负载仍缺实测。回退演练限于代码和配置，未做生产数据库降级。

延伸阅读　[通用开发协作原则](/semantic/entities/projects/development.md)

[《Research Platform 的 Harness 与内容处理改造》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/research-platform-harness.md)
