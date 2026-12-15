---
type: Research Report
title: 类别不平衡的蓝藻有序分割评价指标
description: 蓝藻有序分割要同时看区域重合度和各真实等级等权的误差，尤其要分清背景门控、邻域容差与单图缺失类的计分方式。同一份预测在v1.6上就能得到59.66%至65.33%的不同mIoU。
tags:
- cyanobacteria
- ordinal-segmentation
- evaluation
- class-imbalance
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md
  title: 类别不平衡的蓝藻有序分割评价指标（重写前全文）
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md"
  title: "185张五级分割的三组损失与日期留出验证"
- resource: "/episodic/2026/11/29/experiments/cyanobacteria-deeplab-mae-diagnostics.md"
  title: "六类 DeepLab MAE 失败归因与三折日期数据摸底"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md"
  title: "DeepLab水面五级有序分割与v1.2.1"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md"
  title: "185张五级分割的日期分组五折测试"
- resource: "conversation://codex/01a1f82f-fd22-7842-93ae-cb3cb09ac251"
  title: "要求背景mask、水面含无水华，并调研类别不平衡有序分割常用指标"
- resource: "https://iris.cnr.it/retrieve/5bcf86c7-cd68-4884-93b5-ff86095082ec/prod_91979-doc_199135.pdf"
  title: "类别不平衡的蓝藻有序分割评价指标 · Evaluation Measures for Ordinal Regression，2009"
- resource: "https://arxiv.org/html/2309.08701v1"
  title: "类别不平衡的蓝藻有序分割评价指标 · Performance Metrics for Probabilistic Ordinal Classifiers，MICCAI 2023"
- resource: "https://arxiv.org/html/2407.20959v1"
  title: "类别不平衡的蓝藻有序分割评价指标 · Learning Ordinality in Semantic Segmentation，2024"
- resource: "https://papers.nips.cc/paper_files/paper/2023/hash/bd3611971089d466ab4ca96a20f7ab13-Abstract-Datasets_and_Benchmarks.html"
  title: "类别不平衡的蓝藻有序分割评价指标 · Revisiting Evaluation Metrics for Semantic Segmentation，NeurIPS 2023"
- resource: "https://link.springer.com/article/10.1007/s10994-024-06654-4"
  title: "类别不平衡的蓝藻有序分割评价指标 · Adapting performance metrics for ordinal classification to interval scale，2025"
- resource: "https://www.mdpi.com/2075-4418/16/17/2752"
  title: "Ordered ER-IHC Segmentation的不平衡策略对照，2026-08-27"
- resource: "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6898603"
  title: "SORD-SegFormer预印本摘要"
---

# 类别不平衡的蓝藻有序分割评价指标

## 先说哪些像素参加评分

0级是无水华水面，5是背景，255忽略。整集先合并像素混淆矩阵，再逐类计算IoU。v1.6固定旧双头Student第200步、43张验证图和四向翻转推理，得到以下结果。

|口径|计分方法|mIoU|
|---|---|---:|
|严格五级|整图六类互判，平均0—4级，背景误报和漏报均扣分|59.66%|
|含背景六类|同一矩阵平均0—5级|65.33%|
|水面内等级|只看真值水面，跳过门控取五级条件概率最大值|60.19%|
|真值水面保留门控|预测背景仍扣分，邻域半径0|59.94%|
|Relaxed五级|半径8内出现过预测等级即算命中，背景仍错|63.30%|

34张验证图改级后，同一旧模型六类mIoU从60.54%升至65.33%。在同版标签下，新配方B严格五级升至60.52%，Macro-MAE却从0.27增至0.30级。

## 分得准与错得远要分开看

Macro-MAE先求各真实等级的像素平均绝对误差，再对出现的等级等权平均。六类端到端复算中，真值水面漏成背景统一罚4级，扩展QWK罚16，背景没有序位。SMR按全部水面像素统计差至少两级的比例，按等级等权的大错率另算。Cumulative mIoU对等级≥1至≥4分别求正类IoU再平均，同时看中、重度召回。

早期70张实验忽略背景，27张验证图来自同一天，0—2级占94.8%。统一中位数解码后，CE＋Dice与CORN的mIoU分别为29.20%、21.78%，Macro-MAE为0.874、0.812。CORN的0级召回仅2.52%，唯一含4级的验证图上重度召回为零。预标模型还要比较人工修改时间和操作次数。

## 单图路由容易受缺失类影响

真值缺某级时，专家只误报几个像素就会多算一个零分，双方都缺则跳过。1,512个课程样本中有1,330个触发此现象，单去掉缺失水面级的额外零分就有297个跌出0.05分差门槛。可改为只平均真值出现的水面级，各级IoU仍从完整矩阵计算。该诊断使用冻结预测，新评分训练后的路由收益尚待验证。

延伸阅读　[六类MAE冻结预测的Macro-MAE与QWK复算](/episodic/2026/11/30/experiments/cyanobacteria-mae-ordinal-audit.md) · [分割v1.6标注快照与固定双头权重重评分](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md) · [v1.6 Fold 0 双头纯监督与分层边界松弛](/episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md) · [v1.6 Fold 0 水面太阳过曝模拟对照](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md)

[《类别不平衡的蓝藻有序分割评价指标》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md)
