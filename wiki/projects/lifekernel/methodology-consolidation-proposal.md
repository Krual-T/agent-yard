---
type: Technical Reference
title: LifeKernel 方法与工作流：问题分析与重构讨论
description: 核对参与范围、入口配合、嵌入裁剪与内容归属四项关系缺口，保留此前重构候选的判断变化
tags: [lifekernel, methodology, reference, curation]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-06T20:37:54+08:00
sources:
  - id: relationship-problems-request-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 围绕方法和工作流的关系不直观，完成盘点后进入第二步确定问题
  - id: relationship-source-review-20261106
    resource: command://codex/lifekernel-methodology-organization/2026-11-06
    author: agent:jarvis
    title: 核对方法正文、调研与解释入口、产品实验参考及技术设计与写作规则的组合约定
  - id: organization-request-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
  - id: current-inventory-20261106
    resource: command://codex/lifekernel-methodology-organization/2026-11-06
    author: agent:jarvis
  - id: problem-and-alternatives-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 追问最终保留的Skill、实际变化、问题成因与更好的方案
  - id: agent-skills-specification
    resource: https://agentskills.io/specification
    author: project:agentskills
  - id: diataxis-compass
    resource: https://diataxis.fr/compass/
    author: human:daniele-procida
  - id: original-record
    resource: git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/projects/lifekernel-skills-map.md
    author: project:lifekernel
---

# LifeKernel 方法与工作流：问题分析与重构讨论

本人指定按四步推进：盘点现有方法 → 确定存在的问题 → 重新确定 `find-methodology` 的定位 → 重构。[第一步盘点](skills-map.md)已完成；2026-11-06 进入第二步，聚焦“方法和工作流的关系不直观”。以下是 Jarvis 依据当前正文形成的问题判断，供继续讨论；定位与实施范围留在后续步骤。

## 当前问题判断

现有资料已经能回答“有哪些方法、分别能做什么”。对具体请求，仍有四处关系需要临时推断：一个条目参与任务的多大范围、多个入口怎样配合、完整方法 Prompt 怎样嵌入已有流程，以及新经验应归入哪里。

这里按任务中的职责分析内容。方法可以指导一个局部动作，也可以展开成完整流程；Skill 是装载说明与资源的形式，其内部可以同时包含方法和流程。[Agent Skills 规范](https://agentskills.io/specification)允许正文包含步骤、输入输出示例，并通过参考文件按需加载内容。第一步的“13 项方法文件、9 个相关任务入口”采用存放位置计数，不能据此划出互斥的内容类别。

## 四项具体问题

### 1. 同列条目的参与范围差异很大，入口没有表达出来

[双层解释法](/home/Shaokun.Tang/.codex/skills/find-methodology/references/02-two-layer-explanation.md)可以用于一段说明；[人生设计术](/home/Shaokun.Tang/.codex/skills/find-methodology/references/12-life-design.md)规定四阶段对话、6～9 个主问题、三个五年方案与完整报告。[横纵分析法](/home/Shaokun.Tang/.codex/skills/find-methodology/references/04-horizontal-vertical-analysis.md)同时包含分析视角、来源要求、未来推演和报告结构。

它们在 `find-methodology` 中都以“遇到什么情况 → 用哪个方法”并列出现。阅读索引时，使用者仍需打开全文判断：这是给当前流程补一个分析动作，还是会展开成另一套完整任务流程。入口没有说明这一参与范围，构成理解关系的第一处障碍。

### 2. 同一请求能命中多个入口，主次与配合方式缺少约定

[`find-methodology`](/home/Shaokun.Tang/.codex/skills/find-methodology/SKILL.md)要求开始任何任务前查看自己的 13 项索引；[`research`](../../../.agents/skills/research/SKILL.md)、[`output-style`](../../../.agents/skills/output-style/SKILL.md)、[`product-management`](../../../.agents/skills/product-management/SKILL.md)也各有场景选择规则。方法库与这些入口之间，尚未说明谁组织整项任务、何时引入另一份材料，以及各自负责什么产物。

| 同一个请求 | 当前可命中的材料 | 未明确的配合关系 |
| --- | --- | --- |
| 研究某技术的发展，并比较同类方案 | 横纵分析；research 的系统调研 | 两份材料都组织研究和报告，分析动作与整项调研如何分工 |
| 把一个概念给新手讲清楚，再给专业解释 | 双层解释；output-style | 解释内容的层次与呈现形式的选择如何配合 |
| 验证一个产品假设 | 最小实验；product-management 的 [pol-probe-advisor](/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/product-management/references/.library/skills/pol-probe-advisor/SKILL.md) | 通用假设筛选与产品验证方式选择在什么条件下接续或择一使用 |

这些交集需要按各自产物判断。事实核查还审查推理、因果与价值判断，research 的事实查证主要核实事实；通用最小实验会筛选关键假设，产品实验参考进一步选择验证方式。主题相近本身不足以决定合并。

本轮实读了产品入口与 `pol-probe-advisor` 的用途、输入、五类验证方式和交互依赖段落；其他产品子技能的覆盖范围沿用第一步的目录核对，不外推为已逐篇审查。

### 3. 方法与独立对话的要求写在一起，嵌入工作流时依赖临时裁剪

横纵分析指定 10000～30000 字；[双向钢人论证](/home/Shaokun.Tang/.codex/skills/find-methodology/references/09-two-sided-steelman.md)要求问一个问题并等待回答后再作判断；人生设计同时安排追问、阶段推进和最终报告。这些是当前方法 Prompt 的交互与交付要求。

`find-methodology` 已写明“篇幅和交互按实际需要调整”。因此已有总体调整原则；具体缺口在于：当这些材料参与别的工作流时，哪些是保留其作用所必需的分析动作，哪些是独立使用时的对话安排，正文没有拆开说明。每次组合仍要临时判断哪些部分适用。

例如，在已有充分材料的技术方案比较中借用钢人论证，双方最强理由与成立条件直接服务于比较；额外一轮提问是否需要，应结合当前缺口判断。方法正文将这两部分连成固定顺序，使嵌入关系难以直接读出。

### 4. 新方法的收录规则，缺少跨入口的归属判断

`find-methodology` 要求出现新的可复用方法时存入 `references/`、更新索引，并对照已有方法避免重复。现有可复用做法还分布在任务 Skill、产品参考库、常驻要求及学习记录中，具体分布见[盘点](skills-map.md)。

当前收录说明没有交代：新经验适合独立成为通用方法、补充某个任务流程，还是引用已有正文；“对照已有方法”也没有说明如何与这些其他存放位置核对。以后沉淀一条写作或产品验证经验时，仍需临时决定正文归属。重复保存与规则分叉是这处缺口需要观察的后续影响。

## 已有的清楚配合关系

[`write-technical-design`](../../../.agents/skills/write-technical-design/SKILL.md)明确负责技术结构与工程判断，并引用 [`ai-writing-rules`](../../../.agents/skills/write/ai-writing-rules/SKILL.md)处理文字质量；后者也写明领域 Skill 主导结构、专业判断与验证，同一文档选一个结构主 Skill。

这说明现有库已经有可直接读懂的组合约定。本轮问题集中在方法库与调研、解释、产品等任务入口之间，以及方法 Prompt 内部的参与范围；不同位置应逐项判断。

## 核对范围与下一步边界

本人已经明确反馈“方法和工作流的关系不直观”，此前的分类与保留清单也未让实际变化变得清楚。本轮进一步核对了入口、方法正文及几组具体场景，确认以上四处说明缺口。误选入口、重复读取、多余追问与不合适篇幅的发生频率和改善幅度，留给真实任务对照验证。

第二步的问题定义是：**方法与工作流之间的参与范围、调用分工、嵌入边界与正文归属缺少明确说明，组合使用依赖临时判断。** 第三步再依据这些问题确定 `find-methodology` 的职责和边界，第四步落实改动。当前活动 Skill 正文与安装位置均保持原状。

## 此前候选与判断变化

- 2026-10-22：本人希望把较多方法内化到 `find-methodology`；Jarvis 曾提出将调研、写作、解释、产品、科研入口归入统一入口，涉及产品参考库、科研手册、调用者与资源迁移。该候选未实施，详见[原始记录](git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/projects/lifekernel-skills-map.md)。
- 2026-11-06 早先：Jarvis 提出保留 10 个相关入口，将事实核查、横纵分析、双层解释正文分别归入调研或解释入口，并精简 Prompt、把方法库纳入 Git。本人追问实际变化、问题成因与更好的办法后，Jarvis 将建议缩为原位修正文与触发边界，三处迁移暂缓。
- 随后本人指定四步讨论顺序。当前按盘点结果重新确定问题；先前的迁移、原位修订与版本维护方案作为候选历史保留，尚未成为本轮重新定位或重构的结论。前两版可视化展示的是此前候选。

先前候选的具体改动、真实请求验证场景和恢复安排保存在[本页上一版](git://lifekernel/36d882af/wiki/projects/lifekernel/methodology-consolidation-proposal.md)；安装与整理时间线见[技能历史](skills-history.md)。
