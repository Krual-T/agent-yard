---
type: Note
title: DARPA 旧 DOC 转 DOCX 解析核验
description: 记录历史文本框 DOC 经 LibreOffice 转 DOCX 后由 AnyDoc 成功读取的隔离试验，与 PDF 提取对照
tags: [darpa, parsing, anydoc]
status: draft
sources:
  - id: source-task
    resource: conversation://lifekernel/2026-10-12-darpa-docx-check
    author: human:tang-shaokun
  - id: experiment
    resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/docx-check-20261012.LOWE2K/result.json
    author: system:jarvis
  - id: final-parser-failures
    resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/data/knowledge/deliveries/2026-10-09-fanhaoliang/inspection-20261010/production-status-20261011T020047Z.json
    author: system:jarvis
  - id: parser-reproduction
    resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/parser-reproduce-20261012.j8IWau/results.json
    author: system:jarvis
---

# DARPA 旧 DOC 转 DOCX 解析核验

2026-10-12，用户要求实际验证旧 Word 转 DOCX 后能否由 AnyDoc 解析，并说明其他解析问题由另一个 agent 修复。本轮只运行隔离转换试验，没有修改应用代码、交付原件、知识库或服务。知识库业务场景标记仍属讨论，本轮建议不作为首次导入前置条件。

原件为 `20040604153523(zip)_HR0011-04-R-0001[CDRL-B001].doc`，文档 ID `146cdac1-e76e-4452-a315-3e033eaca523`，122,880 字节。位于开发机后端 `data/knowledge/deliveries/2026-10-09-fanhaoliang/ready-flat-20261011/notices/sam/0d1033c131f40430998432a7b6e13c9c/attachments/146cdac1-e76e-4452-a315-3e033eaca523/`。

## 实际结果

使用开发机项目的 `firecrawl-anydoc 0.1.9` 和 `LibreOffice 7.1.8.1`。通过 AnyDoc 原生 `to_markdown_bytes` 读取，未调用另一个 agent 正在修改的解析适配层。LibreOffice 使用试验目录内独立 profile，DOCX 与 PDF 均直接从同一 DOC 原件转换。

| 路径 | Markdown 字符数 | 结果 |
| --- | ---: | --- |
| DOC 直接交给 AnyDoc | 0 | 未提取正文 |
| DOC→DOCX→AnyDoc | 3,091 | 成功提取文本 |
| DOC→PDF→AnyDoc | 3,082 | 成功提取文本 |

DOCX 产物 26,720 字节，PDF 产物 58,395 字节。处理前后逐字节比较，原 DOC 未改变；原件及派生产物均留在开发机。

实读两份 Markdown，均包含 `B001`、`DI-SESS-81000B`、`DARPA ODAM Program`、`6 May 2004`、资料名称及三段 Remarks 交付要求。DOCX 输出的连续正文和字段文字更完整地分隔；PDF 输出中存在 `DARPA ATOPRICE` 等相邻表格文字合并及词语分断。DOCX 的文本框读取顺序也未恢复表格的空间顺序，标题出现在后部，不能据字符数声称原表单结构完整还原。

转换后的 DOCX XML 存在 278 个 `w:txbxContent` 节点，包含重复兼容表示；节点数及 XML 文字总数不作为实际表单项数或内容覆盖率。此项只用于确认转换后确实保留了文本框内容。

## 结论与范围

该历史失败文件适用 DOC→DOCX→AnyDoc，读取正文的结果支持将其作为空 DOC 的候选转换路径。一个样本尚不足以判断所有旧 DOC 或复杂表格的完整性。是否调整正式转换顺序，应由负责解析修复的工作流结合其他代表材料验证；本轮未改动已接入的 DOC→PDF 路径。

开发机后端 `.test-impact/docx-check-20261012.LOWE2K/` 保存 `experiment.py`、`result.json`、三份提取 Markdown、DOCX 文本框诊断文字及 DOCX／PDF 转换文件。

## 其他历史解析失败材料

2026-10-12 按用户追问核对末次停止快照：2026-10-11 10:00:47 的记录中共有 13 份 `all parser candidates failed: anydoc: DocumentParseError`，09:49:51 的较早记录为 12 份。扣除上述已验证的 B001 原件，另外 12 份为下表。文件名保留历史记录，准备包中部分文件已加 ZIP 前缀，定位以 document_id 为准。逐项复现结果见后文。

| 历史文件名 | document_id |
| --- | --- |
| HR0011-04-R-0001[CDRL-A007-FINAL].doc | 3702a97c-5b12-4370-8200-128a6eb0e4ef |
| DARPA-BAA-15-06_-_ElectRx_FINAL.docx | a552ee39-7f3c-4db0-a1f0-dbc63770bbf9 |
| DARPA-BAA-15-06_-_ElectRx_FINAL.docx | b19c9e3b-d103-40fa-a9b1-8e36f0e6c5a3 |
| DARPA-BAA-10-24.FDOS.01.20.10.docx | c3d48c59-fce8-4528-a822-3b0ae92b2875 |
| BAA02-20AFPA-Encl1.ppt | 2442c1b9-777e-40c0-88cc-aa93b8eb947d |
| DUVAPEncl1.ppt | 3f56102d-2447-4814-8ca9-b0bd3251d331 |
| BAA06-30_Enclosure1.ppt | 53fcefae-b512-47fa-b1b5-1994942b77b0 |
| BAA05-09_Enclosure1.ppt | 5affe976-9ab5-4897-b83e-2913c79e6573 |
| 1_VIGILBAAEnclosure1(2).ppt | 87c8f12c-3900-4ea9-94f7-ea0946df7660 |
| BAA04-01MIATAEncl.ppt | 9e3cdd19-8fad-42a9-ac26-d520c829e711 |
| Attachment 2 - DARPA-SN-21-34 Quad Template.pptx | 4f6003e8-802a-41ba-8481-999e2dd317c6 |
| Resilient_Data_Submission_Template.xlsx | 29ae84a3-fcd7-45cd-918d-782c2107694e |

其中 ElectRx 为两个独立文档 ID，不能仅凭同名合并。IFM 缺模板与旧 Office 解析失败分别记录，不能由格式转换试验推断 IFM 已可处理。

## 逐项复现结果

2026-10-12，按用户“这些材料都可以复现错误吗”的追问，在开发机对全部 13 份运行隔离试验：AnyDoc 0.1.9 原生 Markdown 提取、提交 `f993afc` 的解析子进程、当前工作区解析子进程副本。当前副本已包含另一个工作流的 DOC→DOCX 修改；代码快照随试验保存。没有调用模型、ES、数据库或启动服务，没有修改应用代码，13 份原件逐字节确认未改变。此项验证解析子进程及输出，不代表完整导入成功。

| 材料 | 数量 | 复现结果 |
| --- | ---: | --- |
| B001、A007-FINAL 旧 DOC | 2 | 原生及旧子进程输出为空；当前 DOC→DOCX 分别提取 3,091／2,822 字符，子进程成功 |
| 上表 6 份 PPT 和 Quad Template PPTX | 7 | 原生、旧子进程、当前子进程均输出 0 字符、0 图片；应用 `AnyDocParser` 会将空文本判为 `anydoc produced no textual content` |
| 两份 ElectRx DOCX | 2 | 原生各提取 119,823 字符；旧／当前子进程均报 `anydoc assets exceed their byte budget`，程序限制单图片 16 MiB、图片合计 64 MiB |
| FDOS DOCX | 1 | 原生提取 83,982 字符；旧／当前子进程均报 `Image missing from anydoc assets: /word/media/image7.emf` |
| Resilient XLSX | 1 | 原生提取 37,762,208 字符（37,762,215 字节）；旧／当前子进程在 2 GiB 地址空间上限下均以 -6 退出，报 `memory allocation of 448 bytes failed`；原生 Markdown 还超过程序 32 MiB 输出上限 |

因此，刚列出的另外 12 份中，当前仍有 11 份复现解析失败或空输出，A007-FINAL 已通过转换提取正文。连同之前验证的 B001，全部 13 份中有 2 份 DOC 在当前转换流程成功。空输出尚不足以判定原 PPT/PPTX 没有内容；本次未继续分析模板、母版或图形内部内容。A007 的提取文本已抽查包含 A007、日期、Documentation Requirements 及 Remarks 交付要求，未逐项验收表单版式。

复现脚本、当前／旧解析子进程副本、逐文件 stderr、Markdown 及 `results.json` 均保存在开发机后端 `.test-impact/parser-reproduce-20261012.j8IWau/`。

关联项目：[DARPA 对标镜鉴实体与检索建模](../projects/darpa-benchmark-retrieval-model.md)。
