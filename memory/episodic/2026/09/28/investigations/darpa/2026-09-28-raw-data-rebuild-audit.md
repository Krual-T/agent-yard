---
type: Research Record
title: DARPA 原始数据重建审查：非 ERI 覆盖、可补资料与公开边界
description: 绕开 ERI 专项加工后，716 个非 ERI 项目中仍有 501 个能关联到通用 PDF，足以从原始资料重建技术检索。项目专属附件、预算归属、合同关系和成果全文的缺口决定了哪些问题能答到什么程度。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/28/investigations/darpa/2026-09-28-raw-data-rebuild-audit.md
  title: DARPA 原始数据重建审查：非 ERI 覆盖、可补资料与公开边界（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-28-raw-data-rebuild-audit.md"
  title: "DARPA 原始数据重建审查：非 ERI 覆盖、可补资料与公开边界 · original-research-record"
- resource: "https://www.darpa.mil/research/programs/shine"
  title: "SHINE 官网"
- resource: "https://www.darpa.mil/sites/default/files/attachment/2026-08/shine-program-overview.pdf"
  title: "20 页项目介绍"
- resource: "https://www.darpa.mil/sites/default/files/attachment/2026-09/darpa-program-shine-faqs.pdf"
  title: "9 页 FAQ"
- resource: "https://www.darpa.mil/research/programs/smart-rbc"
  title: "官网"
- resource: "https://www.darpa.mil/sites/default/files/attachment/2025-11/darpa-program-smart-rbc-faq.pdf"
  title: "DARPA 原始数据重建审查：非 ERI 覆盖、可补资料与公开边界 · FAQ"
- resource: "https://www.darpa.mil/sites/default/files/attachment/2025-10/smart-rbc-program-overview.pdf"
  title: "项目介绍"
- resource: "https://www.darpa.mil/research/programs/intrinsic-market-resilience-imr"
  title: "IMR 官网"
- resource: "https://open.gsa.gov/api/get-opportunities-public-api/"
  title: "Get Opportunities API 文档"
---

# DARPA 原始数据重建审查：非 ERI 覆盖、可补资料与公开边界

少坤想知道，放下既有 ERI 交付里的摘要、分类、分数和审核标签，能否从原始资料重新建立可信关系。这次通过 `darpa_backend@71f1416` 配置只读查库，抽看 OSS 原件和官方网站，重点看 716 个非 ERI 项目。

### 七成项目有 PDF，具体能读到什么

602 项关联非授予公告，577 项关联 PS/SOL，501 项能连到解析成功且清洗文本超过 100 字符的通用 PDF。183 个 Current 项目中只有 113 个达到这项条件。全库按 `posting_date` 落在 2026 年的 63 条 PS/SOL 中仅 6 条有 PDF，980 条通用 PDF 的转换时间却都集中在 2025 年 12 月 16–17 日。发布日期字段也可能反映更新。此次全库有 PDF 的项目为 557，初查为 559，两次查询未共用快照，差异原因未明。

- SHINE 只有 20 页适用总纲，官网另有专题 `DARPA-PA-25-07-06`、20 页项目介绍和更新至 9 月 25 日的 9 页 FAQ。
- Smart-RBC 已有 21 页、约 5.2 万字符的征集正文，仍缺官网 FAQ 和活动资料。
- IMR 库内只有两条特别通知，官网已列出 9 月 25 日发布的 `DARPA-PS-26-138`。RSS Capstone 同号旧记录有正文，新记录却只有 HTML。

### 哪些原料值得复用

非 ERI 的 1,940 行非授予公告映射中有 1,816 行自动匹配。可保留来源 ID 和原件，用官网链接、文件内编号和修订说明重新确认归属。抽样读到了 DOCX、ZIP、PDF、Markdown 和 HTML，文件可用率仍需逐份盘点。

6,747 个预算条目的四字段键唯一，9,099 条叙述均能连接，项目映射却只到 PE。1,831 行本地 USAspending 映射都能用原生键找到唯一源记录，仍要核实项目关系。成果关联中有 4,807 行能找到论文，只有 335 行全文超过 100 字符。致谢适合找资助线索，实验表现需要读全文。

当时建议先选跨办公室、年代和资料状态的 15–20 个项目试做，补官网与 SAM 附件、版本、解析和引用，逐题检查能否发现、取得、定位、确认归属并回答。经费与成果按问题补采。未公开考核和已撤下的历史资料仍可能缺失。

延伸阅读　[DARPA 对标镜鉴：实体、标识与检索建模审阅](/episodic/2026/09/28/investigations/darpa/2026-09-28-entity-and-retrieval-review.md) · [DARPA 对标镜鉴：现有数据能否支撑关联检索](/episodic/2026/09/28/investigations/darpa/2026-09-28-data-readiness-audit.md)

[《DARPA 原始数据重建审查：非 ERI 覆盖、可补资料与公开边界》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/28/investigations/darpa/2026-09-28-raw-data-rebuild-audit.md)
