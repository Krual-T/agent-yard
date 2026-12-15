---
type: Note
title: "DARPA 材料交付契约与身份映射"
description: "六张清单、文档身份、直接归属和缺失验收要求"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:41:11+08:00"
sources:
  - id: delivery-contract
    resource: /semantic/entities/projects/darpa/2026-09-30-delivery-spec.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA 材料交付契约与身份映射

此页维护 2026-09-30 确认、后续接入继续采用的身份与交付约定。[交付 README](s3://lifekernel/data/wiki/darpa/research-202610/delivery-contract-v1/template/README.md?versionId=9d4e7089-c74e-4026-b81c-d651e3df34aa)是字段和校验入口，[后端接入说明](/semantic/entities/projects/darpa/2026-09-30-delivery-spec.md)保存实现依据。实际材料已交付、接入器已实现并完成正式批次处理；早期“材料为空、未开发导入器”的状态已由[导入结果](/semantic/entities/projects/darpa/knowledge/import-status.md)替代。

## 身份、正文与关系

document_id 采用 UUIDv4，首次登记分配、同一原件补交复用；用户要求 README 的 UUID 说明只写 Python 标准库，现保留 `str(uuid.uuid4())`，已移除示例、位数、variant 和正则的长篇解释。详细格式契约仍见主规范。README 各 CSV 的字段分别标明“数据库已有／本次生成或核定／清单引用”，已有数据逐项写出具体 `表名.字段名` 与必要转换，避免把已有 ID、关系线索和本次建立的材料关系混称为现成数据库字段。program_nid 为源 nid 正整数文本；notice_key 对 SBIR_TOPIC 为 sbir_topic: 加 sam_unique_id 原值，其余五类为 sam: 加原值。SBIR 的数据库 ID 不宣称是官网原生 ID。发现格式、身份或引用错误时，拒收整包。资料缺失时接收并登记。解析和范围定位问题逐文件报告。离线导入不能证明源字段已完整导出、关系语义真实或附件盘点完整；这些由准备人员对照来源核定。实现进展以导入结果和接入说明为准。

用户随后明确公告正文要 Markdown、不要 HTML：notice_page 一律交付 UTF-8 .md，源 HTML 在准备阶段转换，保留正文结构、表格信息与链接，不摘要／翻译／改写、不仅更名后缀。README、主规范和当前交付 ZIP 同步更新，格式检查对 notice_page 要求 .md 与 UTF-8；项目官网介绍格式未在这次要求中调整。

programs 为 program_nid/title/full_name/source_url；notices 为 notice_key/notice_number/title/notice_type/source_url；documents 为 document_id/title/document_type/source_url，三张 links 各两个 ID。公告附件中的 FAQ 和介绍 PDF 仍为 notice_attachment。源字段统一“有就填，缺失由预演列出”；项目／公告正文可由 ID 回库，文件链接保留实际下载入口。向量 program_nids/notice_ids 来自两张直接材料关系表，同文档 chunk 继承文档级 ID；notice_ids 保留完整 notice_key。两组 ID 可以只有一组有值，项目／公告允许独立检索；定位信息由解析器生成。

用户认为 links 的 status/evidence 冗余，并进一步质疑 relation_type/scope_locator 的可靠来源，明确先预演排查再交付。当前三张表只有 program_nid/notice_key、document_id/program_nid、document_id/notice_key 两端 ID；文档类别用 document_type，定位信息留到解析阶段。源关系引用缺失记录时进入 issues，排查结论保留 details；issues.status 表达问题处理状态。正式交付的三张 links 为本任务完整关联集合，撤销关系从表内移除；导入预演与本任务已接收关系比较增删差异，操作者确认后原子同步，失败不改变旧关系，其他任务不受影响。主实体和原件不因缺行删除。项目—公告关系按用户要求直接采用数据库现有映射，预演检查范围、引用及重复组合；旧全域模型中的关系审核字段不再作为交付清单要求。

实际附件以真实文件盘点为准，数据库 `attachments_json.files[]` 提供文件名／链接线索。只有取得实际材料才分配 document_id；未取得正文在缺失表登记项目／公告 ID。附件归属未确定时保留原路径、候选 ID 和原因，核定后进入正式清单；正式交付不含未归属材料。原件在当前包和历史接收处都不存在、零字节或不可读属于预演错误。

## 范围和验收

公告范围包含 PS/SOL/SN/SS/SBIR_TOPIC/JA。同编号的多来源记录保留，不按编号直接合并；SBIR 数据库身份不冒充官网原生 ID。项目—公告关系按本人决定直接采用数据库映射，检查范围、引用及重复组合；不得把公告关联的所有项目直接传播给每份附件。

格式、身份、悬空引用等结构错误阻断接收；资料缺失登记后由验收人判断，解析和范围定位逐文件报告。issues 的 open 应为零，resolved 有可核验修正，accepted 有影响说明和验收人确认，不能豁免结构错误。warnings 从主表及关系重新计算，无处理状态，不单独阻断解析。

本人要求 README 直接说明对象数量、问题是什么、看哪个 CSV、如何处理；实现细节集中在后端接入说明，验收要求集中在文末 checklist。公告无附件可正常交付，无法访问或本地为空不能等同无附件。

## 历史快照

9 月 30 日六类预导出为 825 项目、4,908 公告／课题、2,275 对关系；18 项目受 19 行悬空源关系影响。该时点材料尚未准备，属于契约制定的起点，不能继续用其空表解释当前覆盖。[预导出证据](/episodic/2026/09/30/investigations/darpa/2026-09-30-six-type-export.md)

后续正文补采、517 份 ZIP 归档和 13,922 份独立文档的口径见[导入验收](/semantic/entities/projects/darpa/knowledge/import-status.md)。完整增量采集与更新同步仍单独设计。
