---
type: Daily Fact Record
title: 2026-09-06 当日事实记录
description: 少坤从专报经 AI 润色后仍反复澄清的现象，提出检查写作 Prompt 是否诱发了过度谨慎。他还整理了 Codex 上下文管理笔记和 GPT-6 Astra 使用资料，并将后者分享给陈泽。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-06
  start: '2026-09-06T08:05:00+08:00'
  end: '2026-09-07T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20260908T130201+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/06/days/facts.md
  title: 2026-09-06 当日事实记录（重写前全文）
---

# 2026-09-06 当日事实记录

### 为什么润色过的专报还在“叠甲”

揭熔阳和张致博在《写作助手系统审验报告》的评论区核对了一组专报例句。文字已经过 AI 润色，反复解释、给前一句“打补丁”的毛病依然在。少坤把这种写法概括为“模型不自信”，提出回头查 Prompt，看看哪些要求让模型觉得每下一个判断都得再找补几句。

当天还没查出具体是哪条指令。要验证这个猜想，可以挑出要求谨慎、澄清和限定结论的语句，调整后重写同一份专报，比较多余的解释有没有减少，以及真正会改变读者判断的不确定性有没有保留下来。

### Agent 如何接续工作

下午，少坤创建了《Codex Context Management Notes：架构、上下文切换与缓存机制》，整理上下文窗口切换时 Notes 与 History 的作用、缓存能复用到哪里、如何恢复工作及研究这些机制的方法。

晚上他又整理了《GPT-6 Astra：官方指南与 Skills／提示词文章｜完整中文译文》，涵盖主动推进、指令遵循、写作风格、子智能体、测试、Skills 和 AGENTS.md，随后把译文发给了陈泽。两份资料当时都还没有对应的 DATGS 或 LifeKernel 改造决定。

开发群里，揭熔阳提到新模型可以一边澄清意图，一边推进其他工作。陈泽也提到 DeepSeek 和 GPT 的结果差距很大，具体对比放在一张无法读取的图片里，比较的是哪项任务、差距体现在哪里都不清楚。

[《2026-09-06 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/06/days/facts.md)
