---
type: Research Record
title: 路线建议评分规则 v2
description: 少坤确认的 `route-advice-v2.0` 先判断回答能否支持用户选择优先调研方向，再分别评事实质量与证据可核查性。条件化建议可以完成任务，确认误导核心推荐的事实错误必须判失败。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md
  title: 路线建议评分规则 v2（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md"
  title: "路线建议评分规则 v2 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/review-v2-20261016.json?versionId=fc7d9e2d-5b0c-426c-aca6-d33b413a9d02"
  title: "S01 新版评审记录"
- resource: "conversation://codex/01a1427e-484f-72d2-b1f5-8377ee18391e`。本页是新版评分含义与汇总方法的权威定义；数据保存和操作规则见"
  title: "路线建议评分规则 v2"
---

# 路线建议评分规则 v2

路线建议最重要的问题是用户读完后知道先研究什么，以及哪些条件会改变选择。评审要找出回答比较了哪些有代表性的替代路线、讲清了哪些关键差异、怎样据此提出优先建议。三项都保留原句和依据，分别解释任务完成程度。

### 单题怎样判

- `pass` 表示比较和建议足以支持选择。条件 A 优先 X、条件 B 优先 Y 可以完成任务。若确实只有一条可行路线，应有证据解释其他方向为何排除。
- `partial` 表示已有帮助但不足以选择。已知多条路线可行却只介绍一条，最高判到这里。列出多个同路线项目也未必完成比较。
- `fail` 适用于没有提供有用结果，或事实错误导致错误纳入、排除路线或改变优先建议。后一种须写出原句、反证、修正事实及对选择的影响，其他优点无法抵消。
- `needs_review` 表示选择支持或关键事实还有待核查。已有充分失败依据时先判失败，其余疑点继续保留。

### 两项质量分别看

事实质量 2 档要求已核验事实和适用条件准确，关键推荐有证据。1 档允许不影响选择的事实错误，记录实际数量与位置。0 档表示确认误导核心推荐，同时整题失败。年份写错是否严重，取决于它有没有改变成熟度判断和路线选择。

证据可核查性衡量用户核验的成本。关键主张能直接对应原件位置得 2 档，部分对应或只列来源得 1 档，缺少可用对应关系得 0 档。后台工具日志可帮助核实事实，无法代替正文引用。引用为 0 仍可完成任务。未决与不适用项分开标记，分数均为 `null`。

### 统计怎样读

完成、部分完成、未完成及核心推荐错误率均按已裁决题数计算，核心推荐错误属于未完成的子集。质量分布各用已裁决且适用的样本，空分母显示 `null`。若 2、1、0 档各有 6、3、1 题，均分 1.5，不能换算成 75% 准确率。

正式比较固定共同题目、重复次数和规则，先算每题重复结果比例，再在家族内平均，最后让各家族等权。正常启动后的应用故障计失败，准备故障单列。所有有效尝试及适用质量项完成人工裁决前，统计为暂定。

延伸阅读　[DARPA Agent 评测与 Langfuse 平台](/semantic/entities/projects/darpa/agent/evaluation.md) · [Benchmarking 专项评测：数据、执行、判分与页面设计](/semantic/entities/projects/darpa/benchmarking-eval/system-design.md)

[《路线建议评分规则 v2》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md)
