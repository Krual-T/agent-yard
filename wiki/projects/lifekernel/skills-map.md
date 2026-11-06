---
type: Capability Map
title: LifeKernel 方法论与技能使用地图
description: 按当前问题定位常驻原则、13项思考方法和任务工作流，说明重叠内容及正文归属
tags: [lifekernel, methodology, skills, organization]
aliases: [方法论地图, 方法库, 思考工具箱, 技能地图]
keywords: [苏格拉底式提问, 第一性原理, 本体论, 本体工程, 反向拆解, 跨领域借解, 经典问题, 横纵分析, 横纵分析法, 事实核查, 专家会诊, 双向钢人论证, 最小实验, 双层解释法, 天赋探索, 人生设计术]
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-06T19:53:00+08:00
sources:
  - id: organization-request-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
  - id: current-inventory-20261106
    resource: command://codex/lifekernel-methodology-organization/2026-11-06
    author: agent:jarvis
    title: 实读13项方法、相关技能入口、产品目录和既有学习记录
  - id: methodology-consolidation-request-20261022
    resource: conversation://codex/01a16171-2293-7a00-ac74-4a7d01a8b97e
    author: human:tang-shaokun
  - id: earlier-inventory
    resource: skills-history.md
    author: agent:jarvis
---

# LifeKernel 方法论与技能使用地图

2026-11-06，汤少坤提出继续整理此前讨论过、目前比较杂乱的方法论。本页把现有入口按用途组织，方便回答“现在该用哪个方法、正文在哪里、哪些内容重叠”。分类与归并建议属于 Jarvis 的整理判断；现有 Skill 的名称、安装和调用规则继续以活动正文为准。

## 先按当前障碍找入口

任务已经明确时，直接进入对应工作流。遇到具体卡点，再从思考方法中补充所需部分；简单任务可以直接处理。

| 当前情况 | 从哪里开始 |
| --- | --- |
| 绕了很久，目标、事实和假设混在一起 | 第一性原理；关键含义仍不清楚时用苏格拉底式提问 |
| 概念、角色、关系或分类混杂 | 本体工程 |
| 想学习一个优秀成品，或寻找已有解法 | 反向拆解、跨领域借解；同时检查是否属于经典问题的变体 |
| 需要核实说法、系统了解对象或比较资料 | `research`；按需要选事实核查或横纵分析 |
| 两个选项难取舍，或不同专业关注点冲突 | 双向钢人论证、专家会诊 |
| 争论取决于一个尚未验证的关键假设 | 最小实验 |
| 要理解概念、写清材料或同步工作 | `output-style`、`ai-writing-rules`；双层解释按受众选用 |
| 要做产品、科研、技术设计、复盘或协作 | 直接使用下方对应任务工作流 |
| 想探索个人优势与未来方向 | 天赋探索、人生设计；以本人具体经历和实际反馈修订判断 |

## 常驻原则与按需方法

常驻原则由活动指令维护；本页提供入口，完整要求在原处读取：

- 从最终目标、基本事实和真实约束出发，并考虑经典问题与已有解法：[Jarvis 的任务推进](../../../.codex/model-instructions/Jarvis.md#任务推进)。
- 对新增对象、依赖和流程作实际取舍，优先复用现有实现：[开发协作的工程判断](../../../.agents/development.md#工程判断)。
- 保留事实、本人陈述、助手判断及来源的区别，一个事实维护一份权威记录：[Wiki 维护](../../../.agents/skills/using-wiki/SKILL.md#增删改与整理)。

第一性原理既是常驻要求，也有可在复杂问题中展开的参考方法。跨领域借解与“经典问题变体”共同帮助寻找可迁移机制，使用时要核对当前问题的差异与解法前提。

## 13 项思考方法，按六种用途归组

截至 2026-11-06，现有正文位于本机 `~/.codex/skills/find-methodology/references/`，尚未纳入 LifeKernel 的 Git。下表的文件名相对该目录；方法完整正文继续在原文件中维护。

| 用途 | 方法与现有文件 | 解决什么问题，得到什么 |
| --- | --- | --- |
| 澄清与建模 | 苏格拉底式提问 · `01-socratic-inquiry.md` | 追问会改变判断的歧义，形成准确问题及待验证假设 |
| 澄清与建模 | 第一性原理 · `07-first-principles.md` | 区分基本事实与习惯假设，从目标和约束推导可行路径 |
| 澄清与建模 | 本体工程 · `13-ontology-engineering.md` | 定义概念、关系和约束，用真实实例检查模型 |
| 学习与借鉴 | 反向拆解 · `03-reverse-teardown.md` | 从成品还原目标、结构与关键选择，提炼可迁移做法 |
| 学习与借鉴 | 跨领域借解 · `08-cross-domain-transfer.md` | 寻找结构相似的经典问题或外部案例，转成当前可试的机制 |
| 调研与查证 | 横纵分析法 · `04-horizontal-vertical-analysis.md` | 结合演变过程与同类比较，解释现状、路径依赖和条件 |
| 调研与查证 | 事实核查 · `05-fact-checking.md` | 检查来源、时效与推理，形成带依据和适用范围的判断 |
| 选择与验证 | 专家会诊 · `06-expert-panel.md` | 引入互补的分析视角，找出分歧及背后假设 |
| 选择与验证 | 双向钢人论证 · `09-two-sided-steelman.md` | 认真比较两个方向的最强理由，识别改变选择的关键变量 |
| 选择与验证 | 最小实验 · `10-minimum-experiment.md` | 用低成本、可逆行动区分关键假设，提前写清结果如何影响决定 |
| 解释与表达 | 双层解释法 · `02-two-layer-explanation.md` | 连接通俗例子与准确术语，说明机制、边界和易误解处 |
| 个人探索 | 挖掘隐藏天赋 · `11-hidden-talents.md` | 从具体经历整理优势与投入感线索，再用实践检验 |
| 个人探索 | 人生设计术 · `12-life-design.md` | 探索不同未来方向，转成可尝试的对谈、体验和原型行动 |

前 12 项目前主要是完整 Prompt，第 13 项已有适用场景、步骤、约束与实例说明。部分正文存在硬性要求：横纵分析要求 10000～30000 字，钢人论证要求先问一次、等回答后再判断；苏格拉底式提问已允许信息足够时停止。正文整理按这些具体缺口修订。个人探索中的心理学标签和因果解释按待验证假设使用；“专家会诊”指分析视角的组合，实际专家意见需要独立来源。

## 任务工作流与执行能力

工作流负责具体交付，可按实际需要组合思考方法。各入口保持自己的材料、权限和验证要求；准确可用名称以当前宿主清单为准。

| 要完成的任务 | 正文入口与分工 |
| --- | --- |
| 查证、专题研究与方案比较 | [research](../../../.agents/skills/research/SKILL.md)：按问题选择事实查证或系统调研 |
| 起草、审计、改写及团队工作同步 | [ai-writing-rules](../../../.agents/skills/write/ai-writing-rules/SKILL.md)：维护事实和语义忠实；工作同步用[变化与效果的写法](../../../.agents/skills/write/ai-writing-rules/references/change-narratives.md) |
| 把概念、机制或方案解释清楚 | [output-style](../../../.agents/skills/output-style/SKILL.md)：按理解需要选择文字、图解、交互或旁白视频 |
| 需求、用户研究、PRD、优先级与路线图 | [product-management](../../../.agents/skills/product-management/SKILL.md)：先用常用路由，其余查[分类目录](../../../.agents/skills/product-management/references/catalog.md)；本机已有 77 项隐藏参考 |
| 找论文、读论文、研究构思与论文写作 | [research-starter-kit](../../../.agents/skills/research-starter-kit/SKILL.md)：定位外部手册，使用时读取对应原文 |
| 功能技术方案与设计评审 | [write-technical-design](../../../.agents/skills/write-technical-design/SKILL.md)：实读目标仓库，说明复用、取舍与验证 |
| 分工、交接、跟进与验收 | [orchestrate-subagents](../../../.agents/skills/orchestrate-subagents/SKILL.md)：按已授权的协作方式执行 |
| 保存与修订记忆 | [using-wiki](../../../.agents/skills/using-wiki/SKILL.md)：检索已有主题，同步正文与索引 |
| 日、周、月、年复盘 | [periodic-review](../../../.agents/skills/periodic-review/SKILL.md)：按已登记来源恢复经历，讨论变化并按要求成稿 |

飞书用官方 `lark-suite`，浏览器用宿主提供的官方 Browser 或 Chrome 入口。办公文件按提取、创建编辑和版式核验选择对应技能，个人正式文稿排版用 `markdown-to-pdf`。这些入口承担实际操作；安装和退役历史见[历史盘点](skills-history.md)。

## 相关内容与整理判断

以下材料可以组合使用。2026-11-06 重新核对后，Jarvis 建议先原位修正文与触发边界，三处正文迁移暂缓；活动文件尚未按候选修改。

| 内容 | 当前关系 | 当前建议 |
| --- | --- | --- |
| 事实核查与 `research` 的事实查证 | 共享事实核验动作；方法正文另含推理、价值判断、因果及替代解释的审查 | 保留用途差异；核实事实由调研流程处理，涉及论证时按需补充方法 |
| 横纵分析与系统调研 | 横纵分析是研究对象的一种分析方式 | 先在原位置修订固定篇幅；系统调研按当前问题使用 |
| 双层解释与 `output-style` | 短模板组织解释层次，任务入口选择呈现形式 | 继续按受众组合使用，保留现有位置；通用写作质量使用 `ai-writing-rules` |
| 经典问题变体与跨领域借解 | 都寻找可迁移机制，检索范围有所不同 | 经典解法与跨域案例合用一个方法入口，个人学习经历另留原记录 |
| 专家会诊、钢人论证与最小实验 | 分别发现视角、比较论据、获得反馈 | 保留各自用途；当分歧取决于可验证假设时衔接实验 |

现有方法入口已有场景索引，任务工作流也已有按需路由。当前候选先修正确定存在的正文要求与触发边界，再用真实请求观察主导入口、读取材料、追问与产物是否改善。后续若发现入口误选、规则冲突或同一规则重复维护，再据对应案例调整结构。产品入口的 77 项参考、科研的外部手册、技术设计的独立审阅约定继续按现有边界使用。10 月 22 日的五项入口合并及同日早先的三处正文迁移保留在候选页的判断变化中。

## 学习经历、来源与后续候选

本人何时学到、怎样理解某个方法，由既有记录保存：

- [解题 Prompt 学习记录](../../life/problem-solving-prompts.md)：经典问题变体的原话与学习经历。
- [DARPA 实践中的个人收获](../darpa/learning-and-reflection.md)：专家视角、持续知识加工、可视化说明状态、团队工作同步等实践体会。

本次已整理本页的导航、分类与关系，并更新相关入口。当前建议的正文修订、真实任务验收和独立版本维护范围见[最小改动候选](methodology-consolidation-proposal.md)，仍待本人决定实施范围。

分类做法参考 [Ontology Development 101](https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html) 中按用途确定范围、复用已有定义和用实例检验的思路，以及 [W3C SKOS Primer](https://www.w3.org/TR/skos-primer/) 对名称、概念关系与分组的区分。本页的四类内容与六组方法是针对现有材料的整理判断。
