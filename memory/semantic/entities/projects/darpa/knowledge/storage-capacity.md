---
type: Note
title: DARPA Elasticsearch 容量与迁移
description: DARPA 曾因共享 Elasticsearch 应用达到 Serverless 容量限制而无法写入，随后迁到独立的 `algorag-prod-6ys`。排查容量时要区分索引限制、应用额度、向量内存估算和实际磁盘占用。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/storage-capacity.md
  title: DARPA Elasticsearch 容量与迁移（重写前全文）
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA Elasticsearch 容量与迁移"
---

# DARPA Elasticsearch 容量与迁移

共享 ES 出现只读故障时，共有 2,838,984 条向量，DARPA 占 157,851 条，约 5.56%，其余业务约 268 万条。少坤当次授权暂停处理，清空指定 DARPA 索引与库内数据，保留知识库本身，不做备份。后端切到独立 RAG prod 应用 `algorag-prod-6ys`，出口放行和认证通过，随后重新导入并完成该批处理。清空数据的授权限于这次迁移。

迁移后的 API 核查显示，DARPA 的 1 GB 是单索引限制，prod 其他索引分别有 1 GB 或 2 GB 限制。旧共享应用曾有 3 GB 应用额度，两者作用范围不同。核查时未发现索引只读标记，控制台的订购配置、计费内存、CU 配额和应用内存上限尚未取得。

估算扩容需求时，先分别读取有效向量数、主分片及副本的向量内存估算、磁盘和索引 settings。prod 的 RAG 在原始 JSON 中保留向量及多份文本，DARPA 排除了原始 JSON 中的 embedding，即便向量数接近，磁盘组成也会不同。实时写权限和剩余额度需重新查询，云端计费还需核对控制台。

延伸阅读　[DARPA 交付材料导入与验收](/semantic/entities/projects/darpa/knowledge/import-status.md) · [范浩良 DARPA 交付包检查](/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md) · [prod ES 容量与资源计量核查](/episodic/2026/10/14/investigations/darpa/2026-10-14-prod-es-capacity.md)

[《DARPA Elasticsearch 容量与迁移》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/storage-capacity.md)
