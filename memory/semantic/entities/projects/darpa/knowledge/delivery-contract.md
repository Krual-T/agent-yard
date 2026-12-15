---
type: Note
title: DARPA 材料交付契约与身份映射
description: DARPA 材料交付用三张实体清单和三张关系清单确定身份与直接归属。结构错误阻断整包接收，真实缺失单独登记，关系变更经预演确认后按任务原子同步。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/delivery-contract.md
  title: DARPA 材料交付契约与身份映射（重写前全文）
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA 材料交付契约与身份映射"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/delivery-contract-v1/template/README.md?versionId=9d4e7089-c74e-4026-b81c-d651e3df34aa"
  title: "交付 README"
---

# DARPA 材料交付契约与身份映射

## 六张清单如何配合

`programs` 登记项目 nid、标题、全名和来源，`notices` 登记公告键、编号、标题、类型和来源，`documents` 登记文档 UUID、标题、类型和来源。三张 links 分别连接项目与公告、文档与项目、文档与公告，每行只保存两端 ID。交付说明须区分原数据库字段、本次生成或核定的值、其他清单引用。

`program_nid` 用源 nid 的正整数文本。PS、SOL、SN、SS、JA 的 `notice_key` 为 `sam:` 加 `sam_unique_id` 原值，SBIR_TOPIC 用 `sbir_topic:` 前缀，保留数据库身份。同编号的不同来源记录分别登记。取得原件后用 `str(uuid.uuid4())` 分配 `document_id`，同一原件补交复用原 ID。

公告正文 `notice_page` 交付 UTF-8 Markdown，从 HTML 转换时保留结构、表格和链接，保持原文。公告附件中的 FAQ 和介绍 PDF 均属 `notice_attachment`。`attachments_json.files[]` 提供盘点线索，实际文件逐份核对。无法访问、尚未取得、核实无附件要分开处理。

## 归属与验收

项目—公告关系沿用数据库映射。每份附件的直接归属另行核定，避免把公告的全部项目传播给附件。分段继承文档的 `program_nids` 和完整 `notice_ids`，允许其中一组为空。未定归属材料保留原路径、候选 ID 和原因，核定后再入包。

三张 links 给出本任务完整关系，预演列出增删，确认后原子更新。失败保留旧关系，缺行不删除实体和原件。格式、身份、悬空引用以及已登记原件在新旧接收处均找不到、为空或不可读，均阻断接收。未取得的正文按项目或公告登记缺失。验收时 `issues` 的 `open` 应为零，`resolved` 有修正依据，`accepted` 有影响说明和验收人确认。`warnings` 每次重算，解析及定位问题逐文件报告。

延伸阅读　[DARPA 交付材料导入与验收](/semantic/entities/projects/darpa/knowledge/import-status.md) · [DARPA 资料交付约定与后端接入](/semantic/entities/projects/darpa/2026-09-30-delivery-spec.md) · [DARPA 六类公告与课题导出](/episodic/2026/09/30/investigations/darpa/2026-09-30-six-type-export.md)

[《DARPA 材料交付契约与身份映射》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/delivery-contract.md)
