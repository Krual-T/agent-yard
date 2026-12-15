---
type: Research Record
title: prod ES 容量与 DARPA 配置切换核对
description: 开发机 DARPA 已从共享的 `algorag-22m` 切换到 `algorag-prod-6ys`，通过实际建索引和临时记录读写验证。切换时正式库与测试库均为空，新应用总配额尚未取得。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/11/investigations/darpa/2026-10-11-prod-es-capacity.md
  title: prod ES 容量与 DARPA 配置切换核对（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-11-prod-es-capacity.md"
  title: "prod ES 容量与 DARPA 配置切换核对 · original-research-record"
- resource: "https://help.aliyun.com/zh/es/user-guide/view-monitoring-center-of-search-enhanced-applications"
  title: "阿里云监控说明"
- resource: "https://help.aliyun.com/zh/es/user-guide/adjust-service-quota"
  title: "配额说明"
---

# prod ES 容量与 DARPA 配置切换核对

## 切换前的容量

22:41 从开发机查询 prod ES 时，77 个物理索引共 228 个分片，全部响应成功。主分片有 212,287 条活跃记录、14,123 条待合并删除记录，向量 `value_count` 为 224,869，包含尚未合并的删除项。向量均为 1024 维、`int8_hnsw`、`m=16`。

ES 估算主分片向量内存约 0.246 GB，含副本约 0.491 GB。磁盘存储分别约 5.79 GB 和 11.59 GB。当时索引均未触发只读保护，可见的 1 GB 或 2 GB 限制属于索引级配置。应用总配额和云端计费内存还没取得，旧应用的 3 GB 上限也无法直接套用。

## 切换和验证

少坤要求切换后，我确认知识库共用应用级 ES 配置，更新了开发机后端的连接设置和可信来源。Celery 没有执行中或预留任务，API 和 worker 重启后读取了新配置，新启动的导入 CLI 也会使用它。

22:59，通过应用实际连接在 ES 8.17.0 创建 `darpa_knowledge_chunks`，沿用 1024 维 cosine 向量、`int8_hnsw` 和 `m=16`，一个主分片、一个副本，健康状态为 green。写入并读回一条临时记录，删除后文档数回到零。原有 `algorag_*` 索引未改动。

四条知识库定义保留，正式库和测试库仍启用，两个历史库维持删除状态。此次没有生成模型向量或恢复整包解析，实际容量需求和全文检索质量还要等重建后验证。

延伸阅读　[DARPA 历史解析问题盘点](/episodic/2026/10/11/investigations/darpa/2026-10-11-parsing-issues-inventory.md)

[《prod ES 容量与 DARPA 配置切换核对》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/11/investigations/darpa/2026-10-11-prod-es-capacity.md)
