---
type: Note
title: DARPA 实践中的个人收获
description: 本周架构、并行开发、评测、观测、知识加工与表达收获，以及伴随实践的 Skill 建设
tags: [fayu, darpa, learning, personal-reflection, skills]
status: stable
sources:
  - id: change-summary-audience-20261021
    resource: conversation://codex/01a15df2-0f9c-7423-854d-04130f4733c9
    author: human:tang-shaokun
  - id: owner-weekly-learning-20261018
    resource: conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab
    author: human:tang-shaokun
generated:
  by: agent:jarvis
  at: "2026-12-15T19:59:21+08:00"
---

# DARPA 实践中的个人收获

## 2026-10-18 回看本周

在回顾10月12—17日、并结合18日的复盘交流时，汤少坤明确表示“感觉收获很多”，列出以下七点，并请助手帮助回忆尚未想起的内容。以下保存本人的经验与评价，没有按重要性排序，也不将其写成外部能力认证。[本人陈述](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)

1. **对设计原则有了新的感受。** 本人判断，“一个底层harness＋衍生应用”最适合当前这类公司，并将同一设计思路用于前端。这是本人基于实践形成的架构判断，适用条件仍是当前公司与应用场景。技术职责由[架构页](/semantic/entities/projects/darpa/agent/architecture.md)维护。
2. **熟练使用worktree。** 本人此前一直不太理解，随着并发工作增加，发现这种工作方式很方便。此处保留本人对理解、熟练度与便利性的自述；开发约定与环境事实见[开发环境](/semantic/entities/projects/darpa-dev-environment.md)。
3. **对智能体评测形成新的初步理解。** 本人熟悉了过程需要哪些步骤与内容，明确使用“初步理解”的程度。题集、运行、评分和历史结果见[评测页](/semantic/entities/projects/darpa/agent/evaluation.md)。
4. **认识到观察Agent traces的重要性。** 本人认为这能辅助排查很多问题。具体观测接入与排查案例见[Langfuse记录](/semantic/entities/infrastructure/fayu-langfuse-performance.md)。
5. **用可视化梳理复杂状态的预期效果。** 本人发现可让Codex借助可视化，帮助说清不同状态下希望出现的效果。实际多状态交互的背景见[异步协作与界面记录](/semantic/entities/projects/darpa/agent/async-messaging.md)。
6. **将知识加工理解为持续修订的过程。** 本人明确它不是一次性工作，而是在过程中发现问题、重新加工。摘要处理状态与内容质量的实际案例见[摘要质量核查](/semantic/entities/projects/darpa/knowledge/summary-quality.md)。
7. **形成向不熟悉代码的人同步工作的表达方法。** 本人认为除自己以外的读者通常不了解具体代码，需要方法论指导应交代哪些维度。具体方法与范例由[变化与效果的写法](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/ai-writing-rules/references/change-narratives.md)维护，个人PR讨论体验见[共同梳理记录](/semantic/entities/projects/darpa/development-history.md#2026-10-17-前后端-pr)。

上述七项均来自[本次本人陈述](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)。技术页作为回看背景，不将后来实现或验证的状态倒写成本周当时已知。助手随后找回的其他经历先作为回忆线索，不自动增加为本人已经确认的新收获。

### 同轮补充：Skill 的新增与完善

本人随后补充：“可以，我在这个过程中好像还新增和完善了很多skill。”这是继最初七项之后主动提出的另一条复盘线索，范围包括伴随 DARPA 实践推进的个人助手与工具建设。[本人补充](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)

同轮讨论工作兴趣时，本人进一步说明，团队 Skill 是自己主动建立的，没有人要求交付；动机是提高团队效率，有时间还想设计更多推动团队效率的事情。这确认了自主发起与团队效率目标，不限定为某个已知 Skill 的具体名称，也不把动机写成已经取得量化效率收益。本人表达了继续设计的意愿，尚未具体描述同一工具在交付后的长期维护经历。[本人对主动投入的说明](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)

回看入口包括：12—13 日的 output-style 新建及文本表达规则修订；14 日的科研入门指南接入、DARPA 观测 Skill、测试与代理规则修改；15 日的研究、写作和编排 Skill 调整；16 日接入的前端技能与评测主持 Skill；17 日的产品经理总入口及技能盘点。新增、接入已有内容、修改和复用是不同经历，不能把它们都记为从零编写；安装和交付也不代表所有方法已经实际验证。具体状态沿用[12 日事实](/archive/records/episodic/2026/10/12/days/facts.md)、[13 日事实](/archive/records/episodic/2026/10/13/days/facts.md)、[14 日事实](/archive/records/episodic/2026/10/14/days/facts.md)、[15 日事实](/archive/records/episodic/2026/10/15/days/facts.md)、[16 日事实](/archive/records/episodic/2026/10/16/days/facts.md)和[17 日事实](/archive/records/episodic/2026/10/17/days/facts.md)，产品经理 77 项内容的组织方式见[单入口记录](/semantic/entities/projects/product-management-skills.md)。

本轮还从 LifeKernel 本地提交恢复了 using-wiki 的主动整理与递归组织改动（2026-10-15，07428e0），以及复盘增加 DARPA Git 来源、将变化说明方法接入写作和复盘 Skill 的改动（2026-10-18，d80a63c、99ba87f、93b847e）。这些是本次查阅得到的实施记录；它们是否分别构成本人的新理解，仍以本人后续表达为准。

### 同轮补充：借助领域专家视角思考问题

本人补充，本周还学到一种 Prompt 话术：“要解决问题的时候思考这个问题所在的领域的行业大牛会怎么做。”这里保留本人对新学到的方法的表述：遇到问题时，借助相关领域经验丰富者的视角思考如何处理。本次没有提供具体效果对照，不将这句话的使用视为获得了真实专家意见或答案可靠性的保证。[本人补充](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)

## 2026-10-21 补充：团队变更说明的读者与重点

汤少坤以 DARPA 后端 PR #44、#45 的说明为例，明确这类文字面向不了解背景的同事，以及不爱阅读详细 PR 的领导。本人要求用加粗突出重点，或采用更简洁的表述，并考虑怎样去掉 AI 腔，让人读起来更顺畅。此偏好适用于面向团队的 PR 变更说明与工作同步；通用写法继续由[变化与效果的写法](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/ai-writing-rules/references/change-narratives.md)维护。[本人要求](conversation://codex/01a15df2-0f9c-7423-854d-04130f4733c9)
