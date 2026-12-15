---
type: Note
title: DARPA Agentic RAG 向量检索技术选型
description: DARPA 9月23日沿用 ES 的决定、混合检索理由、pgvector 采用条件与待做对照评测
tags: [darpa, rag, search]
status: stable
sources:
  - id: vector-search-research-doc
    resource: https://lawftech.feishu.cn/docx/RWrddfjtwoAj0MxrzqfcC8AQnfe
    author: assistant:jarvis
  - id: research-doc-snapshot
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/raw/raw_doc_contents.json
  - id: decision-chenze
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md
  - id: index-organization-jierongyang
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md
  - id: pg-candidate-liuyang
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md
---

# DARPA Agentic RAG 向量检索技术选型

## 当时的决定与经过

2026-09-20，与刘洋讨论时，汤少坤仍在考虑腾讯方案中的 PostgreSQL + pgvector + BM25，并提到“pg+parade”，当时尚未确定方案。[^pg-candidate-liuyang]

9 月 23 日，汤少坤因阿里云 Elasticsearch Serverless 的历史“500 index”额度问题，重新检查知识库与物理索引的关系。揭熔阳提醒团队已在 7 月处理过相关问题；汤少坤随后确认自己此前未更新代码，并在与陈泽的私聊中于 **13:32** 明确说“哪就用es吧。没问题了”。13:34—13:35，他解释：旧方式为每个知识库新建一个 index，可以改为共享 index，通过 `kb_id` 过滤。15:02，他向揭熔阳总结现有索引仍兼容历史组织，“理论上只要有限的几个桶就行”。这是当次沿用 ES 的明确决定。[^decision-chenze][^index-organization-jierongyang]

## 技术取舍

当天的[调研文档](https://lawftech.feishu.cn/docx/RWrddfjtwoAj0MxrzqfcC8AQnfe)以高精度 Agentic RAG 为目标，规划用户少于 100 人、查询并发小于 5，约 1 万份文档、平均每份 40 页，每位用户可建多个知识库。这些数字属于需求输入。

调研将 Elasticsearch/OpenSearch 列为主候选：BM25、向量检索、结构化预过滤和混合排序可以在同一搜索系统中组织；专有名词、编号、公式、精确数值需要词法检索，同义表达和跨文档概念需要语义检索补充。低并发允许增加候选召回量和重排计算，重点是证据质量。[^research-doc-snapshot]

PostgreSQL + pgvector 被保留为低复杂度基线，优势是业务数据、权限字段与向量可以在同一事务维护、组件少；当时列出的工程代价是：过滤后的近似向量检索（ANN）需要调优，确保能召回足够候选；大索引可能与业务事务处理（OLTP）争用资源；混合检索需要自行组织。此前提到的 PG + BM25 路线也在讨论范围内。上述内容是当时的方案分析。[^research-doc-snapshot][^pg-candidate-liuyang]

## 2026-11-19 技术澄清

PostgreSQL + pgvector + BM25 扩展可以在同一数据库中组织关键词、向量、知识库与权限过滤、混合排序。原调研列出的混合检索需求同样适用于 PG 路线。后续技术解释、托管产品支持范围与完整 RAG 工程比较统一保存在[PG 与阿里云托管 ES 比较](/semantic/concepts/retrieval/pgvector-elasticsearch.md)。

## 评测状态与适用范围

调研结论保留了“若已有 PostgreSQL 且 pgvector+FTS 达标，就采用更简单的方案”的条件。原记录中的三组同构 PoC 仍待开展，需用同一人工标注集比较证据召回、答案正确率、引用准确率、权限过滤、延迟和总成本。历史聊天中直接可追溯的决定，是核对现有 ES 索引组织后继续沿用已有方案。原调研中的 PG 工程关注点仍需结合数据和查询计划评测，两条路线在 DARPA 上的实测差异待补充。[^research-doc-snapshot][^decision-chenze]

“500 index”是当时针对阿里云托管环境的讨论，具体额度随实际产品和套餐核对。业务知识库与物理 index 无需一一对应；共享索引仍须在召回阶段强制实施租户、知识库、文档状态和 ACL 过滤。后来的容量故障与独立应用迁移见[ES 容量与迁移](/semantic/entities/projects/darpa/knowledge/storage-capacity.md)。

2026-11-19 回忆选型经过时，按归档聊天和调研正文补全上述决定，修正本页此前只保留调研阶段“尚未确定最终选型”的状态。

[^pg-candidate-liuyang]: [2026-09-20 与刘洋私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)。
[^decision-chenze]: [2026-09-23 与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)。
[^index-organization-jierongyang]: [2026-09-23 与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)。
[^research-doc-snapshot]: [2026-09-23 调研正文归档](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/raw/raw_doc_contents.json)，定位文档 `RWrddfjtwoAj0MxrzqfcC8AQnfe`，revision 21。
