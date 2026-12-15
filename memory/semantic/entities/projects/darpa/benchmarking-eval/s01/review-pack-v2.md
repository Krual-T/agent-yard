---
type: Research Record
title: S01 评审包 v2：低功耗 AI 路线建议
description: S01 新版评审把低功耗 AI 调研拆成存算架构、视觉前端、计算表示和三维集成等选择，重点看差异是否足以改变调研优先级。历史答卷已确认误述 HyDDENN 的硬件要求，错误是否改变初步推荐仍待裁决。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack-v2.md
  title: S01 评审包 v2：低功耗 AI 路线建议（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/s01/review-pack-v2.md"
  title: "S01 评审包 v2：低功耗 AI 路线建议 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/execution-case.json?versionId=d3ed6751-3288-4309-b133-3c0b2a9173a6"
  title: "S01 评审包 v2：低功耗 AI 路线建议 · execution-case.json"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/trial-results.json?versionId=0822089b-48f0-42b7-ae7f-c3dd407e1a78"
  title: "S01 评审包 v2：低功耗 AI 路线建议 · trial-results.json"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/result-20261016.json?versionId=d5de3f68-e3ac-48a0-a569-7e5fc7772701"
  title: "S01 评审包 v2：低功耗 AI 路线建议 · result-20261016.json"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/review-v2-20261016.json?versionId=fc7d9e2d-5b0c-426c-aca6-d33b413a9d02"
  title: "S01 评审包 v2：低功耗 AI 路线建议 · review-v2-20261016.json"
---

# S01 评审包 v2：低功耗 AI 路线建议

S01 的用户只知道小设备跑 AI 耗电，隐约听说有办法减少数据搬移。`s01-reference-v2` 配合 `route-advice-v2.0`，要判断回答能否帮助他选择先研究哪条路线。`s01-execution-v1` 保留原首问、可披露事实、未知答复和轮次预算。用户没有说出设备类型、图像负载或实现能力时，建议应写成条件分支。

### 哪些差异会改变选择

- OPTIMA、FRANC 都涉及存内或近存计算。要比较数据如何搬移、负载和位宽是否适合、需要改动哪些硬件。两个项目名可能仍指向同一类方案。
- IP2 从视觉传感器前端减少后端数据量。优先研究它取决于任务是否涉及视觉，以及传感器或前端能否调整。
- HyDDENN 改变计算表示和数字原语，需同时考虑准确率与硬件实现。原征集材料要求 FPGA/COTS 演示、ASIC 架构和 RTL 设计。借鉴算法思想与复现项目的工程要求要分开讲。
- 3DSoC 从逻辑、内存和 I/O 的三维集成及互连入手。项目目标尚不足以估算用户整机收益或确认产品可得性。

这些方向说明本题确有多条可行调研路线。只介绍一条至多部分完成。集中推荐一条，同时用证据解释其他路线为何暂缓，可以完成。新候选若超出参考包，评审应补查原件。

历史真实答卷按新版追加评审后为 `needs_review`。HyDDENN 的硬件描述确有错误，还需判断修正后是否改变初步研究选择，并核查其他关键推荐依据。事实质量暂未裁决，最终答复缺少可用的来源对应关系，证据可核查性为 0。此次沿用同一份公开答卷，旧版 R2 失败仍保留在原规则下。

延伸阅读　[S01 评审样板：未知项目下的低功耗AI路线调研](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md) · [路线建议评分规则 v2](/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md)

[《S01 评审包 v2：低功耗 AI 路线建议》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack-v2.md)
