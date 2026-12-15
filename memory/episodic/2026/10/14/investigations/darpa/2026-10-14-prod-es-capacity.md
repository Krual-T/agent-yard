---
type: Research Record
title: prod ES 容量与资源计量核查
description: prod 的 DARPA 索引当时已用约 0.693 GB 向量内存，独立上限为 1 GB，整个应用的额度仍待核实。RAG 向量更少却占用更多磁盘，主要差异在向量索引文件之外，精简字段前要检查检索、重排和迁移依赖。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/2026-10-14-prod-es-capacity.md
  title: prod ES 容量与资源计量核查（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-14-prod-es-capacity.md"
  title: "prod ES 容量与资源计量核查 · original-research-record"
- resource: "https://www.elastic.co/guide/en/elasticsearch/reference/8.17/tune-knn-search.html"
  title: "Elastic 8.17 kNN 内存说明"
- resource: "https://help.aliyun.com/zh/es/user-guide/retrieve-enhanced-application-cu-selection-reference"
  title: "阿里云 CU 选配说明"
- resource: "https://help.aliyun.com/zh/es/user-guide/billing-description"
  title: "当前官方计费说明"
- resource: "https://help.aliyun.com/zh/es/user-guide/adjust-service-quota"
  title: "调整配额"
- resource: "https://www.alibabacloud.com/help/en/es/use-cases/vector-engine-best-practices"
  title: "阿里云向量引擎最佳实践"
- resource: "https://www.elastic.co/guide/en/elasticsearch/reference/8.17/mapping-source-field.html"
  title: "prod ES 容量与资源计量核查 · Elastic 8.17 `_source`"
---

# prod ES 容量与资源计量核查

少坤让我核查 `algorag-prod-6ys` 的 ES 容量。阿里云控制台要求 RAM 登录，少坤决定先查 ES 接口。我从开发机只读查完 78 个索引，没发现写入阻断标记，也没做写入测试。

### 扩容要看两层额度

按十进制 GB 计算，主分片占用如下。向量主要对应文档分段，原始文件数另计。

| 范围 | 有效向量 | 向量内存估算 | 索引磁盘 |
|---|---:|---:|---:|
| `darpa_knowledge_chunks` | 634,981 | 0.693 GB | 4.075 GB |
| 其余 77 个 RAG 索引 | 212,265 | 0.246 GB | 5.793 GB |
| 合计 | 847,246 | 0.939 GB | 9.868 GB |

DARPA 的向量内存和磁盘上限分别为 1 GB、20 GB。prod 有 44 个索引限 1 GB，34 个限 2 GB，各自按需占用。少坤问旧应用和 prod 是否分用同一份 4 GB。旧应用 `algorag-22m` 的 3 GB 来自 10 月 11 日应用级拒写响应，DARPA 的 1 GB 则是索引级限制。两应用分别计费。判断是否扩容，还缺 prod 应用总额度、云端计费占用和预计新增分段数。

### 查询和磁盘怎样影响容量

prod 全部采用 1024 维 `int8_hnsw`，`m=16`，每条约 `1024+4+4×16=1092` 字节。计入待合并删除项后，859,850 条恰好对应 938,956,200 字节，含副本约 1.878 GB。读取 100 条样本前后估算不变。查询会用到 RAM 缓存和 CU，容量估算随索引中的向量数量和配置变化。按当时计费规则，固定 2／4 CU 分别含 2／4 GB 免费向量内存，上限可调至 8／16 GB，实际超额部分每 GB 每小时 0.225 元。

RAG 在向量索引文件之外占了 4.637 GB，DARPA 只占 0.809 GB。三个最大 RAG 索引的 75 条样本都在 `_source` 保留了平均约 21.73 KB 的向量 JSON，另有正文和两份分词文本。服务不支持逐字段磁盘分析，压缩后能省多少仍未知。

DARPA 从 `_source` 排除了 `embedding`，我用 `docvalue_fields` 成功取回一条完整的 1024 维向量，全量迁移尚未验证。开发机 `ragservice@2c69898` 的重排会从 `_source` 取向量和 `content_ltks`，缺向量会退回零向量，缺分词字段会读取失败。若沿用 DARPA 的做法，得先改取值路径，再验证召回、重排和更新。

延伸阅读　[RAG 共享 ES 向量容量排查](/episodic/2026/10/11/investigations/darpa/2026-10-11-rag-es-capacity-audit.md)

[《prod ES 容量与资源计量核查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/2026-10-14-prod-es-capacity.md)
