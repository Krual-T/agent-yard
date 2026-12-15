---
type: Observation
title: DATGS 开发与部署核对记录
description: 12 月 15 日核对 DATGS 时，开发机前后端都检出 develop，分别落后本地跟踪引用 221 和 31 个提交。南网测试机的 4536 端口由正式命名的南网前端容器直接监听，另一个演练容器使用 14536。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/15/datgs.md
  title: DATGS 开发与部署核对记录（重写前全文）
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/AGENTS.md"
  title: "DATGS 开发与部署核对记录"
- resource: "git://lifekernel/5181706388626d0fad924b62c91ae8e11690e198/scripts/devices/mounts.tsv"
  title: "DATGS 开发与部署核对记录"
- resource: "git://lifekernel/5181706388626d0fad924b62c91ae8e11690e198/wiki/infrastructure/devices-and-access.md"
  title: "DATGS 开发与部署核对记录"
---

# DATGS 开发与部署核对记录

北京时间 17:23 至 17:26，我核对了 DATGS 的开发目录和南网测试机。开发机 `fayu-dev-tsk` 的项目规则要求前后端分别交付到 `develop`，两个仓库当时也都在该分支。我没有执行 `fetch`，提交差距来自本机已有的 `origin/develop`。

| 仓库 | HEAD | 本地跟踪引用 | 领先／落后 |
|---|---|---|---|
| datgs-backend | `b29bf1af1` | `f508530fd` | 0／31 |
| datgs-frontend | `a0a634c3f` | `38c4dca75` | 0／221 |

后端另有 `subagent-stream-decoupling` 工作树。没找到 `nanwang-develop` 目录，登记的 `nanwang-direct-writing` 在 `.worktree-archives` 下。本地 `nanwang/develop` 为 `7f984e346`，落后跟踪引用 `bbcca1c9c` 27 个提交。开发机当时没有进程监听 5000 或 5006。

在 `datgs-nanwang-policy-test` 上，监听 4536 的 Node 进程 PID 为 3191，与使用 host 网络的 `nanwang-pgsql-20261021-frontend-1` 一致。同镜像的 `zyreview-rehearsal-frontend-1` 映射到 14536。此次没有调用业务接口，应用能否正常处理请求仍未知。

[《DATGS 开发与部署核对记录》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/15/datgs.md)
