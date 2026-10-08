---
type: Continuity Handoff
title: 同一模型多路信号与统一反馈的具身实验
description: 恢复思考回流、持续技能执行的实验设想，以及 A100 和现成 3D 环境约束下的方案状态
tags: [continuity, research, embodied-agent, feedback, reinforcement-learning]
status: draft
sources:
  - id: user-experiment-intent
    resource: conversation://2026-10-08/embodied-feedback-agent
    author: human:tang-shaokun
  - id: experiment-proposal
    resource: ../../../../research/embodied-feedback-agent/EXPERIMENT_PROPOSAL_20261008.md
    author: agent:jarvis
---

# 同一模型多路信号与统一反馈的具身实验

## 本人已确认

2026-10-08，汤少坤打算开展实验，需要选择基模、修改输入输出、构建数据集并确定强化学习方法。可用训练资源回答为“A100”；首版环境回答为“现成 3D 具身环境，接近机器人任务”。本轮没有确认数量、显存或使用期限，不用已有设备资产记录替代实时资源确认。

核心抽象：同一个模型产生多路信号，交给系统执行，再统一反馈给模型；思考也是输出并回到输入的信号。感知可持续进入，思考与行动不必相互阻塞。通道输出可分别更新，跨步相互影响。最新边界是模型主要决定要做什么，由固定低层技能控制具体运动，不让 LLM 逐关节控制走路。

汤少坤不接受把这一抽象强行等同某篇只覆盖局部机制的论文，也不希望为了画架构拆出许多不必要模块。相关研究可说明局部机制已有先例，尚不能据此认定整个设想已被实现，也不能无检索证据宣称首创。这条兴趣与实验线尚未被本人宣布替代硕士蓝藻研究主线。

## 当前状态与助手建议

已形成[实验草案](../../../../research/embodied-feedback-agent/EXPERIMENT_PROPOSAL_20261008.md)，属于助手建议，尚未由用户冻结为最终技术决定。建议 Qwen3-VL-2B-Instruct、Habitat/PARTNR 配套单机器人场景与冻结导航/抓取/放置技能、同主干思考 token 与技能双输出、行为克隆预热后 PPO。

公开资料确认 PARTNR 有单机器人配置、learned skills 和权重下载说明；部分技能和感知依赖仿真真值。首版应明确受控感知及底层定位权限，避免声称纯视觉端到端机器人。运行环境、checkpoint 兼容性、取消语义、A100 吞吐与训练效果均未实测。

本轮只做研究和文档，没有安装、下载模型、启动训练或新建具身代码工程。方案要求区分固定仿真时间机制和真实墙钟并发；主要对照需统一技能、感知、计算预算，并区分思考回流与更频繁动作机会的贡献。

## 下一步

先在配套环境验收固定技能的导航—抓取—放置、执行中取消与持物；同时确认实际可用 A100 数量、显存和时长。再做 2B 模型双输出及小数据行为克隆 pilot，测显存、视觉前向和 rollout 吞吐。依赖与接口通过后才扩大 PPO 和场景实验；具体合同、数据模态、对照与停止条件以草案为准。
