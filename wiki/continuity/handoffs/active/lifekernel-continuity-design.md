---
type: Continuity Handoff
title: LifeKernel 跨对话连续性设计
description: 恢复近期 handoff、语义工作集、OKF Wiki 与飞书日志分层设计的完整上下文
tags: [continuity, lifekernel, architecture]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-01T00:51:02+08:00
sources:
  - id: design-conversation
    resource: conversation://lifekernel/2026-07-31--2026-08-01
    author: human:tang-shaokun
    last_modified: 2026-08-01
x-lifekernel-continuity:
  thread_key: lifekernel-continuity-design
  state: completed
  protected: false
  last_engaged_at: 2026-08-01T00:51:02+08:00
  value:
    continuity: medium
    durable: high
    rationale: 实现已完成，近期仍可能讨论实际使用反馈；该机制将长期决定 LifeKernel 如何跨对话保持上下文并治理知识。
  card:
    current: 冷启动规则、continuity skill、OKF Wiki 和飞书日志迁移均已实现并通过校验。
    decision: AGENTS 只放 5 张路由卡；完整 handoff 位于 Wiki；采用主题合并、有效参与刷新、最多 2 个保护位的状态感知工作集。
    next: 在实际跨对话使用中观察恢复质量和归档后重激活率，再按证据调整价值与保护规则。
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

## 已确认决定

- `wiki/` 使用 OKF v0.2，continuity handoff 与正式长期知识位于不同分支。
- `AGENTS.md` 是冷启动入口，只包含规则和生成的近期卡片。
- 完整 handoff 必须能独立说明前因、用户意图、演进、决定、当前状态、未决事项、下一步和资料入口。
- active handoff 容量为 5，`thread_key` 唯一；最多两个 protected。
- 淘汰顺序优先考虑 completed、paused、较低 continuity value 和较早的 `last_engaged_at`。
- 助手自动维护 continuity、归档、索引和候选；正式长期 Wiki 只有在汤少坤明确批准后才能修改。
- 长期价值与近期连续性价值分开记录，不能用一个分数替代。

## 当前状态

总体设计与实现均已完成。根 `AGENTS.md` 现在定义不可自动修改的核心规则、冷启动协议和最多五张的连续性工作集；`maintain-continuity` skill 负责完整 handoff、状态感知淘汰、归档、索引、日志和卡片同步；`wiki/` 是 OKF v0.2 LLM Wiki；飞书周期日志已迁移到 `feishu/logs/`。连续性测试、周期汇报测试、两个 bundle 校验和 skill 校验均已通过，已部署的 systemd unit 也已同步新路径。

## 未决事项

- 需要在真实的后续对话中观察卡片是否足以命中相关 handoff，以及渐进式下钻是否遗漏关键来源。
- 需要积累归档后短期重新激活率，才能判断当前状态感知淘汰顺序是否需要调整。
- 正式长期知识仍应逐条提出候选并等待汤少坤批准，不能从高 durable handoff 自动晋升。

## 下一步

1. 在下一次新对话中直接用“继续”或主题关键词验证自动恢复体验。
2. 每次产生跨对话价值的状态变化时更新同一 `thread_key`，不要创建重复 handoff。
3. 工作集接近容量或发生首次归档后，复核淘汰选择和 handoff 的独立可读性。
4. 对 durable value 高的内容只提出正式 Wiki 候选，等待汤少坤明确批准。

## 深入资料

- [`AGENTS.md`](../../../../AGENTS.md)
- [`maintain-continuity` skill](../../../../.agents/skills/maintain-continuity/SKILL.md)
- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
- [`GIT_DATA_POLICY.md`](../../../../GIT_DATA_POLICY.md)
- [`feishu/身份/accounts.yaml`](../../../../feishu/身份/accounts.yaml)
