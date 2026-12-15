---
type: Project
title: Agent Yard
aliases: [AgentWorkbench, Codex Yard, agent-yard, codex-yard, 多会话工作台]
description: 少坤想做一个管理多个 Agent 的工作台，切换任务时能马上看见各自的进度。Agent Yard 位于 ThinkPad 的 LifeKernel 共享仓库中，项目目录为 `projects/agent-yard/`，交付目标为 `main`。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/agent-yard.md
  title: Agent Yard（重写前全文）
---

# Agent Yard

## 少坤为什么想做这个工作台

少坤并行开了好几个会话后，切换时常要重新想一遍每个任务做到哪里了。他想在一个网页里看到各个项目、历史和正在运行的会话。这是 Agent Yard 最早要解决的问题，旧资料里也叫 AgentWorkbench 或 Codex Yard。

## 在哪里开发

在 ThinkPad 上接手 Agent Yard 时，先读 LifeKernel 副本中 `projects/agent-yard/AGENTS.md` 的项目指引。从 `projects/agent-yard/` 向上查找 Git 根目录，核对所在工作树和已有改动。这个仓库还承载其他项目，提交到 `main` 时只纳入本次任务涉及的改动。

延伸阅读　[LifeKernel 共享仓库](/semantic/entities/repositories/lifekernel.md) · [ThinkPad](/semantic/entities/devices/thinkpad.md) · [跨项目开发位置核对](/episodic/2026/12/15/projects.md)

[《Agent Yard》的完整记录和引用](/archive/records/semantic/entities/projects/agent-yard.md)

## 怎样判断工作台好不好用

少坤希望关掉 Codex App 后仍能独立使用 Yard，同时保留熟悉的交互。[少坤对独立运行和界面一致性的要求](conversation://codex/01a22022-7d4e-7610-89a8-3f926e0bf9f3)需要分开验收。重建界面那次，1,822 项测试通过了，他实际用起来却觉得差距很大。对照原版和候选版时，我们看到侧栏宽度和输入框都变了。部署版恢复了侧栏宽度，其他差异仍影响使用。[那次迁移和回退的经过](/semantic/entities/projects/codex-yard/react-migration-2026-10.md)

下次我会让两个版本打开同一段历史，切走，再回来接着写。既看[侧栏什么时候出现](/semantic/entities/projects/codex-yard/sidebar-startup-performance.md)，也看[点进对话后什么时候能读到正文](/semantic/entities/projects/codex-yard/conversation-load-timeout.md)。想查各项修复当时的验收结果，可以看[原生界面对照清单](/semantic/entities/projects/codex-yard/ui-parity-items.md)。

## 他还想怎样分工

少坤提过[参考 DeepSeek Super-agent 的协作方式](conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6)。我考虑过让工作台从复盘计划和飞书交办里发现任务，再决定怎样分给多个助手。飞书里怎样才算交办，当时仍在讨论。[多助手协作设计](/semantic/entities/projects/codex-yard/superagent-architecture.md)记下了方案，[项目早期构想与独立运行试验](/archive/records/semantic/entities/projects/agent-task-workbench.md)保留了当时的环境和验证结果。
