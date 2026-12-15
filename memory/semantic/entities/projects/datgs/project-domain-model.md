---
type: Note
title: DATGS 项目制领域模型收口
description: 少坤确定的 DATGS 项目模型由 Research Field 归类 Project，项目内的 Thread 共享工作区，Task 保存共享任务状态与上下文。只有用户显式点击开始才启动 Task。
tags:
- work
- datgs
- project
- sandbox
- domain-model
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/project-domain-model.md
  title: DATGS 项目制领域模型收口（重写前全文）
- resource: "conversation://lifekernel/2026-09-04-datgs-project-domain-model"
  title: "DATGS 项目制领域模型收口 · datgs-project-domain-model-decision"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=2d7bd1a61da6cb52931b15167eb3cc7850268279"
  title: "DATGS 项目制领域模型收口 · datgs-origin-develop-audit"
---

# DATGS 项目制领域模型收口

## 项目决定工作区，用户决定任务何时开始

一个 Research Field 可以包含多个 Project，每个 Project 归属一个 Research Field。用独立的 `research_field` 表和 Project 上的 `research_field_id` 外键即可表达这层关系。若以后确认一个项目能归属多个领域，再引入关系表。

Project 下分别有多条 Thread 和多个 Task。Thread 始终表示对话，项目内统一取 `sandbox_id = project_id`，独立对话取 `sandbox_id = thread_id`。Task 保存项目共享的任务状态与上下文，Agent 可通过工具读取。关联任务不切分工作区，创建对话、建立关联或 Agent 提议都保留任务原状态，只有用户点击开始才进入进行中。

## AI4SS 曾有的实现偏差

我检查 `origin/develop@2d7bd1a6` 时，带 `project_type_key` 的 `project_task` 被当作 `ResearchProject`，带 `research_project_id` 的 `agent_sessions_thread` 被当作 `ResearchTask`。沙箱优先取 `research_project_id`，同一项目的材料因此分散在不同工作区。普通 Task 与 Thread 的多对多关系也仍存在，创建关联对话会把 `not_started` 自动推进到 `in_progress`。

当时只完成了设计确认和代码核对。迁移需要处理既有身份映射、分散的工作区及数据回退，明确显式启动任务的 API、状态迁移与操作记录。Task 与 Thread 是否保留可选的来源或聚焦关系仍待决定。

[《DATGS 项目制领域模型收口》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/project-domain-model.md)
