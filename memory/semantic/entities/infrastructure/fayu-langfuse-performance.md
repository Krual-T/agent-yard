---
type: Note
title: Langfuse 部署、DARPA 轨迹观察与数据保留
description: 少坤将 Langfuse 统一到新实例，DARPA 测试后端已切换，历史评测仍留在开发机。生产磁盘压力主要来自重复采集的完整状态和未物理释放的事件，开发机则需要长期保护评测轨迹及其共享原件。
tags:
- infrastructure
- fayu
- datgs
- langfuse
- performance
- retention
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/fayu-langfuse-performance.md
  title: Langfuse 部署、DARPA 轨迹观察与数据保留（重写前全文）
- resource: "/semantic/entities/infrastructure/devices-and-access.md"
  title: "设备与访问"
- resource: "conversation://codex/01a15a1a-f1a2-77b0-9cad-63069ed238b3"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留 · fayu-identity-request-20261021"
- resource: "conversation://codex/01a1582a-83dc-7783-bc07-fa26a73bc02a"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留 · evaluation-migration-20261020"
- resource: "conversation://codex/01a144fd-b1fa-70b3-aae3-a4dfa22b11b3"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留 · reasoning-display-authorization"
- resource: "conversation://lifekernel/2026-10-14-langfuse-performance"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留 · owner-report"
- resource: "conversation://lifekernel/2026-10-14-langfuse-upgrade-and-darpa-skill"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留 · upgrade-request"
- resource: "conversation://lifekernel/2026-10-15-langfuse-storage-control"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留 · storage-control-purpose"
- resource: "conversation://lifekernel/2026-10-15-langfuse-seven-day-retention"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留 · retention-authorization"
- resource: "https://clickhouse.com/docs/reference/statements/alter/apply-deleted-mask"
  title: "APPLY DELETED MASK官方说明"
- resource: "https://langfuse.com/docs/administration/data-retention"
  title: "官方项目保留说明"
- resource: "https://langfuse.com/docs/observability/features/sampling"
  title: "官方采样说明"
- resource: "https://clickhouse.com/blog/handling-updates-and-deletes-in-clickhouse"
  title: "ClickHouse 官方说明"
- resource: "https://clickhouse.com/docs/reference/statements/delete"
  title: "ClickHouse轻量删除说明"
- resource: "https://langfuse.com/self-hosting/upgrade/upgrade-guides/upgrade-v3-to-v4"
  title: "官方 v4 数据模型变化"
- resource: "https://langfuse.com/docs/administration/data-deletion"
  title: "批量轨迹删除接口"
- resource: "https://langfuse.com/self-hosting/deployment/infrastructure/blobstorage#bucket-lifecycle-policies"
  title: "原始事件生命周期与文件索引 TTL"
- resource: "https://clickhouse.com/docs/concepts/features/operations/delete/ttl"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留 · ClickHouse TTL"
- resource: "https://docs.docker.com/engine/logging/drivers/json-file/"
  title: "Docker 日志轮转"
---

# Langfuse 部署、DARPA 轨迹观察与数据保留

## 找到正确的实例和轨迹

少坤确认的统一入口为 `59.110.116.189:2649`，迁移验收时运行 Langfuse 4.59.0，内网为 `172.26.232.149:2649`，Compose 在 `/root/langfuse/compose.yaml`。旧生产入口 `172.26.232.148:2649` 转发到新机。DATGS 与箴研生产共用项目，测试部署当时仍走旧入口。抽查的最新 100 条根观测全属 `default`，DATGS 后来分别写入 `test`、`prod`，尚未重启，箴研未改。

`darpa-test` 已在新机 `darpa` 项目写入并读回 `test` 轨迹。开发机 `DARPA` 项目的旧记录和独立评测配置未迁移。查应用时，用 `observe-darpa-agents` 按根节点的 `assistant:benchmarking/default` 等标签和 Thread 对应的 `sessionId` 找轨迹，再按 `traceId` 查子步骤。子步骤可能没有应用标签。开发机定制 Web 能从 `additional_kwargs.reasoning_content` 展示历史 Thinking。

## 磁盘告警要分开查采集量和回收量

南网培训排查中，群里的“箴研”对应 `datgs-backend-prod`。旧生产机一度有 200.3 GiB MinIO 原件和 62.5 GiB ClickHouse 数据，合占根盘已用空间约 62%。即使采样率为 0.5，中间件仍反复导出完整 Agent 状态。后一次排查时现场保留期已缩至两天。采集去重、摘要预算和归档失败降级已合入 `develop`、`nanwang/develop`，当时尚未部署，实际降幅要分别测新增对象、压缩数据和整盘增速。

v4 的 `events_core/events_full` 不受旧表 TTL 管理。轻量删除先隐藏行，后台合并可能长期不发生。旧生产按分区执行 `APPLY DELETED MASK` 后，ClickHouse 卷净减约 28 GiB，MinIO 同期变化另计。

开发机每天北京时间 03:20 只清理全部步骤和关联评分均属 `development/test`、且全部活动早于七天前的完整轨迹。`eval` 长期保留，混合环境和近期活动保护整条轨迹。共享原件须跨项目核对活引用，先删合格原件，再调用 4.59.0 Worker 的 `traceDeletionProcessor`。成功后共用锁串行应用删除掩码。实测事件文件减少 732.73 MiB，两表各 4,374 条可见记录及其中 2,063 条 `eval` 均保留。新机的清理配置仍需单独核实。

延伸阅读　[当日采集去重、摘要预算和归档失败降级的交付记录](/episodic/2026/11/12/experiments/langfuse-storage/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [DARPA Agent 评测与 Langfuse 平台](/semantic/entities/projects/darpa/agent/evaluation.md) · [DARPA 10月测试机发布历史](/semantic/entities/projects/darpa/deployment/release-history-2026-10.md) · [DARPA 异步子智能体与消息投递](/semantic/entities/projects/darpa/agent/async-messaging.md)

[《Langfuse 部署、DARPA 轨迹观察与数据保留》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/fayu-langfuse-performance.md)
