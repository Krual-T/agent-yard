---
type: Research Record
title: DARPA 本地接收、附件来源和处理进度讨论稿
description: DARPA 待导入包已将517份 ZIP 原件与13,922份独立文档分开保存。通用检索属性、本地与网络接收复用、整批进度展示当时仍在设计阶段。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-11-local-ingestion-and-progress-proposal.md
  title: DARPA 本地接收、附件来源和处理进度讨论稿（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-11-local-ingestion-and-progress-proposal.md"
  title: "DARPA 本地接收、附件来源和处理进度讨论稿 · original-research-record"
- resource: "https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/flattened"
  title: "flattened 官方说明"
---

# DARPA 本地接收、附件来源和处理进度讨论稿

少坤说的 metadata 是随文档分段进入向量数据库、可用于检索过滤的业务属性。讨论方案把字段定义交给各知识库，DARPA 使用 `document_type`、`program_nids`、`notice_ids`，其他库可以有自己的字段、类型、必填和过滤规则。

### 原包与可检索文档分开

`ready-flat-20261011/` 有13,922份独立文档，每个 ZIP 成员保留自己的 UUID。517份原 ZIP 共866,834,233字节，已逐字节核对，放在各公告的 `attachments/_archives/<压缩包UUID>/`，由 `archives.csv` 登记，不进入解析队列。两个零字节成员留在问题清单。来源对照表保留一包多成员、同一成员多包及嵌套来源。

当时应用尚未读取这张对照表。若要展示来源，接收时需按文档 ID 合并 `archive_sources`。提供原包下载还需登记永久资源并建立绑定，手工复制到 `objects/` 不会产生下载入口。

### 接收与检索如何衔接

当时普通上传的 `custom_metadata` 不会自动进入 ES，DARPA 归属读取内部 `metadata`。方案建议将校验后的业务属性统一存入关系库的 `custom_metadata`，只把允许过滤的字段复制到相关向量记录，无需额外 embedding。过滤应在选取 top-k 前完成，事后剔除无法补回漏选候选。共享索引的数值和日期映射尚未选定，`flattened` 普通叶子按字符串比较。

本地 CLI 可直接调用 Python 服务，沿用清单 UUID 和整包单事务，`--accept-only` 接收后再用 `process` 处理。HTTP 上传由服务生成 ID，202 表示已接收并安排处理。两者可共享校验和存储函数。提交后投递失败的恢复、重复领取防护仍需实现。

### 进度如何计算

批次结束比例为（成功数＋最终失败数）÷已接收独立文档数，另列成功率。退避仍算处理中，启用摘要时等摘要完成才算成功。阶段有总量就显示实际计数，否则显示耗时。建议每1–2秒合并写入进度，前端约3秒轮询聚合、可见页和打开的详情。讨论时服务关闭，尚未正式导入或实施字段迁移。

延伸阅读　[DARPA 小图修复与 ZIP 数据准备](/episodic/2026/10/11/investigations/darpa/2026-10-11-image-padding-and-zip-preparation.md)

[《DARPA 本地接收、附件来源和处理进度讨论稿》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-11-local-ingestion-and-progress-proposal.md)
