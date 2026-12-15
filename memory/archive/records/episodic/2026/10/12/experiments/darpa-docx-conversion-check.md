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
  - id: parser-root-cause-analysis
    resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/parser-analysis-20261012.fYjOnK/analysis.json
    author: system:jarvis
  - id: conversion-implementation-verification
    resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/office-conversion-20261012/
    author: system:jarvis
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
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

实读两份 Markdown，均包含 `B001`、`DI-SESS-81000B`、`DARPA ODAM Program`、`6 May 2004`、资料名称及三段 Remarks 交付要求。DOCX 输出中连续正文和字段文字的分隔更完整；PDF 输出中存在 `DARPA ATOPRICE` 等相邻表格文字合并及词语分断。DOCX 的文本框读取顺序也未恢复表格的空间顺序，标题出现在后部，不能据字符数声称原表单结构完整还原。

转换后的 DOCX XML 存在 278 个 `w:txbxContent` 节点，包含重复兼容表示；节点数及 XML 文字总数不作为判断实际表单项数或内容覆盖率的依据。此项只用于确认转换后确实保留了文本框内容。

## 结论与范围

该历史失败文件适用 DOC→DOCX→AnyDoc，读取正文的结果支持将其作为直接提取结果为空的 DOC 的候选转换路径。一个样本尚不足以判断所有旧 DOC 或复杂表格的完整性。是否调整正式转换顺序，应由负责解析修复的工作流结合其他代表材料验证；本轮未改动已接入的 DOC→PDF 路径。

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

因此，刚列出的另外 12 份中，当前仍有 11 份复现解析失败或空输出，A007-FINAL 已通过转换提取正文。连同之前验证的 B001，全部 13 份中有 2 份 DOC 在当前转换流程成功。空输出尚不足以判定原 PPT/PPTX 没有内容；本次未继续分析模板、母版或图形内部内容。抽查确认 A007 的提取文本包含 A007、日期、Documentation Requirements 及 Remarks 交付要求，未逐项验收表单版式。

复现脚本、当前／旧解析子进程副本、逐文件 stderr、Markdown 及 `results.json` 均保存在开发机后端 `.test-impact/parser-reproduce-20261012.j8IWau/`。

## 根因及建议修法

2026-10-12，继续按用户“分析一下都应该怎么解决”进行隔离试验。仅读取原件、生成试验副本，没有修改应用代码或交付包。

- **7 份 PPT/PPTX：母版／版式内容漏读。** 6 份 PPT 转为 PPTX 后，幻灯片本身为 0 shapes，文字位于母版；AnyDoc 读取转换后的 PPTX 仍为 0 字符。Quad Template PPTX 的文字在版式里，幻灯片没有非空普通文本框。全部 7 份经 LibreOffice 转 PDF 后均可提取文本：6 份旧 PPT 为 995～1,058 字符，PPTX 为 267 字符。建议对此类材料使用 LibreOffice 导出 PDF，复用已有 PDF 解析路径；不依赖 PPT→PPTX 解决母版遗漏。正式路径还需检查图形、页数、实际显示文字，不能把母版里所有编辑提示机械拼入正文。普通页面已有文字的 PPT 也可能部分漏读，不能仅靠整份文档为空判断。
- **2 份 ElectRx DOCX：矢量原件大小检查早于渲染。** 一张 `image2.emf` 为 17,946,904 字节（约 17.1 MiB），超过 16 MiB 单图上限；全部资产仅 18,494,147 字节，未超过 64 MiB 总上限。使用现有 `_convert_vector_assets` 转 PNG 成功，146,893 字节，745×408。建议为原始矢量数据保留受控输入限制，完成渲染后再对交给图片模型的 PNG 执行 16／64 MiB 检查；渲染过程保留内存、时间和像素约束，清晰度需按实际文字验收。本次未调用 OCR，转换成功不等于已完成对图片内容的完整验收。
- **1 份 FDOS DOCX：AnyDoc 未返回 EMF 预览图。** 文件内及 python-docx 关系表均存在 6 张 EMF，AnyDoc assets 仅返回 1 张 JPEG 和 6 个嵌入 PowerPoint 对象。现有定位逻辑因找不到 `image7.emf` 而终止。通过 python-docx 关系表取出 6 张 EMF，现有转换函数全部成功，PNG 为 26,188～83,264 字节。建议按文档实际图片引用，从关系表补齐 AnyDoc 未返回的图片，保留图片所在正文位置，再复用矢量转换与图片识别；不可仅跳过错误，避免遗漏嵌入幻灯片的可见内容。此次不要求把嵌入对象创建成独立知识库文档。
- **1 份 Resilient XLSX：模板预填公式覆盖整列。** 共 7 张工作表，`Compressive_Strength_C39` 和 `Chloride_Permeability_C1202` 均到第 1,048,576 行，各有 1,048,573 个公式单元格。字段、说明、示例在前 4 行；从第 5 行起共 2,097,144 行预填公式。sheet3.xml／sheet5.xml 解压后约 157／130 MB。缓存值抽查还发现氯离子表第 5、6 行没有 Sample ID，却输出 `Negligible`，因此 `data_only=True` 加过滤空值仍会产生假记录。隔离试验保留两张模板表前 4 行、其余工作表全部内容，生成 14,894 字节的派生 XLSX，AnyDoc 提取 13,602 字符。该副本仅验证正文规模，未保留完整格式、数据验证或公式缓存，不是正式可填写模板。

XLSX 建议在数据准备阶段保留原件，另生成供检索的内容：README、字段说明、示例、换算规则、代表公式，并明确说明排除了多少预填公式行。原件继续可下载；派生内容沿用同一文档身份，不产生重复向量。这个模板的排除规则须基于无 Sample ID／无输入数据及已确认的预填区，不能泛化为“所有只有公式的行都删除”。程序读取大表应采用流式遍历并限制输出；已有 `_excel_to_markdown` 虽用 `read_only=True`，随即 `list(iter_rows(...))`，不能直接作为内存修复使用。openpyxl 官方只读模式说明：https://openpyxl.readthedocs.io/en/stable/optimized.html 。

试验脚本、结构分析、PDF/PPTX 派生文件、EMF/PNG 转换、XLSX 内容试验均保存在开发机后端 `.test-impact/parser-analysis-20261012.fYjOnK/`。上述为待实施建议，转换成功范围不覆盖正式模型识别、分段、embedding 和 ES 写入。

## 转换实现与原件验证

2026-10-12，用户确认转换决策并授权“ok 就这样 开始改”，在开发机后端实现如下规则。派生文件位于解析临时目录，沿用原文档 ID 和归属，原件保持可下载。

| 输入 | 已实现路径 |
| --- | --- |
| DOC | LibreOffice 转 DOCX 后提取正文和图片；转换或读取失败时尝试 PDF |
| DOCX／DOCM | 直接读取并通过 Word 图片关系补齐预览图；页眉页脚含内容、提取失败或图片位置丢失时转 PDF；损坏的图片关系明确失败 |
| PPT／PPTX／PPTM | 转 PDF，保留实际显示的母版、版式、页眉页脚内容 |
| XLS | xlrd 按工作表读取；原生格式读取失败时转 XLSX；公式缓存值的限制记 warning |
| XLSX／XLSM | openpyxl 流式读取，保留工作表、行列坐标和公式，限制输出大小 |
| EMF／WMF／SVG | 转 PNG 后执行模型图片大小预算检查；原始矢量总大小仍有限制 |
| PDF | 复用现有页面文字与扫描页图片解析 |

两张已确认的 Resilient 模板表仅排除表名、完整表头、公式列和公式表达式均匹配且无输入的预填行。代表公式和排除数量进入正文及 warning，其他公式行和后部真实输入继续保留。Builtin 表格路径也改为逐行读取并检查输出预算，取消整表装入列表。

通过公开 `AnyDocParser.parse` 对 13 份历史失败原件验证，全部成功，逐字节确认原件未改变：

| 材料 | 数量 | 验证结果 |
| --- | ---: | --- |
| B001、A007 旧 DOC | 2 | DOC→DOCX，分别 3,091／2,822 字符 |
| ElectRx DOCX | 2 | 原件含页眉页脚，DOCX→PDF；每份 43 页、125,118 字符、2 张图片 |
| FDOS DOCX | 1 | DOCX→PDF；40 页、87,195 字符、8 张图片 |
| 历史 PPT／Quad Template PPTX | 7 | 全部经 PDF 返回可见文字；均为 1 页 |
| Resilient XLSX | 1 | 7 张表、14,892 字符／14,899 字节；排除 2,097,144 行无输入预填公式；耗时 69.05 秒 |

另在隔离 DOCX 副本中移除页眉页脚，验证直接图片路径：ElectRx 的大 EMF 可转 PNG，FDOS 的 6 张 EMF 预览图与 1 张 JPEG 均保留正文位置。这些副本只用于验证，未替换交付原件。新增测试覆盖母版文字、纯图片 Word、页眉文字、损坏图片关系、嵌入对象预览图、表格图片、预填公式排除规则及缺少 dimension 的工作表。

程序说明位于开发机后端 `docs/office-document-conversion.md`。原件验证、解析 Markdown、图片路径结果及回归日志保存在 `.test-impact/office-conversion-20261012/`。本轮未启动知识库导入服务，也未重处理正式知识库；模型图片识别、分段、embedding、ES 写入仍需后续导入验证。

最终后端提交 `d04d928`，只包含本轮 8 个文件，未 push；其他工作流的分页与 TODOS 暂存内容保留。完整回归 `python -m pytest -q tests` 为 **1,139 passed、14 skipped**，耗时 1,680.11 秒、退出码 0。最终提交门禁 `quality_gate.py commit --staged` 为 **835 passed、2 skipped、6 deselected**，耗时 188.42 秒、退出码 0；治理规则和行为追溯检查通过。跳过项未计入已验收行为。

关联项目：[DARPA 对标镜鉴实体与检索建模](/semantic/entities/projects/darpa-benchmark-retrieval-model.md)。
