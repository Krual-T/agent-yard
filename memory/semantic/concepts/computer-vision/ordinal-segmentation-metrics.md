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
- resource: /archive/records/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md
  title: 类别不平衡的蓝藻有序分割评价指标（重写前全文）
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md"
  title: "185张五级分割的三组损失与日期留出验证"
- resource: "/episodic/2026/11/29/experiments/cyanobacteria-deeplab-mae-diagnostics.md"
  title: "六类 DeepLab MAE 失败归因与三折日期数据摸底"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md"
  title: "DeepLab水面五级有序分割与v1.2.1"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md"
  title: "185张五级分割的日期分组五折测试"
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

[《类别不平衡的蓝藻有序分割评价指标》的完整记录和引用](/archive/records/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md)
