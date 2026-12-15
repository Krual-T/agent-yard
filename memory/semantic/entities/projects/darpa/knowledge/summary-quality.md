---
type: Note
title: DARPA 摘要内容质量核查
description: DARPA 正式批次的 13,921 份双语摘要中，语义核查累计确认 473 份有问题，包含轻微项。拒答、截断、事实错配与来源缺陷需要分别处理，尚未决定重做或停用范围。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/summary-quality.md
  title: DARPA 摘要内容质量核查（重写前全文）
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA 摘要内容质量核查"
---

# DARPA 摘要内容质量核查

## 为什么完成的摘要也会出错

最初两份异常公告的正文只有 41 字符，意思是请看附件。附件 PDF 已独立解析并生成正常摘要，公告摘要却只读取自己的短正文。通用提示诱发模型拒答或索要材料，非空检查仍将结果记为 `completed`。错误英文摘要进入 ES，公告检索还会直接使用中文摘要。

逐份核验的 398 份第一人称英文异常都含拒答或索材，其中有些中文摘要准确，有些正文还包含重要变更。处理时应分开判断正文、附件和两种语言的摘要，整份停用可能丢掉有效信息。

## 473 份是怎样得到的

全量筛查覆盖 13,921 份双语摘要。扣除当时已知的 422 份，剩余 13,499 份英文摘要进行了八路向量扫描，共 107,992 个相似度结果。中文没有独立向量，需在候选中对照文档正文阅读两种摘要。

少坤选用成本较低的 Luna 继续语义审阅。916 个候选累计确认 51 份摘要问题，合计 473 份。最后审阅的 908 份中新增 43 份，38 份实质、5 份轻微，英文 7 份、中文 39 份、双语重叠 3 份，多为截断及事实或范围错误。另有 10 份来源质量问题、2 份扫描表格待核实，853 份未发现本轮目标异常。

正文含 `attached` 的 3,188 份只覆盖最初 398 份中的 245 份，扩至 `attached/attachment/attachments` 后命中 5,652 份，也只覆盖 313 份，且混有正常导航摘要。关键词适合找候选。最终核查未修改正式数据或启用状态，473 份也包含轻微问题，处理范围仍待商定。

延伸阅读　[DARPA 摘要质量与生成过程诊断](/episodic/2026/10/15/investigations/darpa/2026-10-15-summary-content-diagnosis.md)

[《DARPA 摘要内容质量核查》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/summary-quality.md)
