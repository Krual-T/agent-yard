---
type: Research Record
title: PDF 解析收藏核验
description: Firecrawl的pdf-inspector能先提取原生文本、按页挑出需要OCR的内容，但中文编码和混合扫描页可能静默丢失正文。对DATGS，值得先做隔离对照，保留已有PyMuPDF和MinerU流程。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/document-processing/pdf-parsing.md
  title: PDF 解析收藏核验（重写前全文）
- resource: "git://lifekernel/590acca/data/favorites/queues/pdf-parsing.md"
  title: "PDF 解析收藏核验"
---

# PDF 解析收藏核验

少坤收藏的《PDF 解析终于不用全走 OCR 了》介绍的是开源项目 `firecrawl/pdf-inspector`。笔记发布时约为0.1.7版，Rust核心通过 `Tj`、`TJ` 等文本操作符和 `Do` 等图像线索判断页面类型，提取原生文本并返回建议OCR的页。核验时包版本已到1.17.0，可选本地PP-OCRv6 Small，需另备PDFium、ONNX Runtime和模型。浏览器WASM仍只走原生路径。

官方在Apple M4 Pro上关闭OCR，200份PDF共耗时0.470秒，Overall为0.875、阅读顺序0.915、表格0.814。这个基准比较本地非模型解析器。实际处理中文公文时，更值得关注的是缺少 `ToUnicode` 的部分中文字体会乱码或返回空结果。扫描正文加数字页眉可能被当成文本页，已有置信度1.0却输出空Markdown的报告。Word/WPS导出的裁剪矩形还可能让表格吞掉上方段落。

DATGS已有PyMuPDF快速解析层，增加工具的价值取决于能否改善结构、减少MinerU的GPU任务，同时可靠拦住正文遗漏。建议用约30份脱敏样本，覆盖中文公文、票据、双栏论文、复杂表格、混合扫描、旧OCR层、超长及伪损坏文件，旁路比较1.17.0原生提取、现有PyMuPDF规则和MinerU结果。

先查误放行、空文本、乱码和异常分页，再看标题、表格、阅读顺序、延迟、内存及GPU任务降幅。关键正文一旦丢失且检查未发现，就保留原流程。此次完成了原文和项目核验，隔离试验尚未开展。

[《PDF 解析收藏核验》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/document-processing/pdf-parsing.md)
