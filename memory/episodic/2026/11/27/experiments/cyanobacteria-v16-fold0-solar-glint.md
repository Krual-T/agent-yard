---
type: Experiment Record
title: v1.6 Fold 0 水面太阳过曝模拟对照
description: v1.6 Fold 0纯监督双头训练加入水面过曝模拟后，最佳严格五级mIoU从56.92%升至60.52%，独立复跑为56.65%和60.61%。两次指定强光图都是五张中四张改善，275号明显退步。
tags:
- cyanobacteria
- segmentation
- fold0
- sun-glint
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md
  title: v1.6 Fold 0 水面太阳过曝模拟对照（重写前全文）
- resource: "s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-27/old-vs-A-diagnosis.json?versionId=9a930dd7-d136-49d2-b740-10d2a4a5d7cd"
  title: "固定旧权重与A组的同图新旧标签交叉复评；复盘整理时按指定版本回读并经cmp核对"
---

# v1.6 Fold 0 水面太阳过曝模拟对照

这次对照想看训练时模拟水面太阳过曝，能否改善强光下的蓝藻判级。A组沿用纯监督训练，B组只增加过曝模拟。两组从同一份种子42的DINOv2双头初值出发，用217张人标图全量微调400步，在同一43张v1.6 Fold 0验证图上按整图严格五级mIoU选模。

11月27日，A组最高为第180步Teacher原图56.92%，B组为第200步Teacher四向翻转60.52%，提高3.60个百分点。统一用Teacher四向翻转时，A组为56.77%。B组含背景六类达到66.08%，五个水面等级的IoU都高于A组，1级从62.88%升至70.86%，4级从56.78%升至60.78%。两组最佳推理方式到末步分别降至49.18%和56.21%。

指定五张强光图合并计算，A、B分别为56.45%和59.13%。284号提高12.76点，275号反降12.65点。占验证集33张的8月24日单独计算只有33.65%和36.03%，全折总分掩盖了这个日期的困难。

### 旧权重为什么比A组高

当天我固定旧v1.5双头第200步Student和A组最佳Teacher，分别用新旧标签重评。v1.6原图推理两者为57.15%和56.92%，只差0.23点。四向翻转把旧权重提高到59.66%，A组却略降至56.77%。两组203份初始张量完全相同，第200步未标损失权重也都为0，但12张训练图改过等级，学习率调度和采样流程也不同。各因素的贡献还需分开比较。

### 11月30日独立复跑

这次第400次更新实际学习率为零。A、B仍分别选中第180步Teacher原图和第200步Teacher四向翻转，严格五级为56.65%和60.61%。8月24日为33.31%和36.07%，五张强光图合计为56.28%和59.03%，275号下降13.43点。八份权重重评均复现训练时的混淆矩阵。

[存档《固定旧权重与A组的同图新旧标签交叉复评；复盘整理时按指定版本回读并经cmp核对》](s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-27/old-vs-A-diagnosis.json?versionId=9a930dd7-d136-49d2-b740-10d2a4a5d7cd)

延伸阅读　[v1.6 Fold 0 双头纯监督与分层边界松弛](/episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md) · [分割v1.6标注快照与固定双头权重重评分](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md) · [蓝藻分割研究](/semantic/entities/projects/cyanobacteria/segmentation.md)

[《v1.6 Fold 0 水面太阳过曝模拟对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md)
