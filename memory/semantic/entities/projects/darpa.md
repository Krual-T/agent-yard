---
type: Project
title: DARPA
description: 松风上的 DARPA 工作区包含两个独立 Git 仓库，前端归外层全栈仓库，后端在嵌套目录中独立交付到 `main`。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa.md
  title: DARPA（重写前全文）
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/AGENTS.md"
  title: "DARPA · DARPA"
---

# DARPA

接手 DARPA 任务时，我先读松风上 `/home/tsk/projects/darpa_fullstack/AGENTS.md`，再按改动位置确定提交归属。

| 改动位置 | 工作树与交付 |
| --- | --- |
| `frontend/` | 使用外层 `darpa_fullstack` 仓库的工作树，向其 `main` 提 PR |
| `darpa_backend/` | 另读后端 `AGENTS.md`，从后端仓库在对应外层任务树内单独创建工作树，向后端 `main` 提 PR |

跨端任务要分别检查两仓的分支、工作树差异和提交。只查看外层仓库，容易漏掉后端尚未交付的改动。

延伸阅读　[DARPA 后端仓库](/semantic/entities/repositories/darpa-backend.md) · [DARPA 全栈仓库](/semantic/entities/repositories/darpa-fullstack.md) · [松风](/semantic/entities/devices/songfeng.md) · [跨项目开发位置核对](/episodic/2026/12/15/projects.md)

[《DARPA》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa.md)
