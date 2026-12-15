---
type: Technical Design
title: DARPA 开发流程改造方案：依赖复用与独立 PR
description: DARPA 的并发开发方案让每个主题从远端主线独立开发和提 PR，在本地 develop 组合验收，用临时 Docker 容器跨工作树复用依赖。改造在开发机验证通过时已集成本地 develop，远端 main 尚未发布这些入口。
tags:
- darpa
- git
- worktree
- docker
- development
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/development/development-workflow-design.md
  title: DARPA 开发流程改造方案：依赖复用与独立 PR（重写前全文）
- resource: "conversation://lifekernel/2026-10-22-worktree-practices"
  title: "DARPA 开发流程改造方案：依赖复用与独立 PR · request"
---

# DARPA 开发流程改造方案：依赖复用与独立 PR

## 并发开发怎样保住独立 PR

少坤希望多个主题同时开发、审阅，各自直接向最终目标分支 F 提 PR。DARPA 当时的 F 是 `main`。每个主题从最新远端 F 创建 `user/tangshaokun/*` 分支和独立 worktree。本地 `develop` 汇集待验收的主题，组合结果不合回来源分支。

如果 A 先进入 F，B 就合并最新 F，把冲突处理和必要适配提交在 B 上，重新验证。提前在 `develop` 解过冲突，也要检查 B 的最终提交是否包含修复。确实依赖 A 的能力时，等 A 发布再更新 B。#48、#49 曾合入后又随整批发布撤销，检查功能是否齐全要看实际文件，祖先链仍会保留旧提交。

单个 PR 要按实际合并方式重建 F 加该主题的候选。人工组合验收固定前后端两个仓库的提交，暂停共享工作区的合入、检出、构建和重启，其他 worktree 继续工作。整批进入 F 后，分别比较两仓库全部跟踪文件与固定验收版本，并核对接口是否配套。

## 临时容器怎样复用依赖

`fayu-dev-tsk` 上的 fullstack 用 `service/test.sh`，独立后端用 `scripts/test.sh`，均接受 `-- <命令及参数>`。BuildKit 按锁文件、包清单、运行时和安装配置缓存依赖层，执行时使用实际镜像 ID。前端复制源码，后端按原路径挂载当前工作树，提交和推送 Hook 共用后端入口，保留 Git 信息、标准输入和退出码。测试配置运行时注入，真实 PostgreSQL、Redis 由 Testcontainers 管理。

第二组新工作树两端安装层均命中缓存，宿主无需生成 `.venv` 或 `node_modules`。临时改动 React 声明后，pnpm 正确拒绝不匹配的锁文件。151 项前端测试、类型检查、生产构建、真实联调及后端门禁通过。联调覆盖请求受理，未执行模型，也未跑全量业务回归。

这次验证使用本机 Linux Docker Engine、宿主网络和 Docker socket，常驻服务未重启。收尾时根盘使用率 98%，仅余约 6.8 GiB。远端 `main` 当时仍沿用旧规则和宿主 uv，双仓库发布还需授权。

延伸阅读　[Git worktree 最佳实践与当前开发流程诊断](/semantic/concepts/engineering/git-worktrees.md) · [Worktree 回收盘点与开发规则执行链路](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md)

[《DARPA 开发流程改造方案：依赖复用与独立 PR》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/development/development-workflow-design.md)
