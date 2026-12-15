---
type: Research Record
title: algorag-22m 知识库文档数与向量内存排名
description: 2026 年 10 月 14 日，algorag-22m 全应用有 17,638 份未删除登记文档，ES 中可查询的 2,683,228 条向量估算需要 2.932 GB 主分片内存。文档数与内存排名差异很大，评估容量时要看各库实际留存的向量数、维度和图谱占比。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/2026-10-14-rag-kb-memory-ranking.md
  title: algorag-22m 知识库文档数与向量内存排名（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-14-rag-kb-memory-ranking.md"
  title: "algorag-22m 知识库文档数与向量内存排名 · original-research-record"
---

# algorag-22m 知识库文档数与向量内存排名

接着 DATGS 对账，我在 2026 年 10 月 14 日 15:17:40（北京时间）只读查询了 algorag-22m 全应用的 RAG 元数据和 Elasticsearch（ES），分别按文档数和向量内存给知识库排名。

## 文档最多的库，内存排第 15

“日本大科学装置”有 438 份登记文档，数量第一，37,126 条向量估算占用 40.542 MB。“欧洲大科学资料”有 399 份文档，向量却有 144,607 条，以 157.911 MB 排内存第一。第二名“中美AI合作论文数据库”只登记了 1 份未删除文档，库里仍有 127,920 条向量，合计 139.689 MB。第三名“田野调查”有 391 份文档，占 121.552 MB。

两份排名统计的对象不同。RAG 中 `status=1` 的文档都计入登记数，包括尚未生成向量的文档。向量则逐库统计 ES 当时能查到的记录，包含业务软删除后仍留存的向量，未采用数据库累计的 `chunk_num`。图谱向量已计入总数，例如“欧盟的历史与未来”的 65,827 条向量中有 32,798 条来自图谱。整库内存除以未删除文档数得到的是摊销值，无法由此确定某一篇文档实际占用多少内存。

## 两种内存估算相差 120.73 MB

882 个未删除知识库共登记 17,638 份文档，其中 113 个库没有向量。另有一个已删除的“hy-非洲土地冲突”库仍留有 1,297 条向量，按 ID 与同名在用库分开统计。全部 770 个有向量的库都能在数据库中找到，逐库汇总与 ES 总数一致，2,683,228 条中有 181,138 条图谱向量。

所有索引均为 `int8_hnsw`、`m=16`。1024 维的 2,680,122 条每条按 1,092 B，1536 维的 3,106 条每条按 1,604 B，合计 2.931675 GB。这里按十进制估算主分片向量及 HNSW 图所需内存，不含副本。未删除库平均每份登记文档摊销约 166.1 KB。

ES `_stats` 的 452 个分片全部查询成功，估算为 3.052407 GB。它还计入 Lucene 已删除、等待段合并的记录，多出的 120,731,520 B 恰好相当于 110,560 条 1024 维旧向量。这部分当时尚未定位到具体知识库，未摊入排名。

延伸阅读　[DATGS 与 algorag-22m 文档、分段对账](/episodic/2026/10/14/investigations/darpa/2026-10-14-datgs-rag-count-reconciliation.md)

[《algorag-22m 知识库文档数与向量内存排名》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/2026-10-14-rag-kb-memory-ranking.md)
