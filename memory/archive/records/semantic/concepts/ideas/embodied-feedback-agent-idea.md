---
type: Note
title: 多路信号与统一反馈的具身智能构想
description: 同一模型多路感知、思考和行动的灵感，以及对简化方案的疑虑；目前不是主线，先保留
aliases: [同一模型多路信号与统一反馈的具身实验]
tags: [灵感, research, embodied-agent, feedback, reinforcement-learning]
status: draft
sources:
  - id: user-review-concern-20261009
    resource: conversation://codex/01a11e59-90ef-7042-847b-2349c33d54c6
    author: human:tang-shaokun
  - id: user-experiment-intent
    resource: conversation://2026-10-08/embodied-feedback-agent
    author: human:tang-shaokun
  - id: experiment-proposal
    resource: /semantic/entities/projects/person-reid/embodied-feedback-proposal.md
    author: agent:jarvis
generated:
  by: agent:jarvis
  at: "2026-12-15T19:23:07+08:00"
---

# 多路信号与统一反馈的具身智能构想

2026-10-08，汤少坤提出：同一个模型产生多路信号，交给系统执行，再统一反馈给模型；思考也是输出并回到输入的信号。感知可以持续进入，思考与行动不必相互阻塞，通道输出可以分别更新并跨步影响。模型主要决定做什么，具体运动由固定低层技能执行，不让 LLM 逐关节控制走路。[最初构想](conversation://2026-10-08/embodied-feedback-agent)

本人不希望为了画架构拆出许多不必要模块，也不接受把整个构想强行等同某篇只覆盖局部机制的论文。其新颖性和技术可行性没有因此得到确认。

## 为什么想试，以及仍有的疑虑

最初想动手，是因为“光说没法想清楚”，希望通过实际尝试发现问题。当时讨论过选基模、改输入输出、构建数据集和强化学习；本人提到可用资源为“A100”，环境倾向现成 3D 具身环境。数量、显存、资源有效期均未确认，这些是当时讨论，不代表当前资源承诺。[实验意向](conversation://2026-10-08/embodied-feedback-agent)

2026-10-09回看时，本人说完全不了解该领域，因此犹豫；担心助手简化后的方案偏离原构想，觉得如果只有动作和语言输出，便缺少与其他工作的差异。本人还没想清楚 LLM 如何实现多路输入输出，感觉混乱。这些是对方案的疑虑，不是已核实的创新性结论。[本人回述](conversation://codex/01a11e59-90ef-7042-847b-2349c33d54c6)

同次复盘中，本人明确“这个topic可以就聊到这里了 不是主线 只是我的灵光一闪”。当前仅保留想法，不主动推进实验或追问，也不把历史动手意向当作实施授权。[当前态度](conversation://codex/01a11e59-90ef-7042-847b-2349c33d54c6)

## 相关资料

已有[实验草案](/semantic/entities/projects/person-reid/embodied-feedback-proposal.md)，包含助手提出的基模、Habitat/PARTNR 环境、固定低层技能、思考与动作输出及训练建议。它尚未被本人采纳为最终方案；运行环境、兼容性、吞吐与训练效果未实测。至该轮讨论结束，只形成研究和文档，未安装环境、下载模型、启动训练或新建代码工程。

以后重新聊起时，从本人的多路反馈构想和对简化方案的疑虑恢复，具体实现按当时问题再讨论。
