---
type: Technical Reference
title: LifeKernel 方法与工作流：问题分析与重构讨论
description: LifeKernel 的 Skill 重构解决了同一任务命中多个入口时如何分工的问题。任务 Skill 负责整体交付，通用方法按需参与，15 个独立入口按两个根层入口和四个用途组组织。
tags:
- lifekernel
- methodology
- reference
- curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md
  title: LifeKernel 方法与工作流：问题分析与重构讨论（重写前全文）
- resource: "conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6"
  title: "复盘说明四步推进的起点是感觉Skill混乱、尚未知道具体问题"
- resource: "conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90"
  title: "追问最终保留的Skill、实际变化、问题成因与更好的方案"
- resource: "https://developers.openai.com/plugins/build/plugins"
  title: "LifeKernel 方法与工作流：问题分析与重构讨论 · official-plugin-packaging"
- resource: "https://learn.chatgpt.com/docs/build-skills"
  title: "LifeKernel 方法与工作流：问题分析与重构讨论 · official-skill-discovery"
- resource: "https://agentskills.io/specification"
  title: "LifeKernel 方法与工作流：问题分析与重构讨论 · agent-skills-specification"
- resource: "https://diataxis.fr/compass/"
  title: "LifeKernel 方法与工作流：问题分析与重构讨论 · diataxis-compass"
- resource: "git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/projects/lifekernel-skills-map.md"
  title: "LifeKernel 方法与工作流：问题分析与重构讨论 · original-record"
---

# LifeKernel 方法与工作流：问题分析与重构讨论

少坤起初只觉得 Skill 混乱，说不清问题出在哪里，因此安排了盘点、确定问题、重新定位、重构四步。盘点后，他认为最贴合这种感受的是多个入口怎样配合不清楚。原索引把能用于一段说明的双层解释法和能主持整场对话的人生设计术并列，选中方法后还得临时判断谁来组织任务、哪些步骤值得保留。

## 一个任务由谁主导

已有工作流负责整体交付，`find-methodology` 帮助选择和维护通用思考方法。比较技术方案时，由 `research` 组织调研，借横纵分析梳理演进和同类差异。解释概念时，双层解释安排理解层次，`presentation-style` 选择文字、图解、交互或旁白视频。验证产品假设时，最小实验先筛关键假设，`product-management` 下的 `pol-probe-advisor` 再选择验证方式。

13 份方法保留原编号和路径，分为 11 项可组合方法和天赋探索、人生设计两项专题流程。改写后分别说明输入、核心动作、产出、完成条件和独立使用方式。嵌入任务时复用已有材料，沿用任务的交互和交付格式。横纵分析取消固定的 1 万至 3 万字要求，钢人论证在材料充分时直接比较双方最强理由及成立条件。人生设计保留四阶段和多种生活版本的探索。

## 目录与内容归属

当时直接在 `.agents/skills/` 下分组。根层保留 `find-methodology` 和通用调研 `research`，科研、表达与文档、产品工程与协作、记忆与复盘四组分别有 2、4、5、2 个入口。产品管理归入工程组，串起需求决策与交付。组目录不设 `SKILL.md`。独立能力各自维护，专属步骤放入所属入口的 `references/`，跨组复用同一份正文。通用正文省去项目名，仍在仓库维护。

重构合入本地 `main`。13 个项目跟踪入口和两个本地安装入口均能发现并启用，70 个本地链接可读，364 项回归通过。方法库和 PyTorch 在项目外未出现。实际选用能否减少重复步骤仍待任务检验。当时的 `using-wiki` 属于旧记忆流程，现行记忆由 Mneme 维护。

[对话《讨论产品管理归入工程组，并要求改造后的find-methodology完整正文》](conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90) · [对话《复盘说明四步推进的起点是感觉Skill混乱、尚未知道具体问题》](conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6)

延伸阅读　[LifeKernel 方法论与技能使用地图](/semantic/entities/projects/lifekernel/skills-map.md) · [LifeKernel 技能盘点与安装历史](/semantic/entities/projects/lifekernel/skills-history.md)

[《LifeKernel 方法与工作流：问题分析与重构讨论》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md)
