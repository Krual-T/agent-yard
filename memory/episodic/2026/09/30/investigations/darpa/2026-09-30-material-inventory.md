---
type: Research Record
title: "DARPA 现有项目介绍、公告与 FAQ 原料盘点"
description: "研究记录：DARPA 现有项目介绍、公告与 FAQ 原料盘点；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-30-material-inventory.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:01:16+08:00"
---

# DARPA 现有项目介绍、公告与 FAQ 原料盘点

2026-09-30，读取 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend` 既有配置连接的数据库。统计使用同一 REPEATABLE READ 只读事务，20 秒 statement_timeout、2 秒 lock_timeout；另抽查 3 个已登记 OSS 文件的起始字节。没有修改远端文件、数据库或索引，没有重新解析资料。

`program_overview`、`notice`、`faq` 是前述方案中的材料类型，现有数据库没有按这三个名称分别保存的专用材料表。用户不计入旧解析成果；本次只确认已有原料入口，旧解析仅用于辨认材料。

## 已有内容与保存位置

| 内容 | 保存位置 | 本次核实 | 使用边界 |
| --- | --- | --- | --- |
| 项目网页介绍 | `darpa_program.title/full_name/summary/body/nid/view_node` | 825 个项目；812 个 body 非空且长度大于 100；803 个 summary 非空；783 个 view_node 非空 | body 可作为项目介绍的正文来源；不等于完整官网页面或附件目录；中文摘要等加工字段不替代来源正文 |
| 公告基本信息及说明 | `sam_opportunity.sam_unique_id/funding_opportunity_id/title/notice_type/award_description/solicitation_url` | PS/SOL/SN/SS 合计 4,489 条，全部有来源页面链接；4,285 条 award_description 非空，其中 3,903 条长度大于 100 | 字段虽名为 award_description，非授予公告也用它保存征集说明；网页说明不保证包含完整征集要求 |
| 公告附件登记 | `sam_opportunity.attachments_json.files[]` | 1,951 条公告有非空登记，files 数组合计 10,103 项 | 未去重，含版本、页面文件和副本；不是已验证的独立文件数量 |
| 公告 HTML 文件入口 | `sam_opportunity.file_urls.html_url` | 387 条；这些 file_urls 都没有 files 项 | 保存页面入口不能证明附件齐全 |
| FAQ/Q&A 文件 | `attachments_json.files[]` 中的文件名、relative_path、url 等 | 文件名规则命中 298 项，分属 176 个公告来源记录 | 是候选登记数量，含办公室通用 FAQ、历史版本和重复；并非 298 份独立项目 FAQ，也不是全量识别 |
| 项目介绍演示文件 | 同一附件登记 | 文件名含 program overview 的 4 项；包括 SPRINT PDF、MICA PPTX、XS-1 PDF 的重复登记 | 文件名检索会漏掉仅名为 slides/presentation 的资料；与 darpa_program.body 分别保留 |

非授予公告的精确统计：

| notice_type | 记录数 | award_description 非空 | 长度大于 100 |
| --- | ---: | ---: | ---: |
| PS | 1,746 | 1,629 | 1,572 |
| SOL | 530 | 479 | 431 |
| SN | 2,055 | 2,023 | 1,750 |
| SS | 158 | 154 | 150 |

读取正文样本：Smart-RBC（nid=4425）的 body 为 1,122 字符，Perrseus（5161）为 2,989，SHINE（5281）为 1,303。`DARPA-PS-26-02` 的 award_description 为 864 字符，内容说明 Smart-RBC 征集目标；`DARPA-PA-25-07-06` 为 608 字符，说明 SHINE 所属 Disruption Opportunity 的技术方向与机制。本次抽查确认这些字段包含公告说明，未逐条核对官网是否最新或完整。

## FAQ 的存在证据

附件登记中可见 ASSERT、OPTIMA、ASIMOV、MSTUDIO 及 MTO Office-Wide BAA 的 FAQ，还包括 DOCX 格式的多版 FAQ。

抽查以下原文件：

- `MTO_Office-Wide_BAA_HR001122S0030_FAQ_20231222.pdf`
- `MTO_Office-Wide_BAA_HR001122S0030_FAQ_20240412.pdf`
- `ASSERT_FAQ_07.21.2023.pdf`

三项均返回 HTTP 206、application/pdf，起始字节为 `%PDF-`。这证明三个登记目标当日可以读取 PDF 字节；未逐份下载解析全文，不外推其余 295 项完整可用。

`sam_opportunity_pdf` 中按文件名检出 DBM、HAPPI、Phoenix、SeeMe 四份 FAQ/Q&A，读取旧文本开头确认有问答内容。四项仍标 `pdf_type=main_doc`，HAPPI 还标 `doc_type=office_wide_baa`。旧分类不能作为 FAQ 的完整清单，旧文本不能计作本次解析成果。

## 附件与材料类型

附件表达资料相对于公告或网页的发布关系；faq、solicitation、amendment、presentation、template 表达内容用途。同一文件可同时是某公告的附件和 FAQ。FAQ、演示、完整征集正文等还可能由项目官网直接发布，不能只枚举 SAM 附件。

当前原料入口可以明确为：项目表里的介绍正文、公告表里的说明、公告附件登记指向的原文件、官网独立资源。项目介绍 PDF/PPT 与项目网页介绍可能内容不同，不能因为标题都含 overview 就当作同一份材料。

本次核验限于上述配置连接库，不代表其他环境；数量与 9 月 28 日快照不同，各自按核查日期使用。附件尚未全量下载、去重、分类或认证项目归属。

## 交付字段补查

2026-09-30 同一配置库另一次受超时约束的只读查询确认：825 个项目均有 title 和 full_name，其中 613 个值不同；view_node 有 783 个，缺 42 个。4,489 条 PS/SOL/SN/SS 公告中，funding_opportunity_id 有 4,456 个，缺 33 个，solicitation_url 均有值。交付应分别保留两种项目名称；库里有值必须导出，缺失登记补查，不靠标题代填或猜测公告编号。

例如 nid=1000024 的 title 为 `ABII: Assault Breaker II`，full_name 为 `Assault Breaker II`；nid=1000023 的两列为 `TITE-R: Thermal Imaging Technology Experiment-Recon` 与 `Thermal Imaging Technology Experiment-Recon`。是否为官网当前内容仍需来源核定，这些示例只说明两个数据库字段确有区别。

限定检查项目相关表的 URL／资源字段与资源类表名，未找到完整统一的项目官网独立文件清单。darpa_program.source_evidence 中 files、source_files 各出现 1 条，pdf_sources 出现 2 条，属于补查线索；15 条 body 提及常见文件扩展名，不代表 15 份已下载原件。darpa_program_link_path_status.sam_links 是关联线索；darpa_program_report.word_oss_url、program_knowledge.source_file、program_outputs_unified.url 分别涉及报告、加工知识或成果，不能按字段名直接纳入官网独立原文件清单。结论是该类材料覆盖尚未核定，并非所有独立文件均不存在。

本轮交付分类按发布入口固定为 program_page、notice_page、notice_attachment、program_file。FAQ 不再作为交付枚举，先前的 FAQ 文件名候选统计仍仅用于说明已有材料。完整约定见[资料交付结构](/semantic/entities/projects/darpa/2026-09-30-delivery-spec.md)。
