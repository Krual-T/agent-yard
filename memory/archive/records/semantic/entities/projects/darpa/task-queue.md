---
type: Note
title: "DARPA 后台任务与 Taskiq 切换"
description: "正式队列已切换、恢复语义和历史故障验证"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:10:03+08:00"
sources:
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
  - id: taskiq-peer-integration
    resource: /episodic/2026/10/12/investigations/darpa/2026-10-12-taskiq-peer-integration.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA 后台任务与 Taskiq 切换

## 最后确认状态

2026-10-15 13:39 随上下文容量功能部署，Taskiq 已完成正式切换：先暂停旧 API 和 beat 投递，确认 Celery 队列、unacked、active、reserved、scheduled 均为零，再停止旧进程。新 API、业务 worker、维护 worker 和 scheduler 就绪，九个 Stream 的长度、pending、lag 为零，维护任务已实际执行。37 条历史失败任务和 1 份失败文档保留。此前“代码已合入但尚未切换”是当日更早阶段，已由本次部署替代。后续异步 Agent 部署沿用 Taskiq。

部署日志在开发机 `service/.run/context-usage-*-20261015.*`；[开发环境入口](/semantic/entities/projects/darpa-dev-environment.md)记录后续服务版本。此处保存当时结果，不能替代实时队列检查。

## 任务与恢复语义

DARPA 整包 CLI 登记文档任务后退出；任务复用 `task_pending_ops`、文档 metadata 与阶段／失败记录，`document_queue` 保存并发及暂停原因。任务覆盖启用的后处理，普通库 Wiki 两阶段完成后再结束。文档任务结束时，系统发起下一次唤醒，维护任务恢复中断或未投递任务。

最后记录的正式全局上限为 5，十并发仅为隔离验证，实验后已恢复。后台任务页面支持状态／名称／批次筛选、分页、定时刷新、错误详情、失败重提和恢复队列。API、导入、Agent 附件与定时维护已纳入全面接管范围。

2026-10-14 的真实故障验证确认十并发领取、worker 终止后恢复、ES 禁写暂停和解除后恢复；同时发现运行取消被结果覆盖、四次索引超时后仍 processing 两个缺口，随后修复并用原复现验证。正文、摘要和后处理拒绝取消文档的迟到提交，超时最终写失败记录；不能继续把这两项当作尚未修复。

全面接管的完整非 external 回归 1,468 项及治理 44 项通过，另有真实附件并发、满并发停止清理与恢复验证；正式切换检查覆盖进程、队列与 HTTP，没有新增正式业务文档和附件验收。全部阶段与剩余边界见[Taskiq 实施记录](/episodic/2026/10/12/investigations/darpa/2026-10-12-taskiq-peer-integration.md)。

## 早期 Celery 问题的去向

10 月 12 日完成单文档独立执行、空槽补位、超时和 ES bulk 恢复；10 月 13 日完成模型名额有限重试和已入库结果复用；10 月 14 日修复转换进程取消收尾。结果与例外见[解析恢复](/semantic/entities/projects/darpa/knowledge/parsing-and-recovery.md)。旧 Celery broker／result／cache 的 75／76／77 属于历史配置，当前 Taskiq 参数以开发机服务配置为准。
