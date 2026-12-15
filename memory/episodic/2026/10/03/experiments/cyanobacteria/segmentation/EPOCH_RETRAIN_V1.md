---
type: Research Record
title: V1 纯增强数据、完整轮次重训
description: 少坤要求 V1 重训彻底去掉原图样本，每轮完整遍历各自训练集。四模型完成交叉验证后，反光专家在对应子集领先混合模型，暗光和低对比子集仍由混合模型领先。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/03/experiments/cyanobacteria/segmentation/EPOCH_RETRAIN_V1.md
  title: V1 纯增强数据、完整轮次重训（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/EPOCH_RETRAIN_V1.md"
  title: "V1 纯增强数据、完整轮次重训 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-epoch-20261004/report.md?versionId=6d321e72-3af1-4775-8ee2-0721d5cad199"
  title: "四模型交叉报告"
---

# V1 纯增强数据、完整轮次重训

10月3日，少坤确定了蓝藻分割重训的比较方式。每个模型按完整数据集训练，训练、验证、测试名单都只收增强图。最终要拿混合通用模型与三位专家加实际路由的完整系统比较。固定步数队列随即停止，`v1-epoch-scenes-20261003` 从共同的 E0 权重和新优化器重新开始。

### 每张增强图每轮只用一次

沿用 V1 按日期隔离的821/186/193张原图来源，每个场景各做三档增强。只改名单和链接，保留原文件。四模型共享由821张原始训练掩膜算出的损失类别权重。

| 模型 | 训练 | 验证 | 测试 |
|---|---:|---:|---:|
| 混合 | 7,389 | 1,674 | 1,737 |
| 每位专家 | 2,463 | 558 | 579 |

每轮随机打乱后完整遍历，常规 batch 2，梯度累积4。首次启动时发现，奇数张训练图会留下单张末批，ASPP 全局池化后的 BatchNorm 无法处理。首轮完成前停机，将末尾2张和1张合成3张。核对索引无重复遗漏，并实跑两次3张896×896的更新，峰值预留显存约19,876 MiB，24 GB卡可运行。18:22重新启动。

混合每轮3,694批，专家各1,231批，轮数相同仍有计算量差异。沿用 MiT-B3 DeepLabV3+ 和 seed 42，编码器实际学习率6e-6，分割头3e-5。预热一轮后余弦衰减，最多60轮。专家在本场景增强验证集上选模，混合用三场景并集，每轮验证，连续12轮前景 IoU 无改善早停。

### 10月4日核对结果

四模型均训练完成，并在同一批1,674张增强验证图上交叉评测。停止轮/最佳轮分别为混合19/7、暗光38/26、低对比13/1、反光38/26。混合整体前景 IoU 78.15%、背景 IoU 86.68%、mIoU 82.41%。只有反光专家在自己的场景胜过混合。这轮没有运行完整路由系统，也没有重测此前已用过的测试集。

[《V1 纯增强数据、完整轮次重训》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/03/experiments/cyanobacteria/segmentation/EPOCH_RETRAIN_V1.md)
