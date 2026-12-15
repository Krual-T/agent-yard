---
type: Audit
title: Fayu 开发机磁盘占用与 DATGS 工作树回收
description: Fayu 开发机磁盘使用率一度达 98%。我回收了五棵 DATGS 工作树和一棵 RAG 工作树，清除三条失效登记，另按少坤授权删除约 11.86 GiB 文件，最后一次容量测量可用约 17.2 GiB。
tags:
- development
- datgs
- darpa
- ragservice
- worktree
- disk
- docker
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md
  title: Fayu 开发机磁盘占用与 DATGS 工作树回收（重写前全文）
- resource: "/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md"
  title: "Worktree 回收盘点与开发规则执行链路"
- resource: "conversation://codex/01a168ef-32c0-7e21-b240-e39a178c99db"
  title: "Fayu 开发机磁盘占用与 DATGS 工作树回收 · empty-directory-cleanup-request"
- resource: "conversation://codex/01a16375-6c58-7563-ac44-f7b5e501c994"
  title: "Fayu 开发机磁盘占用与 DATGS 工作树回收 · request"
---

# Fayu 开发机磁盘占用与 DATGS 工作树回收

这次只处理 `fayu-dev-tsk` 开发机。约 295 GiB 的根分区在第一批文件清理前只剩 7.0 GiB 普通用户可用空间，使用率 98%。inode 使用率约 36%，主要压力来自文件占用。

我逐棵核对提交、交付内容、未提交文件、进程和容器挂载。DATGS 的摘要、南网引用和测试治理等五棵工作树已交付或由后续实现替代，旧摘要里未提交的文件删除保存在快照 `0b9a6aa8`。三条失效登记中，`f920d51e` 和独有父提交原先没有分支保护，我先建恢复分支再清除登记。重构中的主仓库和南网长期环境继续保留。藏在 DARPA `.dev/` 下的 RAG 工作树与主分支同为 `2c69898f`，保存日志后也已回收。

少坤允许删除交付压缩包，随后又指定删除五份旧异步任务仓库副本。我清掉闲置 VS Code Server、Codex 升级残留和 webpack 缓存约 4.5 GiB，逐字节核对后删除七份重复 PPT 约 0.41 GiB，删除交付压缩包 3.04 GiB、归档中的 pytest 临时目录 2.98 GiB，以及装有五份仓库的压缩包 0.91 GiB。交付解压目录和每组 PPT 原件仍在。旧仓库副本连同其中的源码现场和验证环境一起删除，未另留副本。工作树归档剩约 147 MiB，主要是人物研究原件、恢复补丁和诊断材料。

删除对象按分配块合计约 11.86 GiB。17:56 实测可用 17.2 GiB、使用率 94%，期间其他任务持续写盘。晚间又清掉 48 个历史主题空目录和三个规则链接，主仓库规则文件未动。

Docker 的 564 个未引用卷合计只有约 95 MiB，共享依赖缓存和按需镜像都保留。已轮转的系统日志约 6.77 GiB，`tsk` 无权清理。历史 journal 集中在最近三天，我建议先保留，优先由管理员压缩已关闭的 messages 日志。Docker 宿主日志和其他账号目录的容量仍缺完整统计。

延伸阅读　[Codex 子智能体交互与 DARPA 异步改造调研](/semantic/concepts/agents/async-subagents.md) · [DARPA 并发等待重试与剩余失败诊断](/episodic/2026/10/13/investigations/darpa/2026-10-13-concurrency-retry-and-failure-diagnosis.md) · [范浩良 DARPA 交付包检查](/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md) · [DATGS 自动化测试与团队门禁治理](/semantic/entities/projects/datgs/test-governance.md)

[《Fayu 开发机磁盘占用与 DATGS 工作树回收》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md)
