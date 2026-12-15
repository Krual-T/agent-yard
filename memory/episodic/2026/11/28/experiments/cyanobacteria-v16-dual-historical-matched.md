---
type: Experiment Record
title: v1.6 Fold 0 双头旧配方复跑：分开核对代码修复与标注更新
description: 固定v1.6验证标签和第200步Student，旧双头两项代码修复合测使严格五级mIoU下降2.85个百分点，再换训练标注下降3.92点。新标注组跑满800步后，第360步达到59.93%，末步回落到49.98%。
tags:
- cyanobacteria
- segmentation
- fold0
- reproducibility
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/28/experiments/cyanobacteria-v16-dual-historical-matched.md
  title: v1.6 Fold 0 双头旧配方复跑：分开核对代码修复与标注更新（重写前全文）
- resource: "s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-28/historical-matched-fold0.json?versionId=775dbd89-9edb-4d6b-bd69-c1944a72c3c0"
  title: "两组配置核对、训练计数、逐步验证、混淆矩阵和权重交叉复评"
---

# v1.6 Fold 0 双头旧配方复跑：分开核对代码修复与标注更新

为弄清旧双头换到v1.6后为什么难以复现高分，我把评分标签、训练代码和训练标签分开比较。三组沿用同一份历史初值和输入图，固定第200步Student，原图、水平翻转、垂直翻转和双翻转复位后平均概率。严格五级取整图6×6混淆矩阵中水面0—4级的平均IoU，水面与背景互判照常扣分。

|代码与训练标签|v1.5严格五级|v1.6严格五级|v1.6含背景六类|
|---|---:|---:|---:|
|历史权重，v1.5|53.97%|59.66%|65.33%|
|修复代码，v1.5|47.95%|56.81%|63.01%|
|修复代码，v1.6|45.29%|52.89%|59.75%|

横向比较同一预测，旧权重换评分标签就提高5.69点。纵向固定v1.6评分，两次变化合计下降6.77点。第一步同时改了两处代码。起步学习率从接近零调到峰值的1/60，未标损失权重为0时跳过未标增强和额外前向。旧实现虽没有未标梯度，这些操作仍会消耗随机数，影响后续Dropout等抽样。两项各自贡献没有单测。

两版RGB逐张相同，217张训练图中12张改级，43张验证图中34张改级。复跑保留919张未标池、DINOv2全量微调、1024×768整图、每流batch 16、旧SORD权重和人标翻转增强。学习率预热60步，按800步余弦退火。未标权重前200步为0，到400步升至0.20。旧标签对照在200步截停，调度仍按800步计算。

新标签组完成800次有效更新，另有一次AMP跳步。我会保留第360步Student四向翻转权重，严格五级59.93%、六类65.70%，末步分别为49.98%、57.45%。它比旧权重高0.27点，两者分别用v1.6和v1.5选模。本次只有一个种子、一个反复开发的Fold 0，重标时也参考过模型预测，跨日期表现仍待检验。

[存档《两组配置核对、训练计数、逐步验证、混淆矩阵和权重交叉复评》](s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-28/historical-matched-fold0.json?versionId=775dbd89-9edb-4d6b-bd69-c1944a72c3c0)

延伸阅读　[v1.6 Fold 0 水面太阳过曝模拟对照](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md) · [快照差异与固定旧权重的新旧标签复评](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md) · [旧双头的训练、损失、评测与数据准备](/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md)

[《v1.6 Fold 0 双头旧配方复跑：分开核对代码修复与标注更新》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/28/experiments/cyanobacteria-v16-dual-historical-matched.md)
