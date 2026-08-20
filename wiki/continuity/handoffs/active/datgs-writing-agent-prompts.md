---
type: Continuity Handoff
title: DATGS 开发写作助手智能体 Prompt 方案
description: 恢复写作助手智能体架构、V5 baseline、Prompt 设计顺序与宏观调研合同的当前进展
tags: [continuity, work, datgs, writing-agent, prompt]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-20T17:14:37+08:00
sources:
  - id: writing-agent-planning-meeting
    resource: ../../../../.lifekernel/meetings/2026-08-18-ai-writing-agent-planning/会议解读.md
    author: process:jarvis
    last_modified: 2026-08-18
  - id: datgs-write-v5-baseline
    resource: ssh://fayu-dev-tsk/~/projects/datgs-backend?ref=origin/ly/write_v3-20260805
    author: project:datgs-backend
    last_modified: 2026-08-20
  - id: writing-agent-prompt-design-conversation
    resource: conversation://lifekernel/2026-08-20-writing-agent-prompts
    author: human:tang-shaokun
    last_modified: 2026-08-20
x-lifekernel-continuity:
  thread_key: datgs-writing-agent-prompts
  state: active
  protected: false
  last_engaged_at: 2026-08-20T20:32:11+08:00
  value:
    continuity: high
    durable: medium
    rationale: 该工作近期将继续进入 Prompt 设计和真实任务验证；V5 baseline 与模块职责边界会持续影响实现，但尚未形成稳定的长期产品知识。
  card:
    current: "已从资料盘点进入执行设计；用户明确要求忽略当前代码，以 V5 为 baseline。当前先梳理完整执行流程，并定义宏观调研智能体的输入、执行、输出、边界与停止条件。"
    decision: "Prompt 设计顺序采用宏观调研→总规划→主智能体；V5 保留意图确认、计划确认、正式写作、审验/修订的阶段骨架，但原 plan 阶段由主智能体承担的浅搜、方向拆分和计划撰写改由宏观调研与总规划分别承担。"
    next: "在用户确认流程和宏观调研合同后，先起草宏观调研 Prompt v1，并用代表性写作任务验证方向覆盖、职责越界和总规划可消费性。"
---

# Handoff

## 前因

2026-08-18 的 AI 写作智能体规划会把架构收敛为“主智能体只编排，专项智能体承担重工作”，并将宏观分析与广度调研合并为宏观调研智能体，将计划智能体改为总规划智能体，将调研总结改为证据评估智能体，将质量核验改为审验智能体。会议没有闭环各智能体的输入、输出、工具、停止条件和失败交接。

DATGS 远端已有一套 Write V5 流程，可作为阶段机和产物合同的 baseline。V5 原流程包括意图确认、计划阶段、正式写作、审验、恢复与修订；原 plan 阶段仍由主智能体浅搜、拆方向、委派范围调研并汇总计划，与新架构的职责分离不一致。

## 用户意图

汤少坤准备开始执行“开发写作助手的所有智能体 Prompt 方案”任务。他希望先厘清完整执行流程，再逐个设计 Prompt；当前明确要求忽略现行代码实现，切换到 V5 作为 baseline，并首先说清宏观调研智能体接收什么、执行什么、产出什么。

## 关键演进

最初的问题是“先设计哪个智能体的 Prompt”。当前判断为先设计宏观调研，再设计总规划，最后完善主智能体：总规划依赖宏观调研产物，主智能体路由又依赖所有下游合同。

V5 不原样照搬。保留产品阶段、用户确认门和恢复/审验/修订语义；重构 plan 阶段，把问题空间探索交给宏观调研，把计划、一级大纲、研究包和验收条件交给总规划，主智能体只维护状态、路由和失败回退。

## 已确认决定

- 以 V5 为 baseline，不以当前代码为设计依据。
- 设计依据的优先级为：用户最新明确决定与最新讨论/设计文档定义目标，V5 提供阶段骨架和既有合同；两者冲突时以最新目标为准，当前代码不构成约束。
- 最新讨论和设计文档属于设计时约束，不作为每次宏观调研运行时的默认输入；运行时只传入已确认写作契约、任务材料和调研配置。
- Prompt 设计顺序为：宏观调研 → 总规划 → 主智能体。
- 主智能体只负责编排；不能重新承担搜索、方向拆分或计划撰写。
- 宏观调研只建立问题空间，不写正文、不生成完整计划或大纲、不输出最终论点、不替代深度调研和证据评估。
- 当前先用中文定义输入输出，并采用剃刀原则：不预设机器字段、状态枚举、双格式产物或细分实体；只有真实调用证明总规划无法消费时才增加。

## 当前状态

正在形成新版完整流程和宏观调研合同。建议主链为：意图澄清与确认 → 宏观调研 → 总规划与计划确认 → 深度调研/数据分析 → 证据评估 → 写作 → 审验 → 自动返修 → 交付与用户修订。

宏观调研先收缩为最小合同：接收写作任务、已有材料和必要边界；执行材料盘点、广度探索、方向整理与覆盖判断；产出一份宏观调研报告，主体只有主题认识、候选方向、资料/争议/缺口和是否足以进入总规划。方向停止条件是新增探索已不再产生重要新方向，而不是固定搜索次数。

## 未决事项

- 用户是否认可完整主链、三个用户确认门和自动返修的回退路由。
- 产物最终如何序列化暂不决定，先验证中文语义合同。
- 第一批用于验证宏观调研 Prompt 的代表性任务与题材尚未确定。
- 总规划、主智能体及其他专项智能体的详细合同和 Prompt 尚未起草。

## 下一步

1. 用户确认流程与宏观调研合同。
2. 起草宏观调研 Prompt v1，先使用中文最小合同，不提前增加机器字段和实现结构。
3. 选取通用中短篇及内参专报样例，验证方向覆盖、是否越界、是否能被总规划直接消费。
4. 根据真实运行结果修订 Prompt，再进入总规划 Prompt。

## 深入资料

- `.lifekernel/meetings/2026-08-18-ai-writing-agent-planning/会议解读.md`
- `.lifekernel/meetings/2026-08-18-ai-writing-agent-planning/会议原文.md`
- Fayu 开发机 `~/projects/datgs-backend` 的 `origin/ly/write_v3-20260805`
- V5 关键目录：`server/agent_runtime/prompts/write_v5/`、`server/agent_runtime/subagents/definitions/write_v5/`、`server/write_v5/`
