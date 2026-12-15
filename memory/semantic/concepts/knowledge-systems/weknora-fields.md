---
type: Research
title: WeKnora 知识库数据库字段手册
description: WeKnora 将原件、资料、可编辑片段、检索索引和 Wiki 页面分层保存，各自有独立的版本与生命周期。复现其表格分析能力只需原件、说明片段和 DuckDB，若要追溯历史证据或管理结构化列字典，则需另外设计存储。
tags:
- AI4SS
- WeKnora
- 数据库
- 知识库
- Wiki
- schema
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/knowledge-systems/weknora-fields.md
  title: WeKnora 知识库数据库字段手册（重写前全文）
- resource: "https://github.com/Tencent/WeKnora/tree/e3fb2335bf3f8cadd32142380c60b2677a27bf99"
  title: "Tencent/WeKnora 固定源码提交 e3fb2335"
---

# WeKnora 知识库数据库字段手册

我对照 `Tencent/WeKnora@e3fb2335` 的 PostgreSQL 迁移、Go 模型和实际读写代码，梳理了知识库及直接支撑它的 28 张表、407 个数据库列。这个范围按完整执行该提交的迁移计算，未连接线上实例。部署时还要查实际迁移版本，因为自动迁移可以关闭，迁移失败后应用也可能继续启动。判断列约束和索引看 SQL，判断配置如何生效看调用代码，两者在默认值、JSON 键名和可空性上都有差异。

## 从原件到检索结果

`knowledge_bases` 分别控制向量、关键词、Wiki 和图谱四条管线。`knowledges` 保存资料身份、原件引用、逻辑目录和处理状态。文件通过 `resources` 获得稳定引用，同一份文件可由消息和资料共同持有，解除最后一项绑定后才考虑回收。会话临时附件另存解析缓存，给知识库或 Agent 置星也不会把对话存成资料。

上传文件初始为 `pending`、禁用。主解析产出可用片段后进入 `finalizing`，等 Wiki 等增强任务的待办计数归零才转为 `completed`。`chunks` 保存正文及衍生内容，检索开关另行决定是否建索引。使用外部检索引擎时可以没有 PostgreSQL 的 `embeddings` 表。

## 要恢复哪一版内容

`file_hash` 标识原件字节，`attempt` 区分解析轮次，`content_revision` 跟踪片段人工编辑。重解析可替换片段和索引。手改正文会清空原件定位，索引同步失败仍保留修改后的正文。片段历史能恢复文字和启用状态，缺少原件定位和图片元数据。

Wiki 按 `slug` 合并多份资料的贡献，从正文链接、反链和共同来源计算页面网络。实体关系抽取另走图存储接口。页面内容变化才递增 `version`，回滚也生成新版。历史快照缺少来源资料、证据片段、链接和目录信息。自动生成版本超过 50 版窗口即可裁剪，所有来源都受 200 版窗口限制。要重现某一版的证据链，需另存当时的引用关系。

## 表格分析需要持久化什么

CSV、Excel 原件留在文件存储。模型读取表结构和前 10 行样本，生成 `table_summary` 和 `table_column` 两个片段，全部列说明合在后者。`data_schema` 要求两者齐备。`data_analysis` 验权后把原件装入内存 DuckDB，通过临时视图 `dataset` 执行受限的单表 `SELECT`。CSV 默认全部按字符串装载，数值计算要处理类型转换。复现这套能力无需新增 PostgreSQL 数据表，跨资料查询和可编辑的结构化列字典则需另行设计。

[Tencent/WeKnora 固定源码提交 e3fb2335](https://github.com/Tencent/WeKnora/tree/e3fb2335bf3f8cadd32142380c60b2677a27bf99)

[《WeKnora 知识库数据库字段手册》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/knowledge-systems/weknora-fields.md)
