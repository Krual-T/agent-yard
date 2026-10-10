---
type: Decision Record
title: LifeKernel 单一存储与热缓存记忆模型
description: LifeKernel 使用 OKF Wiki 作为唯一持久记忆，并由 AGENTS.md 缓存近期页面入口
tags: [decision, lifekernel, memory, wiki, cache, continuity]
aliases: [LifeKernel 长期记忆模型, 开放长期记忆, LifeKernel 开放长期记忆模型]
keywords: [长期记忆, 短期记忆, Wiki, AGENTS, cache, 热缓存, 懒加载, continuity, 自动记忆]
status: stable
generated:
  by: lifekernel-wiki/1
  at: 2026-08-26T13:23:15+08:00
verified:
  by: human:tang-shaokun
  at: 2026-08-26T13:23:15+08:00
sources:
  - id: memory-model-clarification-20261010
    resource: conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7
    author: human:tang-shaokun
  - id: simplified-memory-model-approval
    resource: conversation://lifekernel/2026-08-26-single-store-hot-cache
    author: human:tang-shaokun
  - id: original-continuity-design
    resource: git://lifekernel/181b0fe-continuity-design
    author: process:codex
  - id: open-memory-plan
    resource: conversation://lifekernel/2026-08-26-open-long-term-memory
    author: human:tang-shaokun
---

# LifeKernel 单一存储与热缓存记忆模型

2026 年 8 月 26 日，汤少坤确认重新收敛 LifeKernel 的记忆架构：OKF Wiki 是唯一持久记忆，`AGENTS.md` 的“最近”只是每次任务自动加载的热缓存。短期与长期不是两种必须相互晋升的知识类型；是否持久保存、是否近期保持热度是两个独立判断。[来源](conversation://lifekernel/2026-08-26-single-store-hot-cache)

本决定取代当天稍早批准的 `promotion.pending/resolved` 晋升状态机和通用 `x-lifekernel.temporal` 设计。首批迁入的人物、身份、决定和项目知识继续有效，不因运行机制简化而撤销。

2026-10-10，汤少坤重申：Wiki 是同时保存长期和短期记忆的记忆数据库，`AGENTS.md` 是短期记忆索引，Wiki 格式采用标准 OKF 0.2。随后要求记忆 skill 改名为 `using-wiki`，讲清该机制和文件、文件夹的增删改查，OKF 格式放到单独 reference。短期记忆不限定为任务交接，也不要求有下一步；本次不重分 Wiki 目录。[本人要求](conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7)

## 三层记忆

1. 当前对话上下文是临时工作记忆；没有跨对话价值的内容不持久化。
2. Wiki 保存以后仍需回想的长期和短期记忆，包括经历、感受、灵感、临时状态和任务上下文，是唯一持久 backing store。
3. `AGENTS.md` 只缓存少量近期 Wiki 页面入口；卡片提供主题提示和路径，不复制页面中的完整事实。

飞书日志、项目文件和其他资料继续作为活动记录或外部证据，不因进入记忆链路而复制进 Wiki。

## 写入与缓存

- 产生以后仍需回想的信息时，优先更新已有主题页，必要时创建普通 OKF 页面，不先写临时候选再等待晋升。
- 本人直接、明确、持续有用且无冲突的陈述可以自动写入；推断和冲突内容不写成正式结论，可以使用原生 `status: draft` 或在正文中明确主体与不确定性。
- 页面近期可能再次使用时，将其入口加入或移到 `AGENTS.md` 热缓存前部。
- 缓存超过容量时只移除最冷的 AGENTS 卡片，绝不因此删除、移动或降级 Wiki 页面。
- 缓存未命中时查询 Wiki，读取 L2 原文；确有近期复用价值时再升温到 AGENTS。

## OKF 边界

- Wiki 页面遵循 OKF v0.2：`type` 必填，标题、描述、标签、别名、关键词、状态、来源、生成者、复核者和过期时间按实际需要使用。
- `type` 和目录保持开放，不建立封闭 taxonomy。
- LifeKernel 运行态不得伪装成 OKF 本体；只有存在明确机器消费需求时才增加 namespaced extension。
- continuity handoff 是普通 `type: Continuity Handoff` 页面，不需要 promotion、durable value、工作集状态或固定八段正文才能持久保存。

## 时间、纠错与遗忘

- 带时间的事实在正文中写明“截至日期”、有效区间或核验日期；只有可靠时刻存在时才使用 `sources[].last_modified`，不为满足格式伪造时间。
- 确实存在复核期限时使用 OKF 原生 `stale_after`；不建立通用时间类型系统。
- 用户纠正时更新当前页面；曾经成立的旧状态可保留时间线，原本错误的内容从当前知识中移除。
- “忘掉”默认从当前页面、AGENTS 缓存和派生索引移除；Git 历史是否彻底清除需要另行确认。

## 安全与可见性

- 当前私有 Git 可以保存个人和敏感叙述；密钥、token、Cookie、私钥、动态鉴权材料、可重放登录信息和原始附件仍然禁止进入。
- 自动新增、更正或删除正式长期知识后，Jarvis 在当前任务最终回复中逐条展示具体变化及对应页面。
- Wiki 页面保持当前结论和恢复任务所需的最小上下文；详细实现历史由项目文档、来源和 Git 保存，不在 handoff 中无限追加。

## 历史原因

最初架构已经采用容量 5 的 AGENTS 工作集、Wiki handoff 和懒加载。后来的维护逻辑把缓存淘汰实现成了 handoff 删除，使 cache eviction 同时删除 backing store；随后引入的长期价值、晋升阻断、时间扩展和复杂回滚主要是在补偿这一错误边界。[原始设计](git://lifekernel/181b0fe-continuity-design)

当前模型直接恢复缓存与存储的职责分离：Git 继续保存版本历史，但不再作为被淘汰记忆的唯一恢复路径。
