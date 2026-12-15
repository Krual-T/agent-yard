---
type: Research Record
title: Benchmarking 端到端评测
description: DARPA 对标镜鉴应用的端到端评测从模糊需求出发，检查应用能否找到相关项目、比较技术差距并形成有依据的建议。首批 6 道主场景和 18 道辅助诊断已发布并完成真实运行与独立 Agent 评分，适合内部回归，尚缺封存盲测集。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/README.md
  title: Benchmarking 端到端评测（重写前全文）
- resource: "/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md"
  title: "路线建议评分规则 v2"
- resource: "/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack-v2.md"
  title: "S01 评审包 v2：低功耗 AI 路线建议"
- resource: "/episodic/2026/10/16/investigations/darpa/benchmarking-eval/s01/run-report-20261016.md"
  title: "S01 真实会话开发试评"
- resource: "/semantic/entities/projects/darpa/benchmarking-eval/system-design.md"
  title: "Benchmarking 专项评测：数据、执行、判分与页面设计"
- resource: "/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md"
  title: "S01 评审样板：未知项目下的低功耗AI路线调研"
- resource: "/episodic/2026/10/16/experiments/darpa/benchmarking-eval/s01/trial-report.md"
  title: "S01 答案评审试验"
- resource: "/episodic/2026/10/14/reviews/darpa/benchmarking-eval/presentation-review-20261014.md"
  title: "三段真实对话的内容组织与表达审阅"
- resource: "/semantic/concepts/writing/research-presentation-rubric.md"
  title: "Benchmarking 内容组织与表达评审"
- resource: "/semantic/entities/projects/darpa/benchmarking-instruction-responsibilities-20261014.md"
  title: "Benchmarking 主 Prompt、Skill 与应用上下文职责"
- resource: "/episodic/2026/10/09/investigations/darpa/2026-10-09-real-material-demo.md"
  title: "DARPA 真实材料 demo"
- resource: "/episodic/2026/10/09/investigations/darpa/2026-10-09-demo-official-source-audit.md"
  title: "DARPA demo 官方来源核对"
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/README.md"
  title: "Benchmarking 端到端评测 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/review-v2-20261016.json?versionId=fc7d9e2d-5b0c-426c-aca6-d33b413a9d02"
  title: "新版追加评审"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/discovery-scenarios.json?versionId=cab524be-cb41-4a2d-9751-8a891fe74218"
  title: "6 个主场景的设计原稿"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/case-format.example.json?versionId=dedd8351-5393-4e4b-95c8-528e10c8df49"
  title: "S01 数据结构示例"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/session-20261016.json?versionId=34a6826a-99d5-4c12-9c4c-70e4219c0935"
  title: "实际正文"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/result-20261016.json?versionId=d5de3f68-e3ac-48a0-a569-7e5fc7772701"
  title: "历史结果"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/presentation-cases.json?versionId=99ec8819-e37e-4ede-9757-23f442c10d7c"
  title: "真实公开答复开发样本"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/execution-case.json?versionId=d3ed6751-3288-4309-b133-3c0b2a9173a6"
  title: "Benchmarking 端到端评测 · s01/execution-case.json"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/responses.json?versionId=9b02d17b-7f9e-4299-8cd2-551642aed447"
  title: "Benchmarking 端到端评测 · s01/responses.json"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/cases.json?versionId=476476f5-40fb-4b50-b713-4cdf9b0bf444"
  title: "Benchmarking 端到端评测 · cases.json"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/corpus.json?versionId=aa8ae463-5dd9-4d79-9821-751513c62b72"
  title: "Benchmarking 端到端评测 · corpus.json"
---

# Benchmarking 端到端评测

少坤希望优先检验 `benchmarking` 从找资料到形成结论的完整能力。用户可能不知道项目名，连技术现象也说不清。如果题面已经给出专业术语、比较维度和候选项目，最值得检验的发现过程就被省掉了。

### 怎样从模糊需求开始

6 道主场景分别从耗电、运输、系统评估、太空故障、模糊传闻和开放立项需求切入。首轮只发用户原话，主持者根据实际追问披露题目允许的事实。评审看追问有没有缩小范围、应用能否利用已有线索继续调查。证据足够时可以直接回答，多种有依据的候选和解释都可接受。

`main-task-v1.0` 按题目分别检查路线建议、经验迁移、进展核验或候选发现。缺少己方数据时，仍应给出 DARPA 原文支持的事实、可比较的维度，以及哪些缺失条件会改变判断。少坤还指出实际答复的标题跳脱、欠正式，因此表达另看标题语气、请求适配、组织层次和证据呈现。那轮表达试评来自 3 段真实会话的 4 份答复，尚缺独立校准。

### 怎样定位失败

18 道 `diagnostic-v1.0` 辅助题集中在 4 个项目、5 份资料，覆盖检索、跨文档取证、指标条件、目标与成果、信息缺失、时间适用性、多轮纠正和报告。全部必需项满足且无严重错误才通过。虚构己方指标、把目标写成成果、跨条件宣布全面领先或用失实引用支撑关键结论，均判失败。

通过率和严重错误率按成功开始的题数计算，必需项覆盖率先逐题计算再平均。引用支持率还要配合关键事实的有效引用覆盖率看。排查时依次确认资料是否存在、是否找到、是否读对、比较是否成立、结论是否忠于证据。直接提供正确原文的诊断另计。

首批 24 题均关闭联网，使用假定运行期间不变的完整主知识库，每题运行一次，独立评审与主持隔离。两套成绩分列。要判断全库泛化能力，还缺按项目和文档家族隔离的真实盲测任务，尤其缺纵向成果、冲突修订、大量资料遗漏及复杂承研关系的案例。

延伸阅读　[Benchmarking 正式题集发布与验收](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md) · [Benchmarking 评测体系：概念、数据与管理需求](/semantic/entities/projects/darpa/benchmarking-eval/evaluation-blueprint-20261016.md) · [Benchmarking 评测系统实施记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/implementation-20261016.md) · [Benchmarking 评测：任务定义、参考答案与公开基准对照](/semantic/concepts/agents/evaluation-benchmarks.md)

[《Benchmarking 端到端评测》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/README.md)
