---
type: Note
title: DARPA 旧 DOC 转 DOCX 解析核验
description: DARPA 的 13 份历史解析失败材料涉及文本框、幻灯片母版、矢量预览图和整列预填公式。按格式调整转换与读取方式后，13 份原件均通过 `AnyDocParser.parse`，完整导入链路尚待验证。
tags:
- darpa
- parsing
- anydoc
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/12/experiments/darpa-docx-conversion-check.md
  title: DARPA 旧 DOC 转 DOCX 解析核验（重写前全文）
- resource: "conversation://lifekernel/2026-10-12-darpa-docx-check"
  title: "DARPA 旧 DOC 转 DOCX 解析核验 · source-task"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/docx-check-20261012.LOWE2K/result.json"
  title: "DARPA 旧 DOC 转 DOCX 解析核验 · experiment"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/data/knowledge/deliveries/2026-10-09-fanhaoliang/inspection-20261010/production-status-20261011T020047Z.json"
  title: "DARPA 旧 DOC 转 DOCX 解析核验 · final-parser-failures"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/parser-reproduce-20261012.j8IWau/results.json"
  title: "DARPA 旧 DOC 转 DOCX 解析核验 · parser-reproduction"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/parser-analysis-20261012.fYjOnK/analysis.json"
  title: "DARPA 旧 DOC 转 DOCX 解析核验 · parser-root-cause-analysis"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/office-conversion-20261012/"
  title: "DARPA 旧 DOC 转 DOCX 解析核验 · conversion-implementation-verification"
---

# DARPA 旧 DOC 转 DOCX 解析核验

## 从一张旧 Word 表单开始

少坤想知道旧 DOC 转成 DOCX 后，AnyDoc 能否读出正文。我用 LibreOffice 7.1.8.1 和 `firecrawl-anydoc 0.1.9` 隔离测试了 B001 表单。直接读取为 0 字符，从同一原件转 DOCX 后得到 3,091 字符，转 PDF 得到 3,082 字符。两份都有 `DI-SESS-81000B`、日期和三段 Remarks。DOCX 的字段分隔更清楚，PDF 出现 `DARPA ATOPRICE` 这样的粘连。DOCX 仍把标题排在后面，表单空间顺序没有恢复。

## 其余失败各有原因

按最后一次停止快照逐份复现，共有 13 份失败材料。另一份旧 DOC A007 转换后也读出了 2,822 字符。其余 11 份需要分别处理。

- 6 份 PPT 的文字在母版，Quad Template PPTX 的文字在版式。转 PPTX 仍读不到母版，导出 PDF 后 7 份都读到了实际显示的文字。
- 两份同名 ElectRx 有不同文档 ID。单张 EMF 约 17.1 MiB，超过 16 MiB 单图预算，转 PNG 后只有 146,893 字节。FDOS 的 6 张 EMF 预览图则需从 Word 图片关系中补齐，并保留正文位置。
- Resilient XLSX 的两张模板表把公式填到第 1,048,576 行，连没有 Sample ID 的行也可能显示 `Negligible`。原生提取超过 32 MiB，受限子进程耗尽内存。

## 正式改动与验证

少坤批准后，DOC 优先转 DOCX，失败再试 PDF。Word 有页眉页脚或图片位置丢失时转 PDF，损坏关系明确报错。演示文稿统一转 PDF，矢量图渲染后再检查模型预算。XLS 用 xlrd，XLSX 用 openpyxl 流式读。只有表名、完整表头、公式列和表达式均匹配且无输入的模板行才排除，正文保留代表公式和排除数。

最终 13 份均解析成功，原件逐字节未变。Resilient 保留 7 张表，排除 2,097,144 行，输出 14,892 字符。后端提交 `d04d928` 未推送，完整回归 1,139 项通过、14 项跳过。这轮没有运行模型识图、分段、向量化或 ES 写入。

延伸阅读　[DARPA 对标镜鉴实体与检索建模](/semantic/entities/projects/darpa-benchmark-retrieval-model.md)

[《DARPA 旧 DOC 转 DOCX 解析核验》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/12/experiments/darpa-docx-conversion-check.md)
