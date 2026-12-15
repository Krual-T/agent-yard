---
type: Research Report
title: 开发协作中怎样说明改动、传递设计理由并支持接手
description: 从代码评审、架构文档与源码讲解的一手资料，研究开发者怎样让协作者理解实际实现和重要取舍
tags: [human-ai-collaboration, software-development, code-review, communication]
status: draft
sources:
  - id: owner-case-integration-20261125
    resource: conversation://codex/01a21056-76a5-7ec2-a484-549e50538c93
    author: human:tang-shaokun
    title: 要求开发与实验分别总结为两个 Markdown，供表达风格 Skill 引用为场景案例
  - id: owner-development-communication-20261125
    resource: conversation://codex/01a21056-76a5-7ec2-a484-549e50538c93
    author: human:tang-shaokun
    title: 实验说明已认可，开发说明继续讨论，要求调研团队怎样解决此类沟通问题
  - id: datgs-communication-and-reuse
    resource: /semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md
    title: DATGS 的整体流程、内部生成步骤、数据交接与复用偏差
  - id: modern-code-review-2013
    resource: https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ICSE202013-codereview.pdf
    author: Alberto Bacchelli and Christian Bird
    title: Expectations, Outcomes, and Challenges of Modern Code Review
  - id: google-change-descriptions
    resource: https://google.github.io/eng-practices/review/developer/cl-descriptions.html
    title: Writing good CL descriptions
  - id: google-small-changes
    resource: https://google.github.io/eng-practices/review/developer/small-cls.html
    title: Small CLs
  - id: arc42-runtime
    resource: https://docs.arc42.org/section-6/
    title: Runtime View
  - id: arc42-runtime-structure
    resource: https://docs.arc42.org/tips/6-1/
    title: arc42 运行场景与系统结构的对应
  - id: architecture-decisions-2011
    resource: https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions
    author: Michael Nygard
    title: Documenting Architecture Decisions
  - id: linear-walkthroughs
    resource: https://simonwillison.net/guides/agentic-engineering-patterns/linear-walkthroughs/
    author: Simon Willison
    title: Linear walkthroughs
  - id: interactive-explanations
    resource: https://simonwillison.net/guides/agentic-engineering-patterns/interactive-explanations/
    author: Simon Willison
    title: Interactive explanations
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:03+08:00"
---

# 开发协作中怎样说明改动、传递设计理由并支持接手

调研日期：2026-11-25。起点是本人已认可实验说明示例，开发项目的说明仍需讨论。本页研究历史上的团队工程做法及其在人与编程 Agent 协作中的应用。本人随后要求将开发与实验分别整理为 Markdown，供表达风格 Skill 引用；已归纳为[开发项目案例](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/presentation-style/references/case-development.md)和[实验说明案例](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/presentation-style/references/case-experiment.md)。本页保留研究依据，案例的理解效果继续通过实际任务校准。

## 判断与发生机制

**这是团队分工之后，怎样保持足够共同理解的问题。** 执行者在读代码、实现和验证时获得了背景；协作者要据此判断设计、发现偏差，并继续维护。交付需要把重要背景、实际变化、选择依据和实现位置传递过去。

若交付只列功能名称和文件，读者需要自行重建模块关系；若流程中关键处理被压成一句“生成 Wiki”，读者难以判断内部机制；若设计从复用改成另写却未说明，读者的预期会与实现分离。这三种情形都能从 DATGS 的[既有反馈与核查](/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md#当前数据库设计与对照2026-11-04)找到实例。

2013 年微软的[代码评审研究](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ICSE202013-codereview.pdf)已把理解代码与改动列为主要挑战，并发现熟悉上下文与更深入的评审反馈相关。研究建议作者补充背景和阅读方向，复杂问题提供更充分的交流方式。该研究来自微软的观察、访谈与调查，具体收益仍取决于团队和任务。

## 既有团队怎样处理

| 做法 | 具体传递什么，解决哪一步困难 | 一手依据及性质 |
| --- | --- | --- |
| 说明改动及原因 | 原来的问题、本次行为变化、作者掌握的约束、采用方案的原因和缺点。读者能理解动机，并评审选择 | [Google 改动说明指南](https://google.github.io/eng-practices/review/developer/cl-descriptions.html)，工程规范 |
| 用场景对应真实结构 | 选代表性操作，说明每一步由哪个实际模块负责、输入输出如何衔接、哪里发生状态变化或失败。读者能把流程与实现对应 | [arc42 运行视图](https://docs.arc42.org/section-6/)及[结构对应要求](https://docs.arc42.org/tips/6-1/)，架构文档方法 |
| 保存重要决定的理由 | 记录当时的背景、决定和后果，供后来维护者理解取舍；原作者称为架构决策记录（ADR） | [Nygard 2011 年原文](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions)，作者实践 |
| 按完整意图组织改动 | 一份改动完成一件可理解的事，带上必要背景及关联验证。范围依据能否独立理解、运行和评审确定 | [Google 小改动指南](https://google.github.io/eng-practices/review/developer/small-cls.html)，工程规范 |
| 带着实际源码讲解 | 按阅读顺序解释真实代码，将关键片段直接从源码提取；难以直观理解的机制再制作可操作演示 | [Willison 源码讲解](https://simonwillison.net/guides/agentic-engineering-patterns/linear-walkthroughs/)和[交互解释](https://simonwillison.net/guides/agentic-engineering-patterns/interactive-explanations/)，编程 Agent 的个人实践 |

这些方法共同补充了协作者需要的背景和核对入口。资料的证据类型不同：工程指南提供公开的团队规范，研究描述观察到的困难，个人实践提供可尝试的实例。具体采用哪些做法、解释到什么深度，需要结合真实任务和本人反馈调整。

其中 arc42 的要求很贴近本次困难：流程中的步骤应对应真实系统模块。比如解释“后台解析”，还应能指出由现有哪个任务入口调用哪个解析函数、返回什么，以及处理结果由谁保存。重要实现关系应出现在说明正文，源码链接便于继续核对。

## 与本人已有反馈的对应

[DATGS 的记录](/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md)显示，本人先要求理解整体，再追问生成内部机制及逐步数据交接。因此，“先讲真实任务”可以作为入口，之后要展开影响设计判断的处理细节，并关联实际实现。

同一记录还确认：原先预期迁入 DARPA 生成器，首次实际实现另写了单调用生成器。此类偏差需要核对原定方案与代码，再报告改变了什么、影响哪些能力、依据是什么。交付应主动呈现核查结果，方便本人及时纠正方向。

本人也反馈过直接铺开实现细节时文字过多，要求先看整体、按需查看接口。说明的深度应随具体困难调整：关键机制连续可读，重复规则和完整接口清单可链接到已有设计。当前确认的理解特点与长期偏好统一见[个人画像](/semantic/entities/you.md#技术学习与协作画像)。

## 可在下一次真实开发任务尝试的做法

以下为 Jarvis 综合建议，已按本人要求归入表达参考案例，具体说明深度继续通过本人反馈和真实交付调整。

1. **开始时交代原有结构与改动打算。** 说明准备复用哪个现有模块、主要修改哪个环节、预期行为怎样变化，让本人能判断方向和范围。
2. **执行中说明重要决定的变化。** 当原定复用改为另写、数据结构或接口语义改变、关键能力被简化时，说明触发原因、实际影响和处理建议。授权范围内的日常可逆工作继续推进；需要本人决定的具体取舍单独提出。
3. **交付时以实际实现为准。** 先说明原问题与结果，再用一个具体输入串起涉及的模块和数据；在关键步骤解释采用方案的理由及代价，给出关键代码入口。接着交代实际验证条件、结果、未完成项，以及提交、部署等真实状态。
4. **详细材料复用已有位置。** 重要决定放入现有设计或 PR；复杂机制才补源码讲解、图或演示。说明与对应代码版本关联，随后实现变化时同步更新。

在一个真实任务中观察：本人能否指出改动发生在哪里、解释关键选择，并找到继续修改的入口；是否仍需反复追问相同的连接关系；原定方案与实际实现的偏差是否能在交付中直接发现。依据自然反馈和实际接手过程调整说明，无需每轮要求本人复述。

## 阅读范围与后续

本轮阅读了 Google 两份指南、arc42 相关章节和提示、Nygard 原文、Willison 两个实例，以及微软研究的摘要及方法、理解困难、建议和局限相关段落。

实验说明方式的认可已记录在[工作输出偏好](/semantic/entities/you.md#工作输出偏好)。两个场景的归纳由 [presentation-style](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/presentation-style/SKILL.md#场景案例)按需引用，开发建议可继续与本人向 Gemini 获取的意见及实际开发交付对照。
