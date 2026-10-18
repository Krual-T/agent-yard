---
type: Note
title: DARPA 实践中的个人收获
description: 本人在本周复盘中确认的架构、并行开发、评测、观测、知识加工与表达收获
tags: [fayu, darpa, learning, personal-reflection]
status: stable
sources:
  - id: owner-weekly-learning-20261018
    resource: conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab
    author: human:tang-shaokun
---

# DARPA 实践中的个人收获

## 2026-10-18 回看本周

在回顾10月12—17日、并结合18日的复盘交流时，汤少坤明确表示“感觉收获很多”，列出以下七点，并请助手帮助回忆尚未想起的内容。以下保存本人的经验与评价，没有按重要性排序，也不将其写成外部能力认证。[本人陈述](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)

1. **对设计原则有了新的感受。** 本人判断，“一个底层harness＋衍生应用”最适合当前这类公司，并将同一设计思路用于前端。这是本人基于实践形成的架构判断，适用条件仍是当前公司与应用场景。技术职责由[架构页](agent/architecture.md)维护。
2. **熟练使用worktree。** 本人此前一直不太理解，随着并发工作增加，发现这种工作方式很方便。此处保留本人对理解、熟练度与便利性的自述；开发约定与环境事实见[开发环境](../darpa-dev-environment.md)。
3. **对智能体评测形成新的初步理解。** 本人熟悉了过程需要哪些步骤与内容，明确使用“初步理解”的程度。题集、运行、评分和历史结果见[评测页](agent/evaluation.md)。
4. **认识到观察Agent traces的重要性。** 本人认为这能辅助排查很多问题。具体观测接入与排查案例见[Langfuse记录](../../infrastructure/fayu-langfuse-performance.md)。
5. **用可视化梳理复杂状态的预期效果。** 本人发现可让Codex借助可视化，帮助说清不同状态下希望出现的效果。实际多状态交互的背景见[异步协作与界面记录](agent/async-messaging.md)。
6. **将知识加工理解为持续修订的过程。** 本人明确它不是一次性工作，而是在过程中发现问题、重新加工。摘要处理状态与内容质量的实际案例见[摘要质量核查](knowledge/summary-quality.md)。
7. **形成向不熟悉代码的人同步工作的表达方法。** 本人认为除自己以外的读者通常不了解具体代码，需要方法论指导应交代哪些维度。具体方法与范例由[变化与效果的写法](../../../.agents/skills/write/ai-writing-rules/references/change-narratives.md)维护，个人PR讨论体验见[共同梳理记录](development-history.md#2026-10-17-前后端-pr)。

上述七项均来自[本次本人陈述](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)。技术页作为回看背景，不将后来实现或验证的状态倒写成本周当时已知。助手随后找回的其他经历先作为回忆线索，不自动增加为本人已经确认的新收获。
