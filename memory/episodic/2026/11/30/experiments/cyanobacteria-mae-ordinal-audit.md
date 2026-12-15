---
type: Experiment
title: 六类MAE冻结预测的Macro-MAE与QWK复算
description: 用冻结像素矩阵补算有序指标后，DeepLab同名专才在混合集略有改善，DINOv2同名专才两项都退步。按单图Macro-MAE事后选专家能降低总体误差，但部分场景的QWK仍会下降。
tags:
- cyanobacteria
- segmentation
- mae
- ordinal-metrics
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-mae-ordinal-audit.md
  title: 六类MAE冻结预测的Macro-MAE与QWK复算（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-mae-ordinal-audit-20261130/results.json"
  title: "两套430张矩阵、全局有序指标、单图Oracle与数据交叉核验"
---

# 六类MAE冻结预测的Macro-MAE与QWK复算

六类分割还关心蓝藻等级错了多远。执行助手用CPU重算了DeepLab修正伪标v2和11月28日DINOv2场景专训的逐图6×6混淆矩阵。两套预测对应同43张原图，每张派生三场景各三档，共387张变体。逐图真值像素完全一致，混合基线六类mIoU分别复现55.99%和64.01%。

### 怎样把漏判水面算进去

只统计真值为0—4级的像素。Macro-MAE先算各真值等级的像素平均绝对误差，再给五级相同权重。水面被判成背景一律记误差4。QWK对这类漏判记二次代价16，计算随机一致性期望时保留背景预测列。这个口径包含水岸判断造成的损失，与直接读取条件五级头的误差分开使用。

Oracle也随问题重选。每张图只平均真值出现等级的误差，选Macro-MAE最低的专家，并列按暗光、低对比、反光顺序决定。最终先合并入选预测的整幅矩阵，再算全局成绩。

### 已知场景能否减少等级误差

混合387张的Macro-MAE越低越好，QWK越高越好。

| 模型 | 混合基线 | 同名专才 | MAE Oracle |
|---|---|---|---|
| DeepLabV3+ | 0.4726／0.7855 | 0.4618／0.7977 | 0.4432／0.8056 |
| DINOv2 | 0.3511／0.8335 | 0.3636／0.8214 | 0.3285／0.8401 |

DeepLab的误差收益主要来自暗光，MAE下降0.0463，低对比和反光反而略升。DINOv2同名专才混合MAE增加0.0125，QWK下降0.0121。即使用真值挑选误差最小的专家，DINOv2低对比QWK仍下降0.0033。两套结果合看，按场景固定分配专家没有稳定的有序指标优势。

[现场记录《两套430张矩阵、全局有序指标、单图Oracle与数据交叉核验》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-mae-ordinal-audit-20261130/results.json)

延伸阅读　[DeepLab修正SORD伪标v2终审](/episodic/2026/11/30/experiments/cyanobacteria-deeplab-pseudo-v2-upper-bound.md) · [DINOv2三专家与混合基线](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md) · [DINOv2专家矩阵的第二份冻结副本](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md)

[《六类MAE冻结预测的Macro-MAE与QWK复算》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-mae-ordinal-audit.md)
