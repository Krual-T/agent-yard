---
type: Note
title: DARPA Agent 评测与 Langfuse 平台
description: DARPA 的对标评测用 6 道模糊需求主场景检验决策支持能力，用 18 道辅助诊断题定位具体问题。外部 Codex 主持，真实应用答题，独立 Codex 复核，Langfuse 在同一 DARPA 项目内保存题集、实验与评审。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/evaluation.md
  title: DARPA Agent 评测与 Langfuse 平台（重写前全文）
- resource: "/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-prototype-20261017.md"
  title: "DARPA 评测管理界面原型"
- resource: "/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-implementation-20261017.md"
  title: "DARPA 评测管理界面实施记录"
- resource: "/semantic/concepts/agents/evaluation-advice.md"
  title: "写作与 Agentic RAG 评测建议核查"
- resource: "/episodic/2026/10/16/investigations/darpa/benchmarking-eval/s01/run-report-20261016.md"
  title: "S01 真实会话开发试评"
- resource: "/episodic/2026/10/14/reviews/darpa/benchmarking-eval/presentation-review-20261014.md"
  title: "三段真实对话的内容组织与表达审阅"
- resource: "/episodic/2026/10/16/experiments/darpa/benchmarking-eval/s01/trial-report.md"
  title: "S01 答案评审试验"
- resource: "/semantic/entities/projects/darpa/benchmarking-eval/README.md"
  title: "Benchmarking 端到端评测"
- resource: "/semantic/entities/projects/darpa/benchmarking-eval/langfuse-migration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "DARPA 评测平台取舍：Langfuse 与现有系统"
- resource: "/semantic/entities/infrastructure/fayu-langfuse-performance.md"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留"
- resource: "/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md"
  title: "路线建议评分规则 v2"
- resource: "/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack-v2.md"
  title: "S01 评审包 v2：低功耗 AI 路线建议"
- resource: "/semantic/entities/projects/darpa/agent/benchmarking.md"
  title: "DARPA 对标镜鉴应用与查询契约"
- resource: "/semantic/entities/projects/darpa/benchmarking-eval/system-design.md"
  title: "Benchmarking 专项评测：数据、执行、判分与页面设计"
- resource: "/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md"
  title: "S01 评审样板：未知项目下的低功耗AI路线调研"
- resource: "https://langfuse.com/docs/evaluation/overview"
  title: "DARPA Agent 评测与 Langfuse 平台 · langfuse-evaluation-docs"
- resource: "https://langfuse.com/docs/evaluation/scores/score-analytics"
  title: "DARPA Agent 评测与 Langfuse 平台 · langfuse-score-analytics-docs"
- resource: "conversation://codex/01a1582a-83dc-7783-bc07-fa26a73bc02a"
  title: "DARPA Agent 评测与 Langfuse 平台 · owner-evaluation-optimization-20261020"
- resource: "conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1"
  title: "DARPA Agent 评测与 Langfuse 平台 · owner-quality-reflection-20261018"
- resource: "conversation://codex/01a14a33-53dc-7de2-9c15-6c0d2546252a"
  title: "DARPA Agent 评测与 Langfuse 平台 · owner-evaluation-ui-20261017"
- resource: "conversation://codex/01a14418-2416-7782-a6a4-892e2d16f264"
  title: "DARPA Agent 评测与 Langfuse 平台 · owner-live-benchmark-corpus-20261016"
- resource: "conversation://codex/01a1427e-484f-72d2-b1f5-8377ee18391e"
  title: "DARPA Agent 评测与 Langfuse 平台 · owner-benchmark-metric-boundaries-20261016"
- resource: "conversation://lifekernel/2026-10-16-benchmarking-first-principles"
  title: "DARPA Agent 评测与 Langfuse 平台 · owner-first-principles-benchmark-20261016"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md"
  title: "DARPA Agent 评测与 Langfuse 平台"
- resource: "http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7/dashboards/cmvhjkbm90005ml30d3wymm7p?dateRange=1792108800000-1792281600000"
  title: "评测基准概览"
- resource: "http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7/experiments?dateRange=90d&viewId=cmvhkgy1t000fml309j0tmltq"
  title: "实验结果"
- resource: "http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7/traces/c2fef7bf160249aab379aa1209c1e2f4?observation=b379aa1209c1e2f4"
  title: "对应收卷 observation"
- resource: "http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7/experiments/results?baseline=70fa1501-fbc0-4e87-a22c-21710f8bba68%3A1&c=10add42c-d8c8-472b-a82a-6c6f278c216b%3A1"
  title: "逐题比较"
- resource: "http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7"
  title: "DARPA 项目"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/review-v2-20261016.json?versionId=fc7d9e2d-5b0c-426c-aca6-d33b413a9d02"
  title: "v2追加评审"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/discovery-scenarios.json?versionId=cab524be-cb41-4a2d-9751-8a891fe74218"
  title: "6 个模糊需求主场景"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/case-format.example.json?versionId=dedd8351-5393-4e4b-95c8-528e10c8df49"
  title: "S01 结构示例"
---

# DARPA Agent 评测与 Langfuse 平台

## 怎样判断对标建议有用

少坤提出，用户常常连该对标哪个项目都不知道，需求也说不清。6 道主场景因此从模糊问题起步，考察 `benchmarking/default` 能否澄清需求、发现候选、核对证据、比较差距并建议优先探索的方向。允许有依据的替代候选。另 18 题单独检查目标与成果区分、信息缺失、多轮纠正等能力。两套题均有经独立原文复核的参考回答、依据和判分条件，适合内部回归。检验未见项目上的泛化能力还需另选项目和文档家族。

主场景用 `main-task-v1.0`，诊断用 `diagnostic-v1.0`。路线建议沿用 `route-advice-v2.0` 的判断原则。用户条件不明时，讲清不同条件下优先选什么、为什么，就可以完成任务。多条路线可行却只介绍一条，算部分完成。年份写错但不影响选择，可以只扣事实分。把需要芯片设计能力的路线推荐给缺乏该能力的用户，整题不通过。事实有据但回答漏标出处，扣可核查性分。两项质量各评 0、1、2 分，主要看各档占比和核心推荐错误率，均分不换算成准确率。

## 怎样运行和读成绩

外部 Codex 用 `run-benchmarking-eval` 固定题集版本，逐题 `start`，按允许披露的事实回应追问并收卷。应用关闭联网，直接使用现有知识库，不复制或冻结索引，也看不到私有答案。独立 Codex 核查答卷和实际交付文件，提交复核并确认 `publication.status=published`。DARPA 正式汇总优先采用已提交的人工裁决。额外的 DeepSeek 裁判因缺少代表性标签校准，按少坤要求移除。

从 `/agent/evaluation` 看固定批次概览，再进同题集、同规则的实验，点开单题 `delegated.review` 查看问题原句、证据和纠正事实。2026 年 10 月 17 日完整复核的主场景为 2 题完成、4 题部分完成，事实均分 1/2，引用均分 0.5/2。诊断为 9 题通过、9 题未通过。迁移清理保留 5 次历史评测、54 条逐题记录和 172 条评分，未重跑或改判。`eval` 是观测标签，做题与收卷分属不同 trace，收卷未记成本时需另查执行轨迹。

延伸阅读　[Benchmarking 正式题集发布与验收](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md) · [Benchmarking 评测系统实施记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/implementation-20261016.md) · [Benchmarking 评测体系：概念、数据与管理需求](/semantic/entities/projects/darpa/benchmarking-eval/evaluation-blueprint-20261016.md) · [Benchmarking 评测：任务定义、参考答案与公开基准对照](/semantic/concepts/agents/evaluation-benchmarks.md)

[《DARPA Agent 评测与 Langfuse 平台》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/evaluation.md)
