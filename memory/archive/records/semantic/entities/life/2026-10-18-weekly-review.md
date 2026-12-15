---
type: Note
title: 2026-10-18 周复盘：收获很多，仍然累，但压力在减轻
description: 回看10月12—17日并纳入18日补充，收束工作学习、Skill建设、作息、论文与共同生活
tags: [personal-reflection, weekly-review, learning, life]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:58:30+08:00"
sources:
  - id: owner-weekly-review
    resource: conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab
    author: human:tang-shaokun
  - id: work-learning
    resource: /semantic/entities/projects/darpa/learning-and-reflection.md
  - id: rest-and-priorities
    resource: /archive/records/semantic/entities/projects/hhu/thesis-direction-history.md
  - id: thesis-progress
    resource: /semantic/entities/projects/hhu-masters-research-planning.md
  - id: work-interests
    resource: /archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md
  - id: shared-life
    resource: /semantic/entities/life/daily-moments.md
---

# 2026-10-18 周复盘：收获很多，仍然累，但压力在减轻

本次回看10月12—17日，并纳入18日交流时补充的进展与生活经历。汤少坤在聊完后说“那你收尾吧”，由 Jarvis 整理成稿。[本次对话](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)

## 这周的状态

你对这一周的两个感受同时成立：收获很多，也确实挺累。你开始同时在4—6个 Codex 对话中工作，觉得自己的产出很高，也把疲惫主要归因于这种工作强度。[本人复盘](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)

变化已经发生在作息上：近期大约00:00—01:00入睡，此前常到02:00—04:00，也不再盲目刷手机。MAE 部分完成、论文第一创新点确定，让你感觉压力没那么大。“好多了”主要体现在这些改善上；工作疲劳仍然存在。[作息与优先级记录](/archive/records/semantic/entities/projects/hhu/thesis-direction-history.md)

## 实践里长出来的理解

你先主动想起了七项收获，后来又补充了 Skill 建设和一种 Prompt 话术。[工作收获记录](/semantic/entities/projects/darpa/learning-and-reflection.md)

1. **架构设计有了更具体的判断。** 你认为“底层 Harness＋衍生应用”适合当前这类公司，并将同一思路用于前端。这是结合当前场景形成的设计经验。
2. **真正理解了 worktree 的便利。** 以前不太理解，随着并发工作增加，你开始熟练使用，也体会到它为什么适合这种工作方式。
3. **初步理解了智能体评测。** 你对评测中需要哪些步骤、内容有了认识。
4. **更重视观察 Agent traces。** 你发现查看执行过程能辅助排查很多问题，成为理解智能体行为的重要手段。
5. **用可视化说清复杂状态。** 当状态和交互效果难以仅靠文字表达时，可以让 Codex 做可视化，帮助梳理不同状态下想要的效果。
6. **重新认识了知识加工。** 加工会随着使用中发现的问题继续进行，需要重新组织和修订，不能期待一次处理就结束。
7. **更清楚怎样向不了解代码的人同步。** 需要讲清具体变化、关键机制、为什么做，以及直接带来的能力或效果，让读者能理解工作，而不必先熟悉实现。

Skill 建设是另一条很明显的线。回忆材料里既有 output-style 的新建与修订，也有科研指南、前端与产品经理技能的接入和组织，以及观测、评测、研究写作、编排、测试、代理和 Wiki 规则的完善。18日又把工作变化的说明方法接入写作与复盘 Skill。这里包含新建、接入、修改和复用，具体经历沿用[工作收获页的逐日来源](/semantic/entities/projects/darpa/learning-and-reflection.md)；已经接入的方法，其实际效果仍要在使用中观察。

你还记下了一句新的 Prompt 话术：解决问题时，想一想这个领域的行业大牛会怎么做。遇到问题时借助领域专家的视角，是你这次主动补充的一项收获。[本人补充](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)

## 对喜欢什么工作，多了一条具体线索

你觉得自己的兴趣挺广泛，很难直接概括喜欢什么工作。但你给出了一个清楚的例子：团队 Skill 是你主动建立的，没有人要求交付；你想提高团队效率，有时间还想继续设计能推动效率的东西。[主动投入的说明](/semantic/entities/projects/darpa/learning-and-reflection.md)

我的理解是，你对“发现大家做事时的问题，并自己设计工具和方法来改善”有主动投入的兴趣；自主探索、参与整体设计、把想法做成可用工具，是目前几段经历中的共同点。这是 Jarvis 基于本次交流形成的暂定理解，可以留待以后的经历继续印证。此前的判断及你的回应保存在[工作兴趣讨论记录](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md)。

## 论文有了一个确定的进展

你回述，13日导师认为 MAE 已经够作为第一创新点。这让当前重点转到了第二点。第二点需要有独立的研究问题与贡献；按你转述的导师要求，仅修补第一点的问题，会像把同一项工作拆成两部分。目前你和导师都还没有明确的第二点方向。[学业规划与导师反馈](/semantic/entities/projects/hhu-masters-research-planning.md)

你想先用一个 Codex 对话，探索第二创新点从哪里开始、怎样搜集相关信息，再考虑后续。这次就保留这个起步方式，具体方向、实验和排期尚未确定。毕业优先仍是此前明确的取舍；工作时间如何安排，你选择保留弹性。[下一步倾向](/semantic/entities/projects/hhu-masters-research-planning.md) · [优先级与时间选择](/archive/records/semantic/entities/projects/hhu/thesis-direction-history.md)

## 工作之外也有值得记住的日常

最近每天中午和晚上吃饭，你都会和蛋炒饭一起看《繁花》。17日你们去了景枫和金鹰，买榴莲，吃鲜临其境的龙口粉丝，里面有花甲和大虾；还在金鹰负一楼发现一家你觉得平价、质量不错的女士服装店。18日中午，你吃了肯德基肉霸堡。[生活片段](/semantic/entities/life/daily-moments.md)

你们偶尔有时间会一起玩洛克王国手游。聊到这里时，你说一会儿准备去玩。本周复盘在这些日常里收尾，也把这段一起吃饭、追剧、逛街和休闲的生活留下来。[本人分享](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)

---

本页保存本次个人交流的收尾结果，覆盖截至18日交流时已知的经历；自动周期报告的固定窗口与历史证据补齐状态另行维护。各主题的详细事实由上方链接的原页维护，本页作为这次回顾的快照保留。
