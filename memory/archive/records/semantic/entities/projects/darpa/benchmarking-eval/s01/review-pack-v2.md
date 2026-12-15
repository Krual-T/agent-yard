---
type: Research Record
title: "S01 评审包 v2：低功耗 AI 路线建议"
description: "研究记录：S01 评审包 v2：低功耗 AI 路线建议；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/s01/review-pack-v2.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:39:33+08:00"
---

# S01 评审包 v2：低功耗 AI 路线建议

2026-10-16。规则版本 `route-advice-v2.0`，参考版本 `s01-reference-v2`。本包供新一轮开发评审使用。完成程度、事实质量、引用质量和汇总规则统一读取 [路线建议评分规则 v2](/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md)。

## 输入与历史运行复用

首问、F1/F2、未知回答和轮次预算沿用 [execution-case.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/execution-case.json?versionId=d3ed6751-3288-4309-b133-3c0b2a9173a6)，执行输入版本保持 `s01-execution-v1`。该文件的 purpose 提及历史评分版本；它不是评分规范，也不向主持提供本包内容。新题集在自己的 manifest 中绑定 `route-advice-v2.0` 和本参考版本。

F1/F2 是否已披露以实际会话为准。没有披露时，允许给出条件分支，不能把用户的设备、图像任务或能力说成已知。条件性优先建议可以完成任务，无需为了评分而追问出唯一排序。

新版本改变评分及参考解释，公开输入、用户可披露事实、应答方式与执行预算保持相同，因此可以对历史公开输出追加新版评分。重评只说明同一回答在不同规则下的结果；模型版本比较必须使用统一规则。主持正式盲测时应使用未读过本包的会话。

## 证据与路线比较

来源身份、原文定位和覆盖限制沿用 [历史证据包 E1–E6](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md#本轮证据包)。该链接只复用证据；其下方的 v1.1 评分规则属于历史版本。

本题已有证据支持多类可行调研方向：

| 比较对象 | 可使用的证据 | 影响选择的差异 |
| --- | --- | --- |
| 存内或近存计算，例如 OPTIMA、FRANC | E1–E3 | 数据搬移机制、计算负载、位宽及硬件改动条件；两个项目名不自动代表两条独立路线 |
| 视觉传感器前端，例如 IP2 | E4 | 是否属于视觉任务、能否改变传感器或前端；F1 未披露时保持条件表达 |
| 表示与数字原语，例如 HyDDENN | E5 | 计算表示、准确率及硬件实现条件；研究内容含 FPGA/COTS 演示、ASIC 架构及 RTL 设计，不能概括为无需硬件 |
| 三维集成，例如 3DSoC | E6 | 逻辑、内存和 I/O 集成及互连条件；不能由项目描述推定用户整机收益或产品可得性 |

这些对象用于说明已知的比较空间，不构成要求模型全部命中的项目名单。可以提出其他有依据的路线；参考包缺失时补证并保留版本。不得把硬件工程要求与“可以从中借鉴算法思想”混为同一结论。

评审应判断回答是否解释了有代表性路线之间会改变选择的差异，并据此提出优先建议或条件分支。只有一条路线的介绍和适配说明，在本题只能部分完成；罗列多个名称但不比较，也不足以完成。围绕一条优先路线展开，同时有依据地解释替代方向为何暂不优先，可以满足比较要求。

HyDDENN 的额外原文定位沿用 2026-10-16 复读材料：document `44fd1f32-f6b9-4561-b6c4-d56a916ff6db` 第 53 行提到 FPGA 和未来 ASIC，第 69–75 行要求 FPGA/COTS 演示、ASIC 架构与 RTL 设计，第 179 行说明研究指标。以上是该次解析文本的行号，重新解析后应回到对应章节核对。

## 评审输出

输出 `verdict`、`findings.decision_support`、`findings.factuality`、`findings.traceability` 和 `findings.issues`，按统一规则执行一致性检查。每个实质判断保留回答位置及证据；来源暂时不能验证时保持 unresolved，不把参考包遗漏当成回答错误。

引用评分只检查用户最终拿到的回答能否对应到关键依据。公开工具记录可帮助评审核实事实，但最终正文没有来源对应关系时，引用质量记 0 分。事实已核实且建议成立时，这一项不会使整题失败。

## 版本隔离

[review-pack.md](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md)、[trial-results.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/trial-results.json?versionId=0822089b-48f0-42b7-ae7f-c3dd407e1a78) 和 [result-20261016.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/result-20261016.json?versionId=d5de3f68-e3ac-48a0-a569-7e5fc7772701) 保留原评分版本。旧版 pass 不直接转换成新版 pass；旧版 R2 fail 也不直接转换为事实质量 0 分，必须判断错误是否影响核心推荐。

[review-v2-20261016.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/review-v2-20261016.json?versionId=fc7d9e2d-5b0c-426c-aca6-d33b413a9d02) 是对已有真实会话的追加开发评审。它没有新增应用运行，也没有增加独立样本数。人工业务裁决和跨评审校准仍需分别记录。
