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

关联项目：[DARPA 对标镜鉴实体与检索建模](../projects/darpa-benchmark-retrieval-model.md)。
