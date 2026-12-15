---
type: Note
title: DARPA 全域实体与字段来源
description: DARPA 全域模型把项目、公告、资料版本、预算、授予及成果分开建模，关键在于逐层核定归属和来源。正式接入完成了项目、公告与文档检索，其余关系仍有待验证和实施。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/entity-model.md
  title: DARPA 全域实体与字段来源（重写前全文）
- resource: "/episodic/2026/09/28/investigations/darpa/2026-09-28-entity-and-retrieval-review.md"
  title: "DARPA 对标镜鉴：实体、标识与检索建模审阅"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA 全域实体与字段来源"
---

# DARPA 全域实体与字段来源

## 从原件确定归属

少坤要求先看全域实体和原始来源，再判断哪些数据能重新加工。项目和公告允许多对多，专属征集、活动、适用总纲、阶段再征集及修订版本各有不同含义。正文提及项目只能提供线索。不同来源版本各分配文档 UUID，再按资料组关联。FAQ 作为一份资料保留，完整清单用分页枚举，具体技术问题先跨资料发现候选，再按 ID 收窄并阅读全文。

关系库负责归属，文档和分段承载内容，ES 在召回前过滤。整本预算还需定位到章节或条目。全域字典已通过审阅，正式实现覆盖项目、公告和文档，未执行全域 DDL。

## 原始数据能支持什么

2026 年 9 月的配置库有 801 个项目。85 个 ERI 中，67 个关联非授予公告，37 个有章节，合并通用 PDF 后 66 个能找到某份解析文本。716 个非 ERI 中，602 个有关联非授予公告，501 个能连到通用 PDF，311 个有预算映射，585 个有 USAspending 映射。183 个 Current 项目中仅 113 个能连到通用 PDF。SHINE 关联的是总纲，Perrseus 虽无通用 PDF 却已有 28 节正文，标作 Presentation 的链接实际指向 FAQ v5。补采前应先盘点 OSS，再检查官网附件、正文和版本。

SAM 与 USAspending 分数混用 0–1 和 0–100，按 90 一刀切会漏掉已复核的 1.00。新闻 `program_id` 和项目目标 `target_id` 引用 nid 文本，误接内部 id 会碰撞。Grants 主表未核实时，来源命名空间和公告 ID 放在文档 metadata。

## 预算与成果的证据

6,747 条预算按 `pe_number + project_number + program_acronym + source_doc` 唯一，9,099 条叙述均可关联。按 PE、版本和缩写连接却有 19 行多候选，建议将 PE 候选与核定列支分开。非 ERI 的 1,831 行授予映射可按 `source_table/source_record_key` 找回源记录，两类 Transaction 仍缺 Award 原生父键，短订单号不足以关联。75,857 篇论文中仅 3,365 篇全文超过 100 字符，62,348 篇有致谢，可结合合同原文重新抽取。成果视图沿用了上游归属，核定时还需独立证据。

延伸阅读　[DARPA 原始数据重建审查：非 ERI 覆盖、可补资料与公开边界](/episodic/2026/09/28/investigations/darpa/2026-09-28-raw-data-rebuild-audit.md) · [DARPA 对标镜鉴：现有数据能否支撑关联检索](/episodic/2026/09/28/investigations/darpa/2026-09-28-data-readiness-audit.md) · [DARPA 全域关系模型、表结构与字段来源](/semantic/entities/projects/darpa/2026-09-28-relational-model-and-field-dictionary.md) · [DARPA 对标镜鉴实体与检索建模](/semantic/entities/projects/darpa-benchmark-retrieval-model.md)

[《DARPA 全域实体与字段来源》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/entity-model.md)
