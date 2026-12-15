---
type: Research Report
title: PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍
description: DARPA 已投入阿里云托管 Elasticsearch 的实现，我建议先沿用并实测。已有 PostgreSQL、并发较低且权限变化频繁的新项目，值得优先验证同库混合检索。
tags:
- rag
- pgvector
- elasticsearch
- darpa
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/retrieval/pgvector-elasticsearch.md
  title: PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍（重写前全文）
- resource: "https://github.com/pgvector/pgvector"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://www.paradedb.com/blog/hybrid-search-in-postgresql-the-missing-manual"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://www.postgresql.org/docs/current/ddl-rowsecurity.html"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://www.postgresql.org/docs/current/textsearch-controls.html"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://www.postgresql.org/docs/current/textsearch-indexes.html"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://www.postgresql.org/docs/current/textsearch-dictionaries.html"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://www.elastic.co/blog/faster-retrieval-of-top-hits-in-elasticsearch-with-block-max-wand"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-knn-query"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-indices-refresh"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://help.aliyun.com/zh/es/user-guide/selection-guidance"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://help.aliyun.com/zh/es/user-guide/retrieve-enhanced-supported-parameter-configurations"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://help.aliyun.com/zh/es/user-guide/vector-optimization-and-thesaurus-management"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://help.aliyun.com/zh/es/use-cases/alibaba-cloud-es-ai-scene-semantic-search-ai-search-open-platform"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://help.aliyun.com/zh/polardb/use-pg-search-for-full-text-search/"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://help.aliyun.com/zh/rds/apsaradb-rds-for-postgresql/pgvector-use-guide"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://langfuse.com/academy/datasets"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍"
- resource: "https://github.com/pgvector/pgvector#filtering"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍 · pgvector Filtering"
- resource: "https://github.com/pgvector/pgvector#iterative-index-scans"
  title: "pgvector 官方说明"
- resource: "https://github.com/pgvector/pgvector#hybrid-search"
  title: "PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍 · pgvector Hybrid Search"
- resource: "https://www.postgresql.org/docs/current/textsearch-controls.html#TEXTSEARCH-RANKING"
  title: "PostgreSQL 排名函数"
---

# PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍

## 检索后端的选择

少坤补充了 DARPA 使用阿里云托管 ES 这一条件。托管减轻了节点维护负担，搜索资源可以独立扩容，分词、同义词、字段权重和混合查询也较集中。应用仍要处理业务库到 ES 的同步、重试、权限变更、删除和索引重建，写入后的搜索可见性还受 refresh 影响。

PostgreSQL 的优势来自业务、权限和检索数据同库。SQL 关联或行级安全策略（RLS）可以直接利用动态权限，已生成的文本、向量和元数据可以在同一事务更新。解析和重新生成向量仍需异步处理，检索也会与业务查询争用资源。

## 召回最容易出问题的地方

共享 HNSW 或 IVFFlat 索引可能先找到近邻，再检查 `WHERE` 条件。例如要取 20 个片段，一轮扫描后可能只有 3 个符合知识库和权限要求。pgvector 0.8.0 起可启用迭代扫描，代价是额外耗时。筛选后集合很小时可直接精确计算距离，稳定的过滤条件可用部分索引或分区。ES 的 `knn.filter` 能在检索中筛选，外层后过滤也可能使候选不足。

混合检索可让关键词与向量各取前 100 条，统一权限范围，按分块 ID 去重，用 RRF 融合名次，再交给模型重排。模型无法补回未召回的证据。低并发场景可先试 `tsvector + GIN + tsquery`。内置 `ts_rank`、`ts_rank_cd` 不使用全语料词项分布，大量命中时排名开销也可能较高。若稀有术语漏召回或前 K 条排序过慢，再比较 `pg_search` 的 BM25 与 ES。

## 迁移条件

那次研究没有对 DARPA 两套后端做实测。应固定解析、分块、Embedding、重排和生成配置，用同一问题集覆盖专名、语义改写、跨文档、小范围过滤、权限变化、删除和无答案问题。分别看候选数、证据 Recall@K、越权结果、答案与引用、P95 延迟、更新可见时间、重建耗时和总成本。质量、权限和延迟达标，且同步维护或资源成本有实质改善，才值得迁移。

延伸阅读　[DARPA Agentic RAG 向量检索技术选型](/semantic/entities/projects/darpa/retrieval/vector-search-selection.md)

[《PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/retrieval/pgvector-elasticsearch.md)
