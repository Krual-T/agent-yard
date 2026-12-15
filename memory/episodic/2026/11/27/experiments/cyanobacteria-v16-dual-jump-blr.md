---
type: Experiment Record
title: v1.6 Fold 0 双头纯监督与分层边界松弛
description: 旧双头在v1.6验证集上的水面错分有85.09%落在等级一致的核心区。分层放宽等级交界处的训练损失改善了3、4级，但最佳Student四向翻转的严格五级mIoU从51.72%降至51.61%。
tags:
- cyanobacteria
- segmentation
- boundary-relaxation
- fold0
- reproducibility
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md
  title: v1.6 Fold 0 双头纯监督与分层边界松弛（重写前全文）
---

# v1.6 Fold 0 双头纯监督与分层边界松弛

我先用旧双头第200步Student的四向翻转预测，检查蓝藻等级错分有多少集中在标注交界处。v1.6 Fold 0的43张验证图共有29,304,190个真值水面像素。半径8像素内只有一种水面等级的算核心区，背景和忽略像素不参与邻域判级。

交界带只占水面的8.12%，区内错率44.33%，约为核心区22.36%的两倍。但7,074,175个错分像素中，核心区占85.09%。2级和3级互判共2,891,946个像素，其中86.63%在核心区。即使把评分容差放宽到20像素，水面范围的五级mIoU由59.94%升至65.92%，增加的5.98点也来自评分规则变化。

随后两组从同一份官方DINOv2骨干和种子42新双头开始，用217张人标整图各做400步纯监督训练。只解冻骨干末四块和最终归一化层，使用翻转、颜色扰动、模糊和CutMix，梯度范数裁至1.0，EMA上限0.97。每20步验证一次。

基线损失为水岸BCE、温度0.6的加权SORD及0.5倍Batch Dice。实验组只替换部分水面像素的SORD。半径2内跨至少两级时，接受窄带内实际出现的等级。其余像素仅在半径8内恰有相邻两级时接受这两级。损失取合法等级概率之和的负对数。邻域先在原标签上计算，再随CutMix同步搬移，避免拼缝产生虚假交界。

按整图严格五级选模，基线最高为第160步Teacher原图52.32%，松弛组为第180步Student四向翻转51.61%。固定比较Student四向翻转，松弛使3级IoU从41.61%升至45.70%，4级从25.40%升至36.90%，但0、1、2级分别下降2.44、7.64、6.03点。真2判3由4.70%增至15.51%。两组Student相邻20步最大回落仍有10.35和12.23点。

八份最佳权重重推均复现原混淆矩阵。这轮我保留旧双头的整图严格五级59.66%作为参照，建议优先检查大片水面里的2/3级和3/4级判别。

延伸阅读　[分割v1.6标注快照与固定双头权重重评分](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md) · [双头分割的详细训练配置、Loss、源码与v1.6六类评测](/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md)

[《v1.6 Fold 0 双头纯监督与分层边界松弛》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md)
