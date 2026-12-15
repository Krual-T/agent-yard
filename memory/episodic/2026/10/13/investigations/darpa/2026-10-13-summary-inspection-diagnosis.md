---
type: Research Record
title: DARPA 摘要内容审核失败诊断（2026-10-13）
description: DARPA 十份摘要失败文档的 929 个正文块都已完成索引。逐份用原模型和输入复测，九份明确遭输入审核拒绝，一份同名合同成功，历史审核触发原因仍不完整。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/investigations/darpa/2026-10-13-summary-inspection-diagnosis.md
  title: DARPA 摘要内容审核失败诊断（2026-10-13）（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-summary-inspection-diagnosis.md"
  title: "DARPA 摘要内容审核失败诊断（2026-10-13） · original-research-record"
---

# DARPA 摘要内容审核失败诊断（2026-10-13）

10:21 至 10:28，我核对了 `darpa-20261011-flat` 中十份摘要失败文档。数据库显示正文解析均已完成，929 个 `text` 分块逐一能在 Elasticsearch 找到。七份停在 `summary_original`，另外三份停在 `summary_zh`，后三份的原文摘要都已保存并索引。

两个阶段都使用通用摘要提示词。中文摘要同样从原始正文生成，按 `chunk_index` 排序、用两个换行连接，取前 120,000 字符。重建的十份输入长度与失败时完全一致，范围为 3,057 至 120,000 字符。TASS 原有 214,607 字符，SubT 原有 129,051 字符，两份按规则截断。六份材料里虽有八个纯空白块，每份请求都包含真实正文。

逐份用 `application:chat` 对应的 `deepseek-v4.1-flash` 复测一次，九份返回 HTTP 400、`data_inspection_failed`，供应商消息明确指向输入文本。两份同名合同有不同文档 ID，输入分别为 60,224 和 60,159 字符。前者被拒，后者返回 HTTP 200，正常生成 2,528 字符。诊断结果没有写回正式库。

历史错误只留了供应商代码和 request ID，缺少具体消息，成功复测的合同当初在哪个方向遭审核仍不清楚。供应商也未指出触发片段。排查后建议保留限长、脱敏的错误消息，在任务详情中分开展示正文、原文摘要和中文摘要的进度。此类 400 不宜持续自动重试，恢复时只补失败阶段。

[《DARPA 摘要内容审核失败诊断（2026-10-13）》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/investigations/darpa/2026-10-13-summary-inspection-diagnosis.md)
