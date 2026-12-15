---
type: Technical Note
title: DATGS Wiki 的生成链路、并发与冲突
description: DATGS 的原文索引、整篇导读和 Wiki 各有独立的构建进度。导读与 Wiki 共用带证据的分节摘要，主题抽取还要重读原文，发布时再结合旧页、证据和版本决定如何更新。
tags:
- datgs
- ai4ss
- wiki
- concurrency
- knowledge-base
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md
  title: DATGS Wiki 的生成链路、并发与冲突（重写前全文）
- resource: "/episodic/2026/11/17/reviews/datgs/2026-11-17-wiki-v090-review.md"
  title: "DATGS develop 与 WeKnora v0.9 的 Wiki 生命周期审阅"
- resource: "/episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md"
  title: "DATGS 后端 PR1098：Wiki 内核对齐意图复审"
- resource: "/episodic/2026/11/06/datgs-delivery.md"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障"
- resource: "/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md"
  title: "DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）"
- resource: "/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/darpa%E5%AD%97%E6%AE%B5%E6%89%8B%E5%86%8C.md"
  title: "DARPA 知识库数据库字段手册"
- resource: "/episodic/2026/11/25/ai4ss-wiki.md"
  title: "AI4SS 蓝藻开题报告的 Wiki 批次失败与重试恢复"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2"
- resource: "/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E5%AE%9E%E7%8E%B0%E8%AE%BE%E8%AE%A1.md"
  title: "AI4SS知识库用例的API、Service与Repository设计"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/commit/4832b9716ed926b960f28f995bd378069c3a4992"
  title: "9月21日Shaokun.Tang引入自部署与云端PaddleOCR-VL解析器"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/d781efc620d68522cd66232fba3c1cc39bdb01f6/app/modules/agent/applications/ai4ss/knowledge/processing_service.py"
  title: "11月6日知识库v2首次实现已复用本地附件解析并拒绝图像与VLM配置"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/c61d4b1417ac19b7e80df054bc9e6145f56ab8b8/app/modules/agent/applications/ai4ss/knowledge/originals_parser.py"
  title: "11月20日陈泽引入originals链时直接调用PdfLocalProvider"
- resource: "conversation://codex/01a20c6d-60e8-7473-95df-2745b14b5f72"
  title: "本人记得开发过OCR，追问是否被修改以及此前要求复用DARPA的执行情况"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/5f89f260ba8cb98ebd407d7e66a07991c08177af/app/modules/agent/applications/ai4ss/knowledge/originals_service.py"
  title: "11月24日固定develop只读核查；新原文入库、共享摘要与profile/Wiki独立构建"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/blob/5c6b87b451a25818415bafd39ac136101e8cd073/src/components/ai4ss/OriginalLibrary.tsx"
  title: "原文列表使用originals入口；分块数、已发布卡片和文件状态与会议截图对应"
- resource: "conversation://codex/01a1e2e1-ce4a-7e20-9c22-f8df4be6d34b"
  title: "要求对齐WeKnora的实际内核机制并确认开始实现，排除同义入口及逐字段照搬"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1098"
  title: "Wiki批次身份归一、证据驱动融合、目录、撤回和持久收尾"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1429"
  title: "完整空间图谱、Wiki配置、显式重建与处理轮询"
- resource: "conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6"
  title: "11月6日跨日复盘中要求深入了解Wiki怎样生成"
- resource: "conversation://codex/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed"
  title: "11月7日要求修正并直接以DARPA现成生成器为基线迁入"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1001"
  title: "DARPA分层Wiki生成器直接迁入与验证"
- resource: "https://developers.llamaindex.ai/python/framework-api-reference/response_synthesizers/tree_summarize/#treesummarize"
  title: "DATGS Wiki 的生成链路、并发与冲突 · LlamaIndex TreeSummarize"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/ce647143fd6f87e56606c384664e5d0f020f87b9/docs/architecture/AI4SS_KNOWLEDGE_WIKI.md"
  title: "后端Wiki架构"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/ce647143fd6f87e56606c384664e5d0f020f87b9/docs/experience/20261116_wiki_incremental_maintenance.md"
  title: "维护经验"
- resource: "https://obsidian.md/help/plugins/graph"
  title: "Obsidian图谱"
- resource: "https://obsidian.md/help/plugins/outgoing-links"
  title: "未链接提及"
- resource: "https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/"
  title: "Map/Reduce方法"
---

# DATGS Wiki 的生成链路、并发与冲突

### 从原文到导读和主题卡

少坤与陈泽交接时看到的原文列表走 `/originals`。在后端 `develop@5f89f260` 中，原件解析后形成不可变版本，正文约每 1600 字符切块，保留页码、资产和解析缺口。可读原文自动进入后续处理。原文分块独立写入 PostgreSQL 词法和向量索引，导读与 Wiki 另行构建。

`IngestAgent` 每批最多读 6000 字符、8 个片段，逐批保存检查点。模型按小节提取主张，附证据编号、分块、页码和原句。代码按原文顺序汇集全部主张，同次构建通过锁和缓存共享结果，随后两条分支可以并行。

- **整篇导读**由模型概括文档定位、类型、关键词、适用问题、范围和阅读提纲。相邻同标题要点归节后只取前 40 节、每节前 6 条。用 41 节、每节 7 条实测，入模共 240 条。后段独有结论容易遗漏，按 token 预算分层归纳并保留出处映射的方案尚未实施。
- **Wiki** 将完整分节要点渲染成来源摘要页，另读正文提取实体、概念和方法，核验引文，再按对象与适用范围归组。图片、表格和图注块会跳过，误标为正文的表格仍可能进入。

### 并发与发布冲突

原文链召回旧卡，对照完整旧文与新证据决定新建、补证、维持或暂缓。补证保留原正文。发布复查任务租约、解析版本、旧页版本及证据归属，冲突后重读重做规划。人工编辑遇到 `409` 时，旧版编辑器保留草稿，加载最新版后仍需手工合并。

此前按 WeKnora 机制改造的资料链默认同空间每批 5 份、最多 4 批在途，同一主题每批融合一次。正文双链与同来源关系分开计算，开发库 5 个有效空间的 181 页原有出链为零，按来源可投影出 172 条边。

### 解析器要单独核对

PR1001 迁入了 DARPA 分层生成器，OCR 当时遗漏。上述原文版本用 PyMuPDF，纯图片 PDF 实测零分块。后续开发机任务分支接入 PaddleOCR-VL 处理 PDF 和图片、AnyDoc 处理 Office，补齐检索投影后真实 PDF 和 DOCX 均完成索引、导读和 Wiki。

[9月21日Shaokun.Tang引入自部署与云端PaddleOCR-VL解析器](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/commit/4832b9716ed926b960f28f995bd378069c3a4992) · [原文列表使用originals入口；分块数、已发布卡片和文件状态与会议截图对应](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/blob/5c6b87b451a25818415bafd39ac136101e8cd073/src/components/ai4ss/OriginalLibrary.tsx)

延伸阅读　[补齐检索投影后，真实PDF和DOCX的索引、导读及Wiki恢复](/episodic/2026/11/24/ai4ss-index.md) · [最新develop的存储、权限版本、并发、双层ingest、向量与Agent接口核查](/semantic/entities/projects/datgs/2026-11-19-wiki-storage-ingest-agent/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [晚间开发机已启动DARPA解析实现，配套develop PR待评审合入](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md) · [AI4SS与WeKnora在相同输入和事件下的Wiki内核机制对照](/semantic/entities/projects/datgs/ai4ss/2026-11-16-weknora-wiki-comparison/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《DATGS Wiki 的生成链路、并发与冲突》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md)
