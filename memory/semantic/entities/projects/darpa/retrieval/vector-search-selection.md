---
type: Note
title: DARPA Agentic RAG 向量检索技术选型
description: DARPA 沿用 Elasticsearch 的直接原因是确认多个知识库可以共享物理索引，化解了当时对托管索引额度的顾虑。PostgreSQL 加 pgvector 仍是简化系统的候选，两条路线在 DARPA 上的检索质量和成本尚缺同条件实测。
tags:
- darpa
- rag
- search
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/retrieval/vector-search-selection.md
  title: DARPA Agentic RAG 向量检索技术选型（重写前全文）
- resource: "https://lawftech.feishu.cn/docx/RWrddfjtwoAj0MxrzqfcC8AQnfe"
  title: "DARPA Agentic RAG 向量检索技术选型 · vector-search-research-doc"
- resource: "s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/raw/raw_doc_contents.json"
  title: "DARPA Agentic RAG 向量检索技术选型 · research-doc-snapshot"
- resource: "s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md"
  title: "DARPA Agentic RAG 向量检索技术选型 · decision-chenze"
- resource: "s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md"
  title: "DARPA Agentic RAG 向量检索技术选型 · index-organization-jierongyang"
- resource: "s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md"
  title: "DARPA Agentic RAG 向量检索技术选型 · pg-candidate-liuyang"
---

# DARPA Agentic RAG 向量检索技术选型

少坤和刘洋讨论过腾讯方案里的 PostgreSQL、pgvector 与 BM25，也提到过“pg+parade”。后来他担心阿里云 Elasticsearch Serverless 当时讨论的“500 index”额度会限制知识库数量。揭熔阳提醒团队此前已处理过索引组织问题，少坤确认自己看的代码没有更新，核对后向陈泽决定继续用 ES。

关键在于把业务知识库和物理索引分开。旧方式每建一个库就新建一个 index，多个库也可以落在有限几个索引桶里，通过 `kb_id` 区分，并兼容历史组织。共享后必须在召回阶段强制过滤租户、知识库、文档状态和 ACL。实际额度取决于托管产品和套餐。

当时的设计输入是用户少于 100 人、查询并发低于 5、约 1 万份文档、每份平均 40 页，每人可建多个库。专名、编号、公式和精确数值适合 BM25，同义表述和跨文档概念需要向量补召回。低并发给扩大候选集和重排留出了空间。ES 或 OpenSearch 能在同一搜索系统里组织这些步骤。

PG 配合 pgvector 和 BM25 扩展也能做混合排序与权限过滤，还能在同一事务维护业务数据、权限和向量。需要实测过滤后 ANN 候选是否充足、大索引与 OLTP 是否争用资源。若已有 PG，且 pgvector 加全文检索达到质量要求，组件更少的方案值得采用。原调研提出的三组同构 PoC 尚未完成，需用同一人工标注集比较证据召回、答案正确率、引用准确率、权限过滤、延迟和总成本。

延伸阅读　[PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍](/semantic/concepts/retrieval/pgvector-elasticsearch.md) · [DARPA Elasticsearch 容量与迁移](/semantic/entities/projects/darpa/knowledge/storage-capacity.md)

[《DARPA Agentic RAG 向量检索技术选型》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/retrieval/vector-search-selection.md)
