---
type: Project
title: 蓝藻分类研究
description: 蓝藻整图五级分类中，v1.1.1的NIMA取得最高Macro-F1，CORN取得最低Macro-MAE。固定三位NIMA专家后，日期折外试验中允许G3改选的收益极小，两套教师选择方案都未达到启动五折实验的条件。
tags:
- cyanobacteria
- classification
- severity
- nima
- routing
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/classification/overview.md
  title: 蓝藻分类研究（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md"
  title: "蓝藻单次日期折外路由对照：A100 与 batch 24"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md"
  title: "五级水华分类路由：专家监督、分差与最终验证"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md"
  title: "蓝藻标注版本的弃用标识与来源说明"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/cyanobacteria/mae-method.md"
  title: "蓝藻 MAE：样本构造、监督与课程演变"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/classification-v111-e0.md"
  title: "蓝藻分类 v1.1.1：人工复核后的 E0 重训"
- resource: "/episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md"
  title: "忽略五张图后的NIMA分类与场景探针路由重评分"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/expert-generalization-20261122.md"
  title: "NIMA场景专家的效果、过拟合与标签影响"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md"
  title: "NIMA专家的少数类数据与重度标签复核"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md"
  title: "蓝藻分类路由版本核对与收益分析"
- resource: "/semantic/concepts/computer-vision/bloom-classification-methods.md"
  title: "蓝藻分类论文深读与方法适配"
- resource: "/semantic/concepts/computer-vision/ordinal-rgb-uav-losses.md"
  title: "RGB无人机与跨领域有序分类损失对照"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/catalog.md"
  title: "蓝藻实验总表"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-recovery.md"
  title: "蓝藻分类源码恢复与数据盘点"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md"
  title: "蓝藻旧形态分类 MAE 首轮与监督探索"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果"
- resource: "git://lifekernel/561c4d7e19e91e0e7b94beba57e9fec86de18166/wiki/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻分类实验与数据版本"
- resource: "git://lifekernel/561c4d7e19e91e0e7b94beba57e9fec86de18166/wiki/projects/cyanobacteria/experiments/classification-v111-losses.md"
  title: "蓝藻分类实验与数据版本"
---

# 蓝藻分类研究

整图分类给一张图判一个等级，分割要给图里的像素判级。即使数据版本号相近，两项任务也各有标签字典和训练、验证划分。复算之前先找回[这次实验使用的冻结标签和选模规则](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/classification.md)。

## 原图分类怎样比较

研究目标是整图可见水华严重程度0—4级。旧项目按颗粒、条带、片状等形态分类，成绩另列。五级原图实验分别按Macro-MAE最低和Macro-F1最高选权重，两项最佳值可能来自不同轮次。

| 710张原图验证 | 最低Macro-MAE | 最高Macro-F1 |
| --- | --- | --- |
| v1.1.1 E0 | 0.175158，第16轮 | 80.6302%，第17轮 |
| v1.1.1八项损失，seed42 | CORN 0.157393 | NIMA 82.6054% |
| v1.1.2 NIMA | 0.102491，第13轮 | 88.6787%，第19轮 |

v1.1.1 的 CORAL 解码诊断和八项损失比较都用了这 710 张图。两版沿用相同原图来源，但v1.1.2修订了67张验证标签。要区分模型变化与评分标签变化，需要同时看各版训练曲线和旧权重按新标签重算的结果。v1.1.3冻结版用于专家诊断和固定预测重评分。在线人工修订接续为v1.1.4时，预测仍来自v1.1.2训练的NIMA第19轮EMA。

## 让路由改选专家有多少收益

暗光、低对比、反光浪纹三位专家都从v1.1.1原图NIMA第13轮EMA初始化，另训全场景单模型pooled作对照。正式MAE路由用三位冻结专家逐图的EMD构造三项效用，先训练路由头，再微调编码器末端。日期折外小试改用固定特征和小头，比较自然采样与高分差抽样。

少坤关心的是固定同一组三位专家后，按场景直连与允许G3改选的差别。在25个开发日期、710张原图的6,390个场景变体上，教师取末轮时两者F1分别为79.49%和79.50%，取折内最佳时均为79.49%。重度召回均为93.83%（152/162）。两套方案都未达到预设的五折启动条件，九个变体也应按共同原图理解。

延伸阅读　[蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md) · [蓝藻分类 v1.1.2：NIMA 原图重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md) · [NIMA 新旧路由公平性：固定同一组专家比较谁选得好](/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md) · [蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md)

[《蓝藻分类研究》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/classification/overview.md)

[怎样判断下一轮该改专家还是改路由](/semantic/methods/expert-routing-evaluation.md)
