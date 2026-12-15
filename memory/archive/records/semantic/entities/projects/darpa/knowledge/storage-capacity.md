---
type: Note
title: "DARPA Elasticsearch 容量与迁移"
description: "独立 ES 应用、索引限制与历史共享配额故障"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:23:07+08:00"
sources:
  - id: prod-es-capacity-20261014
    resource: /episodic/2026/10/14/investigations/darpa/2026-10-14-prod-es-capacity.md
    author: system:jarvis
  - id: delivery-package-audit
    resource: /episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA Elasticsearch 容量与迁移

## 2026-10-14 最后容量核查

2026-10-14 14:32，继续只读复查两个 ES 应用：确认 prod 的 RAG 在原始 JSON 中保留向量及多份文本字段，而 DARPA 排除原始 JSON 中的 embedding；旧应用实际有约 268 万有效向量。全量 settings 证实 DARPA 的 1 GB 属于索引限制，prod 其他索引各有 1／2 GB 上限；这里的 1 GB 限制与旧应用历史上的 3 GB 应用额度分别适用于不同范围，没有证据表明它们在应用之间分配。本人选择先完成 API 可查部分，控制台订购配置仍未取得。磁盘组成、查询缓存与向量估算的区别、样本和接口边界见[容量核查的后续分析](/episodic/2026/10/14/investigations/darpa/2026-10-14-prod-es-capacity.md#1432-两个应用磁盘组成与配额范围复查)。

2026-10-14 14:09—14:10，按本人要求只读核查 `algorag-prod-6ys`，取得全部索引的主分片／副本向量内存估算、磁盘占用、有效向量数量和 DARPA 独立的索引限制；当前未发现索引只读标记。阿里云控制台要求登录，应用计费内存、CU 配额和应用内存上限仍未取得。完整数字、计算公式及证据边界见[prod ES 容量核查](/episodic/2026/10/14/investigations/darpa/2026-10-14-prod-es-capacity.md)；不能把 ES 估算值直接当作云端账单，或沿用旧应用的 3 GB 上限。

## 10 月 11 日共享额度故障与迁移

旧共享 ES 应用当时有 2,838,984 条向量，DARPA 占 157,851 条、约 5.56%，其余约 268 万。正式索引曾因 Serverless 容量限制进入只读，用户要求暂停后，又明确授权清空精确 DARPA 索引和知识库数据、保留知识库本身且不备份；该操作属于当次授权，不能外推为今后可自动清空。

当晚已把 DARPA 后端切换到独立 RAG prod ES 应用 `algorag-prod-6ys`，出口放行及认证验证通过；随后重新导入并最终完成处理。旧“ES 拒写、队列暂停”的状态已由后续迁移和[导入结果](/semantic/entities/projects/darpa/knowledge/import-status.md)替代。

实时占用、配额和写入权限需要重新读取 API 或控制台；不能把历史向量数、磁盘容量、向量内存估计或应用计费额度互相替代。具体参数与证据见[容量核查](/episodic/2026/10/14/investigations/darpa/2026-10-14-prod-es-capacity.md)及[交付包记录](/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md)。
