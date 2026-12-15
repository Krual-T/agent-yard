---
type: Audit
title: Worktree 回收盘点与开发规则执行链路
description: 我核对了 DARPA、LifeKernel、DATGS 和 RAG 的工作树交付情况，下午累计回收 27 棵实际工作树。晚间又按少坤要求收起图片缩放草稿，删除 DARPA 两仓 243 个本地历史分支名，其中 33 个原提交用本地标签保留。
tags:
- darpa
- datgs
- ragservice
- lifekernel
- git
- worktree
- docker
- development
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md
  title: Worktree 回收盘点与开发规则执行链路（重写前全文）
- resource: "conversation://codex/01a16830-bb8d-7dd0-82a6-88aaae63f351"
  title: "Worktree 回收盘点与开发规则执行链路 · local-branch-cleanup-20261023"
- resource: "conversation://lifekernel/2026-10-23-workspace-image-zoom-retired"
  title: "Worktree 回收盘点与开发规则执行链路 · workspace-image-zoom-retirement"
- resource: "conversation://lifekernel/2026-10-23-worktree-inventory"
  title: "Worktree 回收盘点与开发规则执行链路 · request"
- resource: "https://learn.chatgpt.com/docs/agent-configuration/agents-md"
  title: "Worktree 回收盘点与开发规则执行链路 · agents-discovery"
- resource: "https://learn.chatgpt.com/docs/build-skills"
  title: "Worktree 回收盘点与开发规则执行链路 · skills-discovery"
---

# Worktree 回收盘点与开发规则执行链路

### 怎样判断旧工作树还能不能删

DARPA 前后端是两个独立仓库，旧人物任务又曾把成果整理到 clean 分支交付。旧工作树显示修改，只说明文件与自己的 HEAD 有差异。我把暂存区和工作文件逐项同最新 `main` 比较，确认中期、近期人物的 48 份文件全部一致。早期人物中 Roy Johnson 的三份差异来自 `b3a49ec9` 对 J4／NRO 证据范围的修订。另有两份知识库测试调整未进入人物 PR，保存在原提交和快照里。

回收前我检查进程、挂载、嵌套仓库和 Git 外材料。五棵有未提交修改的人物工作树用 `git stash create` 保存，快照第一父提交是原 HEAD，第二父提交保存原暂存区。研究原件、日志、补丁和未跟踪文档另存。到下午共回收 DARPA 19 棵、LifeKernel 2 棵、DATGS 5 棵、RAG 1 棵，另清除三条失效登记。

### 图片缩放草稿和历史分支去了哪里

`main` 的 `ZoomableImage` 已支持原件和 Markdown 图片弹窗查看。旧草稿 `ImageReader` 提供阅读区内 25%～400% 连续缩放及 Ctrl 加滚轮操作。少坤确认不再需要这套交互，我把三份草稿存入 `e68ffa7b` 后回收工作树。

22:40 清理 DARPA 本地分支时，210 个旧分支的提交已进入 `main` 历史，另外 33 个转为开发机本地标签 `archive/20261023/<原分支名>`，包括两仓 `develop` 和八个恢复快照。可用 `git branch <原分支名> archive/20261023/<原分支名>` 重建。前端保留 `main`，后端另保留正在使用的 `user/tangshaokun/benchmarking-research-only`。远端未改动。

### 为什么新工作树会读到旧规则

当时通用规则要求从最新远端 `main` 开独立主题，`develop` 供组合验收。远端项目 AGENTS 仍写从 `develop` 开始，容器脚本也只在本地验收分支。SSH 执行命令不会自动加载远端规则，需主动读取目标工作树的 AGENTS 和相关 Skill。后端 Hook 则自动执行该工作树检出的版本。验证单个 PR 时要固定目标、来源提交和合并方式，混有其他主题的本地验收结果无法替代这一步。

延伸阅读　[Fayu 开发机磁盘占用与 DATGS 工作树回收](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md) · [DARPA 开发流程改造方案：依赖复用与独立 PR](/semantic/entities/projects/lifekernel/development/development-workflow-design.md)

[《Worktree 回收盘点与开发规则执行链路》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md)
