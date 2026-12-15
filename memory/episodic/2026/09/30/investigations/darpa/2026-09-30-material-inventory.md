---
type: Research Record
title: DARPA 现有项目介绍、公告与 FAQ 原料盘点
description: DARPA 原料盘点找到了项目正文、公告说明和附件登记，项目官网独立文件的覆盖仍待核实。交付按发布入口分四类，FAQ、演示等用途可以和附件身份同时成立。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/30/investigations/darpa/2026-09-30-material-inventory.md
  title: DARPA 现有项目介绍、公告与 FAQ 原料盘点（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-30-material-inventory.md"
  title: "DARPA 现有项目介绍、公告与 FAQ 原料盘点 · original-research-record"
---

# DARPA 现有项目介绍、公告与 FAQ 原料盘点

## 先分清文件从哪里来、用来做什么

少坤要求盘点已有原料，旧解析结果只用来辨认内容。DARPA 后端当时连接的库里没有按 `program_overview`、`notice`、`faq` 分设的材料表。交付最终按发布入口区分 `program_page`、`notice_page`、`notice_attachment`、`program_file`。一份 FAQ 可以是公告附件，也可以由项目官网直接发布。项目介绍 PDF 或 PPT 与网页正文应分别保留，即使标题都有 overview，内容也可能不同。

## 库里已有多少原料

同一只读快照中，`darpa_program` 有 825 个项目，812 个 `body` 非空且超过 100 字符，803 个有 `summary`。Smart-RBC、Perrseus、SHINE 的正文样本分别有 1,122、2,989、1,303 字符。项目介绍可从 `body` 取，中文摘要等加工字段另存。

`sam_opportunity` 中 PS、SOL、SN、SS 共 4,489 条，均有来源链接。4,285 条 `award_description` 非空，3,903 条超过 100 字符。抽查 Smart-RBC 和 SHINE 相关公告，确认这个字段也保存征集目标和技术方向，完整要求还要查原页与附件。

1,951 条公告的 `attachments_json.files[]` 共登记 10,103 项，包含版本、副本和页面文件。另有 387 条 `file_urls.html_url`，相应 `file_urls` 中没有 `files`。文件名命中 298 项 FAQ/Q&A，涉及 176 条公告，含办公室通用问答和历史版本。抽查两版 MTO Office-Wide BAA FAQ 和一份 ASSERT FAQ，均读到 PDF 文件头，尚未全量下载、去重或核实归属。旧解析里四份有问答内容的文件仍标作 `main_doc`，按旧分类会漏检。

## 交付时容易丢失的信息

825 个项目都有 `title` 和 `full_name`，其中 613 个两列不同，要分别导出。42 个缺 `view_node`，33 条公告缺 `funding_opportunity_id`，留空登记补查。

项目官网独立文件还没找到统一清单。`source_evidence` 有零星文件线索，15 条 `body` 提及文件扩展名，原件是否下载仍待核实。报告、加工知识和成果表中的链接也要先辨认来源。

延伸阅读　[DARPA 资料交付约定与后端接入](/semantic/entities/projects/darpa/2026-09-30-delivery-spec.md)

[《DARPA 现有项目介绍、公告与 FAQ 原料盘点》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/30/investigations/darpa/2026-09-30-material-inventory.md)
