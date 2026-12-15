---
type: Research Report
title: 开发协作中怎样说明改动、传递设计理由并支持接手
description: 开发交付要让少坤沿一个实际操作看懂模块如何协作、实现为何这样选，以及从哪里继续修改。DATGS 的复用偏差说明，原定设计与实际代码之间的重要变化需要主动讲清。
tags:
- human-ai-collaboration
- software-development
- code-review
- communication
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/human-collaboration/development-handoffs.md
  title: 开发协作中怎样说明改动、传递设计理由并支持接手（重写前全文）
- resource: "conversation://codex/01a21056-76a5-7ec2-a484-549e50538c93"
  title: "实验说明已认可，开发说明继续讨论，要求调研团队怎样解决此类沟通问题"
- resource: "https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ICSE202013-codereview.pdf"
  title: "开发协作中怎样说明改动、传递设计理由并支持接手 · Expectations, Outcomes, and Challenges of Modern Code Review"
- resource: "https://google.github.io/eng-practices/review/developer/cl-descriptions.html"
  title: "开发协作中怎样说明改动、传递设计理由并支持接手 · Writing good CL descriptions"
- resource: "https://google.github.io/eng-practices/review/developer/small-cls.html"
  title: "开发协作中怎样说明改动、传递设计理由并支持接手 · Small CLs"
- resource: "https://docs.arc42.org/section-6/"
  title: "开发协作中怎样说明改动、传递设计理由并支持接手 · Runtime View"
- resource: "https://docs.arc42.org/tips/6-1/"
  title: "arc42 运行场景与系统结构的对应"
- resource: "https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions"
  title: "开发协作中怎样说明改动、传递设计理由并支持接手 · Documenting Architecture Decisions"
- resource: "https://simonwillison.net/guides/agentic-engineering-patterns/linear-walkthroughs/"
  title: "开发协作中怎样说明改动、传递设计理由并支持接手 · Linear walkthroughs"
- resource: "https://simonwillison.net/guides/agentic-engineering-patterns/interactive-explanations/"
  title: "开发协作中怎样说明改动、传递设计理由并支持接手 · Interactive explanations"
---

# 开发协作中怎样说明改动、传递设计理由并支持接手

在 DATGS 开发讨论里，少坤先想了解整体流程，随后追问生成内部究竟做了什么、每一步把什么数据交给下一步。直接铺开接口又显得文字太多。尤其值得记住的是，原先预期迁入 DARPA 生成器，首次实现却另写了单调用生成器。只说当时的“生成 Wiki”，很难看出这项选择改变了哪些能力。现行长期记忆由 Mneme 维护。

我从微软代码评审研究、Google 改动说明、arc42 运行视图、Nygard 的架构决策记录和 Simon Willison 的源码讲解中，整理出一套适合尝试的开发说明方式。

开工时先说原有结构、准备复用的模块和预期行为变化。执行中若复用变成重写、接口含义改变或关键能力简化，核对原方案和代码，及时说明触发原因、影响及需要少坤取舍的部分。

交付时先讲原问题和实际结果，再选一个具体输入，沿真实调用顺序讲清入口、处理函数、返回数据、保存位置和可能失败的地方。影响设计判断的选择就在相应步骤解释，附关键源码入口。最后交代验证条件、结果、缺项及提交和部署状态。完整接口清单可留在已有设计中，难以直观理解的机制再补图或演示。

少坤已认可实验说明示例，并要求把开发、实验分别整理成 Markdown，供 `presentation-style` 引用。两个案例已整理，开发说明的深度仍待实际接手检验。观察少坤能否直接发现设计偏差、找到修改入口，以及是否还要反复追问同一处数据交接，比要求他复述更有用。

[对话《要求开发与实验分别总结为两个 Markdown，供表达风格 Skill 引用为场景案例》](conversation://codex/01a21056-76a5-7ec2-a484-549e50538c93) · [arc42 运行场景与系统结构的对应](https://docs.arc42.org/tips/6-1/)

延伸阅读　[DATGS 的整体流程、内部生成步骤、数据交接与复用偏差](/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md) · [汤少坤](/semantic/entities/you.md)

[《开发协作中怎样说明改动、传递设计理由并支持接手》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/human-collaboration/development-handoffs.md)
