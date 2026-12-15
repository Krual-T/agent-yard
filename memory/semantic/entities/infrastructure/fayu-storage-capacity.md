---
type: Note
title: Fayu 开发机磁盘容量排查与清理
description: Fayu 开发机那次根盘耗尽，近期大项是 DARPA 和 Langfuse 工作树里的依赖与构建产物。移除 73 个工作树登记并迁回共享代理配置后，普通用户可用空间从 2.2 GiB 增至 34.4 GiB，所有 Git 分支保留。
tags:
- infrastructure
- fayu
- storage
- worktrees
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/fayu-storage-capacity.md
  title: Fayu 开发机磁盘容量排查与清理（重写前全文）
- resource: "/semantic/entities/infrastructure/devices-and-access.md"
  title: "设备与访问"
- resource: "/episodic/2026/10/13/darpa-conversion.md"
  title: "Office 转换超时与收尾修复方案"
- resource: "/semantic/entities/projects/darpa/development-history.md"
  title: "DARPA 开发环境历史与提交映射"
- resource: "/episodic/2026/10/09/investigations/darpa/2026-10-09-real-material-demo.md"
  title: "DARPA 真实材料 demo"
- resource: "/semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md"
  title: "DARPA 知识库材料检查界面"
- resource: "conversation://codex/01a14cfa-b958-7f22-a885-a8f81dfe6420"
  title: "Fayu 开发机磁盘容量排查与清理 · owner-report"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/11"
  title: "前端 #11"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/32"
  title: "后端 #32"
---

# Fayu 开发机磁盘容量排查与清理

## 工作树占用为什么容易低估

少坤反馈存储告急时，`fayu-dev-tsk` 的 295 GiB 根盘显示 100%，普通用户只剩 2.2 GiB，另有约 12.2 GiB 为 ext4 保留空间，inode 使用率只有 30%。此前可用空间约 31 GiB。DARPA 的 27 个任务目录占 19.37 GiB，Langfuse 的 `reasoning-content` 占 6.93 GiB，其中 `.next` 就有 4.39 GiB。同期 Langfuse 两张业务事件表合计约 35 MiB。共享 `/var/cache/uv` 虽有约 29 GiB，但供多人使用，还可能与虚拟环境共享硬链接。

## 判断一个工作树能否删除

我先核对分支、实际文件差异、业务数据、进程和容器挂载。部分未提交文件与已合入版本逐字节相同，两处测试故障还改写过 HEAD 和 index，留下大量未跟踪文件。故障现场另存源码和必要记录。旧测试库的 SPRINT 招标公告及两张 PNG 已按少坤要求删除，原始 `SPRINT-_HR001123S0031_Final.docx` 保留，可重新解析。

最后两个 `benchmark-dataset-release` 工作树的提交都已进入前端 PR #11 和后端 PR #32，当时两个 PR 仍待合并。共享 `sandbox-squid-proxy` 却还挂载着后端工作树的 `squid.conf`。确认主目录配置相同、代理没有活动连接后，我只重建了代理，将挂载迁回主目录。经代理访问 PyPI 返回 200，其他用户的 sandbox 持续运行，随后先删嵌套后端，再删外层工作树。

最终三个仓库各留主工作区，原有修改和全部分支保留，DARPA 与 Langfuse 健康检查通过。73 个登记包含嵌套工作树，整盘净增约 32.2 GiB，使用率降至 88%。补丁、工作树信息和必要本地文件保存在 `/home/tsk/backups/storage-cleanup-20261018/`。这次没有新增自动清理任务。

延伸阅读　[Langfuse 部署、DARPA 轨迹观察与数据保留](/semantic/entities/infrastructure/fayu-langfuse-performance.md) · [Benchmarking 正式题集发布与验收](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md) · [DARPA 测试指导与门禁修改记录](/episodic/2026/10/14/investigations/darpa/2026-10-14-testing-policy-audit.md) · [DARPA 对话容量与上下文整理](/semantic/entities/projects/darpa/agent/context-memory.md)

[《Fayu 开发机磁盘容量排查与清理》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/fayu-storage-capacity.md)
