---
type: Technical Design
title: Yard 的 DS Super-agent 适配架构
description: 少坤希望 Yard 首版就具备 DS 公开 Super-agent 原型的协调、并行执行、订阅直通和主动研判能力。我提出用 Yard 常驻服务承载 DS 任务核心，首先接入复盘时间、飞书交办和 Yard 用户输入，方案尚未实施。
tags:
- codex-yard
- superagent
- architecture
- event-driven
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/codex-yard/superagent-architecture.md
  title: Yard 的 DS Super-agent 适配架构（重写前全文）
---

# Yard 的 DS Super-agent 适配架构

少坤希望我在处理一项工作时仍能接住新的交办，也能把补充信息送回正在工作的执行者。首版因此需要独立的模型 Router 和多个隔离会话、工作目录的 Worker。Router 按需读取任务摘要与资料引用，决定接单、忽略、关联或停止，协调跨任务信息。归属明确的追问直达 Worker，超出范围时交回 Router。主动发现默认用 `observe` 记录建议，获授权后才能用 `auto` 接单。

## 让任务跨会话延续

我建议保留 MIT 归属，适配 DS 的 `src/core/` 及其 Store、Effects 和事务后执行机制。首轮由一个 Yard Node 服务统一持有 `automations.sqlite`，复用 Codex、现有主机连接和工具宿主。任务保存目标、来源、授权、进度和等待原因，每次执行另存 host、thread、turn 与 Assignment 的绑定。模型判断和外部消息都不能扩大行动权限。

事件按来源和原生事件 ID 去重，消费进度按接收任务分别保存。复盘按计划 ID 和触发时刻区分周期，准备好资料后可以跨轮等待少坤参与，等少坤收尾再成稿。飞书同一任务的多次更新归入同一工作。`task.task.update_user_access_v2` 缺操作人和完整提及信息，需补查详情，创建者与本次交办者可能不同，`@Jarvis` 的正式交互仍待验证。

## 判断工作何时结束

状态变化和待执行动作同事务提交，外部调用在提交后执行。启动、停止或发信结果未知时先回查，重启后仍存活的执行继续接管。每项任务只允许一个有效执行，长命令和子代理仍在工作时继续占用名额。人工停止优先于迟到报告。

首版验收要用真实 Router 和 Codex 同时跑两项工作，验证长命令结束前追问已被消费、人工问题及时送回原渠道、人发起的唤醒优先，以及重启和重复事件不造成重复执行。终结前还要核对未消费输入。独立 Watchdog、长期记忆和通用多环境调度留作后续扩展。设计阶段尚未改动应用或启用监听。

[仓库记录《2026-11-18只读核对的Yard源码，含定时运行、Codex连接、工具宿主和通知》](git://lifekernel/20e6c1557ebf8d471c078dac49f4aafdcf6947e8/projects/codex-yard)

延伸阅读　[DeepSeek Super-agent 设计与开源实现：Yard 的下一步](/semantic/concepts/agents/superagent.md) · [LifeKernel 周期复盘](/semantic/entities/projects/lifekernel-periodic-review-v2.md)

[《Yard 的 DS Super-agent 适配架构》的完整记录和引用](/archive/records/semantic/entities/projects/codex-yard/superagent-architecture.md)
