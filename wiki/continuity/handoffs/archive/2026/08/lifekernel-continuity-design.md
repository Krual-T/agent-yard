---
type: Continuity Handoff
title: LifeKernel 跨对话连续性设计
description: 恢复近期 handoff、语义工作集、OKF Wiki 与飞书日志分层设计的完整上下文
tags:
- continuity
- lifekernel
- architecture
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-12 15:05:52+08:00
sources:
- id: design-conversation
  resource: conversation://lifekernel/2026-07-31--2026-08-01
  author: human:tang-shaokun
  last_modified: 2026-08-01
- id: agents-memory-refactor
  resource: conversation://lifekernel/2026-08-12-agents-memory
  author: human:tang-shaokun
  last_modified: 2026-08-12
x-lifekernel-continuity:
  thread_key: lifekernel-continuity-design
  state: archived
  protected: false
  last_engaged_at: 2026-08-12 15:05:52+08:00
  value:
    continuity: medium
    durable: high
    rationale: 实现已完成，近期仍可能讨论实际使用反馈；该机制将长期决定 LifeKernel 如何跨对话保持上下文并治理知识。
  card:
    current: AGENTS.md 已重构为常驻记忆入口，分为长期记忆摘要、记忆地图和“最近”；continuity 生成器与 skill 已同步新语义并兼容旧
      marker 迁移。
    decision: AGENTS.md 只保留必须始终在场的摘要和路由；完整记忆位于 Wiki，“最近”维持容量 5、主题合并、有效参与刷新和最多 2 个保护位。
    next: 在新任务与真实使用中观察回想命中率、常驻体积和长期知识确认边界，再按证据调整摘要与轮转规则。
  archived_at: '2026-08-13T19:21:50.625706+08:00'
  eviction_reason: working-set-capacity
---

# Handoff

## 前因

汤少坤希望 LifeKernel 成为能跨新对话自然延续背景的人生管理助手。最初设想是在 `AGENTS.md` 中划分长期和短期记忆：长期规则禁止助手自动修改，近期内容允许自动维护。讨论中先后澄清了 Codex 原生 memories、LLM Wiki、飞书周期汇报和 FIFO 遗忘不是同一层。

## 用户意图

冷启动 Agent 不应要求汤少坤重复说明最近发生了什么。近期上下文必须可立即发现，完整上下文必须能独立 handoff；退出热区的内容仍应可检索，并标注近期连续性价值与长期价值。正式长期知识必须经过单独价值判断和汤少坤批准。

## 关键演进

1. 纯事件摘要被否定，因为不能独立交代前因后果、决定、现状和下一步。
2. 把五份完整 handoff 全塞入 `AGENTS.md` 被否定，因为会挤占指令预算并混淆规则与数据。
3. 最终采用渐进式披露：`AGENTS.md` 保存最多五张 handoff 卡片；相关请求先读取完整 handoff，再按需下钻来源。
4. 纯 FIFO 被否定，因为持续推进的旧主题会被五个新话题机械挤出。最终选择主题合并、仅用户有效参与或实质变化刷新、最多两个保护位的状态感知工作集。
5. 独立 memory 系统被否定；continuity 是统一 LLM Wiki 的一个分支。
6. 飞书汇报被定义为活动日志和事实来源，应位于 `feishu/logs/`，不等于记忆或正式长期知识。
7. 2026-08-12，用户要求把 `AGENTS.md` 从“规则加 Continuity Working Set”重构为由 Jarvis 主动管理的常驻记忆入口。最终结构分为长期记忆摘要、记忆地图和“最近”；完整长期知识与详细近期记录仍留在 Wiki，内部 handoff 字段保持兼容，面向用户的生成标签改为“最近、已经确定、接下来、相关记忆”。

## 已确认决定

- `wiki/` 使用 OKF v0.2，continuity handoff 与正式长期知识位于不同分支。
- `AGENTS.md` 是每次任务自动加载的常驻记忆入口，包含精简的长期记忆摘要、记忆地图、维护与权限规则，以及生成的“最近”。
- 完整 handoff 必须能独立说明前因、用户意图、演进、决定、当前状态、未决事项、下一步和资料入口。
- active handoff 容量为 5，`thread_key` 唯一；最多两个 protected。
- 淘汰顺序优先考虑 completed、paused、较低 continuity value 和较早的 `last_engaged_at`。
- 助手自动维护 continuity、归档、索引和候选；正式长期 Wiki 只有在汤少坤明确批准后才能修改。
- 长期价值与近期连续性价值分开记录，不能用一个分数替代。

## 当前状态

总体设计与实现均已完成。根 `AGENTS.md` 现在是 Jarvis 的常驻记忆入口，分为长期记忆摘要、记忆地图、记忆维护、项目运行边界和容量 5 的“最近”；正式长期知识仍须用户批准。“最近”只提供路由摘要，完整 handoff 位于 Wiki。`maintain-continuity` 已改用 `memory-recent` marker 和自然标签，并能自动迁移旧 marker；单元测试与 skill 校验通过。

## 未决事项

- 需要在真实的后续任务中观察“最近”和记忆地图是否足以命中相关 handoff，以及渐进式下钻是否遗漏关键来源。
- 需要观察长期记忆摘要是否保持精简，或在主动维护中发生重复与膨胀。
- 需要积累归档后短期重新激活率，才能判断当前状态感知淘汰顺序是否需要调整。
- 正式长期知识仍应逐条提出候选并等待汤少坤批准，不能从高 durable handoff 自动晋升。

## 下一步

1. 在下一次新任务中直接用“继续”或主题关键词验证自动恢复体验，并确认模型使用“相关记忆”而不是把摘要当作完整事实。
2. 每次产生跨对话价值的状态变化时更新同一 `thread_key`，不要创建重复 handoff。
3. “最近”接近容量或发生首次归档后，复核淘汰选择和 handoff 的独立可读性。
4. 对 durable value 高的内容只提出正式 Wiki 候选，等待汤少坤明确批准。

## 深入资料

- [`AGENTS.md`](../../../../AGENTS.md)
- [`maintain-continuity` skill](../../../../.agents/skills/maintain-continuity/SKILL.md)
- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
- [`GIT_DATA_POLICY.md`](../../../../GIT_DATA_POLICY.md)
- [`feishu/身份/accounts.yaml`](../../../../feishu/身份/accounts.yaml)
