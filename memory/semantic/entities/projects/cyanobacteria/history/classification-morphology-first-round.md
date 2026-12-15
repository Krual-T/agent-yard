---
type: Research Record
title: 蓝藻旧形态分类 MAE 首轮与监督探索
description: 旧版蓝藻形态分类 MAE 在 seed 42 的三场景验证中，集合损失路由的 Macro-F1 为75.59%，略低于 pooled 的75.82%。改用逐专家正确性 BCE 并扩大首阶段样本后升至77.73%，但暗光表现下降，旧版多种子路由和统一测试随后暂停。
tags:
- cyanobacteria
- classification
- mae
- history
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md
  title: 蓝藻旧形态分类 MAE 首轮与监督探索（重写前全文）
- resource: "git://lifekernel/c55bd3eb8782cc65b6611d713d6645ecf6d5a6a5/wiki/projects/cyanobacteria/classification-mae-plan.md"
  title: "蓝藻旧形态分类 MAE 首轮与监督探索 · original-record"
- resource: "conversation://codex/01a1c09d-31c0-7da0-857c-86051e06d412"
  title: "蓝藻旧形态分类 MAE 首轮与监督探索 · owner-request"
- resource: "https://proceedings.mlr.press/v206/verma23a.html"
  title: "Verma等，AISTATS 2023"
- resource: "https://www.jmlr.org/papers/v2/crammer01a.html"
  title: "Crammer与Singer"
- resource: "https://proceedings.mlr.press/v70/guo17a.html"
  title: "Guo等的校准研究"
- resource: "https://proceedings.neurips.cc/paper/2019/hash/757f843a169cc678064d9530d12a1881-Abstract.html"
  title: "Corbière等，ConfidNet，NeurIPS 2019"
- resource: "https://proceedings.neurips.cc/paper/2019/hash/8558cb408c1d76621371888657d2eb1d-Abstract.html"
  title: "Ovadia等，NeurIPS 2019"
- resource: "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html"
  title: "方法参考"
- resource: "https://deslib.readthedocs.io/en/latest/modules/static/oracle.html"
  title: "Oracle 定义"
- resource: "https://docs.nvidia.com/deploy/nvidia-smi/index.html"
  title: "NVIDIA 文档"
- resource: "https://github.com/Lightning-AI/pytorch-lightning/blob/2.5.6/docs/source-pytorch/common/checkpointing_basic.rst"
  title: "Lightning 2.5.6 说明"
- resource: "https://scikit-learn.org/stable/modules/neural_networks_supervised.html#tips-on-practical-use"
  title: "scikit-learn 官方文档"
---

# 蓝藻旧形态分类 MAE 首轮与监督探索

## medium 首轮做到了哪一步

按少坤的要求，旧形态分类只用原分类库中日期明确的3547个来源，排除614张日期未知图及新增图片。按84个拍摄日期隔离，专家训练、路由训练、验证、测试各有2118、526、362、541个来源。每个来源各生成一张暗光、弱对比、反光 `medium` 图，共10641张。

seed 42 的三个专家和 pooled 均从官方 ConvNeXtV2 Base 权重初始化，保留完整画幅、五视图融合、五分类与独立存在性双头。冻结的 ResNet-18 提取 RGB 特征，两阶段 MLP 选出一个专家执行。四份 ONNX 均通过抽样数值与决策检查，单专家推理已跑通。按 RTX 3090 和 A100 的实际完整轮次加路由头训练计，MAE 用11.165卡时，pooled 用5.945卡时，另计离线表现矩阵后分别为11.284和5.983卡时。

## 为什么改路由监督

1086张三场景验证图上，旧 MAE、pooled、固定反光专家的 Macro-F1 分别为75.59%、75.82%、77.33%。MAE 的 Accuracy 为79.01%，1,086 张验证图里，969 张至少有一个专家答对。228个错误中，117张三专家全错，111张有专家答对却选错。

旧损失奖励正确专家集合的总概率，两个正确专家分摊概率时，单独得分最高的仍可能是错误专家。唯一正确样本又被加权到5倍。1578张路由训练图中，首阶段只用了190张唯一正确图，另有360张两个专家正确的图也能教路由做选择。

我复用同一批专家和特征，改为三个独立的类别加权正确性 BCE 输出，移除额外加权，并集 Macro-F1 升至76.40%。再把首阶段扩大到550张，得77.73%，错选降至103张，存在性漏检率从2.27%降至1.91%。代价是暗光 Macro-F1 从77.51%降至73.63%。这些差值来自同一 seed 的开发验证。

少坤随后暂停旧版 seed 43／44 路由与统一测试，测试集仍封存。三档 v2 采用 E0 共同初始化、SigLIP2 路由和 BCE＋TCP 单一方案入队，用真实类别概率辅助学习，部署仍按正确性主头选一个专家。同期讨论的 margin 排序没有训练。

延伸阅读　[蓝藻旧形态分类 MAE v2：协议与历史结果](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md) · [蓝藻分类源码恢复与数据盘点](/semantic/entities/projects/cyanobacteria/history/classification-recovery.md) · [蓝藻项目背景与阶段记录（2026年8—11月）](/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md)

[《蓝藻旧形态分类 MAE 首轮与监督探索》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md)
