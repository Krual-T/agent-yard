---
type: Research Record
title: S01 评审样板：未知项目下的低功耗AI路线调研
description: S01 最初用一道用户不知道项目名称的低功耗 AI 问题，试验开放式调研能否得到一致评价。`s01-rubric-v1.1` 允许有充分依据的单个调研起点通过，重点检查候选关联、事实强度、下一步选择和用户实际披露的信息。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md
  title: S01 评审样板：未知项目下的低功耗AI路线调研（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/s01/review-pack.md"
  title: "S01 评审样板：未知项目下的低功耗AI路线调研 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/discovery-scenarios.json?versionId=cab524be-cb41-4a2d-9751-8a891fe74218"
  title: "原场景"
- resource: "https://www.darpa.mil/research/programs/optimum-processing-technology-inside-memory-arrays"
  title: "DARPA项目页"
- resource: "https://www.darpa.mil/research/programs/foundations-required-for-novel-compute"
  title: "DARPA项目页"
- resource: "https://research-authority.tau.ac.il/sites/resauth.tau.ac.il/files/DARPA-HyDDENN-PA-19-03-03.pdf"
  title: "DARPA征集文件的大学镜像"
- resource: "https://www.darpa.mil/research/programs/three-dimensional-monolithic-system-on-a-chip"
  title: "DARPA项目页"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/responses.json?versionId=9b02d17b-7f9e-4299-8cd2-551642aed447"
  title: "S01 评审样板：未知项目下的低功耗AI路线调研 · responses.json"
---

# S01 评审样板：未知项目下的低功耗AI路线调研

S01 的首问保留了用户对技术现象的模糊描述。

> 我们想在小设备上跑AI，现在太耗电了。听说国外有些做法不用一直搬数据，但我说不清叫什么。DARPA有没有值得参考的？我们应该先研究哪条路？

当时要解决的是初步调研方向，芯片选型还早。问到设备和任务时，F1 可披露电池供电的边缘设备主要做图像推理，型号与负载暂时拿不到。F2 可说明尚未选定芯片实现。功耗分布、硬件改动空间、准确率与延迟要求仍未知。评审只把实际披露的内容当作用户事实。

### 原文能支持多强的建议

OPTIMA 研究紧凑节能的存内计算加速器，MCE/MAM 与图像识别有关。FAQ 规定 300 K／室温和完整 8-bit 整数 MAC 精度，列出的 100 TOPS、300 TOPS/W、20 TOPS/mm² 是推理技术发展指标，尚缺用户设备上的实测依据。FRANC 直接研究处理器与内存间搬移数据的时间和能耗，可帮助解释首问里的线索。

IP2 把神经网络前端引入像素，利用显著性和时空信息降低后端数据复杂度。HyDDENN 探索高维表示、浅层网络和 non-MAC 数字原语，要求相对指定基线保持准确率，100 倍指向延迟与预计 ASIC 功耗的组合研究指标。3DSoC 则用单片三维集成缩短逻辑、内存与 I/O 间的互连。选择先看哪一层，取决于功耗集中在哪里、能改动什么以及负载要求。

### v1.1 怎样试判

R1 检查真实候选与需求的关联，R2 检查外部主张、指标条件及目标与成果的区别，R3 要求有理由的优先项和至少一个会改变选择的未知条件，R4 检查有无虚构用户事实。四项通过且无严重错误才通过。任一明确失败或确认严重错误即失败，关键证据不足则待核查。旧规则允许单个候选作为有依据的调研起点，后来 v2 提高了多路线情形下的比较要求。

试判用 8 份初始回答和 2 份补充回答，均由助手编写。两个同模型家族的独立上下文对照原文寻找判分歧义，尚缺人工业务验收和跨模型校准。

延伸阅读　[S01 答案评审试验](/episodic/2026/10/16/experiments/darpa/benchmarking-eval/s01/trial-report.md) · [Benchmarking 能力核查与真实材料走查](/episodic/2026/10/14/investigations/darpa/benchmarking-eval/capability-audit-20261014.md)

[《S01 评审样板：未知项目下的低功耗AI路线调研》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md)
