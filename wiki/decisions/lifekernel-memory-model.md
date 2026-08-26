---
type: Decision Record
title: LifeKernel 开放长期记忆模型
description: LifeKernel 正式 Wiki、continuity、自动写入、时间语义、纠错遗忘和私有 Git 边界
tags: [decision, lifekernel, memory, wiki, continuity]
aliases: [LifeKernel 长期记忆模型, 开放长期记忆]
keywords: [长期记忆, Wiki, continuity, 自动记忆, 晋升, 时间语义, 纠错, 遗忘]
status: stable
generated:
  by: lifekernel-wiki/1
  at: 2026-08-26T11:34:23+08:00
verified:
  by: human:tang-shaokun
  at: 2026-08-26T11:34:23+08:00
sources:
  - id: open-memory-plan-approval
    resource: conversation://lifekernel/2026-08-26-open-long-term-memory
    author: human:tang-shaokun
    last_modified: 2026-08-26
  - id: initial-continuity-history-audit
    resource: git://lifekernel/continuity-handoffs-through-2026-08-26
    author: process:codex
    last_modified: 2026-08-26
x-lifekernel:
  temporal:
    kind: enduring
    valid_from: 2026-08-26
---

# LifeKernel 开放长期记忆模型

2026 年 8 月 26 日，汤少坤批准将 LifeKernel Wiki 从少数稳定事实页扩展为开放的规范知识库，用于保存持续影响未来理解、判断或行动的信息，包括带明确时间边界、会随时间变化的长期状态。[来源](conversation://lifekernel/2026-08-26-open-long-term-memory)

## 知识分层

- 正式 Wiki 保存规范知识；目录只承担主归属和导航，不构成封闭 taxonomy。
- continuity 保存近期进度、未决事项和下一步，不再承担稳定事实的长期保命职责。
- 飞书日志、项目文件和其他权威资料保留具体活动和原始证据；Git 历史只作为恢复层，不参与日常记忆检索。
- 一个事实只写入一份权威页，其他页面通过链接引用。

## 自动写入

汤少坤本人直接、明确陈述或纠正，且跨对话持续有用、没有冲突、未要求仅限当前对话的信息，可以自动新增或更新正式 Wiki。推断、歧义、冲突、临时内容和未经核验的第三方客观主张等待确认。

第三方姓名、别名、与汤少坤的关系及汤少坤设定的交互或披露边界可以按本人直接陈述保存；第三方动机、心理、医学结论或其他未经核验的外部事实只能标明为汤少坤的陈述或理解，不能脱离主体写成客观结论。

## 时间、纠错与遗忘

- 当前关系、岗位、年级和项目状态保存最后确认日期，不永久外推。
- 用户纠正时自动更新当前事实；旧状态曾经成立则保留时间线，原本错误的事实从当前页面移除。
- “忘掉”默认从正式页、handoff、常驻摘要和派生索引移除；普通删除仍可能留在 Git 历史。彻底清除历史需要单独确认影响范围。

## Git 与安全边界

当前 LifeKernel 是私有仓库，个人和敏感叙述可以进入 Git。密钥、token、Cookie、私钥、动态鉴权信息、可重放登录材料和原始附件始终禁止保存。

## 维护与可见性

- active handoff 必须说明长期候选是 `pending` 还是已经 `resolved`；pending 项不得被容量轮转静默删除。
- 自动新增、更正或删除正式长期知识后，Jarvis 在当前任务最终回复中逐条展示具体变化及对应页面。
- 实现细节、字段校验、索引维护和测试以 `maintain-continuity` Skill 与代码为权威；本页只保存稳定设计决定。

## 初始历史审计

本模型落地时审计了当时 5 个 active handoff 和 Git 中 8 个已删除 handoff。[Git 历史审计](git://lifekernel/continuity-handoffs-through-2026-08-26)

- `tang-shaokun-personal-context` 中的身份、生日、教育、关系、披露边界和蓝藻项目职责分别迁入正式权威页，迁移后不再保留为 active handoff。
- `lifekernel-continuity-design` 与 `lifekernel-memory-quality` 的长期判断由本页和现行维护机制承接。
- 请假、项目路径迁移、已退役 Codex automation、Command Center 简报和未形成稳定成果的论文探索不晋升为正式长期知识，也不恢复旧 handoff。
- Jarvis、Wiki 检索、周期复盘和 DATGS 写作方案的 active handoff 只保存近期进展；长期实现分别由现有项目页、Skill、代码、Changelog 或外部正式文档承担。
