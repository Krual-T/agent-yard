---
type: Observation
title: DATGS 开发与部署核对记录
description: 2026-12-15 17:23 至 17:26，按北京时间记录两台设备的只读观察。
sources:
  - resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/AGENTS.md
  - resource: git://lifekernel/5181706388626d0fad924b62c91ae8e11690e198/scripts/devices/mounts.tsv
  - resource: git://lifekernel/5181706388626d0fad924b62c91ae8e11690e198/wiki/infrastructure/devices-and-access.md
---

# DATGS 开发与部署核对记录

在 fayu-dev-tsk 以 tsk 登录。工作区规则指定前后端分别交付 develop。两仓各自执行 git rev-parse、git remote get-url origin 和 git rev-list --left-right --count HEAD...origin/develop。没有 fetch，以下差距以本机已有跟踪引用计算。

| 仓库 | 当前分支 | HEAD | origin/develop | 领先 / 落后 |
| --- | --- | --- | --- | --- |
| datgs-backend | develop | b29bf1af1 | f508530fd | 0 / 31 |
| datgs-frontend | develop | a0a634c3f | 38c4dca75 | 0 / 221 |

后端 git worktree list 有 worktrees/datgs-backend/subagent-stream-decoupling，分支 user/tangshaokun/subagent-stream-decoupling。nanwang-develop 目录不存在，登记中仅见另一棵南网任务树 nanwang-direct-writing 位于 .worktree-archives。git branch -avv 显示 nanwang/develop 为 7f984e346，落后本机 origin/nanwang/develop 的 bbcca1c9c 共 27 个提交。ss 未见 5000、5006 监听。

在 datgs-nanwang-policy-test 用 ss 查 4536，监听者为 node，PID 3191。docker inspect 显示同一 PID 属于 nanwang-pgsql-20261021-frontend-1，使用 host 网络。docker ps 还列出同镜像的 zyreview-rehearsal-frontend-1，映射到本机 14536。未调用业务接口。
