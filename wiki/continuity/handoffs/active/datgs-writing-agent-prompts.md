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
  last_engaged_at: 2026-08-20T20:53:02+08:00
  value:
    continuity: high
    durable: medium
    rationale: 该工作近期将继续进入 Prompt 设计和真实任务验证；V5 baseline 与模块职责边界会持续影响实现，但尚未形成稳定的长期产品知识。
  card:
    current: "Fayu 的 `~/projects/datgs-backend` 已安全切到与 `origin/develop` 一致的 `6558cee1`；V6 已形成六智能体、两类题材及 G1/G2/G3 后端闭环，101 项单元测试和 6 项 PostgreSQL 集成测试通过，但尚无真实模型/联网/前端端到端验收。"
    decision: "Prompt 设计顺序采用宏观调研→总规划→主智能体；V5 保留意图确认、计划确认、正式写作、审验/修订的阶段骨架，但原 plan 阶段由主智能体承担的浅搜、方向拆分和计划撰写改由宏观调研与总规划分别承担。"
    next: "先决定是否直接以 V6 取代 V5 成为新 baseline；若采用，优先修正深调前锁定中心判断、证据评估不阻断写作，以及宏观调研合同过重三项，再做真实任务端到端验证。"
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

2026-08-20，Fayu 开发机 `~/projects/datgs-backend` 已从个人仓库地图分支安全切换到 `develop`，当前为 `6558cee1`，与 `origin/develop` 一致且工作区干净。原本地 `develop` 的 `860fdcc0` 已由 `backup/develop-before-v6-20260820` 保留；其补丁也与个人分支上的 `43e7b99e` 完全一致。

V6 已实现意图确认、宏观调研、规划、G2 计划确认、深度材料调研、证据评估、分章写作、全文审验和 G3 批注修订。当前六个专项角色为宏观调研、规划、深度调研、证据评估、写作和审验；数据查询能力并入深度调研，没有新增数据分析或协作智能体。首版体裁仅有通用长文与内参专报。

验证结果：`tests/unit/write_v6` 101 项通过，`tests/integration/write_v6` 6 项 PostgreSQL 流程测试通过。集成测试由测试代码直接提交结构化产物，没有执行真实模型、真实联网调研或前端交互；当前汤少坤目录也没有运行本仓库的 Uvicorn 服务，因此不能据此认定已部署完成。

与最新设计目标相比，当前有三项关键偏差：宏观调研合同要求稳定编号、逐字摘录和严格来源对象，比最小语义合同更重；规划必须在深调前用宏观调研的逐字摘录支持中心判断，存在过早锁定结论的问题；证据评估的 `ready_for_writing=false` 当前不会阻断文章流水线，也没有按证据缺口自动触发补充调研。

宏观调研先收缩为最小合同：接收写作任务、已有材料和必要边界；执行材料盘点、广度探索、方向整理与覆盖判断；产出一份宏观调研报告，主体只有主题认识、候选方向、资料/争议/缺口和是否足以进入总规划。方向停止条件是新增探索已不再产生重要新方向，而不是固定搜索次数。

## 未决事项

- 用户是否认可完整主链、三个用户确认门和自动返修的回退路由。
- 产物最终如何序列化暂不决定，先验证中文语义合同。
- 第一批用于验证宏观调研 Prompt 的代表性任务与题材尚未确定。
- 总规划、主智能体及其他专项智能体的详细合同和 Prompt 尚未起草。
- 是否直接把已发布的 V6 作为新 baseline，还是继续以 V5 加最新设计重新定义合同，尚待汤少坤决定。
- V6 的三项关键偏差是否先修复，以及是否安排真实模型、联网检索、前端和开发环境的端到端验收，尚未决定。

## 下一步

1. 决定 V6 是否取代 V5 成为当前 baseline。
2. 若采用 V6，先修改宏观调研与规划合同，并让证据不足真正阻断或回退调研。
3. 选取通用长文及内参专报样例，执行真实模型、联网、数据库迁移、前端交互和恢复/修订验收。
4. 根据真实运行结果继续收缩 Prompt 和结构化合同。

## 深入资料

- `.lifekernel/meetings/2026-08-18-ai-writing-agent-planning/会议解读.md`
- `.lifekernel/meetings/2026-08-18-ai-writing-agent-planning/会议原文.md`
- Fayu 开发机 `~/projects/datgs-backend` 的 `origin/ly/write_v3-20260805`
- V5 关键目录：`server/agent_runtime/prompts/write_v5/`、`server/agent_runtime/subagents/definitions/write_v5/`、`server/write_v5/`
