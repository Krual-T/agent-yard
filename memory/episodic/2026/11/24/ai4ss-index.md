---
type: Incident Report
title: AI4SS 原文入库缺少检索投影的恢复记录
description: AI4SS 开发环境两份原文入库失败，原因是常规迁移后漏建独立检索表和 pg_trgm 扩展。补齐后沿用原解析版本重试，PDF 与 DOCX 的索引、导读和 Wiki 全部恢复。
tags:
- datgs
- ai4ss
- parsing
- paddleocr
- postgres
- incident
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/original-index-recovery-20261124.md
  title: AI4SS 原文入库缺少检索投影的恢复记录（重写前全文）
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/ingest-incident-before.json"
  title: "原文处理状态与独立检索表缺失的只读取证"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/ingest-index-provision.json"
  title: "同一开发库新增pg_trgm及执行既有检索投影脚本后的核验"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/ingest-incident-verified.json"
  title: "原版本恢复、索引块逐项匹配、Wiki发布及PDF实际检索结果"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/6fb249d2a32c563d107199c645ab6926897e2115"
  title: "部署指南明确独立检索投影初始化及原版本重试入口"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1127"
  title: "AI4SS 原文入库缺少检索投影的恢复记录 · develop PR1127"
---

# AI4SS 原文入库缺少检索投影的恢复记录

遇到原文入库失败，先看解析结果是否已经保存。这次 20 页 PDF 已由 `paddleocr_vl:darpa-2dee7cfd` 用约 32 秒解析出 49 块，DOCX 由 `anydoc:darpa-2dee7cfd` 解析出 30 块。两份文件都卡在索引写入，错误为 `knowledge.originals_index_not_provisioned`。

API 和 worker 连接的 `datgs_test.public` 已有 `vector`，缺少 `pg_trgm` 和检索表 `ai4ss_originals_index`。首次部署完成 Alembic 迁移后，漏跑了独立初始化脚本。我在同一数据库事务内创建扩展并执行 `scripts/provision_ai4ss_originals_index.sql`，确认表和三个索引就绪，再以空间所有者身份调用公开 `retry`。两份原文沿用原解析版本，知识构建从断点恢复。PDF 导读此前还因模型返回未知证据标识而校验失败，重试后也完成了，无需重跑 OCR。

验收时应按启用的证据块计数，父块不单独入索引。PDF 实际索引 43 块，DOCX 26 块，版本和块 ID 逐项匹配，向量均为 1024 维。限定该 PDF 检索“蓝藻分割”，返回 30 条当前版本命中。两份导读就绪，Wiki 均已发布。

我在 PR1127 的 `6fb249d2a` 补充了部署指南。部署时要在服务实际连接的库里检查 `to_regclass('ai4ss_originals_index')`、`public.vector`、`public.pg_trgm` 和嵌入模型配置。此次恢复沿用了原有业务代码。

[现场记录《原版本恢复、索引块逐项匹配、Wiki发布及PDF实际检索结果》](ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/ingest-incident-verified.json) · [现场记录《同一开发库新增pg_trgm及执行既有检索投影脚本后的核验》](ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/ingest-index-provision.json)

延伸阅读　[DARPA 解析流程迁入 DATGS 的技术设计](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md) · [DATGS 开发分支与交付约定](/semantic/entities/projects/datgs/development-workflow.md)

[《AI4SS 原文入库缺少检索投影的恢复记录》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/original-index-recovery-20261124.md)
