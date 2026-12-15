---
type: Observation
title: 跨项目开发位置核对
description: 12 月 15 日只读核对 DARPA、Agent Yard 和蓝藻的 Git 根与实际检出。
sources:
  - resource: git://lifekernel/561c4d7e19e91e0e7b94beba57e9fec86de18166/AGENTS.md
  - resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/AGENTS.md
  - resource: git://lifekernel/561c4d7e19e91e0e7b94beba57e9fec86de18166/projects/agent-yard/AGENTS.md
---

# 跨项目开发位置核对

Jarvis 在各项目目录运行 git rev-parse --show-toplevel，并核对当前分支。以下是当时的观察，操作前还要核对实时状态。

| 设备 | 检查目录 | Git 根 | 分支 |
| --- | --- | --- | --- |
| 松风 | darpa_fullstack/frontend | /home/tsk/projects/darpa_fullstack | main |
| 松风 | darpa_fullstack/darpa_backend | /home/tsk/projects/darpa_fullstack/darpa_backend | main |
| ThinkPad | projects/agent-yard | /home/Shaokun.Tang/Projects/LifeKernel | main |
| R740 | cyanobacteria_mae | /home/tsk/projects/cyanobacteria_mae | main |
| R740 | cyanobacteria_platform | /home/tsk/projects/cyanobacteria_platform | user/tangshaokun/result-mq |

本轮只读远端规则和 Git 状态。没有切换分支或修改服务。
