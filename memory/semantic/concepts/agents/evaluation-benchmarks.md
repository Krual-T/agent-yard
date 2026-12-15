---
type: Research Record
title: Benchmarking 评测：任务定义、参考答案与公开基准对照
description: DARPA 对标镜鉴适合用允许澄清的完整业务任务评测，重点看系统能否依据材料帮助用户作出判断，并避免改变决策的严重错误。公开基准可分别借鉴出题、证据标注和评分方法，S01 适合先检验整套评审能否工作。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/evaluation-benchmarks.md
  title: Benchmarking 评测：任务定义、参考答案与公开基准对照（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/first-principles-and-related-benchmarks-20261016.md"
  title: "Benchmarking 评测：任务定义、参考答案与公开基准对照 · original-research-record"
- resource: "https://huggingface.co/datasets/allenai/qasper"
  title: "Benchmarking 评测：任务定义、参考答案与公开基准对照 · QASPER"
- resource: "https://arxiv.org/pdf/2401.15391"
  title: "Benchmarking 评测：任务定义、参考答案与公开基准对照 · MultiHop-RAG"
- resource: "https://nextplusplus.github.io/TAT-QA/"
  title: "Benchmarking 评测：任务定义、参考答案与公开基准对照 · TAT-QA"
- resource: "https://aclanthology.org/2024.acl-long.578.pdf"
  title: "Benchmarking 评测：任务定义、参考答案与公开基准对照 · CLAMBER"
- resource: "https://arxiv.org/html/2305.14627v2"
  title: "Benchmarking 评测：任务定义、参考答案与公开基准对照 · ALCE"
- resource: "https://arxiv.org/html/2511.07685v1"
  title: "Benchmarking 评测：任务定义、参考答案与公开基准对照 · ResearchRubrics"
- resource: "https://arxiv.org/html/2601.08536v1"
  title: "Benchmarking 评测：任务定义、参考答案与公开基准对照 · DeepResearch Bench II"
- resource: "https://raw.githubusercontent.com/yixuantt/MultiHop-RAG/main/qa_evaluate.py"
  title: "回答评分脚本"
- resource: "https://raw.githubusercontent.com/yixuantt/MultiHop-RAG/main/retrieval_evaluate.py"
  title: "检索评分脚本"
- resource: "https://github.com/scaleapi/researchrubrics"
  title: "公开仓库"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/case-format.example.json?versionId=dedd8351-5393-4e4b-95c8-528e10c8df49"
  title: "case-format示例"
---

# Benchmarking 评测：任务定义、参考答案与公开基准对照

技术对标最终要回答用户值得研究谁、差距在哪里、哪些经验能迁移，以及下一步先验证什么。我建议把 DARPA 主评测按用户要作出的判断分成五类，分别是候选发现与筛选、条件对比与差距判断、成熟度与主张核验、机制解释与经验迁移、路线建议与验证计划。每题选一个主要目标，另记次要目标。检索、计算、对话轮数和交付形式分开标注。

### 从真实需求制作参考答案

借鉴 QASPER，让提问者保留不知道项目名、术语或关键条件的状态，再由读过原件的人制作参考证据。结合 DeepResearch Bench II 和 ResearchRubrics 的逐题规则，将私有参考分三层。

- 事实层保存对象、指标、数值与单位、适用条件、时间、出处及未知项，区分研究目标、模拟、演示和实测。
- 判断层说明证据支持哪些推论，哪些条件会改变建议，容纳其他有据候选。
- 验收层写清最低结果和会改变决策的严重错误。新候选若影响总判，先独立核验，成立后更新参考版本并重评相关系统。

用户可披露事实与私有参考分开，按对话中已经披露的信息评分。同一项目、文档家族和近重复变体一起划入开发集或测试集。资料缺失、解析失败和检索遗漏要分别识别。

### 怎样判断通过

建议同时报告任务通过率和严重错误率。所有适用的最低项满足且无严重错误才通过。事实、引用、推理、交互、表达和成本分项展示。主张都有出处，仍可能漏答关键问题。需要多份证据时，应集齐任一套完整的可接受组合。

公开评分代码也值得核对。我读到的 MultiHop-RAG 主分支脚本把预测与参考共享任一单词算作答对，Hits@K 命中任一证据即记 1。ResearchRubrics 仓库用二值评分，正负权重进入分子，只用正权重总和归一。复现时要注明具体实现。

当时已有 18 道集中于少数项目的开发题、6 个模糊需求候选和 S01 评审样板。S01 问小设备 AI 耗电时先研究哪条减少数据搬移的路线。用户可经追问披露电池供电和图像推理，负载、硬件能否更换仍影响推荐。耗电感受不足以确定瓶颈，项目目标也不能直接换算成整机收益。

S01 首问由助手构造，仍需业务人员确认自然程度、审阅完整会话并校准裁判。这些分类和评分是研究建议，尚未形成封存测试集或新的应用成绩。

延伸阅读　[S01 评审样板：未知项目下的低功耗AI路线调研](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md) · [Benchmarking 端到端评测](/semantic/entities/projects/darpa/benchmarking-eval/README.md)

[《Benchmarking 评测：任务定义、参考答案与公开基准对照》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/evaluation-benchmarks.md)
