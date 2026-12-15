---
type: Research Record
title: "DARPA 摘要内容审核失败诊断（2026-10-13）"
description: "研究记录：DARPA 摘要内容审核失败诊断（2026-10-13）；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-summary-inspection-diagnosis.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:58:49+08:00"
---

# DARPA 摘要内容审核失败诊断（2026-10-13）

## 结论

北京时间 2026-10-13 10:21–10:28，对批次 `darpa-20261011-flat` 的 10 份摘要审核失败文档逐份核对正式数据库和 Elasticsearch，并各发送一次相同模型、相同提示词、相同正文的诊断请求。

- 10 份均已完成正文解析、分块和索引：`parse_status=completed`、`summary_status=failed`，929 个正文 `text` 分块全部能在 ES 按 chunk ID 对应找到。
- 7 份在 `summary_original` 失败，3 份在 `summary_zh` 失败；后者各有一条原文摘要已保存、向量化并索引。
- 本次复测中，9 份文档的请求明确因输入内容审核未通过而被拒绝；另一份 HTTP 200，历史拒绝本次未复现，不能判断它历史上是输入还是输出审核。
- 没有修改正式状态、保存诊断摘要、重跑全文处理、更换模型或删改正文以寻求审核通过。

## 逐份结果

以下“正文数”同时等于 DB 的 `text` 数与 ES 正文记录数。全部文档启用，所有 DB chunk 的 `index_status=ready`。

| 文档 ID 前缀 | 文档 | 原失败阶段 | 正文数 | 原文摘要已索引 | 本次同请求复现 |
| --- | --- | --- | ---: | --- | --- |
| `198ebbab` | HR001123R0001 (TASS IDIQ RFP).pdf | 原文摘要 | 318 | 否 | 400，输入审核拒绝 |
| `2c1f5589` | Attachment_5-DARPA-BAA-14-49-Gantt_Chart_Template.xlsx | 原文摘要 | 4 | 否 | 400，输入审核拒绝 |
| `3ba7a9a5` | Attachment_K_Accelerated_Contract_Award_Option_Model_Contract__Small_Business_.pdf | 原文摘要 | 96 | 否 | 400，输入审核拒绝 |
| `48b04683` | DARPA-SN-19-46_Amendment_1.pdf | 中文摘要 | 11 | 是 | 400，输入审核拒绝 |
| `49380ca3` | DARPA-SN-18-45_FINAL_Amended.docx | 中文摘要 | 14 | 是 | 400，输入审核拒绝 |
| `66aeea98` | Business Systems Support Services | 中文摘要 | 1 | 是 | 400，输入审核拒绝 |
| `6e418138` | DARPA_SubT_BAA_(DRAFT).pdf | 原文摘要 | 222 | 否 | 400，输入审核拒绝 |
| `78b3c5d6` | Revolutionizing Prosthetics | 原文摘要 | 4 | 否 | 400，输入审核拒绝 |
| `78bc32f6` | DARPA-RA-16-05_Amendment_1.pdf | 原文摘要 | 163 | 否 | 400，输入审核拒绝 |
| `7ca027ad` | Attachment_K_Accelerated_Contract_Award_Option_Model_Contract__Small_Business_.pdf | 原文摘要 | 96 | 否 | 200，输出 2,528 字符，正常结束 |

同名合同是两个不同的 document ID；输入长度分别为 60,224 与 60,159 字符，不能当作完全相同的请求。

## 供应商证据与边界

本次实际模型为 `deepseek-v4.1-flash`，知识库模型标识为 `application:chat`。9 个失败响应均为 HTTP 400，`type/code=data_inspection_failed`，完整 message 一致：

> `<400> InternalError.Algo.DataInspectionFailed: Input text data may contain inappropriate content.`

首轮三个代表串行请求在 0.896–3.492 秒返回。随后其余七份各调用一次、无自动重试，设置单次总上限 30 秒，并在 429 或超过 10 秒时停止。后七份实际耗时 0.838–9.473 秒，无限流、无超时；成功合同响应 `finish_reason=stop`。

代表 request ID：

- Gantt 原文摘要：`d0f0bae1-b792-9093-b209-781c767bbcd2`。
- Business Systems 中文摘要：`2053012e-4427-9d3b-9c25-628ff75c4a22`。
- 第一份合同原文摘要：`a3f8e589-a06b-97e5-a355-18f889187010`。

原失败记录只保存了 provider code 和 request ID，没有供应商 message；日志搜索也未找到该 message。因此“输入审核拒绝”是本次逐份复现的确证，不应声称恢复了历史 HTTP 响应。对于本次成功的第二份合同，只能确定原失败未复现；原因可能涉及供应商判定变化，但当前证据不能进一步确定。

供应商没有给出触发片段或具体规则，不能凭 DARPA、军工、生物技术等主题猜测哪个词触发，也不能据此认定供应商误报。

## 提示词与正文核对

`postprocessing_service.py` 的原文摘要 system prompt 是通用摘要指令；中文摘要 system prompt 是通用中文摘要指令，不引用 DARPA 模板。两个阶段的 user 消息均来自原始正文 chunk 的 `content`，按 `chunk_index` 排序、以两个换行连接，截前 120,000 字符。中文摘要并非翻译已生成的原文摘要。

10 份重建输入长度与原失败 span 的 `input_characters` 完全一致。输入范围为 3,057–120,000 字符，无整份空输入，也没有只含 `None/null/nan/undefined` 的占位 chunk。6 份文档中共有 8 个纯空白 chunk，但其余真实正文均已传入；该现象不能解释全部 10 份审核拒绝。

Gantt 材料包含表格与公式，合同包含 HTML 表格，Business Systems 包含真实招标正文；没有发现漏取正文字段。两份长文确实按现有规则截断：TASS 由 214,607 截至 120,000 字符，SubT 由 129,051 截至 120,000 字符。

第二份合同本次用相同公共原文 prompt 成功，说明这不是该公共 prompt 对所有材料都失败。仍无法仅凭错误响应区分正文中的具体内容、正文与提示词组合或供应商判定变化。

## 建议

1. 在既有上游错误提取中保留经过凭据脱敏与长度限制的 provider message，继续保留 request ID；可从明确 message 派生 `input/output/unknown` 审核方向。当前丢弃 message 使排查不得不重复发请求。
2. 任务详情明确显示“正文已完成，原文摘要失败”或“正文与原文摘要已完成，中文摘要失败”，同时展示供应商审核原因。不要因摘要失败把正文标为解析失败，也不要隐藏已完成的正文索引。
3. 这类 400 不做持续自动重试；需要供应商排查时携带 request ID。恢复时只补失败摘要阶段，复用已经完成的正文与原文摘要。本次未擅自改变重试或摘要策略。

## 证据位置

正式服务目录：`/home/tsk/projects/darpa_fullstack/darpa_backend`。

远端隔离诊断目录 `.test-impact/diagnosis-20261013-summary/` 包含：

- `inspection.jsonl`：逐份 DB/ES 状态、摘要元数据、失败 span 与输入核对。
- `reproduction.jsonl`：首轮 3 份单次请求结果。
- `reproduction-remaining.jsonl`：其余 7 份单次请求结果。
- `inspect_summary.py` / `reproduce_summary.py`：只读诊断与复现脚本。

诊断 JSON 未包含凭据；实际输入未在日志中整份输出。DB 使用只读事务，ES 仅查询。
