---
type: Continuity Handoff
title: DATGS 开发写作助手智能体 Prompt 方案
description: 恢复写作助手智能体架构、宏观调研、双规划与深度调研改造进展
tags: [continuity, work, datgs, writing-agent, prompt]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-25T20:59:25+08:00
sources:
  - id: writing-agent-planning-meeting
    resource: ../../../../feishu/logs/evidence/daily/2026/08/2026-08-18/supplements/ai-writing-agent-planning-analysis.md
    author: process:jarvis
  - id: writing-agent-prompt-design-conversation
    resource: conversation://lifekernel/2026-08-20-writing-agent-prompts
    author: human:tang-shaokun
  - id: macro-research-stage-design
    resource: https://lawftech.feishu.cn/docx/Vp0QdW95oofHFKx5urKcF6Nsnad
    author: process:jarvis
  - id: planning-chain-design
    resource: https://lawftech.feishu.cn/docx/XqmJd80fQo1dWzxNML9ceY1qnIg
    author: process:jarvis
  - id: datgs-write-v6-current-deep-research
    resource: ssh://fayu-dev-tsk/~/projects/datgs-backend?ref=origin/develop
    author: project:datgs-backend
  - id: datgs-evidence-research-skill
    resource: ssh://fayu-dev-tsk/~/projects/datgs-backend/server/agent_runtime/skills/evidence-research/SKILL.md
    author: project:datgs-backend
---

# DATGS 开发写作助手智能体 Prompt 方案

## 当前目标

在团队既定的“写作主智能体调度专项智能体”架构内，重做深度调研阶段。当前不讨论主智能体与确定性 workflow 是否重叠，也不顺带改写上层状态机。

## 已确认决定

- 运行链保持为：意图识别 → 宏观调研 → 总规划与 G2 确认 → 深度调研 → 证据评估 → 写作蓝图 → 一次性全文写作 → 审验。
- 写作意图唯一产物为 `representation.json`，只包含 `task`、`purpose`、`audience`、`situation_genre` 和 `constraints`。
- 宏观调研负责建立问题空间；总规划智能体在深调前产出 `research_plan.md`；写作蓝图智能体在证据评估后产出 `writing_blueprint.md`。三个阶段不互相代写。
- 主智能体负责阶段路由。G2 后由主智能体调用一个深调协调智能体；协调智能体读取冻结的完整上游产物，维护共享研究议程、覆盖、冲突、缺口和预算，按波次并发多个资料子智能体。
- 资料子智能体只接收当前问题包及必要全局边界，返回可合并的 evidence patch、失败状态和剩余缺口；协调智能体作为单写者合并结果并决定补调或停止，不能让多个子智能体并发写共享产物，也不能把完整轨迹回灌主上下文。
- 深调协调智能体只做支撑任务拆分、重规划和停止所需的局部证据判断；证据评估智能体负责跨问题全局综合、工作假设修订和写作可用性裁决。
- 正式写作采用一次性全文生成，不沿用当前 V6 的 `article_section` 逐章调用。
- 只有真实运行证明下游无法消费时才增加字段、状态或文件，不为工程便利预设过重 Schema。

## 当前状态

- 截至 2026-08-27，写作意图、宏观调研、总规划和写作蓝图已经形成正式设计候选；刘洋的写作 V6 分支已通过 Merge #711（`6bf9d075`，`feat/write-v6-20260818`）合入 `origin/develop`，深度调研设计应以该版本为当前工程基线。
- 当前 `material_research` 已能把 `research_plan` 中的 `research_tasks` 投影为调研任务，并要求每项产出 `materials/dig_<task_id>.json` 及通过校验的 `.verify.json`；缺失或不合格分片会自动补跑一次，仍不完整则阻断 `evidence_assessment`。先前关于“分片校验不能可靠阻断后续链路”的判断已经过时。
- 当前父运行仍按既有任务一次性派发同一种 `deep_researcher`，没有共享研究议程、跨任务去重与冲突登记、基于证据缺口的定向补波和全局预算停止；因此仍不等同于目标深调协调智能体。
- `server/agent_runtime/skills/evidence-research/` 已包含按问题拆分、交叉校验、动态调整和统一综合的方法，可作为方法来源；嵌入写作链时必须消费既有 `representation.json`、`macro_research.md` 和 `research_plan.md`，不能重新执行前序阶段。
- 当前尚未完成深调协调智能体的正式输入、任务包、输出、失败传播、停止条件及与证据评估的交接合同。

## 未决事项

- 深调任务如何从 `research_plan.md` 的研究问题、证据需求、替代解释和反证条件动态生成。
- evidence patch 与最终业务产物采用 Markdown、结构化证据包还是组合形式。
- 分片校验问题何时阻断、何时排除或降级，以及 evidence gap 触发补调的条件和上限。
- 深调局部判断与证据评估全局综合的精确字段和责任边界。
- 宏观调研、双规划和深调合同如何用真实任务联合验收。

## 下一步

1. 先以当前 `develop` 的 `MaterialResearchShard`、分片校验和证据入库为兼容边界，定义深调协调智能体的启动、完成和失败交接，不先推翻已合入的数据合同。
2. 定义资料子智能体的问题包与 evidence patch，明确支持证据、反证、替代解释、适用范围、失败状态、剩余缺口和禁止回传的完整轨迹。
3. 定义协调智能体的共享研究议程、单写者合并、跨任务去重、冲突登记、预算更新、定向补波和全局停止合同，并映射到当前 `material_research` 调度接缝。
4. 建立输出消费矩阵，切清深调局部证据判断与 `evidence_assessment` 全局综合、写作可用性裁决之间的边界。
5. 使用通用长文、内参专报和高歧义官方文章验证跨波次资料利用、证据可追溯性、失败传播、循环终止和下游成文效果。

## 资料

- [宏观调研阶段设计](https://lawftech.feishu.cn/docx/Vp0QdW95oofHFKx5urKcF6Nsnad)
- [双规划智能体设计](https://lawftech.feishu.cn/docx/XqmJd80fQo1dWzxNML9ceY1qnIg)
- Fayu 开发机 `~/projects/datgs-backend/server/agent_runtime/skills/evidence-research/SKILL.md`
- Fayu 开发机 `~/projects/datgs-backend` 的 `origin/develop`
