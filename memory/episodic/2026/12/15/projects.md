---
type: Observation
title: 跨项目开发位置核对
description: 12 月 15 日核对发现，松风上的 DARPA 前端归外层仓库，后端有独立 Git 根，ThinkPad 上的 Agent Yard 则归 LifeKernel。R740 上两个蓝藻仓库当时检出了不同分支。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/15/projects.md
  title: 跨项目开发位置核对（重写前全文）
- resource: "git://lifekernel/561c4d7e19e91e0e7b94beba57e9fec86de18166/AGENTS.md"
  title: "跨项目开发位置核对"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/AGENTS.md"
  title: "跨项目开发位置核对"
- resource: "git://lifekernel/561c4d7e19e91e0e7b94beba57e9fec86de18166/projects/agent-yard/AGENTS.md"
  title: "跨项目开发位置核对"
---

# 跨项目开发位置核对

我在各项目目录用 `git rev-parse --show-toplevel` 核对了实际仓库，再看当前分支。接续开发时，最容易混淆的是目录层级与提交归属。

- **松风上的 DARPA**。`darpa_fullstack/frontend` 的 Git 根是 `/home/tsk/projects/darpa_fullstack`。同级的 `darpa_backend` 自己就是仓库，根为 `/home/tsk/projects/darpa_fullstack/darpa_backend`。两仓当时都在 `main`。
- **ThinkPad 上的 Agent Yard**。`projects/agent-yard` 属于 `/home/Shaokun.Tang/Projects/LifeKernel`，当时检出 `main`。
- **R740 上的蓝藻项目**。`/home/tsk/projects/cyanobacteria_mae` 和 `/home/tsk/projects/cyanobacteria_platform` 各自独立，前者在 `main`，后者在 `user/tangshaokun/result-mq`。

这次只读了项目规则和 Git 状态，没有切换分支或改动服务。下次提交前还要在实际改动目录核对仓库根和当时检出的分支。

[《跨项目开发位置核对》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/15/projects.md)
