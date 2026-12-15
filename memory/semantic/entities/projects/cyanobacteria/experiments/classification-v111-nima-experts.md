---
type: ExperimentReport
title: 蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由
description: v1.1.1 的三位场景专家和全场景单模型从同一份NIMA第13轮EMA权重微调，路由学习按逐图EMD代价选择专家。四个分类器和路由均完成训练，暗光专家因验证表现回落，由少坤要求提前停在8个完整轮次。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md
  title: 蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由（重写前全文）
- resource: "git://lifekernel/b0ee6b84/wiki/projects/cyanobacteria/classification-severity-training.md"
  title: "整理前的完整记录与原始来源"
---

# 蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由

## NIMA如何用于分类和路由

原图筛选中，NIMA式EMD第13轮在710张验证图上取得Macro-F1 82.6054%、Macro-MAE 0.158479。少坤选定这一种方法继续。暗光、低对比、反光浪纹专家和全场景pooled均从该轮EMA网络初始化，各自重建优化器和EMA。沿用SigLIP2 Base五视图，不冻结骨干，预热3轮，骨干／头学习率为1e-6／2e-5，在线只做几何增强，保留MixUp及存在性、文本辅助任务。

场景缓存沿用三场景各弱、中、强三档，按v1.1.1更新了242个入选来源的标签。每位专家训练6,384张、验证2,130张，pooled训练19,152张、验证6,390张，分别来自同一批2,128／710个来源。pooled独立参与比较，路由只在三位专家之间选择。

分类器直接优化NIMA式EMD。路由冻结各专家验证Macro-MAE最低的EMA权重，逐图计算`D=‖CDF(p)−CDF(one_hot(y))‖₂/√5`，用类别加权MSE拟合效用`1−D`。专家全错但错距有差异的图也进入预热。路由复用专家训练来源，先训头部5轮，再微调骨干最后两块12轮，推理只运行获选专家。验证与测试日期独立，开发阶段未加载测试图。

## 训练结果与复验

暗光第2轮验证F1最高，达80.5227%，第4轮Macro-MAE最低，为0.191868。到第8轮，训练F1升至84.97%，验证F1降至77.69%，其中重度F1由第2轮的88.68%降至76.60%。少坤要求停下暗光、继续其他任务。当时早停计数为4/12。第4轮离线复验曾有小幅偏差，对齐训练确定性设置后，两项指标与训练记录相差均小于1e-6。

低对比完成15轮，第3轮Macro-MAE为0.197774，第5轮训练期验证F1为78.8377%，默认独立复验为78.7947%。反光浪纹和pooled分别完成13轮、14轮，路由也已训练结束。这里缺少后三者的最终评分，反光前两轮的成绩不足以判断整套系统相对pooled的收益。

延伸阅读　[NIMA水华路由：按退化场景直连专家](/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md) · [NIMA场景专家的效果、过拟合与标签影响](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/expert-generalization-20261122.md) · [五级水华分类路由：专家监督、分差与最终验证](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md) · [蓝藻单次日期折外路由对照：A100 与 batch 24](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)

[《蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md)
