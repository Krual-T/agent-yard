---
type: Decision Record
title: LifeKernel 记忆存储与索引
description: 少坤希望长期和短期记忆按主题共同保存，近期索引负责帮助找到内容，入口过期不会删掉记忆。旧 Wiki 曾按这一思路组织，现行记忆由 Mneme 维护。
aliases:
- LifeKernel 单一存储与热缓存记忆模型
- LifeKernel 长期记忆模型
- 开放长期记忆
- LifeKernel 开放长期记忆模型
tags:
- decision
- lifekernel
- memory
- wiki
keywords:
- 长期记忆
- 短期记忆
- Wiki
- AGENTS
- 记忆索引
- 自动记忆
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/methods/decisions/lifekernel-memory-model.md
  title: LifeKernel 记忆存储与索引（重写前全文）
- resource: "conversation://codex/01a1b943-d358-7820-8d68-22e7ac0ae4a7"
  title: "LifeKernel 记忆存储与索引 · idea-box-20261108"
- resource: "conversation://codex/01a14fd4-ba50-7931-8597-0bce55ee2b72"
  title: "LifeKernel 记忆存储与索引 · memory-curation-feedback-20261019"
- resource: "git://lifekernel/355ffe1"
  title: "LifeKernel 记忆存储与索引 · initial-project-curation"
- resource: "conversation://codex/01a13e70-1905-74a1-a1ad-7edadcd220d6"
  title: "LifeKernel 记忆存储与索引 · memory-curation-approval-20261015"
- resource: "conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7"
  title: "LifeKernel 记忆存储与索引 · memory-model-clarification-20261010"
- resource: "conversation://lifekernel/2026-08-26-single-store-hot-cache"
  title: "LifeKernel 记忆存储与索引 · simplified-memory-model-approval"
- resource: "git://lifekernel/181b0fe-continuity-design"
  title: "LifeKernel 记忆存储与索引 · original-continuity-design"
- resource: "conversation://lifekernel/2026-08-26-open-long-term-memory"
  title: "LifeKernel 记忆存储与索引 · open-memory-plan"
---

# LifeKernel 记忆存储与索引

少坤希望我能记得他的经历、感受、偏好和灵感，也能接续临时工作状态。一件事即使没有下一步，只要以后值得回想，就有保存价值。对话上下文会消失，飞书日志和项目文件则各自保留原始活动和证据。

## 正文与近期入口各管什么

旧 Wiki 采用 OKF v0.2，长短期记忆按内容归在一起。原来独立放在 `continuity/handoffs/active` 下的 31 篇记忆已归回主题目录或 Wiki 根目录。灵感集中到 `wiki/ideas/`，保留原意、提出时间和来源。现行记忆由 Mneme 维护。

当时 `AGENTS.md` 提供主题提示和路径，常用长期记忆也能进入近期索引。索引容量为 5，最多固定 2 个入口，按近期使用顺序淘汰，没有统一的过期天数。固定只免于容量淘汰，失去用途仍应移除。入口移出后正文继续保留，仍可检索。早期曾因淘汰入口误删页面，这正是要把两者分开管理的原因。

## 写入时就整理主题

少坤直接说过、意思清楚、以后有用且无冲突的内容，可以主动保存。推断、分歧和未经核实的第三方说法要写清归属和疑点，或留作草稿。会变化的事实写明适用时间，确有复核期限才设 `stale_after`。少坤纠正后，原先写错的内容应移除，曾经成立的状态可按时间保留。

旧 Wiki 的 `wiki-index` 负责入口和导航，`wiki-retrieval` 负责检索和读取。分组要靠我在写入时判断。一次整理后，`wiki/projects` 顶层正文从 14 篇又增到 21 篇，其中 LifeKernel 占 7 篇、Fayu 占 5 篇。只检查几个入口的篇幅会漏掉整个目录重新堆积的问题。相关主题应及时拆分归组，独立主题可以留在浅层。

旧流程要求我在最终回复中逐项说明自动增改或删除的正式长期知识及对应页面。少坤说“忘掉”时，默认清除正文中的相应内容、近期入口和派生检索记录。彻底清除 Git 历史需另行确认。私有记忆可含个人叙述，凭据和原始附件另行保管。

[《LifeKernel 记忆存储与索引》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/methods/decisions/lifekernel-memory-model.md)
