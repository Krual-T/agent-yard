---
type: Research Record
title: DARPA 对标镜鉴：现有数据能否支撑关联检索
description: DARPA 数据库初查发现，801 个项目中有 569 个能通过通用 PDF 或 ERI 章节关联到文本，但该库没有有效知识库文档。现有数据足以启动关联检索开发，先要解决资料分散、版本缺失、分数混用和预算条目歧义。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/28/investigations/darpa/2026-09-28-data-readiness-audit.md
  title: DARPA 对标镜鉴：现有数据能否支撑关联检索（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-28-data-readiness-audit.md"
  title: "DARPA 对标镜鉴：现有数据能否支撑关联检索 · original-research-record"
- resource: "https://www.darpa.mil/sites/default/files/attachment/2026-09/faqs-darpa-program-perrseus.pdf"
  title: "DARPA 对标镜鉴：现有数据能否支撑关联检索 · FAQ v10，2026-09-17"
---

# DARPA 对标镜鉴：现有数据能否支撑关联检索

### 项目能找到，答案可能还在另一套表里

这次通过 `darpa_backend@71f1416` 的既有配置只读查库。801 个 Program 的 `nid` 全部唯一，779 个有摘要，788 个有正文，只有 55 个填了关键词。技术发现需要搜索原文。

排除授予类公告后，669 个项目关联 PS、SOL、SN 或 SS，642 个关联 PS 或 SOL。按解析成功且清洗文本超过 100 字符统计，559 个项目能连到通用 PDF。另有 37 份 ERI 资料、1,067 个章节。两路合并去重后覆盖全库 569/801、ERI 66/85，约为 71% 和 78%。其中包含办公室通用公告，专属正文、FAQ 和指标表还得分别检查。

Perrseus（`nid=5161`）最能说明问题。PS-26-127 和 SN-26-99 都有明确关联，通用 PDF 表却找不到它们。ERI 表里有 PS 正文的 28 个章节，足够回答部分技术目标和项目结构问题。`delivery_xlsx_md` 是加工标签。此前官网已发现 9 月 17 日的 FAQ v10，这次库查仍缺统一的附件和版本入口。

### 直接套过滤条件会漏掉什么

- SAM 映射有 1,831 行落在 0–1，5,749 行大于 1 且不超过 100，另有 9 行为空。统一要求 `match_score >= 90` 会删掉 Perrseus 两条得分 1.00 的关联。分数要按生成方法解释。
- SPCE 专属公告被标成 `office_wide_baa`。980 份通用 PDF 全标作 `main_doc`，其中还混有 FAQ 和演示稿。2,272 条 PS/SOL 仅 950 条可直接连到解析 PDF。
- 1,723 行预算映射按 PE、版本和缩写连接，445 行无候选，1,259 行单候选，19 行多候选。PB2019 的 CHIPS、CRAFT 同时出现在 ELT-01 和 ELT-02，须查原文确认列支关系再汇总。

该库 8 份知识库文档均已软删除，223 个未删除 chunk 连到有效文档后余 0。其他环境和 ES 未查。开发应先核定关系、资料身份与版本，补缺失附件，再解析和索引，用同一项目范围验证召回、上下文和引用。

延伸阅读　[DARPA 对标镜鉴：实体、标识与检索建模审阅](/episodic/2026/09/28/investigations/darpa/2026-09-28-entity-and-retrieval-review.md)

[《DARPA 对标镜鉴：现有数据能否支撑关联检索》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/28/investigations/darpa/2026-09-28-data-readiness-audit.md)
