---
type: Method
title: 确认子目录所属的 Git 仓库
description: 通过工作目录核对 Git 根与当前分支，再对照任务的交付目标。
sources:
  - resource: /episodic/2026/12/15/projects.md
---

# 确认子目录所属的 Git 仓库

在实际执行主机的目标目录运行 `git rev-parse --show-toplevel` 和 `git branch --show-current`。分别记录操作目录、Git 根、当前分支和交付目标。若涉及两个组件，逐个检查。

[DARPA](/semantic/entities/projects/darpa.md) 后端有独立仓库。[Agent Yard](/semantic/entities/projects/agent-yard.md) 与 [Mneme](/semantic/entities/projects/mneme.md) 共享一个 Git 根。
