---
type: Research Report
title: PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍
description: 比较完整 RAG 中的检索、权限、一致性、运维与成本，解释 pgvector 过滤候选及混合排名的实际约束
tags: [rag, pgvector, elasticsearch, darpa]
status: stable
sources:
  - resource: https://github.com/pgvector/pgvector
  - resource: https://www.paradedb.com/blog/hybrid-search-in-postgresql-the-missing-manual
  - resource: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
  - resource: https://www.postgresql.org/docs/current/textsearch-controls.html
  - resource: https://www.postgresql.org/docs/current/textsearch-indexes.html
  - resource: https://www.postgresql.org/docs/current/textsearch-dictionaries.html
  - resource: https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity
  - resource: https://www.elastic.co/blog/faster-retrieval-of-top-hits-in-elasticsearch-with-block-max-wand
  - resource: https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-knn-query
  - resource: https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-indices-refresh
  - resource: https://help.aliyun.com/zh/es/user-guide/selection-guidance
  - resource: https://help.aliyun.com/zh/es/user-guide/retrieve-enhanced-supported-parameter-configurations
  - resource: https://help.aliyun.com/zh/es/user-guide/vector-optimization-and-thesaurus-management
  - resource: https://help.aliyun.com/zh/es/use-cases/alibaba-cloud-es-ai-scene-semantic-search-ai-search-open-platform
  - resource: https://help.aliyun.com/zh/polardb/use-pg-search-for-full-text-search/
  - resource: https://help.aliyun.com/zh/rds/apsaradb-rds-for-postgresql/pgvector-use-guide
  - resource: https://langfuse.com/academy/datasets
  - resource: /semantic/entities/projects/darpa/retrieval/vector-search-selection.md
---

# PostgreSQL 与阿里云托管 Elasticsearch 的 RAG 工程取舍

2026-11-19，围绕 DARPA 的历史选型和汤少坤补充的“ES 使用阿里云托管服务”进行资料比较。PG 路线指 PostgreSQL + pgvector + BM25 扩展；同库优势以业务、权限和检索数据位于同一数据库为前提。ES 路线以业务数据库配合独立的阿里云托管 ES 为比较对象。下文工程建议基于这些机制；DARPA 历史决定见[选型经过](/semantic/entities/projects/darpa/retrieval/vector-search-selection.md)。

## 判断

两条路线都可以组织成熟 RAG。PG 同库路线更容易维护业务数据、动态权限和检索数据的一致性，减少跨系统同步；阿里云托管 ES 更适合将搜索独立运行，使用集成的搜索调优能力，并独立分配搜索资源。托管服务降低节点维护负担，应用仍需设计索引、数据处理、权限过滤及更新删除流程。

对已经投入 ES 实现的 DARPA，本次建议是继续沿用现有托管 ES，并衡量质量与实际成本。新建低并发、动态业务权限复杂且已有 PostgreSQL 的项目，可以优先验证可托管的 PG + pgvector + BM25 路线。具体转向条件是：在同一数据和问题集上达到所需证据召回、权限正确性与延迟，并在同步维护或资源成本上取得有实际价值的改善。这是当前工程建议，与 9 月的历史决定分别记录。

## 在完整 RAG 中比较什么

文件解析、OCR、表格恢复、分块、Embedding、索引、召回、模型重排、上下文扩展、回答生成与引用校验，需要组成同一条可追踪链路。两种存储方案主要直接影响索引、召回、元数据和生命周期管理；其余环节可以复用同样的处理代码和模型。

阿里云 ES 的部分版本还提供切片、稠密/稀疏向量化和 RRF 的集成流程。官方语义搜索示例要求 ES 8.13 及以上，并配置相应模型服务。是否采用这些能力，是另一项实现选择；既有外部解析和 Embedding 流程也可继续写入 ES。[阿里云语义搜索流程](https://help.aliyun.com/zh/es/use-cases/alibaba-cloud-es-ai-scene-semantic-search-ai-search-open-platform)

| 比较点 | PostgreSQL + pgvector + BM25 扩展 | 阿里云托管 ES + 业务数据库 |
| --- | --- | --- |
| 关键词和混合检索 | `pg_search` 提供 BM25，pgvector 提供向量检索；SQL 可组合、去重和融合两路结果 | 受支持版本中可通过查询 API 组合关键词、向量与 RRF，搜索配置较集中 |
| 业务权限 | 可用 SQL 关联用户、团队、项目、文档权限，或配置 RLS；同库方便随业务关系变化 | 通常将可检索范围表示为索引字段，或由业务服务构造过滤条件；需处理权限来源与搜索数据的同步 |
| 更新、删除与一致性 | 已生成的文本、向量、元数据可在同一事务更新；外部解析及重新生成向量仍是异步工作 | 需处理业务库到 ES 的写入、重试、删除传播、版本和重建；搜索可见性还受 refresh 影响 |
| 带过滤的向量召回 | 共享 ANN 索引需要关注过滤后候选数量、召回率和扫描耗时；已有迭代扫描、精确计算、部分索引和分区等做法 | `knn.filter` 可在近似检索中实施过滤；放在查询外层的后过滤仍可能减少最终候选数量 |
| 搜索调优 | 依赖选用的全文扩展、分词器、SQL 查询与执行计划；支持范围随托管版本核实 | BM25、分词、同义词、字段权重、查询及索引工具在搜索体系中组织；阿里云提供词库管理 |
| 资源和增长 | 同实例时与业务查询共享资源；可扩容、分区或拆分检索实例，拆库后需重新设计同步和事务边界 | 搜索计算和存储可独立于业务数据库调整；具体云产品仍有规格、配额和 API 范围限制 |
| 运维 | 可选自建或托管；托管数据库需确认实际扩展及版本支持 | 云服务承担较多底层运维；Serverless 自动弹性程度高于标准实例 |
| 总成本 | 增量成本包含向量/全文索引、内存、IO、备份及调优；已有余量时可能较低 | 增量成本包含独立 ES 资源、索引存储、同步和重建；Serverless 按 CU 消耗及存储计费 |

表中属于机制分析与工程判断，性能及成本需代入实际工作负载。混合检索实现参考 [ParadeDB 官方示例](https://www.paradedb.com/blog/hybrid-search-in-postgresql-the-missing-manual)；权限机制参考 [PostgreSQL RLS](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)；搜索可见性参考 [Elasticsearch refresh](https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-indices-refresh)；过滤差异参考 [pgvector Filtering](https://github.com/pgvector/pgvector#filtering) 与 [ES kNN 预过滤/后过滤](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-knn-query)。

## “过滤后候选不足”的具体含义

候选是先召回、再交给后续重排或模型阅读的文本片段。假设需要从指定知识库返回 20 个片段，使用覆盖多个知识库的共享近似索引。这轮索引扫描找到的一批近邻中，可能只有 3 条通过知识库及权限条件，因此最终结果少于期望数量。这个例子只说明执行过程，数字是示意。

这与 SQL 中写了 `WHERE` 并不矛盾：过滤条件约束结果；实际执行计划可能使用 HNSW/IVFFlat 产生近邻候选，再检查条件。符合条件的数据在全库中的占比越小，通常越需要关注额外扫描成本。pgvector 官方列出的做法包括：

- **继续扫描。** 0.8.0 起可启用迭代索引扫描，继续搜索直到结果足够或达到扫描上限；扩大搜索范围通常增加耗时。
- **先筛选再精确计算。** 为知识库等过滤字段建索引，在筛选后集合较小时直接计算全部距离，得到精确最近邻。
- **让索引范围更接近搜索范围。** 依据稳定过滤条件选择部分索引或分区，减少共享索引中的无关候选；动态 ACL 仍需检查。

启用迭代扫描后，候选数量与近似检索的证据召回率仍需分别测量。ES 也需要把条件放在合适位置；`knn.filter` 将过滤纳入检索，外层后过滤同样可能导致结果不足。[pgvector 官方说明](https://github.com/pgvector/pgvector#iterative-index-scans)、[ES 官方说明](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-knn-query)

## “混合检索自行组织”的具体含义

例如 BM25 取前 100 条，向量检索也取前 100 条。需要统一两路的知识库及权限范围，按分块 ID 合并去重，再决定最终顺序。BM25 分数和向量相似度的量纲不同，可以使用 RRF 按两路名次融合，也可对分数做适当归一化后加权。融合排名与调用模型逐条重排属于不同步骤。

这些工作可在一条含多个 CTE 的 SQL 中完成，也可封装为函数或由检索服务执行。ParadeDB 官方已有 BM25 + pgvector + RRF 的完整 SQL 示例；pgvector README 也明确介绍结合 PostgreSQL 全文检索与 RRF。工程关注点是候选数量、过滤范围和排序参数的选择。[混合检索示例](https://www.paradedb.com/blog/hybrid-search-in-postgresql-the-missing-manual)、[pgvector Hybrid Search](https://github.com/pgvector/pgvector#hybrid-search)

PostgreSQL 内置全文检索提供 `ts_rank`、`ts_rank_cd`，与 BM25 使用不同排名方法；需要 BM25 时可选相应扩展。[PostgreSQL 排名函数](https://www.postgresql.org/docs/current/textsearch-controls.html#TEXTSEARCH-RANKING)

## tsvector 在 RAG 中的定位

2026-11-19，继续核对 PostgreSQL 内置全文检索。`tsvector` 是词项及位置等信息的表示，常见检索组合为 `tsvector + GIN + tsquery + ts_rank/ts_rank_cd`。它支持布尔条件、短语、前缀、标题/正文权重，并可配置词干、停用词、同义词和词典。内置全文检索也可与 pgvector、RRF 和模型重排组成正式 RAG 方案；选择 BM25 扩展属于另一项取舍。[PG 全文检索](https://www.postgresql.org/docs/current/textsearch-controls.html)、[词典配置](https://www.postgresql.org/docs/current/textsearch-dictionaries.html)

与 ES 默认 BM25 相比，两项差异值得实际测量：

- **词法相关性排序。** PG 内置排名主要使用当前片段中的词频、词间距离、字段权重及所选长度归一化，不使用全语料统计。BM25 使用词频、文档长度及词项文档频率等信息。例如语料中“项目”常见、“SPRINT”少见时，BM25 可利用这种分布赋予词项不同的重要性。两种排名对证据召回的影响取决于具体查询和语料。[PG 排名函数](https://www.postgresql.org/docs/current/textsearch-controls.html#TEXTSEARCH-RANKING)、[ES BM25](https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity)
- **大量命中时的前 K 条检索。** GIN 加速匹配；普通 `ORDER BY ts_rank(...) LIMIT K` 通常需要读取匹配行的 `tsvector` 并计算排名，大量命中时可能受 IO 与计算限制。Lucene/ES 对前 K 条检索有跳过不具竞争力文档的专门优化，例如 Block-Max WAND，实际收益随查询而变。[PG 索引](https://www.postgresql.org/docs/current/textsearch-indexes.html)、[PG 排名成本](https://www.postgresql.org/docs/current/textsearch-controls.html#TEXTSEARCH-RANKING)、[ES 前 K 条优化](https://www.elastic.co/blog/faster-retrieval-of-top-hits-in-elasticsearch-with-block-max-wand)

本次工程判断：在低并发、向量混合召回、后续模型重排的 RAG 中，值得先验证内置全文检索基线。若正确证据已进入候选集，模型重排可以进一步调整顺序；进入候选集之前遗漏的证据仍需改进召回。比较时保持分词、词典、AND/OR 与短语语义、知识库过滤、候选数量及重排模型一致，分别观察证据 Recall@K、重排后答案和引用质量、P95 延迟。再依据稀有术语漏召回或大量命中的排名耗时，决定是否引入 BM25 扩展或 ES。

## 托管产品和 pgvector 的实际约束

阿里云 ES 应区分标准实例与 Serverless。官方说明 Serverless 承担节点部署、扩缩容、负载均衡及版本升级，并按 CU 与存储计费；Serverless 检索增强型 8.17 的配置、处理器及 Query 使用白名单，部分参数需申请配额或工单。具体实现前按实际实例版本核实 RRF、模型接入、脚本与索引参数。[选型指导](https://help.aliyun.com/zh/es/user-guide/selection-guidance)、[8.17 白名单](https://help.aliyun.com/zh/es/user-guide/retrieve-enhanced-supported-parameter-configurations)

阿里云 Serverless 提供 IK、同义词及自定义词库管理。PG 也有可托管的 BM25 路线：PolarDB PostgreSQL 官方提供 `pg_search`，支持短语、模糊、正则、中文拼音和自定义词典；当前文档要求 PostgreSQL 16 及指定内核小版本。RDS PostgreSQL 官方也提供 pgvector 插件，具体版本由实例支持范围决定。[ES 词库管理](https://help.aliyun.com/zh/es/user-guide/vector-optimization-and-thesaurus-management)、[PolarDB pg_search](https://help.aliyun.com/zh/polardb/use-pg-search-for-full-text-search/)、[RDS pgvector](https://help.aliyun.com/zh/rds/apsaradb-rds-for-postgresql/pgvector-use-guide)

pgvector 还有索引类型约束。当前官方文档中，HNSW/IVFFlat 对普通 `vector` 的索引上限为 2,000 维，`halfvec` 为 4,000 维；普通 `vector` 类型本身可存储至 16,000 维。较高维模型可考虑半精度索引、降维或量化，并评测实际召回率。维度约束应区分向量存储和具体索引类型。[pgvector 官方 README](https://github.com/pgvector/pgvector)

## 怎样比较完整 RAG 效果

建议使用同一份解析文本、分块、Embedding、模型重排和生成配置，把数据库与检索查询作为变量。问题集覆盖编号/专有名词、语义改写、跨文档、多知识库小范围过滤、动态权限变化、删除后检索以及不存在答案的情况。保持可重复的真实输入，参考 [Langfuse 数据集方法](https://langfuse.com/academy/datasets)。

分别记录证据 Recall@K、最终答案与引用正确性、过滤后候选数量、越权结果、查询及端到端延迟、更新删除可见延迟、索引重建耗时与全部资源成本。先确认哪一段存在具体问题，再决定调整参数、增加资源或迁移后端。当前比较未执行 DARPA 两条后端的实测。
