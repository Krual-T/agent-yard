---
type: Literature Note
title: Hinton 等（2015）：Distilling the Knowledge in a Neural Network
description: Hinton、Vinyals 和 Dean 用高温软目标让学生模型学习教师对类别相似性的判断。论文中的专家按易混淆类别分工，蓝藻项目若按成像条件划分专家，需要另做实验验证。
tags:
- knowledge-distillation
- soft-targets
- specialists
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/sources/papers/hinton-2015-distilling.md
  title: Hinton 等（2015）：Distilling the Knowledge in a Neural Network（重写前全文）
- resource: "https://arxiv.org/abs/1503.02531v1"
  title: "Hinton 等（2015）：Distilling the Knowledge in a Neural Network · paper"
- resource: "s3://lifekernel/data/wiki/papers/hinton-2015-distilling/1503.02531v1.pdf?versionId=42979189-72ce-4c52-8e98-1fb664a096e3"
  title: "Hinton 等（2015）：Distilling the Knowledge in a Neural Network · original-pdf"
---

# Hinton 等（2015）：Distilling the Knowledge in a Neural Network

Geoffrey Hinton、Oriol Vinyals 和 Jeff Dean 在 2015 年的《Distilling the Knowledge in a Neural Network》中提出，教师分给错误类别的概率也有学习价值。即使两个样本的正确标签相同，教师认为它们分别像哪些其他类别，仍能给部署模型提供不同的监督信号。

## 温度如何影响训练

教师和学生用相同的较高温度 `T` 计算类别概率，让学生拟合教师的软目标。同时保留普通温度下对真实标签的交叉熵。软目标项乘以 `T²`，使改变温度时两类梯度的相对量级保持稳定。§2.1 给出的 logit 匹配近似有两个条件，温度足够高，且对每个样本分别将教师和学生的 logits 调整到均值为零。

## 专家如何分工

作者按通用模型容易混淆的类别组建专家。各专家继承通用模型权重，混合使用组内和组外样本训练。推理时由通用模型先选出相关专家，再融合预测分布。§8 把专家知识重新蒸馏回单模型列为未完成工作。

我会把温度软目标作为蓝藻项目比较输出蒸馏方案的基础。按成像条件分组改变了专家分工的依据，需要在蓝藻数据上检验监督效果和泛化能力，论文没有给出这类结果。

我精读的是 2015 年 3 月 9 日 arXiv v1 的摘要、§1–3、§5.2–5.4 和 §7–8。语音识别实验与 JFT 表格尚未逐表核验，续读可从 §4 和 §5.1 开始。RustFS 中的 PDF 共 106,630 字节，已按版本完整回读并逐字节核对。

延伸阅读　[视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作](/semantic/concepts/computer-vision/knowledge-distillation.md)

[《Hinton 等（2015）：Distilling the Knowledge in a Neural Network》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/sources/papers/hinton-2015-distilling.md)
