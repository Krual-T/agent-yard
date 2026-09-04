---
type: Continuity Handoff
title: DATGS 项目制领域模型收口
description: 恢复 Research Field、Project、Thread、Task 与 Sandbox 的已确认目标关系，以及当前 AI4SS 实现的偏差
tags: [continuity, work, datgs, project, sandbox, domain-model]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-04T17:18:18+08:00
sources:
  - id: datgs-project-domain-model-decision
    resource: conversation://lifekernel/2026-09-04-datgs-project-domain-model
    author: human:tang-shaokun
    last_modified: 2026-09-04T17:18:18+08:00
  - id: datgs-origin-develop-audit
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=2d7bd1a61da6cb52931b15167eb3cc7850268279
    author: project:datgs-backend
    last_modified: 2026-09-04T11:18:48+08:00
---

# DATGS 项目制领域模型收口

## 已确认目标模型

汤少坤在 2026-09-04 明确 DATGS 项目制的目标关系：

```text
Research Field 1 ── N Project 1 ── N Thread
                         └─────── 1 ── N Task
```

- `Research Field` 是 Project 的上层归类；Project 归属于一个 Research Field。
- `Thread` 始终是对话，归属于 Project；普通独立 Thread 可以没有 Project。
- `Task` 是 Project 内共享的任务状态与上下文，不是 Thread，也不是 Thread 的父级。Project 内 Agent 可以通过工具读取 Task 信息。
- Task 只有在用户显式点击开始时才进入开启或进行中状态。创建 Thread、关联 Thread、Agent 建议或普通对话均不得自动启动 Task。
- 有 Project 归属的 Thread 统一使用 `project_id` 作为 `sandbox_id`，从而共享 Project Workspace；独立 Thread 使用自身 `thread_id`。Task 不决定或切分 Sandbox。
- 若一个 Project 只能归属于一个 Research Field，优先新增 `research_field` 表并在 Project 上保存 `research_field_id` 外键；只有确认需要 Project 与 Research Field 多对多时才引入关系表。

## 当前实现偏差

2026-09-04 对 `origin/develop@2d7bd1a61da6cb52931b15167eb3cc7850268279` 的只读审计确认，当前 AI4SS 改动复用了既有表表达另一套三层模型：

- 带 `project_type_key` 的 `project_task` 被解释为 `ResearchProject`；
- 带 `research_project_id` 的 `agent_sessions_thread` 被解释为 `ResearchTask`；
- Sandbox 优先使用 `research_project_id`，导致同一顶层 Project 下不同所谓 ResearchProject 使用不同 Workspace；
- 旧普通 Task 与 Thread 的多对多关系仍同时保留；
- 创建关联普通 Task 的 Project Thread 时，服务会把 `not_started` Task 自动推进到 `in_progress`。

这些行为与已确认目标冲突：Task 和 Thread 的领域身份被混合，Project 级 Sandbox 被下沉到特殊 Task，Task 的启动权也不再只属于用户显式操作。

## 后续整改边界

后续设计或改造应以已确认目标模型为准，优先处理：

1. 撤销 `ProjectTask = ResearchProject`、`Thread = ResearchTask` 的概念映射；
2. 恢复 Project Thread 的 `sandbox_id = project_id`；
3. 新增独立 Research Field 领域实体，并使用 Project 外键表达一对多归属；
4. 将 Task 保持为 Project 共享上下文，移除创建 Thread 或建立关联时自动启动 Task 的副作用；
5. 明确用户显式启动 Task 的 API、状态迁移和审计记录，再决定是否保留 Task 与 Thread 的可选来源或聚焦关系。

当前尚未授权修改 DATGS 代码；下一步应先形成最小迁移方案、兼容和数据回退路径，再实施。
