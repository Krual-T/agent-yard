---
type: Continuity Handoff
title: Agentic RAG 向量检索技术选型
description: 恢复高精度多知识库 Agentic RAG 检索选型、飞书调研文档与待做 PoC
tags: [continuity, rag, search]
status: draft
sources:
  - id: vector-search-research-doc
    resource: https://lawftech.feishu.cn/docx/RWrddfjtwoAj0MxrzqfcC8AQnfe
    author: assistant:jarvis
---

# Agentic RAG 向量检索技术选型

2026-09-23，汤少坤提出一个高精度 Agentic RAG 场景：用户不超过 100 人，查询并发小于 5，知识库约 1 万份文档、平均每份 40 页；每位用户可以创建多个知识库。这些是规划输入，不是已测得的系统指标。

已创建[飞书调研文档](https://lawftech.feishu.cn/docx/RWrddfjtwoAj0MxrzqfcC8AQnfe)，整理了候选方案、Elasticsearch index 与业务知识库的关系、共享索引的权限过滤、增长时的拆分条件、检索链路和 PoC。当前建议是先验证 Elasticsearch/OpenSearch 的 BM25 + 向量混合检索，以 Qdrant 和 pgvector 作对照；**尚未完成 PoC，也没有确定最终选型**。

先前讨论过的“500 index 限制”需要以实际部署产品和套餐核对。Elastic 官方文档目前区分每组织 500 个 Serverless project 与每 project 15,000 个 index；不能把前者当作 Elasticsearch 通用 index 上限。业务知识库不应默认对应物理 index，初始方案是共享 chunk index，以租户、知识库和 ACL 字段过滤。单 shard 的 10–50 GB 只是经验参考，不是达到阈值便拆桶的规则。

下一步是确认部署环境、真实配额、文档格式和权限模型；抽样计算解析后的 chunk 数、向量维度与索引容量；建立带证据位置的人工标注问题集，再对三组同构检索链路测证据召回、答案正确率、越权风险、延迟和总成本。数据与评测结果出来后才能裁决。
