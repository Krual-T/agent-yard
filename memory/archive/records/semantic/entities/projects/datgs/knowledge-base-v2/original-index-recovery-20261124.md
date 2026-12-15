---
type: Incident Report
title: AI4SS 原文入库缺少检索投影的恢复记录
description: 11月24日真实PDF已走PaddleOCR；补齐独立检索表及pg_trgm后，PDF与DOCX的索引、导读和Wiki均恢复完成
tags: [datgs, ai4ss, parsing, paddleocr, postgres, incident]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:34:50+08:00"
sources:
  - id: incident-before
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/ingest-incident-before.json
    author: agent:jarvis
    title: 原文处理状态与独立检索表缺失的只读取证
  - id: projection-provision
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/ingest-index-provision.json
    author: agent:jarvis
    title: 同一开发库新增pg_trgm及执行既有检索投影脚本后的核验
  - id: incident-verified
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/ingest-incident-verified.json
    author: agent:jarvis
    title: 原版本恢复、索引块逐项匹配、Wiki发布及PDF实际检索结果
  - id: backend-fix
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/6fb249d2a32c563d107199c645ab6926897e2115
    author: agent:jarvis
    title: 部署指南明确独立检索投影初始化及原版本重试入口
---

# AI4SS 原文入库缺少检索投影的恢复记录

2026年11月24日晚，开发机两份原文上传显示入库失败。PDF实际已经使用 `paddleocr_vl:darpa-2dee7cfd`，20页、49个分块，解析耗时约32秒；DOCX使用 `anydoc:darpa-2dee7cfd`，生成30个分块。两份解析结果均已保存，失败状态来自后续索引写入。

## 原因及恢复

API与worker实际连接的 `datgs_test.public` 缺少 `ai4ss_originals_index`，索引报错 `knowledge.originals_index_not_provisioned`；数据库已有 `public.vector`，缺少 `public.pg_trgm`。这张用于检索候选内容的表由仓库中的 `scripts/provision_ai4ss_originals_index.sql` 独立初始化，首次部署完成常规Alembic迁移时漏掉了这一步。

在同一开发库事务内创建 `public.pg_trgm` 并执行既有脚本，核对投影及三个索引就绪后，使用空间所有者身份调用业务服务的公开 `retry`。两份文件沿用原解析版本，重建索引；失败的知识构建利用既有断点恢复。PDF导读早先还出现过模型返回未知证据标识的校验失败，此次重试后完成，无需重新调用OCR。

22:19的核验结果如下：

| 文件 | 解析块数 | 可索引证据块 | 索引 | 导读 | Wiki |
| --- | --- | --- | --- | --- | --- |
| PDF | 49 | 43 | indexed | ready | published |
| DOCX | 30 | 26 | indexed | ready | published |

投影中的版本及块ID与当前启用的证据块逐项一致，向量维度1024。索引块数按可用证据计算，父块不单独写入。通过公开原文检索服务查询“蓝藻分割”并限定该PDF，返回30条当前版本命中；两份原文错误码均已清除，Wiki摘要均为ready。

## 后续部署要求

后端提交 `6fb249d2a` 已推送至原[develop PR1127](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1127)，补充独立初始化、扩展所在schema、embeddings配置与原版本重试要求。该提交只修改部署文档；本次恢复使用已有业务逻辑，API和worker继续运行原解析实现。

部署时在API与worker实际连接的数据库核对 `to_regclass('ai4ss_originals_index')`、`public.vector` 及 `public.pg_trgm`；常规迁移版本之外还需完成此项初始化。操作入口以仓库 `scripts/provision_ai4ss_originals_index.md` 为准。解析迁入和服务运行的总体状态分别见[实施设计](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md)与[开发环境记录](/semantic/entities/projects/datgs/development-workflow.md)。
