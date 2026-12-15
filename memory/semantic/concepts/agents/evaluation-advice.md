---
type: Research Record
title: 写作与 Agentic RAG 评测建议核查
description: DARPA 路线建议评测应先判断回答能否支持选择，再用真实工具记录定位失败。最值得尝试的是用人工裁决过的真实答案和成对变体检验裁判能否分清事实、完成度与证据问题。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/evaluation-advice.md
  title: 写作与 Agentic RAG 评测建议核查（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/external-evaluation-advice-review-20261017.md"
  title: "写作与 Agentic RAG 评测建议核查 · original-research-record"
- resource: "https://arxiv.org/html/2503.05244v4"
  title: "写作与 Agentic RAG 评测建议核查 · WritingBench"
- resource: "https://aclanthology.org/2026.acl-long.317.pdf"
  title: "写作与 Agentic RAG 评测建议核查 · HoWToBench / ToW"
- resource: "https://arxiv.org/html/2602.19127v1"
  title: "写作与 Agentic RAG 评测建议核查 · AgenticRAGTracer"
- resource: "https://arxiv.org/abs/2510.04550"
  title: "写作与 Agentic RAG 评测建议核查 · TRAJECT-Bench"
- resource: "https://arxiv.org/abs/2511.04502"
  title: "写作与 Agentic RAG 评测建议核查 · RAGalyst"
- resource: "https://github.com/datacurve-ai/deep-swe"
  title: "写作与 Agentic RAG 评测建议核查 · Datacurve DeepSWE"
---

# 写作与 Agentic RAG 评测建议核查

少坤提供的写作与 Agentic RAG 评测问答里，逐题判据、证据核验和裁判校准都值得借鉴。DARPA 路线建议 v2 已经允许有依据的替代候选和条件性推荐，要求改变核心推荐的事实错误导致整题失败，并将完成度、事实质量和证据可核查性分开呈现。我建议优先检验这些规则能否判对真实失败。

### 过程记录用来解释失误

候选全部满足硬条件，仍可能集中在同一方向，漏掉足以改变选择的路线。找出项目差异之后，还要解释它怎样影响迁移、代价、风险或下一步。明确列为排除案例的项目，与被列为优先推荐的项目应分别判断。

通过系统实际记录的工具调用、返回材料和最终回答，可以区分没检索到、找到却没读、读后误解和推论超出证据。一次检索已经取得完整依据，就无需按预设步骤扣分。候选池用于核查覆盖，池外项目按相同条件审查，标注不全时无法计算全库召回率。

### 怎样校准裁判

WritingBench 每题生成五条标准再经人工审阅，值得借鉴的是审核并固定同题规则。HoWToBench 的 0.93 是系统级 Pearson 相关性，单篇判分还要另验。AgenticRAGTracer 和 TRAJECT-Bench 可帮助诊断证据依赖与工具使用，Datacurve DeepSWE 的行为验证器则难以直接判断开放推荐的适用性。

我提出用少量已有人工裁决的答案做成对试验。等义改写应保持事实判定稳定，删掉路线比较应降低完成度，删掉来源对应关系应降低可核查性，把关键硬件要求写反应触发严重错误。用户补充不能改硬件时，还要检查建议是否随路线事实调整。

先查误放行和误拒绝，再决定是否增加评分树或过程指标。这组实验尚未执行，少坤也未采纳为新规则。研究沿用现有、假定少变的知识库。

延伸阅读　[Benchmarking 评测：任务定义、参考答案与公开基准对照](/semantic/concepts/agents/evaluation-benchmarks.md) · [路线建议评分规则 v2](/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md) · [S01 答案评审试验](/episodic/2026/10/16/experiments/darpa/benchmarking-eval/s01/trial-report.md)

[《写作与 Agentic RAG 评测建议核查》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/evaluation-advice.md)
