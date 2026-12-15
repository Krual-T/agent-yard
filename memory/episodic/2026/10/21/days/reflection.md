---
type: Note
title: 2026-10-21 本人复盘补充
description: 少坤把开发 AgentWorkbench 的想法直接归因于多 Agent 切换时难以辨认任务和恢复上下文。他还补充了大纲争议中缺少的用户反馈，以及实测后对推理压缩收益的否定评价。
tags:
- daily-review
- personal-reflection
- agent-workbench
- reasoning-compression
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/days/reflection.md
  title: 2026-10-21 本人复盘补充（重写前全文）
- resource: "conversation://codex/01a1784a-cf2f-7750-bc30-773b3415db07"
  title: "2026-10-21 本人复盘补充 · owner-review-resume-20261026"
---

# 2026-10-21 本人复盘补充

21日，少坤一边觉得用 worktree 并行开发越来越顺手，一边又感到过载和疲惫。26日回看时，我问如果能让 Agent 多承担一点，他最希望解决什么。

少坤说，在多个 Agent 之间切换非常麻烦，“左边聊天框又小”，看不出每个任务进行到哪里，切回去也很难马上想起当初要做什么。他接着说：“所以我打算开发AgentWorkbench”。这说明了工作台想解决的具体困难，他没有说最早是哪天产生这个想法的。

谈到21日的大纲争议，陈泽当时提到用户喜欢大纲。我问少坤是否看过具体的用户反馈，他说陈泽没有给他看。用户原话和反馈形成过程仍不清楚。

推理压缩是另一次值得记住的尝试。少坤起初要求摘要保留决策原因和排除其他方案的理由，也提醒我算上多轮复用的收益，随后推动了长链实测。压缩组累计主模型输入减少约 13%，计入摘要后估算费用反而增加约 16.5%。27日回看结果，他说：“是的 还是实践一下才知道其实没啥用”。21日的复盘暂时停在这里。

延伸阅读　[Agent Yard](/semantic/entities/projects/agent-yard.md) · [DeepSeek 推理压缩回传：DARPA 凭据实测与成本分析](/episodic/2026/10/21/investigations/darpa/2026-10-21-reasoning-compression/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《2026-10-21 本人复盘补充》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/days/reflection.md)
