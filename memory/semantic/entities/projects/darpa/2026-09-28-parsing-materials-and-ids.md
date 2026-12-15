---
type: Research Record
title: DARPA 原始材料解析清单与关联 ID
description: DARPA 原始材料重解析方案用项目、公告来源记录、资料版本和片段四层身份连接原件与检索结果。Smart-RBC 的实例展示了如何区分正式征集、活动通知、官网直链资料及文中提及的其他项目。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/darpa/2026-09-28-parsing-materials-and-ids.md
  title: DARPA 原始材料解析清单与关联 ID（重写前全文）
---

# DARPA 原始材料解析清单与关联 ID

少坤要求先建立全域关系模型，再安排原始材料重解析。已有原件可以复用，旧解析不计入这轮完成度。早期清单提出了材料范围和关联字段，未实施采集、数据库或索引改造。后来整体设计也放弃了按单个 FAQ 问题固定切片的约定。

## 从原件到检索结果

技术对标优先读项目介绍、专属征集、办公室总纲、FAQ、修订、说明会材料和技术附件。简短公告正文也可能有独立信息。按实际内容识别材料，保留扫描页、关键图表、工作表、单位和脚注。预算、授予和成果材料随经费、承研方和成果问题扩展，金额、交易和完整名单用结构化查询。

原件存文件或对象存储。关系库登记来源、版本、替代或补充关系及归属依据，向量索引保存可检索正文或回读键。每个片段带 `knowledge_base_id`、`document_id` 和 `chunk_id`。同一资料各版本分别登记，用 `document_family_id` 归组。差分修订可能要与正文合读，FAQ 更新也不会替代征集正文。

项目取 `darpa_program.nid`，公告取 `sam_unique_id`，征集业务编号另存。混合预算文件的片段要带 `budget_item_id`，单凭 PE 无法定位条目。Award 沿用来源系统和原生键。片段只挂有依据的项目，归属补齐后若文本未变，通常只需更新过滤字段。当时后端不会自动把 PostgreSQL 中任意 metadata 写入 ES，验收要实际测试过滤、命中回读和父级补全是否都限定在同一范围。

## Smart-RBC 为什么需要多对多关系

Smart-RBC 在既有库中的 `nid` 为 4425。官网同时链接正式征集 `DARPA-PS-26-02`、活动通知 `SN-25-108`、6页 FAQ 和20页项目介绍。FAQ 首页指明征集编号，第1问提到的 `HR001126S0003` 是替代征集，第16问说明 RBC-Factory 是独立项目。关系要区分专属、活动、适用总纲和单纯提及。

查某个技术问题可限定项目和适用文档版本后检索，回读原文并给出页码与问题号。问全部 FAQ 则按完整解析结构枚举。该次核读取得了官网直链文件，SAM 动态页只返回页面外壳，第三方镜像中的征集 PDF 也无法补全官方附件清单和版本历史。

延伸阅读　[DARPA 全域关系模型、表结构与字段来源](/semantic/entities/projects/darpa/2026-09-28-relational-model-and-field-dictionary.md) · [DARPA 对标镜鉴：实体、标识与检索建模审阅](/episodic/2026/09/28/investigations/darpa/2026-09-28-entity-and-retrieval-review.md) · [DARPA 原始数据重建审查：非 ERI 覆盖、可补资料与公开边界](/episodic/2026/09/28/investigations/darpa/2026-09-28-raw-data-rebuild-audit.md)

[《DARPA 原始材料解析清单与关联 ID》的完整记录和引用](/archive/records/semantic/entities/projects/darpa/2026-09-28-parsing-materials-and-ids.md)
