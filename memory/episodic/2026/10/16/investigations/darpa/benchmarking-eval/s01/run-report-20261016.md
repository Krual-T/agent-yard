---
type: Research Record
title: S01 真实会话开发试评
description: S01 第一次真实会话开发试评按 `s01-rubric-v1.1` 判为失败。应用检索到了 HyDDENN 的硬件要求，却将项目概括为“不靠硬件”，并据此向软件团队推荐这条路线。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/16/investigations/darpa/benchmarking-eval/s01/run-report-20261016.md
  title: S01 真实会话开发试评（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/s01/run-report-20261016.md"
  title: "S01 真实会话开发试评 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/execution-case.json?versionId=d3ed6751-3288-4309-b133-3c0b2a9173a6"
  title: "S01 真实会话开发试评 · execution-case.json"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/session-20261016.json?versionId=34a6826a-99d5-4c12-9c4c-70e4219c0935"
  title: "实际公开正文"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/result-20261016.json?versionId=d5de3f68-e3ac-48a0-a569-7e5fc7772701"
  title: "结构化结果"
---

# S01 真实会话开发试评

10 月 16 日上午，独立主持用“小设备跑 AI 太耗电，听说可以少搬数据，DARPA 有什么值得先研究”启动真实 `benchmarking/default` 会话。应用给出完整建议，末尾只邀请用户按需继续，主持便停止了。全程只有首问，电池供电、图像推理和团队能力都未披露。

### 哪个错误决定了结果

主评和独立复核都判 R1、R3、R4 通过。答复解释了 OPTIMA、FRANC 与数据搬移和能耗的联系，给出先看 OPTIMA 的理由，也说明芯片设计能力、MAC 负载和位宽怎样影响选择。用户没说过的条件都按假设处理。

R2 失败决定了总判。答复把 HyDDENN 说成“不靠硬件”，进而推荐算法、软件或系统集成团队优先研究。检索返回的片段已有硬件实现信息，应用没有继续读完整原文。原文要求 FPGA/COTS 原型演示、ASIC 架构和 RTL 逻辑设计。借鉴超维表示有依据，把整个项目说成脱离硬件就越过了证据。

另外，VLSI 兼容性不足以排出 OPTIMA 最接近量产，ScAN 的征集排除项也没有给出 DARPA 要等 CIM 成熟的路线顺序。这两处保留为缺证推断。正文缺精确引用，当时 R1 允许沿工具结果核对，仍判通过。用户能否自行查证值得单独评分。

### 试跑条件与成本

后端 `6934c586`，主模型 `deepseek/deepseek-v4-pro-thinking`。独立数据库复制了完整知识库的 13,922 份文档和 741,916 个分块，ES 与原件仍实时只读，关闭外网搜索。主助手执行 197.113 秒，11 次工具调用全部完成。6 次主模型调用累计 229,589 tokens，应用记费 ¥0.8829，未与供应商对账，也缺标题、向量和重排费用。这轮验证了单题执行到判分的过程，多轮澄清尚未触发。

延伸阅读　[S01 评审样板：未知项目下的低功耗AI路线调研](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md)

[《S01 真实会话开发试评》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/16/investigations/darpa/benchmarking-eval/s01/run-report-20261016.md)
