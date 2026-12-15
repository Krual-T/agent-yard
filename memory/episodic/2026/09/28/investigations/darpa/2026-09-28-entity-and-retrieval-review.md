---
type: Research Record
title: DARPA 对标镜鉴：实体、标识与检索建模审阅
description: DARPA 检索建模审阅建议分开管理业务对象、来源记录、资料版本和检索片段，复用现有关系库与知识库。项目和条目范围需要贯穿召回、上下文扩展与引用，完整列举、单点问答和预算统计分别处理。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/28/investigations/darpa/2026-09-28-entity-and-retrieval-review.md
  title: DARPA 对标镜鉴：实体、标识与检索建模审阅（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-28-entity-and-retrieval-review.md"
  title: "DARPA 对标镜鉴：实体、标识与检索建模审阅 · original-research-record"
- resource: "https://lawftech.feishu.cn/wiki/KrtbwAq9liQmzPkfE3Dc6yuZn4e"
  title: "数据全景"
- resource: "https://lawftech.feishu.cn/wiki/DU16wSeOBios7CkV1ZlcZfUCn6e"
  title: "场景与问题清单"
- resource: "https://www.darpa.mil/about"
  title: "DARPA 组织与资助方式"
- resource: "https://www.darpa.mil/about/offices/contracts-management"
  title: "CMO 的授予工具"
- resource: "https://www.usaspending.gov/data/Federal-Spending-Guide.pdf"
  title: "DARPA 对标镜鉴：实体、标识与检索建模审阅 · USAspending Federal Spending Guide"
- resource: "https://www.gsa.gov/about-gsa/newsroom/news-releases/gsa-systems-switch-to-unique-entity-id-sam-on-april-4-2022-03162022"
  title: "GSA 说明"
- resource: "https://www.darpa.mil/research/opportunities/baa"
  title: "官方 BAA 说明"
- resource: "https://comptroller.war.gov/Portals/45/Documents/defbudget/FY2027/budget_justification/pdfs/03_RDT_and_E/RDTE_Vol1_DARPA_MasterJustificationBook_PB_2027.pdf"
  title: "PB2027，PDF 第 149–150 页"
- resource: "https://github.com/fedspendingtransparency/usaspending-website/wiki"
  title: "USAspending 数据发布说明"
- resource: "https://open.gsa.gov/api/acquisition-subaward-reporting-api/"
  title: "DARPA 对标镜鉴：实体、标识与检索建模审阅 · GSA Subaward API"
- resource: "https://open.gsa.gov/api/get-opportunities-public-api/"
  title: "DARPA 对标镜鉴：实体、标识与检索建模审阅 · GSA Opportunities API"
- resource: "https://sam.gov/fpds"
  title: "SAM 官方迁移说明"
- resource: "https://www.darpa.mil/research/programs/perrseus"
  title: "Perrseus 项目页"
- resource: "https://www.darpa.mil/sites/default/files/attachment/2026-09/faqs-darpa-program-perrseus.pdf"
  title: "DARPA 对标镜鉴：实体、标识与检索建模审阅 · FAQ Version 10"
- resource: "https://www.darpa.mil/sites/default/files/attachment/2026-08/perrseus-faqs.pdf"
  title: "DARPA 对标镜鉴：实体、标识与检索建模审阅 · FAQ Version 5"
---

# DARPA 对标镜鉴：实体、标识与检索建模审阅

### 从用户的问题选择入口

审阅《DARPA 项目数据全景》和《对标镜鉴：检索主线与问题清单》时，最重要的取舍是保留 Program 这个组织证据的入口，同时允许从技术术语、公告编号、已知文档或经费问题直接进入。技术发现可跨授权资料搜索，再反查项目。询问某个指标可以搜片段，询问全部 FAQ 澄清则要分页读完适用问答。

项目用 `program_nid` 关联，对应官网 `nid`，与数据库自增 `id` 分开。另存公告业务编号、来源 notice ID、资料版本及其章节和 chunk。正文、FAQ、幻灯片各有自己的版本组，每个保留的版本使用独立 `document_id`。当时 Perrseus 官网页面的 FAQs 指向 9 月 17 日的 v10，Presentation 却指向 8 月 31 日的 FAQ v5。判断类型和有效版本要读文件、核对替代与补充关系。

### 经费和成果需要自己的关联规则

研究项目可以跨预算 PE 迁移。PB2027 的 SPCE 在 0602025E／MSL-02，原属 0602716E／ELT-02。已有映射缺 `project_number`，按 PE、版本和缩写只能找候选。金额应落到具体条目，带财年、版本、金额性质和单位。Award、Transaction、Subaward 各留来源原生键，交易变化额可能为零或负数。成果允许关联多个项目，新闻和由它生成的时间轴事件共用一份依据。

### 复用后端时最容易漏掉的地方

`darpa_backend@71f1416` 已有文档 UUID、父子 chunk 和 ES 召回前过滤。建议先由关系库选出授权且有效的文档，再让关键词和向量检索共同限定范围。混合预算书还要限定条目，补父章节、读邻居、合并结果时都不能带入相邻项目。

当时 `document_ids=[]` 会取消文档限制，空范围须直接返回缺失状态。接口上限为 100 份文档，更大集合要在服务内完整处理。ES 写入和返回结构都需显式增加业务字段、版本和原文位置。新版解析或索引未就绪时应说明进度，引用旧版须标明版本。

独立技术复核通过了逻辑模型与复用建议。运行库约束、代码改造、向量重建和端到端验收仍待完成。

[《DARPA 对标镜鉴：实体、标识与检索建模审阅》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/28/investigations/darpa/2026-09-28-entity-and-retrieval-review.md)
