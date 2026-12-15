---
type: Research Record
title: DARPA 资料交付约定与后端接入
description: DARPA 首批交付约定用六张业务 CSV 和实际原件承载全部项目、六类公告及其材料，允许项目和公告独立存在。约定形成时完成了本地预导出，正文准备、附件扫描、完整导入和检索验收尚未开展。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-09-30-delivery-spec.md
  title: DARPA 资料交付约定与后端接入（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-30-delivery-spec.md"
  title: "DARPA 资料交付约定与后端接入 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/delivery-contract-v1/template/README.md?versionId=9d4e7089-c74e-4026-b81c-d651e3df34aa"
  title: "交付 README"
---

# DARPA 资料交付约定与后端接入

### 交付什么，怎样认出同一份材料

项目取 `darpa_program` 全量，公告按 `notice_type` 取 PS、SOL、SN、SS、SBIR_TOPIC、JA。六张业务 CSV 共 19 列，分别列项目、公告、材料及三者两两之间的关系。项目—公告直接采用库内两端存在且符合范围的映射。

项目保留 `nid`。公告键由 `sam_unique_id` 原值加前缀组成，SBIR_TOPIC 用 `sbir_topic:`，其余用 `sam:`。回读只去掉第一个冒号及之前的前缀。同编号记录各自保留，核实同一原件后可共用一份材料。材料用 UUIDv4，目录、关系和 `knowledges.id` 沿用同一个 ID。

首批只收 `program_page`、`notice_page`、`notice_attachment`。项目介绍取 `body` 或官网原文，公告正文取 `award_description` 或来源页面，保存为 UTF-8 Markdown。少坤说明附件当时存放在文件目录中，需扫描实物并与公告清单核对。编号对应多个候选时列出路径、候选 ID 和原因，归属核定后再收。FAQ 整份解析，ZIP 保存容器并独立登记成员。

### 怎样验收和接入

项目或公告没有对方关联时生成两类 warnings，照常解析。悬空关系、项目介绍缺失、公告正文缺失分别进入 issues。正式交付要求责任人和结论完整、`open` 为零，接受缺失须说明原因、影响并由验收人确认。附件不能顶替正文，来源打不开也要与确实无附件分开报告。

预演只读检查表头、唯一性、引用、路径、文件可读性及归属。公告关联 P1、P2，附件只涉及 P1 时，只给附件写 P1。每个材料 ID 对应一份原件，历史原件限同库同任务复用，内容改变另分 ID。

后端接入方案要求展示三张关系表的增删差异，确认后原子同步，失败保留旧关系。分段继承材料类型、项目 ID 和完整公告键，显式空范围返回空结果。正文未变时只同步过滤字段，失败则暂停该文档检索。预导出已核对数量、唯一性和引用，最终缺失数及附件归属仍待实际准备后统计。

延伸阅读　[DARPA 现有项目介绍、公告与 FAQ 原料盘点](/episodic/2026/09/30/investigations/darpa/2026-09-30-material-inventory.md) · [DARPA 全域关系模型、表结构与字段来源](/semantic/entities/projects/darpa/2026-09-28-relational-model-and-field-dictionary.md) · [DARPA 六类公告与课题导出](/episodic/2026/09/30/investigations/darpa/2026-09-30-six-type-export.md)

[《DARPA 资料交付约定与后端接入》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-09-30-delivery-spec.md)
