---
type: Research Record
title: DARPA 项目与公告预导出
description: DARPA 首轮预导出保留了全部 825 个项目和四类公告的 4,489 条记录，另列 2,156 对关联。清单与压缩包通过核对，原件、材料关系和业务归属仍待准备或确认。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/30/investigations/darpa/2026-09-30-pre-export-snapshot.md
  title: DARPA 项目与公告预导出（重写前全文）
---

# DARPA 项目与公告预导出

13:48:33 的预导出取自 DARPA 后端同一只读快照。项目和公告各自独立导出，避免两表连接时把恰好需要排查的无关联对象筛掉。公告范围是 PS 1,746 条、SOL 530 条、SN 2,055 条、SS 158 条。

## 关联数怎样读

825 个项目中有 671 个关联到这四类公告，154 个没找到对应公告。4,489 条公告中有 2,154 条关联项目，2,335 条没有。两侧各按自身 ID 去重，关系表按 `(program_nid, sam_id)` 计得 2,156 对。

源映射共 7,601 行，5,426 行指向范围外或类型为空的记录，19 行引用了库里不存在的公告，涉及 18 个现有项目。其余 2,156 行两端齐全，没有重复组合，其中 2,002 行来自 `auto` 匹配。导出保留原映射，实际业务归属还要另查。

## 交给资料准备人员的内容

`programs.csv`、`notices.csv` 和 `program_notice_links.csv` 已填好。官网相对路径补成完整地址，公告源 ID 加 `sam:` 前缀。42 个项目缺官网地址，33 条公告缺编号，均保留空值。

`issues.csv` 的 7,071 行全部为 open，包含双向未关联的 154 个项目和 2,335 条公告、75 项缺字段、4,489 条待盘点附件的公告，以及 18 个有悬空映射的项目。附件是否缺所属公告还没有统计。

材料清单和两张材料关系表留待填写。文档级关联用于筛选材料，chunk 定位交给解析器生成。独立 SQL 计数、CSV 回读和另一位审阅者重算的结果一致，ZIP 完整性检查通过。`tmp/darpa-delivery-export-20260930-134833.zip` 是准备阶段的快照，可用保留的源 JSON 和导出脚本重新生成，尚未正式导入。

[《DARPA 项目与公告预导出》的完整记录与原始材料](/archive/records/episodic/2026/09/30/investigations/darpa/2026-09-30-pre-export-snapshot.md)
