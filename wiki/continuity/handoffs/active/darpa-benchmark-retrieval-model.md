---
type: Continuity Handoff
title: DARPA 对标镜鉴实体与检索建模
description: 恢复对标镜鉴场景的资料解析、embedding 业务 ID、文档版本与范围过滤分析及待核实数据
tags: [continuity, work, darpa, retrieval, data-model]
status: draft
generated:
  by: lifekernel-continuity/1
  at: 2026-09-28T11:00:00+08:00
sources:
  - id: owner-retrieval-context
    resource: conversation://lifekernel/2026-09-28-darpa-benchmark-retrieval
    author: human:tang-shaokun
  - id: darpa-entity-overview
    resource: https://lawftech.feishu.cn/wiki/KrtbwAq9liQmzPkfE3Dc6yuZn4e
  - id: darpa-benchmark-scenario
    resource: https://lawftech.feishu.cn/wiki/DU16wSeOBios7CkV1ZlcZfUCn6e
  - id: analysis-artifact
    resource: ../../../../research/darpa/2026-09-28-entity-and-retrieval-review.md
    author: system:jarvis
---

# DARPA 对标镜鉴实体与检索建模

2026-09-28，汤少坤说明：团队需要解析资料并完成 embedding，存入向量数据库；存储时携带业务实体 ID，让 AI 通过指定 ID 缩小检索范围。当前主要使用“对标镜鉴”场景。此次请求是分析两份文档是否合理、核实 DARPA 实体关系、面向缺少业务背景的开发者解释实体，并提供建模所需信息。没有要求实施或修改飞书文档。

## 当前产物

[实体与检索建模审阅](../../../../research/darpa/2026-09-28-entity-and-retrieval-review.md)包含 12 类实体解释、两份原文的修订建议、资料／版本／chunk 的身份区分、metadata 与工具职责、官方来源及源码证据。报告中的模型是 Jarvis 的建议，尚未经用户批准为实现方案。

只读核对远端 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend@71f1416`。现有 `knowledges.id` 即检索使用的 document_id；ES 已在 knn.filter 中使用文档范围，但 PostgreSQL metadata 不会自动进入 ES。项目、公告、预算业务 ID 到知识库文档的检索通路尚需扩展。现有 SearchRequest 的 document_ids 上限为 100。

预算模型尤其需要复查：当前 ORM 的 `darpa_program_budget_mapping` 含 `program_nid`、`pe_number`、`source_doc` 及冗余 `program_acronym`，语义仍为 PE 级；条目唯一键是 `pe_number + project_number + program_acronym + source_doc`。需要确认具体条目后才能把金额或文本关联给研究项目。

独立审阅核实：现有父级补全、邻居扩展及结果合并只按文档等条件处理，需要继续传递业务范围；空 `document_ids` 当前会取消文档过滤，业务范围为空时应直接返回状态；来源不同版本需使用独立文档 UUID，按资料组关联；工具响应需显式保留业务 metadata 与引用字段。

官方资料核实的实例：Perrseus 项目页 2026-09-28 的 FAQs 链接指向 FAQ v10（文件日期 2026-09-17）；标为 Presentation 的链接实际指向 FAQ v5。版本与材料类型需核验文件内容，不能只信链接标签。

## 2026-09-28 数据实查

用户继续询问现有数据是否实际支撑、需要补充爬取哪些资料。通过上述后端既有配置连接数据库，执行受超时约束的只读查询；未修改数据库、应用或远端文件，未查询其他环境及 ES。结果和口径保存在[数据可用性核查](../../../../research/darpa/2026-09-28-data-readiness-audit.md)。

- 实测 801 个项目、85 个 ERI；ERI 中 67 个有关联非授予公告，37 个有 ERI 章节数据；合并通用 PDF 与 ERI 章节后 66 个关联到某份解析文本，但包含通用公告，不代表 FAQ／指标全部完整。
- 980 个通用 PDF 解析行；PS／SOL 2,272 条中 950 条关联 PDF。附件登记声明的文件项远多于解析记录，需先查已有 OSS，再补抓缺失文件。
- Perrseus nid=5161，PS/SN 关联存在，file_urls 只有 HTML 入口，通用 PDF 无记录；ERI 表实际有正文 28 节。缺口是统一资料入口、FAQ 等附件及版本链路，不能说没有正文。
- SAM、USAspending 映射分数均混用 0–1 与 0–100；Perrseus reviewed 类关联为 1.00，不能统一以 >=90 过滤。SPCE 专属 BAA 被通用解析分类成 office_wide_baa，分类也不能直接用于排除。
- 按 PE+版本+缩写连接预算，有 19 行多候选，ERI 占 13 行；CHIPS、CRAFT 同时在多个 budget Project 出现，需确认真实列支关系而非任选一行。
- 本次配置库有效知识库 0、有效文档 0，8 条文档均软删除；223 条未软删除 chunks 指向这些文档。不能据此判断其他部署环境；该连接库尚无可用知识库链路。

## 后续恢复

- 用户继续讨论时先读取报告，并以其最终审阅状态为准；当前未做代码、DDL、向量重建或端到端验收。
- 若进入具体开发，以数据实查报告中的口径为基础，继续核实附件文件可读性、资料版本关系、Program→资料索引和预算条目列支语义。不要将表存在、解析状态成功或 index_status=ready 当作完整可回答性。
- 建议优先复用现有关系库、知识库文档／chunk、ES 召回前过滤和命中回查；整本预算等混合文档需要章节／条目范围，只有 document_id 不够。
- 发现候选时允许跨资料检索；确定项目后按 ID 收窄。完整 FAQ／项目列表使用枚举和分页，技术问题使用定向检索和完整证据读取。正式采用前仍需用户确认需求与实现范围。
