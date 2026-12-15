---
type: Research Record
title: DARPA ZIP 原件归档与交付校验
description: DARPA 交付包把 517 份来源 ZIP 归入对应公告，保留 13,922 份独立文档。预演和 PostgreSQL 接收测试确认归档不会增加业务文档、资源绑定或解析任务。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/12/investigations/darpa/2026-10-12-archives-validation.md
  title: DARPA ZIP 原件归档与交付校验（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-12-archives-validation.md"
  title: "DARPA ZIP 原件归档与交付校验 · original-research-record"
---

# DARPA ZIP 原件归档与交付校验

少坤希望既能找到原始压缩包，又让每份解压材料独立进入知识库。开发机上的准备包 `ready-flat-20261011` 因此把 ZIP 放进所属公告的 `attachments/_archives/<archive_id>/`，保留原文件名。517 份共 866,834,233 字节，与旧包逐字节一致，旧材料也保留了。

`archives.csv` 用 `archive_id`、`notice_key` 和相对路径关联原包与公告。成员继续使用自己的 `document_id`。来源表有 1,989 条对应关系，包含嵌套 ZIP，最终加包名前缀的独立文档有 1,987 份。`documents.csv` 共 13,922 份，其中项目正文 825 份、公告正文 4,712 份、附件 8,385 份。两个零字节成员和一份 IFM 当时仍有解析问题。

归档清单可选，旧包无需补建。校验要求小写 UUID4 唯一且与文档 ID 分开，公告存在，路径落在对应归档目录，文件是有效的普通 ZIP。未登记、缺失、越界或符号链接都会被拒绝。成员来源表留在准备区，未写入 SQL。

正式库预演在 100 MiB 上传上限下得到 13,922 份新增、0 份复用、517 份归档，0 错误、4,164 条警告。真实 PostgreSQL 测试确认归档没有增加文档、资源、绑定或存储文件。完整回归 1,104 项通过、14 项跳过。提交 `4c8d782` 留在开发机，这时服务尚未启动，正式接收在后续任务中进行。

延伸阅读　[DARPA 本地接收、附件来源和处理进度讨论稿](/semantic/entities/projects/darpa/2026-10-11-local-ingestion-and-progress-proposal.md)

[《DARPA ZIP 原件归档与交付校验》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/12/investigations/darpa/2026-10-12-archives-validation.md)
