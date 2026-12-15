---
type: Note
title: 多路信号与统一反馈的具身智能构想
description: 少坤设想同一模型持续接收感知，分别更新思考和行动等多路信号，再统一接收反馈。他担心简化成动作与语言两种输出会丢掉原构想的关键，决定先把这个方向搁置。
aliases:
- 同一模型多路信号与统一反馈的具身实验
tags:
- 灵感
- research
- embodied-agent
- feedback
- reinforcement-learning
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/ideas/embodied-feedback-agent-idea.md
  title: 多路信号与统一反馈的具身智能构想（重写前全文）
- resource: "conversation://codex/01a11e59-90ef-7042-847b-2349c33d54c6"
  title: "多路信号与统一反馈的具身智能构想 · user-review-concern-20261009"
- resource: "conversation://2026-10-08/embodied-feedback-agent"
  title: "多路信号与统一反馈的具身智能构想 · user-experiment-intent"
---

# 多路信号与统一反馈的具身智能构想

少坤设想让同一个模型把多路信号交给系统执行，执行结果再一起反馈给模型。思考本身也是一路输出，会重新进入输入。感知持续到来时，思考与行动可以各自更新，彼此不必等待，还能跨多个时间步影响后续选择。模型决定做什么，走路等具体运动交给固定的低层技能。

他起初想动手试，因为“光说没法想清楚”。我们谈过基模、输入输出改造、数据集和强化学习。他倾向用现成 3D 具身环境，提过 A100，数量、显存和可用期限都未确认。我写过采用 Habitat/PARTNR 等环境的实验草案。

少坤回看时仍没想清 LLM 如何实现多路输入输出。他担心我的简化方案只剩动作与语言，难以看出和已有工作的差异，也不希望为了画架构拆出许多模块，或拿一篇只覆盖局部机制的论文概括整个想法。新颖性和可行性都还没验证。

他把这个话题定位为偶然的灵感，讨论到此为止。我没有搭环境、下载模型或启动训练。除非少坤重新提起，不主动推进实验或追问。

延伸阅读　[同一模型多路信号与统一反馈：具身实验草案](/semantic/entities/projects/person-reid/embodied-feedback-proposal.md)

[《多路信号与统一反馈的具身智能构想》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/ideas/embodied-feedback-agent-idea.md)
