---
type: Continuity Handoff
title: DATGS 开发写作助手智能体 Prompt 方案
description: 恢复写作助手智能体架构、意图识别、宏观调研与双规划智能体 Prompt 进展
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

- 截至 2026-08-25，写作意图、宏观调研、总规划和写作蓝图已经形成正式设计候选；宏观调研与双规划文档见下方资料，尚需真实任务验证。
- 当前 V6 的 `material_research` 以既有 argument 固定切分一次性并行取材，不能根据证据缺口跨波次重规划；未校验分片和 `ready_for_writing=false` 也不能可靠阻断后续链路，因此不作为目标深调合同。
- `server/agent_runtime/skills/evidence-research/` 已包含按问题拆分、交叉校验、动态调整和统一综合的方法，可作为方法来源；嵌入写作链时必须消费既有 `representation.json`、`macro_research.md` 和 `research_plan.md`，不能重新执行前序阶段。
- 当前尚未完成深调协调智能体的正式输入、任务包、输出、失败传播、停止条件及与证据评估的交接合同。

## 未决事项

- 深调任务如何从 `research_plan.md` 的研究问题、证据需求、替代解释和反证条件动态生成。
- evidence patch 与最终业务产物采用 Markdown、结构化证据包还是组合形式。
- 分片校验问题何时阻断、何时排除或降级，以及 evidence gap 触发补调的条件和上限。
- 深调局部判断与证据评估全局综合的精确字段和责任边界。
- 宏观调研、双规划和深调合同如何用真实任务联合验收。

## 下一步

1. 定义冻结上游产物的输入使用矩阵，以及主智能体与深调协调智能体之间的启动、完成和失败交接。
2. 定义资料子智能体任务包与 evidence patch，明确失败状态、剩余缺口和禁止回传的内容。
3. 定义协调智能体的单写者合并、去重、冲突登记、预算更新、波次重规划和停止合同。
4. 建立输出消费矩阵，切清证据评估、写作蓝图和正文如何确定性消费深调结果。
5. 使用通用长文、内参专报和高歧义官方文章验证跨波次资料利用、证据可追溯性、失败传播、循环终止和下游成文效果。

## 资料

- [宏观调研阶段设计](https://lawftech.feishu.cn/docx/Vp0QdW95oofHFKx5urKcF6Nsnad)
- [双规划智能体设计](https://lawftech.feishu.cn/docx/XqmJd80fQo1dWzxNML9ceY1qnIg)
- Fayu 开发机 `~/projects/datgs-backend/server/agent_runtime/skills/evidence-research/SKILL.md`
- Fayu 开发机 `~/projects/datgs-backend` 的 `origin/develop`
