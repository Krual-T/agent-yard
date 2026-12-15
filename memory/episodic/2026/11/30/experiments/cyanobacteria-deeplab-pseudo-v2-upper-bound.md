---
type: Experiment
title: 修正SORD阈值后的DeepLab六类MAE上限终审
description: 按SORD各级软标签峰值校准伪标阈值后，DeepLab混合六类／五级mIoU恢复到55.99%／48.85%。Oracle通过启动线，但已知场景选同名专家仅领先0.66／0.75个百分点，本轮停止，未接入折外路由。
tags:
- cyanobacteria
- segmentation
- deeplab
- pseudo-labels
- mae
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-deeplab-pseudo-v2-upper-bound.md
  title: 修正SORD阈值后的DeepLab六类MAE上限终审（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-pseudo-v2-deeplab-upper-bound-20261130/complete-results.json"
  title: "修正版伪标、五组固定末步模型、五份冻结预测及独立像素验收"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/data_hub/annotations/sixclass_pseudo/v2/manifest.json"
  title: "逐类SORD阈值、概率差过滤、两档水面类别覆盖与真实二值纠错"
---

# 修正SORD阈值后的DeepLab六类MAE上限终审

上一轮用统一绝对阈值筛伪标，跨日期的1级和3级像素全部消失。修正版沿用同一批2,844张图和DINOv2组B第200步Teacher，重新做1024×768整图四向翻转预测。843张与217张金标同日，2,001张来自另59天，排除了三个验证日期和与金标、验证图重复的内容。

### 先检查留下了哪些等级

SORD在T=1时，0—4级软标签峰值依次为0.7213、0.5701、0.5642、0.5701、0.7213。峰值用于校准阈值，网络预测可以更高。同日图要求条件等级概率达到对应峰值的0.75倍、前两名概率差至少0.12、水面概率至少0.80。跨日图三项分别为0.85倍、0.18、0.85。背景门槛仍为0.90，保留真实二值掩码的三条纠错规则。

同日和跨日有效像素保留率升至79.94%和66.42%，没有整图被忽略。两档有效水面中0—3级各占至少2%，4级分别占0.89%和0.71%，都超过0.5%的开训门槛。旧伪标v1标为弃用，快照保留。

### 恢复覆盖后，专才收益集中在暗光

复用3,061张二值图训练400步的V2-Pretrain编码器和解码器。DeepLabV3+ MiT-B3双头每批改为8金标、4同日、4跨日，BCE与SORD权重为1／0.5／0.25，Batch Dice只统计金标。G0训480步，混合模型和三位专才各续训200步，取固定末步EMA，共1,280次更新。专才视图中70%来自主场、15%为原图，另两场景各7.5%。

387张冻结变体无TTA，合并像素矩阵后，Pooled六类／端到端五级为55.99%／48.85%，与纯人标56.01%／48.70%接近。同名专才为56.65%／49.60%，五级在暗光领先4.50点，低对比落后1.25点，反光仅领先0.03点。按验证真值指标A逐图选专才的Oracle为58.85%／52.25%。43张原图上Pooled为59.35%／52.77%。

全部掩码和五个模型的430张逐图矩阵经独立复算一致。Oracle增益超过2.5点，同名专才未达1.5点，按少坤设定的双门槛结束这轮DeepLab实验。

[现场记录《逐类SORD阈值、概率差过滤、两档水面类别覆盖与真实二值纠错》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/data_hub/annotations/sixclass_pseudo/v2/manifest.json) · [现场记录《修正版伪标、五组固定末步模型、五份冻结预测及独立像素验收》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-pseudo-v2-deeplab-upper-bound-20261130/complete-results.json)

延伸阅读　[同日旧绝对阈值伪标v1的完整扩容对照](/episodic/2026/11/30/experiments/cyanobacteria-deeplab-v2-upper-bound.md) · [蓝藻数据与实验产物位置](/semantic/entities/projects/cyanobacteria/data/artifacts.md)

[《修正SORD阈值后的DeepLab六类MAE上限终审》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-deeplab-pseudo-v2-upper-bound.md)
