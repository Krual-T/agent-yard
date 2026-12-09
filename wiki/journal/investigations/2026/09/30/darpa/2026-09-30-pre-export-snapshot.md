---
type: Research Record
title: "DARPA 项目与公告预导出"
description: "研究记录：DARPA 项目与公告预导出；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-30-pre-export-snapshot.md"
    author: project:lifekernel
---

# DARPA 项目与公告预导出

快照时间：2026-09-30 13:48:33（Asia/Shanghai）。读取 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend` 现有配置库，后端基线 `71f14169566366534d683a172ab5dbf35370fca8`，工作树干净。使用单个 REPEATABLE READ 只读事务、20 秒 statement_timeout、2 秒 lock_timeout；未修改数据库、后端或索引。

## 范围与结果

项目取 `darpa_program` 全量；公告取 `sam_opportunity.notice_type IN ('PS','SOL','SN','SS')`；关系取 `darpa_program_sam_mapping` 中两端均存在、公告符合上述类型的行，按 `(program_nid,sam_id)` 去重。项目与公告分别导出，没有以关系表连接结果缩小主清单。

| 统计内容 | 数量 |
| --- | ---: |
| 导出的项目总数 | 825 个 |
| 导出的公告总数 | 4,489 条 |
| 项目与公告的关联总数 | 2,156 对 |
| 本次导出的项目中，有公告关联的项目数 | 671 个 |
| 本次导出的项目中，没有公告关联的项目数 | 154 个 |
| 本次导出的公告中，有项目关联的公告数 | 2,154 条 |
| 本次导出的公告中，没有项目关联的公告数 | 2,335 条 |
| 项目缺官网地址 | 42 个项目 |
| 公告缺编号 | 33 条公告 |

这里的公告指本次导出的 PS/SOL/SN/SS 四类。关联总数按“项目 ID + 公告 ID”组合计数；两侧已关联／未关联的数量分别按项目 ID、公告 ID 去重。项目数为 671 + 154 = 825，公告数为 2,154 + 2,335 = 4,489。未找到关联是待排查状态，不能据此认定项目在其他公告类型中也没有关联。

PS、SOL、SN、SS 分别为 1,746、530、2,055、158 条。源映射总计 7,601 行：范围内 2,156 行，去重合并 0 行；5,426 行的公告类型不在本次范围内（包括类型空值），19 行引用不存在的公告。没有映射引用不存在的项目。

19 条悬空映射涉及 18 个现有项目，未进入导出关系表；映射行 ID 和缺失公告 ID 已写入这些项目的 RELATION_UNRESOLVED 问题。按范围统计的关联缺失，不等于项目在所有公告类型中都无关联。

关系表保存现有数据库映射，其中 2,002 条的源 match_type 为 auto。此次验证数量、唯一性、引用及范围，不证明映射业务归属正确，不依据旧分数或 reviewed 标签宣称确认。

## 交付内容

已填充 programs.csv、notices.csv、program_notice_links.csv。材料清单及两张材料关联表尚待数据准备人员填写。document_type 为 program_page、notice_page、notice_attachment、program_file 四值枚举；三张 links 表各两个端点 ID，文档级关联用于材料范围过滤，chunk 定位由解析器生成。

issues.csv 共 7,071 行：154 个 PROGRAM_WITHOUT_NOTICE、2,335 个 NOTICE_WITHOUT_PROGRAM、75 个 SOURCE_FIELD_MISSING、4,489 个 ATTACHMENT_INVENTORY_UNCHECKED、18 个 RELATION_UNRESOLVED。全部为本次生成的 open 问题。附件尚未盘点，附件缺公告数量尚未统计；材料表为空表示未准备，不代表源库没有材料。

本地生成目录：`tmp/darpa-delivery-export-20260930-134833/`，可分享 ZIP：`tmp/darpa-delivery-export-20260930-134833.zip`。包内 README 含快照范围、数量、缺口和完整字段约定。生成原料与脚本位于本地忽略目录 `tmp/darpa-delivery-export-20260930-134833-source.json`、`tmp/export_darpa_delivery.py`；带时间快照可用脚本的 `--source` 参数重新生成，不必重新查询数据库。空白模板包已归档至 [delivery-contract-v1-template.tar.zst](s3://lifekernel/data/wiki/darpa/research-202610/delivery-contract-v1-template.tar.zst?versionId=5a42aa82-f680-4d31-bc09-e3e23cb9e77a)。

生成时将 darpa_program.view_node 的相对路径与 `https://www.darpa.mil/` 组合；空值留空。公告源 ID 加 sam: 前缀。所有源标题、名称和编号保留原值；未补采 URL、编号或业务关系。

## 核对范围

同一事务内的独立 SQL 控制数与本地导出程序计算的项目、公告、关系和双向缺失数量一致。CSV 写出后重新读取，逐行比对源数据转换结果；项目／公告 ID 唯一、关系端点存在、关系组合唯一，URL 格式检查通过。ZIP 的内容完整性检查通过。

独立审阅者实读导出 CSV、源 JSON、README 和脚本，本地重算数量与缺失 ID 集合一致；7,071 个问题键无重复，19 条悬空映射、75 个缺字段对象及 2,002 条 auto 映射均核对一致。结论限于文件约定与本次导出正确性，未认证源映射业务归属。

这是一份资料准备快照，尚未作为正式材料包导入。正式导入前仍需完成关系排查、材料清单与原件准备。
