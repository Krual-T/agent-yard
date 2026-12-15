---
type: Literature Note
title: Hinton 等（2015）：Distilling the Knowledge in a Neural Network
description: 精读温度蒸馏与专家模型部分，记录原文主张、适用条件、阅读范围和 RustFS 原件
status: draft
tags: [knowledge-distillation, soft-targets, specialists]
sources:
  - id: paper
    resource: https://arxiv.org/abs/1503.02531v1
    author: Geoffrey Hinton, Oriol Vinyals, Jeff Dean
  - id: original-pdf
    resource: s3://lifekernel/data/wiki/papers/hinton-2015-distilling/1503.02531v1.pdf?versionId=42979189-72ce-4c52-8e98-1fb664a096e3
    author: Geoffrey Hinton, Oriol Vinyals, Jeff Dean
generated:
  by: agent:jarvis
  at: "2026-12-15T19:15:34+08:00"
---

# Distilling the Knowledge in a Neural Network

2015年3月9日 arXiv v1。本轮重点精读摘要、§1–3、§5.2–5.4、§7–8；语音识别实验和 JFT 表格尚未逐表核验，页面保留 draft，后续从 §4 与 §5.1 接续。[论文入口](https://arxiv.org/abs/1503.02531v1)

作者用教师的类别概率作为软目标，让部署模型学习类别间的相似关系。§2 的做法是教师与学生同时采用较高温度，配合真实标签的普通交叉熵；软目标项乘以温度平方，维持两类梯度的相对量级。§2.1 将 logit 匹配解释为高温且每例 logits 分别零均值时的近似。[原文 PDF](s3://lifekernel/data/wiki/papers/hinton-2015-distilling/1503.02531v1.pdf?versionId=42979189-72ce-4c52-8e98-1fb664a096e3)

§5 的专家按易混淆类别组织，继承通用模型权重，训练时混合使用本组和其他类别的样本；推理先由通用模型确定相关专家，再融合分布。§8 明确把“专家知识再蒸馏回单模型”留作未完成工作。这里的专家分工依赖类别混淆与实际评估条件。

阅读判断：可把温度软目标作为输出蒸馏的基础参照。蓝藻按成像条件划分专家，仍需用对应实验验证监督与泛化；这篇论文没有报告蓝藻数据上的结果。方法地图合入[知识蒸馏主题](/semantic/concepts/computer-vision/knowledge-distillation.md)，项目实验由各自 journal 条目保存。

原件共106,630字节，已上传 RustFS 并按上述版本完整回读、逐字节核对。重复上传复用了同一版本，不同字节使用同一不可变 key 时被拒绝。摘要与原件各保留一份权威入口。
