---
type: Research Record
title: "prod ES 容量与资源计量核查"
description: "研究记录：prod ES 容量与资源计量核查；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-14-prod-es-capacity.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
---

# prod ES 容量与资源计量核查

2026-10-14 14:09—14:10（北京时间），按汤少坤要求，从开发机 `fayu-dev-tsk` 使用 DARPA 后端现有配置，只读查询 `algorag-prod-6ys` 的 `/_all/_stats`、mapping、settings 及分批字段存在性聚合。认证仅在进程内使用，未修改配置、配额、索引或材料状态，未保存凭据或文档正文。

## 当前占用

14:09:15 的统计覆盖 78 个索引，230 个分片全部成功；14:10:40 完成全部索引的有效记录计数。GB 按十进制换算。

| 范围 | 有效 ES 记录 | 有效向量 | 向量统计值，含未合并删除项 | 主分片向量内存估算 | 主分片索引磁盘 |
| --- | ---: | ---: | ---: | ---: | ---: |
| DARPA：`darpa_knowledge_chunks` | 634,981 | 634,981 | 634,981 | 693,399,252 字节，约 0.693 GB | 4,075,100,737 字节，约 4.075 GB |
| 其余 77 个 RAG 索引 | 212,287 | 212,265 | 224,869 | 245,556,948 字节，约 0.246 GB | 5,793,230,163 字节，约 5.793 GB |
| 应用合计 | 847,268 | 847,246 | 859,850 | 938,956,200 字节，约 0.939 GB | 9,868,330,900 字节，约 9.868 GB |

包含副本的向量内存估算为 1,877,912,400 字节，约 1.878 GB；包含副本的索引磁盘为 19,689,166,505 字节，约 19.689 GB。应用主分片共记录 14,123 条已删除、待合并 ES 记录；记录数与向量数的差异还涉及没有向量字段的记录。这里的 ES 记录和向量主要对应分段，不能作为原始文件数量。

全部 78 个向量 mapping 均为 1024 维、`float` 输入、`int8_hnsw`、`m=16`、`ef_construction=100`。77 个 RAG 索引字段为 `q_1024_vec`，DARPA 字段为 `embedding`。

全量跨索引聚合首次返回 HTTP 400，随后改为每批 10 个索引，全部聚合成功；统计和 settings 请求均成功。没有使用 `_nodes/stats` 的 Serverless 兼容节点数值。

## 限制与尚缺的信息

全部索引当前 `read_only_allow_delete=false`，没有发现 `read_only` 或 `write` 阻断标记。本次未执行写入测试。

DARPA 为 1 主分片、1 副本，settings 明确返回：

- `index.apack.metadata.index_dense_vector_mem_limit=1.0`；
- `index.apack.metadata.index_max_storage=20.0`。

按阿里云文档的 GB 口径，该索引向量内存约 0.693 GB，对应配置上限 1 GB；磁盘约 4.075 GB，对应配置上限 20 GB。应用额度与索引额度需要分别满足，不能仅提高应用上限就推定索引限制同时变化。

通过 Kimi WebBridge 打开阿里云北京地域控制台后，页面要求 RAM 登录。未取得当前固定 CU、弹性 CU 消耗、应用向量内存上限或云端计费内存。0.939 GB 和 1.878 GB 是 ES 返回的主分片及含副本估算；不能据此指定哪个数就是阿里云账单口径，也不能沿用旧应用 `algorag-22m` 的 3 GB 上限。

## 内存计算与磁盘的关系

依据 [Elastic 8.17 kNN 内存说明](https://www.elastic.co/guide/en/elasticsearch/reference/8.17/tune-knn-search.html)，当前配置每条向量估算：

`1024 × 1 字节 + 4 字节量化开销 + 4 × 16 字节 HNSW 图开销 = 1092 字节`

`859850 × 1092 = 938956200 字节`

该公式与实际返回的 `dense_vector.estimated_memory_usage_in_bytes` 完全一致。它描述量化向量及图索引的内存需求估算，不是进程当前全部 RAM 驻留量；查询执行、Java heap、其他字段缓存另有资源需求。HNSW 为了快速检索，依赖大部分向量及检索图位于文件系统缓存中。

持久数据保存在磁盘，读取时把需要的数据放入 RAM 缓存。同一份数据同时占据磁盘空间和内存缓存是正常机制。当前 `_stats` 的主分片向量相关磁盘估算为 4,460,901,800 字节，约 4.461 GB；向量文件统计也确实包含原始 float32 `.vec`、量化 `.veq` 和检索图 `.vex`。总索引磁盘还包含正文、元数据、倒排索引和其他文件，因此约 9.868 GB 的磁盘与约 0.939 GB 的向量内存能够同时成立。

## CU 与计费

[阿里云 CU 选配说明](https://help.aliyun.com/zh/es/user-guide/retrieve-enhanced-application-cu-selection-reference)将 1 CU 的性能近似对应为 1 核 CPU + 4 GB 内存。CU 表示写入、建索引、查询等操作的计算资源；固定 CU 是基线，弹性 CU 应对超出基线的消耗。CU 对应的性能内存与单列的向量内存额度属于不同计量维度，不能用 `CU × 4 GB` 直接推算免费向量内存。

按[当前官方计费说明](https://help.aliyun.com/zh/es/user-guide/billing-description)，固定 2 CU 配套 2 GB 免费向量内存，可调上限 8 GB；固定 4 CU 配套 4 GB 免费额度，可调上限 16 GB。实际超出免费额度的向量内存以 0.225 元／GB／小时计费。提高允许使用的上限与实际占用该上限不同。

总费用包括固定 CU、弹性 CU、索引存储和超限额向量内存。副本和系统索引不计入存储费用；这里不把存储副本规则外推到向量内存费用。数据量较大时还可能存在存储所需最低 CU，即使读写流量很低也需要在监控中核对。

扩容入口及应用级、索引级配额说明见[调整配额](https://help.aliyun.com/zh/es/user-guide/adjust-service-quota)。本次没有确认应用额度已满的证据；后续扩容判断应结合控制台实际额度、预计新增数据及 DARPA 独立的 1 GB 限制。

## 14:32 两个应用、磁盘组成与配额范围复查

本人进一步询问 RAG 磁盘更多而向量更少的原因、查询缓存对向量内存的影响，以及是否将同一份 4 GB 分配为旧应用 3 GB、prod 应用 1 GB。控制台仍要求登录，本人明确选择先完成 ES 接口可查的部分；本节不把该分配猜想写成既有配置。

### 磁盘差异的实际来源

`algorag-prod-6ys` 全量 mapping 显示：DARPA 的 `_source.excludes=["embedding"]`；其余 77 个 RAG 索引均没有排除向量字段。对 DARPA 和磁盘最大的三个 RAG 索引各抽取 25 条现存记录，只统计字段长度，不保存正文或向量值。RAG 的 75 条样本均在 `_source` 中返回 `q_1024_vec`，该字段序列化成紧凑 JSON 后平均约 21.73 KB；另保存正文 `content_with_weight` 和 `content_ltks`、`content_sm_ltks` 两份分词文本。DARPA 样本原始 JSON 没有 `embedding`。

| 样本所在索引 | 样本数 | 原始 JSON 平均长度 | 向量 JSON 平均长度 |
| --- | ---: | ---: | ---: |
| `darpa_knowledge_chunks` | 25 | 1,632.2 字节 | 字段已排除 |
| `algorag_b21b2704708b11f0bdd85f0c9cdd5888` | 25 | 24,909.2 字节 | 21,729.9 字节 |
| `algorag_00bb2426aa3a11f0ab160f513c2df53b` | 25 | 29,892.1 字节 | 21,730.6 字节 |
| `algorag_960d0ff6774211f09f524777badd48be` | 25 | 28,209.3 字节 | 21,740.0 字节 |

样本使用 `_doc` 排序，没有随机抽样；JSON 长度是 Python 紧凑序列化后的 UTF-8 长度，不等于磁盘压缩体积，不能乘全库数量推算可节省空间。

全量 `_stats` 中 `dense_vector.off_heap.total_size_bytes` 表示向量相关文件大小，不代表这些文件此刻全部驻留 RAM。用索引总磁盘占用减去该字段的值，主分片磁盘组成如下：

| 范围 | 向量相关文件 | 其余索引文件 | 总磁盘 |
| --- | ---: | ---: | ---: |
| DARPA | 3,266,081,188 字节，约 3.266 GB | 809,019,549 字节，约 0.809 GB | 4,075,100,737 字节，约 4.075 GB |
| 其他 77 个 RAG 索引 | 1,156,604,437 字节，约 1.157 GB | 4,636,625,726 字节，约 4.637 GB | 5,793,230,163 字节，约 5.793 GB |

这些结果确认 RAG 多占用的磁盘空间来自向量索引文件以外的部分；原始 JSON 中的浮点向量副本及重复文本字段是已核实的结构差异。对最大 RAG 索引尝试 `POST /{index}/_disk_usage?run_expensive_tasks=true&flush=false`，服务返回 HTTP 410 `serverless_unsupported_exception`，明确表示接口不支持；没有继续对 DARPA 执行该分析。尚无单字段压缩后精确磁盘占比，不能将 4.637 GB 全部归于重复向量。

原始 JSON 保留向量会增加磁盘占用；同一个字段在 `_source` 中额外保存一份，并不会让该字段成为两条可搜索向量。DARPA 的有效向量约为 prod 其他 RAG 向量的三倍，因而检索向量内存更大，与磁盘情况并不矛盾。

### 查询缓存与向量内存

14:32 的 prod 查询前后，记录数、向量数量和向量内存估算均未改变，内存估算一直是 938,956,200 字节。本次包括 100 条样本读取，没有执行压力测试或写入。

向量内存估算以已索引向量数量、维度、量化方式及检索图配置为依据。查询会使用实际 RAM 缓存与临时执行内存，也会消耗 CU；读取已有向量本身不会增加索引中的向量条数，因此不会使上述容量估算随着查询次数累计上涨。持续导入、更新后的旧记录尚未合并、维度或量化变化，会改变容量。该解释区分 ES 返回的估算指标和实际进程驻留内存；正式云端计量仍需控制台确认。

### 旧应用实际数据量

14:32:15—14:32:16，使用 RAG 开发配置中原有认证只读查询 `algorag-22m`。全部 452 个分片查询成功，152 个索引；字段存在性聚合按每批 10 个索引完成。

| 指标 | 当前返回值 |
| --- | ---: |
| 有效 ES 记录 | 2,684,021 |
| 有效 1024 维向量 | 2,680,122 |
| 有效 1536 维向量 | 3,106 |
| 有效向量合计 | 2,683,228 |
| 含未合并删除项的向量统计值 | 2,793,788 |
| 已删除、待合并 ES 记录 | 111,109 |
| 主分片向量内存估算 | 3,052,406,768 字节，约 3.052 GB／2.843 GiB |
| 主分片索引磁盘 | 68,365,316,137 字节，约 68.365 GB |
| 含副本向量内存估算 | 6,104,811,352 字节，约 6.105 GB |

148 个索引使用 1024 维向量，3 个使用 1536 维，1 个没有向量 mapping；所有向量均为 int8_hnsw、m=16。全部索引当前 `read_only_allow_delete=false`；本次未测试写入。3 GB 应用上限来自 10-11 的实际拒写响应，当前没有重新取得应用总额度，不能把 3.052 GB 的十进制估算直接与服务显示的历史 3 GB 比较后宣称已超限。

旧应用的有效向量约为 prod 其他 RAG 向量的 12.6 倍，两批数据不能混为同一组。10-11 的[容量排查](/episodic/2026/10/11/investigations/darpa/2026-10-11-rag-es-capacity-audit.md)还确认过大型 CSV、多卷书籍和 PDF 阈值置零造成的短分段。每个短分段仍占用完整维度的向量；修正历史分段缺陷可节省的空间需要重建样本才能量化，本次没有复核新的部署版本或重建材料。

### 1 GB、3 GB 和应用计费的层级

prod 78 个索引中，34 个索引的 `index.apack.metadata.index_dense_vector_mem_limit=2.0`，另外 44 个（包含 DARPA）为 1。该字段位于各自索引 settings；DARPA 的 1 GB 是其自身索引限制。其他 RAG 索引同样拥有各自的限制；这些最大值不表示预先分配或预占了对应内存。

| 配额 | 作用范围 | 本轮证据 |
| --- | --- | --- |
| DARPA 的 1 GB | prod 内的 `darpa_knowledge_chunks` 索引 | 该索引 settings 明确返回 |
| prod 其他索引的 1／2 GB | 各自 RAG 索引 | 同一应用全量 settings 返回多组不同值 |
| 旧应用的 3 GB | `algorag-22m` 应用全部向量索引合计 | 10-11 响应明确写 `app dense vector mem usage exceed limit` |
| prod 应用总上限 | `algorag-prod-6ys` 全部向量索引合计 | 当前未取得 |

官方[配额说明](https://help.aliyun.com/zh/es/user-guide/adjust-service-quota)把固定 CU、向量内存计费配额放在各应用详情中，并单独列出应用级与分片级服务限制。官方计费按单个应用定义。因此现有产品规则和 API 证据支持两个应用分别配置资源，不能将旧应用的 3 GB 应用限制与 DARPA 的 1 GB 索引限制相加，解释成同一份“2 CU + 4 GB”跨应用分配。两应用真实订购规格、当前应用额度及优惠仍须控制台或账单核实。

## `_source` 用途、字段依赖与迁移验证

2026-10-14，继续只读检查 DARPA 现存 mapping、单条文档与开发机代码，以回答排除向量是否妨碍迁移。查询仅输出字段名、状态和数组长度，没有保存正文、向量值或认证信息。

- `darpa_knowledge_chunks/_search` 使用 `size=1`、`exists embedding`、`_source=true`、`docvalue_fields=["embedding"]`，HTTP 200，返回完整 1024 个数值。该条 `_source` 不含 embedding，内部向量仍可通过字段接口导出。仅验证单条读取，未执行全量导出或跨库迁移。另试 `script_fields` 的 `doc['embedding'].vectorValue` 返回 HTTP 400、`search_phase_execution_exception`，迁移应优先采用已验证的 docvalue_fields 路径。
- 实际 `_source` 包括 document_type、program_nids、notice_ids、knowledge_base_id、document_id、source_type、source_id、source_key、chunk_id、chunk_type、content、content_hash、content_revision、matched_question、category_id、is_recommended、is_enabled、document_enabled、embedding_identity、attempt。此前只显示 content 的示例不是完整结构。
- DARPA 的 `app/modules/knowledge/indexing/elasticsearch_vector_store.py` 使用 `match content` 做关键词检索，搜索后从 `_source` 读取正文和元数据，供后续处理。因此它不依赖 RAG 的 content_ltks/content_sm_ltks 两个字段。persistence/models.py 的 KnowledgeChunkModel 另定义 content、source_content，不能把 ES 当成整个业务系统的唯一数据集合。
- 开发机 `/home/tsk/projects/ragservice@2c69898`：`rag/app/qa.py` 等用 tokenize 生成 content_ltks，再用 fine_grained_tokenize 生成 content_sm_ltks。`rag/nlp/query.py:FulltextQueryer` 将两者列入全文检索字段。`rag/nlp/search.py:rerank` 从查询返回值读取 content_ltks 做词项相似度，并读取 q_*_vec 做向量相似度；缺失向量会使用零向量，缺失 content_ltks 会触发直接字段读取失败。`rerank_by_model` 也读取 content_ltks。`rag/utils/es_conn.py:getFields` 从 `_source` 提取返回字段。这证明该检出版本的字段用途；没有重新确认线上运行进程是否来自此检出目录。

因此不能将 RAG 的额外字段一概视为可删除冗余：从 `_source` 中排除该字段与停止建立该字段的搜索索引不同；前者仍可能破坏程序取值、更新和导出，后者会影响召回。DARPA 迁往其他库时可分页读取 `_id`、`_source`、`fields.embedding`，映射正文、向量和业务过滤字段，在新库重建检索索引；还需保留 embedding 模型配置及身份对应关系，并核验数量、字段和检索结果。内部导出的 float 数值不承诺保留最初 JSON 的全部十进制表示。完整应用迁移还需覆盖业务数据库、原件及配置。

官方依据：[阿里云向量引擎最佳实践](https://www.alibabacloud.com/help/en/es/use-cases/vector-engine-best-practices)说明从 `_source` 中排除向量字段后仍可搜索及通过 docvalue_fields 取回向量，同时提醒 reindex/update 的限制；[Elastic 8.17 `_source`](https://www.elastic.co/guide/en/elasticsearch/reference/8.17/mapping-source-field.html)解释原始文档保存与索引的区别。不能把新版本 exclude_source_vectors 的自动重建语义直接套用于当前手动 `_source.excludes`。
