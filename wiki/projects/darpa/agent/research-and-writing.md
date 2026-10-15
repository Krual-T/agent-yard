---
type: Note
title: "DARPA 调研与写作协作"
description: "通用 research、领域分析 Skill 的职责、最新合并状态与质量缺口"
status: stable
generated:
  by: process:codex
sources:
  - id: owner-orchestration-skill-reuse-20261015
    resource: conversation://codex/01a13eb4-ed2a-71d3-a100-f25b67b2880d
    author: human:tang-shaokun
  - id: orchestration-skill-reuse-validation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-orchestration-skill-reuse
    author: system:jarvis
  - id: owner-research-skill-expression-20261015
    resource: conversation://lifekernel/2026-10-15-research-skill-expression
    author: human:tang-shaokun
  - id: research-skill-depth-merge-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-merge
    author: system:jarvis
  - id: owner-research-skill-implementation-20261015
    resource: conversation://lifekernel/2026-10-15-research-skill-implementation
    author: human:tang-shaokun
  - id: research-skill-depth-validation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-validation
    author: system:jarvis
  - id: owner-research-skill-depth-feedback-20261015
    resource: conversation://lifekernel/2026-10-15-research-skill-depth-feedback
    author: human:tang-shaokun
  - id: benchmarking-research-depth-20261015
    resource: ../../../../research/darpa/benchmarking-research-depth-20261015.md
    author: system:jarvis
  - id: benchmarking-instruction-responsibilities-20261014
    resource: ../../../../research/darpa/benchmarking-instruction-responsibilities-20261014.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA 调研与写作协作

截至 2026-10-15，`research 2.0.0` 已合入开发机后端 `develop`；最新合并为 `52d0e50e`，该次合并未重启服务。调研与写作内容质量仍未验收通过。

## 本人确认的组织与产物

在 `research 2.0.0` 合并后，汤少坤继续指出指引表述生硬，并给出“目标与产出”的改写示例：先明确用户实际意图，再整理为具体调研问题，将交付大致分为简单事实查证和较为全面的系统调研。简单查证查找并核实材料后直接回答；系统调研按意图划分多个方向，一般不超过 5 个，汇总为经过交叉检验的调研报告。后续维护应沿着这一顺序自然说明如何开展工作。[本人示例](conversation://lifekernel/2026-10-15-research-skill-expression)

同日后续，汤少坤反馈当前 `research/zh/SKILL.md` 对原有方法简化过多，要求参考 DATGS 的 `evidence-research`，以及写作流程中的深度调研和子智能体 Prompt。本人特别指出，曾出现调研产出的表述影响后续成稿的问题；调研阶段应避免反复使用“无法判断”“不能据此”等防御性表达，对确定性的要求应与实际用途相称。[本人反馈](conversation://lifekernel/2026-10-15-research-skill-depth-feedback)

后续方案讨论中，本人指定资料目录使用 `调研资料/<方向>/`，要求纳入每个方向产出的 `调研中间材料.md` 大纲，以及综合产物 `调研报告.md` 的大纲，随后授权开始编写，并明确将方法与标题中的“研究”统一改为“调研”，例如“调研问题与范围”。入口保留通用要求，方向调研和综合报告分别放入按职责读取的 reference；简单查证可直接回答，单方向按用途交付，多方向再进行跨方向综合。[本人要求](conversation://lifekernel/2026-10-15-research-skill-implementation)

本人确认主智能体负责编排、多个子智能体分别调研不同方向；调研方法约定问题分解、材料分别存放、交叉校验和报告产出，具体查询、来源与执行方式交给智能体判断。写作角色保持通用，通过加载不同 Skill 撰写不同类型文章。

2026-10-15，汤少坤提出 DARPA 已支持异步子智能体，本地 `orchestrate-subagents` 可以直接复制复用，不再单独改写编排方法。开发机分支 `dev/reuse-orchestration-skill` 的实现提交 `c450fbed` 已将描述与正文逐字复制为 `2.1.0`，入口仅保留 DARPA 所需的中文 `name`；目录、稳定 ID 与中文运行路径沿用现有定义。正式加载和只读副本检查通过，提交门禁为 44 项治理与 39 项相关回归通过。工作树为 `/home/tsk/projects/worktrees/darpa/reuse-orchestration-skill/darpa_fullstack/darpa_backend`，尚未合入 `develop`、推送或重启服务；本次未新增真实模型协作评测。[本人说明](conversation://codex/01a13eb4-ed2a-71d3-a100-f25b67b2880d) [实施验证](command://ssh/fayu-dev-tsk/2026-10-15-orchestration-skill-reuse)

方向产物采用 `调研资料/<方向>/调研中间材料.md`，综合产物为 `调研报告.md`；早期的 `方向材料/<方向>/` 已被后续命名替代。

## 合并与质量状态

2026-10-15 已在 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/research-skill-depth/darpa_fullstack/darpa_backend` 的 `dev/research-skill-depth` 分支完成 `research 2.0.0`，主实现提交 `65bd5d12`，转述要求补充提交 `4bc2ad17`。入口、两份 reference、大纲及调研和综合角色指引已更新，方向产物为 `调研资料/<方向>/调研中间材料.md`。主实现通过 44 项治理与 397 项相关回归，增量通过 44 项治理与 21 项回归，最终运行副本、Prompt 加载和 wheel 资源检查通过。给定原文摘录的真实模型采样能生成中间材料、报告和文章，但仍将材料未覆盖的成果推成技术发展状态，内容质量尚未验收通过；本轮未验证端到端工具检索和多智能体协作。实现及评测记录见该工作树 `docs/experience/benchmarking-application.md`。[实施验证](command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-validation)

随后按本人要求，与开发机 `develop` 的记忆百分比改动合并为 `52d0e50e`，主工作区 `/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop` 已快进到该提交。合并版本通过 44 项治理检查与 463 项相关回归，5 项 external 排除、5 项警告；日志在上述任务工作树 `.test-impact/research-develop-merge/gate.log`。更新前后逐字比较暂存区、未暂存差异与状态列表，确认两份主 Prompt 的暂存修改和旧 `evidence-research/.gitignore` 的暂存删除完整保留。本次未推送中央远程仓库或重启服务，模型质量继续沿用前述未通过状态。[合并验证](command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-merge)

端到端工具检索和多智能体协作尚未验证。早期调用曾在首轮无内容超时，这些记录不构成方法有效性的证据。

## 领域方法与主角色

领域 Skill 名称为 `technology-project-analysis`（科技项目发现与对标分析），应用与助手仍为 `benchmarking`、`benchmarking/default`。入口维护共同证据方法，项目发现、比较分析和不同报告类型按 reference 使用。早期“暂不引入 evidence-research”属于改名阶段，后续已转向通用 `research` 与 `orchestrate-subagents`。

本人要求主 Prompt 维护高级分析师的业务责任、证据边界和必要澄清；正式克制的标题、项目名加描述，减少重复，服从最新格式要求。Skill 维护研究方法，应用上下文维护资料关系和工具能力。职责设计见[分析说明](../../../../research/darpa/benchmarking-instruction-responsibilities-20261014.md)，方法研究见[调研深度报告](../../../../research/darpa/benchmarking-research-depth-20261015.md)。

后续引用卡片、小窗口及项目／公告关联的展示需求已记录，形式与协议仍待确定；不得据此认为引用改造已经实施。历史实现与全部验证记录以开发机后端 `docs/experience/benchmarking-application.md` 为准。
