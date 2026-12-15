---
type: Research Record
title: Benchmarking 评测体系：概念、数据与管理需求
description: 我为 DARPA 提出的评测蓝图区分题目、题集、实验、单次尝试和评审，让应用变化、题目变化与评分变化各有可解释的比较方法。题集质量取决于独立业务任务的覆盖、证据可靠性和裁判校准，单看条目数容易高估评测能力。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/evaluation-blueprint-20261016.md
  title: Benchmarking 评测体系：概念、数据与管理需求（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/evaluation-blueprint-20261016.md"
  title: "Benchmarking 评测体系：概念、数据与管理需求 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/discovery-scenarios.json?versionId=cab524be-cb41-4a2d-9751-8a891fe74218"
  title: "主场景候选 S01–S06"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/cases.json?versionId=476476f5-40fb-4b50-b713-4cdf9b0bf444"
  title: "辅助诊断 B01–B18"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/responses.json?versionId=9b02d17b-7f9e-4299-8cd2-551642aed447"
  title: "S01 判分练习回答"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/presentation-cases.json?versionId=99ec8819-e37e-4ede-9757-23f442c10d7c"
  title: "表达质量开发样本"
- resource: "https://inspect.aisi.org.uk/"
  title: "Benchmarking 评测体系：概念、数据与管理需求 · Inspect"
- resource: "https://docs.langchain.com/langsmith/evaluation-concepts"
  title: "Benchmarking 评测体系：概念、数据与管理需求 · LangSmith"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/case-format.example.json?versionId=dedd8351-5393-4e4b-95c8-528e10c8df49"
  title: "Benchmarking 评测体系：概念、数据与管理需求 · case-format.example.json"
- resource: "https://github.com/scaleapi/researchrubrics"
  title: "Benchmarking 评测体系：概念、数据与管理需求 · ResearchRubrics"
- resource: "https://github.com/sierra-research/tau2-bench/blob/main/docs/evaluation.md"
  title: "Benchmarking 评测体系：概念、数据与管理需求 · τ-Bench"
- resource: "https://crfm.stanford.edu/2022/11/17/helm.html"
  title: "场景覆盖、明确缺口、多维指标和可比条件"
- resource: "https://docs.langchain.com/langsmith/compare-experiment-results"
  title: "LangSmith 的比较界面"
- resource: "https://docs.langchain.com/langsmith/manage-datasets"
  title: "LangSmith 数据集版本管理"
---

# Benchmarking 评测体系：概念、数据与管理需求

少坤问起题目数量、每条数据该存什么，以及怎样从管理页看出应用有没有进步。讨论蓝图时，6 道主场景和 18 道诊断题还处于草案阶段，只有 S01 做过较完整的真实试评。同题的 10 份判分练习回答、3 段会话里的 4 份表达样本都另计。后来两套题集完成发布和内部回归。蓝图中的业务分类和产品组织是我当时的建议，路线建议评分已有少坤确认。

### 题集覆盖了哪些决策

我建议按用户最后要得到的结果分为候选发现、条件对比、进展核验、经验迁移和路线建议。多轮、报告、输入模糊、跨文档和时间冲突另作标签。把业务目标与关键难点交叉展示，同时列出题数、独立任务家族数、可评分数和待补证数，就能看出下一道题值得补在哪里。同题改写和重复运行有助于观察稳定性，扩展覆盖则需要新的业务问题。

每题分开保存公开输入、模拟用户知道什么及何时披露、评审私有的参考证据。参考包逐项说明事实成立的时间和条件、支持它的原文、它如何影响选择，以及哪些问题尚无答案。实际答卷归单次尝试，分数归评审，题目本身保留版本和来源家族。

### 怎样解释历史变化

题集固定题目版本，实验绑定应用配置和执行协议，每次尝试保存对话、工具轨迹及成本，每份答卷可按不同参考和规则追加评审。管理页据此分为题库、题集、实验、结果评审和历史比较。核查单题时，最有用的是并排看实际回答、支持或反驳它的原文、评分理由与裁决。

比较应用须固定题集、资料、协议和判分规则。多项配置同时改动，结论落在整个应用版本上。题面、用户事实或资料改变，应让新旧应用在新条件下重跑。只改参考或裁判且快照完整，可以重评同一批答卷。S01 从 `fail` 变为 `needs_review` 就来自规则和参考变化，应用只执行过一次。

小样本优先看逐题改善和退步。裁判还需用业务裁决过的回答检查等级分歧、严重错误漏检与误报，两个模型意见一致也可能一起判错。

延伸阅读　[路线建议评分规则 v2](/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md) · [Benchmarking 专项评测：数据、执行、判分与页面设计](/semantic/entities/projects/darpa/benchmarking-eval/system-design.md)

[《Benchmarking 评测体系：概念、数据与管理需求》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/evaluation-blueprint-20261016.md)
