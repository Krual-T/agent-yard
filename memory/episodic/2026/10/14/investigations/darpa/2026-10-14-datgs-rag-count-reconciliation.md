---
type: Research Record
title: DATGS 与 algorag-22m 文档、分段对账
description: algorag-22m 的 2,683,228 条有效向量中，2,478,582 条来自未删除文档及知识库，181,138 条来自图谱，删除残留占约 0.88%。大文件、图谱和过碎分段共同推高容量，单清残留能释放的空间有限。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/2026-10-14-datgs-rag-count-reconciliation.md
  title: DATGS 与 algorag-22m 文档、分段对账（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-14-datgs-rag-count-reconciliation.md"
  title: "DATGS 与 algorag-22m 文档、分段对账 · original-research-record"
---

# DATGS 与 algorag-22m 文档、分段对账

少坤想弄清 DATGS 关联的 RAG 为什么占了这么多向量额度。我只读核对生产和测试账户映射、`fayurag-dev` 的 PostgreSQL 元数据，以及 `algorag-22m` 全部 152 个 ES 索引。两套 DATGS 的根配置指向同一 RAG 服务，文档和知识库列表都从该服务读取。这次没有重新核验进程内配置。

### 向量归属与容量口径

生产有效映射对应 346 个 RAG 用户，测试为 14 个。生产用户创建或拥有有效成员关系的知识库关联 2,599,535 条向量，占 96.88%。这是跨用户的关系覆盖率，单个用户实际可见范围还受权限及删除状态影响。

ES 共 2,684,021 条有效主记录，其中 2,683,228 条带向量。按 `kb_id`、`doc_id` 归组，未删除知识库及文档贡献 2,478,582 条非图谱向量，图谱贡献 181,138 条，已删除对象残留 23,508 条。图谱记录可能关联多份文档，单独计数可避免重复累加。删除残留约占 0.88%，其中 18,000 条来自《出口管制物项知识库.xlsx》。

### 页面分段数为何对不上

剔除父知识库已删除的登记后，共 17,638 份未删除文档，登记大小约 43.372 GB，未按文件内容去重。有非图谱 ES 记录的 16,759 份有效文档中，14,691 份计数一致，2,068 份有差异。数据库 `chunk_num` 合计比 ES 多 165,778，历史更新和重解析过程尚未逐份还原。修正汇总数字本身不会释放向量内存。

### 大文件与短分段要分开看

按 `_doc` 顺序各取前 200 条，`selected_venues_all_years.csv` 的分段长度中位数为 1,688.5 字符，单文件确有 127,920 条向量。《资本论（全三卷）》中位数仅 27 字符，189 条不足 100 字符。《现代世界体系（全四卷）》中位数为 115 字符，86 条不足 100 字符。短段也要占用完整维度的向量。这批样本适合用来比较重建前后的检索效果和容量收益，全库节省比例仍需实测。此次没有重建、清理或修改配额。

延伸阅读　[RAG 共享 ES 向量容量排查](/episodic/2026/10/11/investigations/darpa/2026-10-11-rag-es-capacity-audit.md)

[《DATGS 与 algorag-22m 文档、分段对账》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/2026-10-14-datgs-rag-count-reconciliation.md)
