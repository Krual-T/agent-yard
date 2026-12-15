---
type: Weekly Fact Record
title: 2026-W24 周事实记录（历史迁移）
description: 6 月 8 日至 12 日，少坤处理了 Langfuse 接近满盘和自动撰写下载失败，接入写作审验并明确正文交付规则。Deep Research 已提交 PR，引用校验方案选定，金色版运行中断和刷新后的显示异常也查出了不同原因。
tags:
- report
- weekly
- work
- legacy
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W24
  start: 2026-06-08
  end: 2026-06-13
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W24/本周事实记录.md
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W24/facts.md
  title: 2026-W24 周事实记录（历史迁移）（重写前全文）
---

# 2026-W24 周事实记录（历史迁移）

### 磁盘、下载与依赖

线上 Langfuse 根分区接近满盘，ClickHouse 日志膨胀，MinIO 长期积存 ingestion 原始事件。少坤调整 Docker 日志轮转、ClickHouse 日志 TTL 和 MinIO 生命周期，补了规则导入脚本。给 `opentelemetry_span_log` 配 TTL 一度导致 ClickHouse 无法启动，移除后各服务恢复正常，根分区约有 45G 可用。

陈泽报自动撰写下载失败，少坤查到标题加 `.docx` 共 268 个 UTF-8 字节，超过 Linux 单文件名 255 字节上限。先改数据库标题恢复下载，次日合并后端按字节截断的修复。前端限长 100 个字符仍可能超出字节预算。

SQLAlchemy 2.0.44 组合 PostgreSQL JSONB 嵌套取值与 `CAST(... AS JSONB)` 时会生成无法解析的 SQL。2.0.46 已修复，线上 2.0.48 未复现，少坤把最低版本提到 2.0.48。`academic-figure` 也已删除 R 工作流、入口和模板，统一用 Python。

### 审验与调研

陈泽建议由主助手概括审验结论，再问用户是否继续修改。少坤接入 `common/reviewer`，测试后为它开放 write/edit，要求正文和审验报告落盘，子任务只回摘要与路径。周五合并的 Default 规则把最终交付分开了，写作和修改优先交成稿，明确要求审验时优先交问题与评价。

少坤发现并发和去重可能让搜索返回的引用索引与 `_citations_store` 错位，暂让主、子智能体停用 save/submit。Deep Research PR 放开并发上限，运行结束清理引用内存状态。6 月 12 日与陈泽选定直接校验完整 citation，工具实现与并发展示适配尚未完成。

### 金色版测试与 Dify 迁移

6 月 11 日晚，潘孝权查到 21:35 的运行正常完成，21:42 左右 3 次 `deep_agent` 失败涉及上游流中断或子任务摘要失败。刷新还会因未启用重连而显示异常。次日部分前后端改动合并后，少坤仍看到同一链接下智能体似乎不一致。

揭熔阳完成知识库、量化库描述打标测试，提交以后端原生逻辑替代 Dify 的 PR。他提出 6 月 11 至 15 日梳理撰写逻辑，16 至 19 日迁短篇，22 至 30 日迁长篇。陈泽建议先用短篇试新设计。两类库的权限分配、创建人和创建时间展示仍在讨论。

[《2026-W24 周事实记录（历史迁移）》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W24/facts.md)
