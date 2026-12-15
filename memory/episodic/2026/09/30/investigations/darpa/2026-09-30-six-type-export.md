---
type: Research Record
title: DARPA 六类公告与课题导出
description: 加入 SBIR_TOPIC 和 JA 后，DARPA 交付清单包含 825 个项目、4,908 条公告或课题、2,275 对关联。102 个项目和 2,635 条公告或课题缺少范围内关联，另有 19 条源关系指向不存在的记录。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/30/investigations/darpa/2026-09-30-six-type-export.md
  title: DARPA 六类公告与课题导出（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-30-six-type-export.md"
  title: "DARPA 六类公告与课题导出 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/delivery-contract-v1/template/README.md?versionId=9d4e7089-c74e-4026-b81c-d651e3df34aa"
  title: "README 模板"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/delivery-contract-v1-template.tar.zst?versionId=5a42aa82-f680-4d31-bc09-e3e23cb9e77a"
  title: "DARPA 项目与公告预导出"
---

# DARPA 六类公告与课题导出

14:57:21 按少坤要求重新导出，保留全部项目，在 PS、SOL、SN、SS 之外加入 308 条 SBIR_TOPIC 和 111 条 JA。六类共 4,908 条来源记录，关联到项目的有 2,273 条。825 个项目中有 723 个找到对应记录，比四类时多 52 个。

## 把覆盖提醒和数据错误分开

102 个未关联项目中，68 个在库里完全没有关系，34 个只有本轮范围外的关联，共 209 对，涉及 AWARD、AWD、SUBAWARD 和 OT。另有 2,635 条公告或课题未关联项目，其中 PS 807、SOL 264、SN 1,114、SS 150、SBIR_TOPIC 229、JA 71。通用公告和独立课题可能天然没有对应项目，两侧未关联都放进 `warnings/`，不阻止解析。

7,601 行源关系中，2,275 对进入交付，5,307 行在范围外，19 行指向不存在的公告。最后这批在 `issues/关联记录不存在.csv` 按项目合为 18 行，保留全部源关系和缺失记录 ID。这些项目可能另有正常关联。库里还有 37 条类型为空的记录，其中 1 条有关联，需核定类型。

## 同编号课题保留各自来源

308 条 SBIR 记录中，269 条来自 `sbir.gov`，39 条来自 `darpa.mil`。按 `funding_opportunity_id` 完全相等分组，发现 5 组同编号的 10 条记录。两站都发布过 `DPA26BZ05-DV018`，内容可能互补或版本不同，全部保留。`notice_key` 用 `sbir_topic:` 加数据库 `sam_unique_id` 原值，另五类用 `sam:`，关系表沿用同一规则。

## 交付还缺什么

42 个项目缺官网地址，45 条公告缺编号（SN 33、JA 12）。按 NULL、空串或仅有普通空格统计，13 个项目缺 `body`，246 条公告或课题缺 `award_description`。

`DARPA数据准备清单与交付规范_2026-09-30.zip` 已通过计数、CSV 回读和压缩包检查。此次先准备项目正文、公告正文和公告附件，官网独立文件留待后续。少坤已有的文件目录尚未扫描，材料清单和两张关系表待填，两张正文缺失表也只有表头。准备人员还要逐条确认附件、补齐原件和归属，无法取得或确认的交由验收人判断。解析、embedding 和向量查询留给开发侧验收。

延伸阅读　[DARPA 资料交付约定与后端接入](/semantic/entities/projects/darpa/2026-09-30-delivery-spec.md)

[《DARPA 六类公告与课题导出》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/30/investigations/darpa/2026-09-30-six-type-export.md)
