---
type: Experiment
title: 蓝藻五级分类v1.1：日期划分、专家与路由
description: 蓝藻五级分类 v1.1 按拍摄日期隔离数据，原图测试中 E0 的 Macro-F1 和 CLOC 的 Macro-MAE 各有优势。专项专家明显改善了强退化场景的识别，但有序路由在验证集上仍略逊于全场景联合训练的单模型。
tags:
- cyanobacteria
- classification
- severity
- experiment-history
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md
  title: 蓝藻五级分类v1.1：日期划分、专家与路由（重写前全文）
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md"
  title: "蓝藻分类路由版本核对与收益分析"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "git://lifekernel/3afbee60e7a5ab12cd4a6a5c2549bff6c457ac88/wiki/projects/cyanobacteria/classification-severity-training.md"
  title: "拆分前的完整训练记录与原始命令、会话及产物来源"
- resource: "https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets"
  title: "Google训练／验证／测试指南"
- resource: "https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data"
  title: "scikit-learn分组说明"
- resource: "https://arxiv.org/abs/2502.14786"
  title: "SigLIP2论文"
- resource: "https://arxiv.org/abs/2301.00808"
  title: "ConvNeXtV2论文"
- resource: "https://scikit-learn.org/stable/common_pitfalls.html#data-leakage"
  title: "scikit-learn数据泄漏说明"
---

# 蓝藻五级分类v1.1：日期划分、专家与路由

## 日期隔离与原图选模

少坤确定按拍摄日期整组划分，尽量平衡五级分布。4,161张图中，614张缺可信日期，其余3,547张按6∶2∶2分为训练、验证、测试各2,128／710／709张，覆盖37／25／22个互不重叠的日期。新测试集保留旧测试541张，另有139张来自旧训练、29张来自旧路由预留集，因此四种方法都从同一外部预训练权重重新开始。验证集38张重度中有28张集中在同一天，解释波动时要考虑日期相关性。

验证分别保存Macro-MAE最低和Macro-F1最高的模型。Macro-MAE对五个真实等级的平均绝对误差等权平均。709张原图测试中，E0第14轮F1最高，达75.13%，Macro-MAE为0.2736，重度低估10/38。CLOC第10轮Macro-MAE最低，为0.2690，F1为71.42%，重度低估7/38。换用CLOC第12轮F1最佳模型，重度低估增至25/38。ConOrd第23轮F1为69.40%。SOL虽识别出36/38张重度，132张重度预测中却有96张误报。E0与有序方法的采样、增强、EMA及辅助损失有差异，比较涵盖整套配方。

## 专家收益与路由成本

三专家从E0第9轮EMA初始化，各在对应场景测试。每场景2,127张来自709个来源的弱、中、强三档变体。按验证F1选模，强暗光和强低对比下，专家比同场景E0提高15.49和12.16个百分点，弱档变化很小。反光专家F1为73.64%，缺同场景E0对照。

少坤允许路由复用专家训练来源。路由用冻结专家的`1−绝对等级误差/4`学习逐图选择。在710个来源的6,390张场景验证图上，路由优于固定使用任一专家，但按Macro-MAE选模，联合训练的pooled第2轮五项指标均略优于路由，Macro-MAE为0.3451／0.3460，F1为66.15%／65.97%。考虑路由额外开销，当时优先考虑pooled。两者尚缺同场景最终测试。

延伸阅读　[蓝藻旧形态分类 MAE v2：协议与历史结果](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md) · [蓝藻分类研究](/semantic/entities/projects/cyanobacteria/classification/overview.md) · [蓝藻分类 v1.1.1：人工复核后的 E0 重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-e0.md) · [蓝藻严重程度分类的标签歧义与调整建议](/semantic/concepts/computer-vision/ordinal-label-ambiguity.md)

[《蓝藻五级分类v1.1：日期划分、专家与路由》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md)
