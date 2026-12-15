---
type: Note
title: DARPA 后台任务与 Taskiq 切换
description: DARPA 在上下文容量功能部署时完成了 Celery 到 Taskiq 的正式切换，后续异步 Agent 部署沿用 Taskiq。文档任务通过持久化阶段状态、完成后唤醒和定时维护恢复，正式全局并发上限当时设为 5。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/task-queue.md
  title: DARPA 后台任务与 Taskiq 切换（重写前全文）
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md"
  title: "DARPA 后台任务与 Taskiq 切换"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA 后台任务与 Taskiq 切换"
---

# DARPA 后台任务与 Taskiq 切换

整包 CLI 登记文档任务后即可退出。`task_pending_ops`、文档 metadata、阶段和失败记录保存处理进度，`document_queue` 保存并发设置与暂停原因。任务要跑完已启用的后处理，普通库还要完成 Wiki 两阶段。每份文档结束时发起下一次唤醒，维护任务负责找回中断或尚未投递的工作。后台页面可按状态、名称和批次筛选，查看错误、重提失败任务或恢复队列。

真实故障演练验证了十并发领取、worker 终止后的恢复，以及 ES 禁写时暂停、解除后恢复。十并发用于隔离验证，实验后全局上限恢复为 5。演练还发现取消会被迟到结果覆盖，索引连续四次超时后文档仍停在 `processing`。修复后，正文、摘要和后处理都会拒收已取消文档的迟到提交，最终超时写入失败记录，两个原场景均复验通过。

正式切换时先暂停旧 API 和 beat 投递，等 Celery 队列、unacked、active、reserved、scheduled 全部归零再停旧进程。新 API、业务 worker、维护 worker 和 scheduler 就绪，九个 Stream 的长度、pending、lag 均为零，维护任务实际执行。37 条历史失败任务和 1 份失败文档保留。

接管范围包括 API、导入、Agent 附件和定时维护。非 external 回归 1,468 项、治理检查 44 项通过，另做过真实附件并发与满并发停止恢复验证。切换现场检查了进程、队列和 HTTP，未新增正式业务文档或附件。旧 Celery 的 75／76／77 属于历史配置，排障时需重新读取 Taskiq 服务配置和队列状态。

延伸阅读　[DARPA Taskiq 并行接入实验](/episodic/2026/10/12/investigations/darpa/2026-10-12-taskiq-peer-integration.md) · [DARPA 开发机前后端联调环境](/semantic/entities/projects/darpa-dev-environment.md) · [DARPA 解析、失败恢复与收尾](/semantic/entities/projects/darpa/knowledge/parsing-and-recovery.md)

[《DARPA 后台任务与 Taskiq 切换》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/task-queue.md)
