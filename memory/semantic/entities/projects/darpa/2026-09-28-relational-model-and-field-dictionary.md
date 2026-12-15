---
type: Research Record
title: DARPA 全域关系模型、表结构与字段来源
description: DARPA 全域模型围绕项目、来源记录和具体版本的资料组织关系，项目归属、适用范围和资助关系各自保留证据。方案复用了现有业务表和知识库，完成了字段与关系设计及独立复审，尚未实施数据库和索引改造。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-09-28-relational-model-and-field-dictionary.md
  title: DARPA 全域关系模型、表结构与字段来源（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-28-relational-model-and-field-dictionary.md"
  title: "DARPA 全域关系模型、表结构与字段来源 · original-research-record"
- resource: "https://www.darpa.mil/research/programs"
  title: "DARPA 全域关系模型、表结构与字段来源 · DARPA Programs"
- resource: "https://sam.gov/"
  title: "DARPA 全域关系模型、表结构与字段来源 · SAM.gov"
- resource: "https://open.gsa.gov/api/get-opportunities-public-api/"
  title: "DARPA 全域关系模型、表结构与字段来源 · GSA Opportunities API"
- resource: "https://www.grants.gov/"
  title: "DARPA 全域关系模型、表结构与字段来源 · Grants.gov"
- resource: "https://www.darpa.mil/about/budgets-testimony"
  title: "DARPA 全域关系模型、表结构与字段来源 · DARPA Budgets and Testimony"
- resource: "https://www.usaspending.gov/"
  title: "DARPA 全域关系模型、表结构与字段来源 · USAspending"
- resource: "https://api.usaspending.gov/docs/endpoints"
  title: "API 文档"
- resource: "https://open.gsa.gov/api/acquisition-subaward-reporting-api/"
  title: "DARPA 全域关系模型、表结构与字段来源 · SAM Subaward API"
- resource: "https://discover.dtic.mil/"
  title: "DARPA 全域关系模型、表结构与字段来源 · DTIC"
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-28-parsing-materials-and-ids.md"
  title: "DARPA 全域关系模型、表结构与字段来源 · original-research-record"
- resource: "https://www.darpa.mil/research/programs/smart-rbc"
  title: "DARPA 全域关系模型、表结构与字段来源 · Smart-RBC"
- resource: "https://sam.gov/opp/a0160217c997497c897c3320db9dcb7f/view"
  title: "DARPA 全域关系模型、表结构与字段来源 · PS-26-02"
- resource: "https://sam.gov/opp/81a3df4c381b43c58b2e9b83f56b747d/view"
  title: "DARPA 全域关系模型、表结构与字段来源 · SN-25-108"
- resource: "https://www.darpa.mil/sites/default/files/attachment/2025-11/darpa-program-smart-rbc-faq.pdf"
  title: "官方 FAQ PDF"
- resource: "https://www.darpa.mil/sites/default/files/attachment/2025-10/smart-rbc-program-overview.pdf"
  title: "官方介绍 PDF"
- resource: "https://everglade.com/wp-content/uploads/DARPA-PS-26-02.pdf"
  title: "第三方镜像"
- resource: "https://www.darpa.mil/news/2016/xs1-program-access-space-phase-2"
  title: "XS-1 二期官方公告说明"
- resource: "https://www.darpa.mil/research/opportunities/disruptioneering"
  title: "DARPA 全域关系模型、表结构与字段来源 · Disruptioneering"
- resource: "https://www.darpa.mil/research/programs/shine"
  title: "DARPA 全域关系模型、表结构与字段来源 · SHINE"
---

# DARPA 全域关系模型、表结构与字段来源

### 从项目找到原始材料

在后端 `71f1416` 核查中，最容易造成错误归属的是混用身份。项目主要用 `darpa_program.nid` 关联，研究主题表则引用内部 `id`。新闻里的项目值 `15` 按 nid 连接到 SAHARA，按 id 会误连 RTA。SAM 单条公告用 `sam_unique_id`，业务编号 `funding_opportunity_id` 可以重复。项目与公告多对多，专属征集、活动、总纲和提及分别核定，匹配分数用于发现候选。

方案建议复用 `knowledges.id` 标识一份资料的具体版本，新增项目—资料、公告—资料、资料间关系和资料—业务来源四张映射表。官网直发资料可以绕过公告。Grants.gov 公告身份先按来源系统和原始 ID 存入 `source_notice_refs`，核实对应 SAM 记录后再建立 SAM 关系。

正文、FAQ 和演示稿各自成版本组。新版另用 ID，重解析原版本沿用 ID，替代与补充关系分别保存。FAQ 按资料处理。多项目预算书要定位到条目或页段，整书向量只能支持整书范围的筛选。

### 资金与成果怎样归属

预算按 PE、预算 Project、条目逐层展开，来源键包含出版版本 `source_doc`。原项目映射只到 PE，建议增加可空的 `budget_item_id`，分别约束 PE 候选和已定位条目，允许同一项目在同一 PE 下关联多个条目。共享条目不自动平分或重复累计。各层金额通常用百万美元，汇总表用千美元，Actual、Enacted、Request 取原表列义。

USAspending 授予按来源表和完整原生键连接。运行库两类交易均缺父授予外键，短合同号和论文致谢资助号需进一步核定。累计承诺、实际支出、合同上限和单次承诺增减分开计算。机构用 UEI 识别，主承研、支持服务、分包和参会分别表达。

论文与专利可扩展 `project_outputs` 支持多项目归属。技术报告已有 466 条记录、608 条项目映射及独立查询入口，继续沿用专表。旧查询中按分数或短号归并的路径仍需改造。此次设计未执行迁移、重爬、解析或索引更新。

[《DARPA 全域关系模型、表结构与字段来源》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-09-28-relational-model-and-field-dictionary.md)

9月28日核读Smart-RBC官网直链FAQ时，首页所列DARPA-PS-26-02是对应征集，第1问提及的HR001126S0003是替代征集，第16问明确RBC-Factory是独立项目，SAM动态页当时未能提供完整附件清单和版本历史。 [DARPA 原始材料解析清单与关联 ID（合并前）](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/semantic/entities/projects/darpa/2026-09-28-parsing-materials-and-ids.md)
