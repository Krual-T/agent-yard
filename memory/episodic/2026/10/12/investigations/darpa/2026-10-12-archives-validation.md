---
type: Research Record
title: "DARPA ZIP 原件归档与交付校验"
description: "研究记录：DARPA ZIP 原件归档与交付校验；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-12-archives-validation.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:33:24+08:00"
---

# DARPA ZIP 原件归档与交付校验

2026-10-12，按用户确认的 `_archives` 目录组织 ZIP 原件，并修改开发机交付校验。正式导入与服务启动均未执行。开发机后端为 `/home/tsk/projects/darpa_fullstack/darpa_backend`。

## 数据准备

准备目录为 `data/knowledge/deliveries/2026-10-09-fanhaoliang/ready-flat-20261011/`。

- 517 份 ZIP 复制至所属公告的 `notices/<namespace>/<编码公告ID>/attachments/_archives/<archive_id>/<原文件名>.zip`；共 866,834,233 字节，与旧准备包逐字节一致，旧材料保留。
- 包根 `archives.csv` 记录 `archive_id,notice_key,relative_path`。archive_id 标识来源 ZIP，独立文档继续使用自己的 document_id。
- `documents.csv` 保留 13,922 份独立文档，项目正文／公告正文／附件分别为 825／4,712／8,385。
- 同级 `inspection-20261010/zip-members-archived-20261012.csv` 保存 1,989 条成员来源及归档相对路径，包含嵌套 ZIP 的对应记录。最终加包名前缀的独立文档仍为 1,987 份。
- 两个零字节成员和一份 IFM 的解析问题仍待解决。

归档和成员对应表目前属于数据准备材料，接收不会为 ZIP 新建 SQL 文档、资源绑定、向量或解析任务，来源对应表也尚未写入 SQL。知识库 UI 继续按独立文档展示。

## 校验范围

可选归档清单必须满足：标准小写 UUID4、归档 ID 唯一且与文档 ID 分离、公告引用存在、路径严格符合该公告的 `_archives` 目录、原件为安全普通 ZIP 文件。未登记文件、缺失原件、无效 ZIP、路径越界或符号链接继续拒绝。没有归档的旧包无需新增清单。

归档只进入预演的清单计数，不进入 `package.documents` 或 `package.files`。测试同时覆盖目录和 ZIP 外包装交付，以及真实 PostgreSQL 接收后的文档、资源、绑定与文件数量。

## 验证

- 归档专项：124 passed。
- 提交门禁：806 passed、2 skipped、6 deselected；包含测试治理检查。
- 真实包离线检查：0 errors、4,164 warnings。
- 正式知识库 `3b310c70-d348-4d11-ad19-830b988f7004` 预演：13,922 new、0 reused，517 份归档；0 errors、4,164 warnings。使用 `KNOWLEDGE_MAX_UPLOAD_BYTES=104857600`，没有执行接收或解析。
- 完整回归：1,104 passed、14 skipped、17 warnings，耗时 1,493.76 秒。包含真实 PostgreSQL 接收验证，归档没有增加文档、资源、绑定或存储文件。

开发机提交 `4c8d782`，仅包含归档校验、单元与集成测试、行为登记和使用说明五份文件，未推送。原有七份分页暂存变更保留。完成时 7000／7006 均无监听，API、Celery、前端未启动。

开发机证据位于 `.test-impact/darpa-archives-20261012/`：`preparation.json`、`package-tests.log`、`commit-gate.log`、`full-tests.log`、`package-check.json`、`package-plan.json`。准备脚本及临时源码副本不进入 Git；交付原件仍仅在开发机。

文档 metadata 与关系数据库职责见[接收及进度讨论稿](/semantic/entities/projects/darpa/2026-10-11-local-ingestion-and-progress-proposal.md#2-文档-metadata向量过滤与关系数据库)。该方案尚未实施。
