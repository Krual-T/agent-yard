---
type: Experiment Record
title: 双头分割的详细训练配置、Loss、源码与v1.6六类评测
description: 蓝藻双头分割在v1.5上完成800步训练，按整图五级mIoU选出的最佳Student来自第200步，此时未标图尚未贡献梯度。同一批43张验证图的四向翻转预测改用v1.6标签评分后，六类mIoU从60.54%升至65.33%，变化主要集中在中度水华。
tags:
- cyanobacteria
- segmentation
- foreground
- loss
- reproducibility
- source-code
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md
  title: 双头分割的详细训练配置、Loss、源码与v1.6六类评测（重写前全文）
---

# 双头分割的详细训练配置、Loss、源码与v1.6六类评测

## 800步训练中，最佳Student出现在监督预热结束时

R740单张RTX 3090跑完了这轮双头分割。v1.5的260张人标按采集日期分成217张训练图和43张验证图。全库1200张扣除人标，再排除与验证集同日的21张，剩919张未标图。两路每批各16张，整图输入1024×768，不裁剪。AMP溢出跳过一次更新，学习率和EMA也随之暂停。最终尝试801次，成功更新800次，每40步验证一次，耗时82.39分钟。

DINOv2 ViT-B/14带4个register token，全量微调。共享解码器融合第3、6、9、12层特征，分别预测水面概率和水面内五级分布。0级清水也算水面，背景5只参与水面二分类，255忽略。监督损失为水面BCE＋加权SORD KL＋0.5倍Batch Dice，后两项只算水面等级。AdamW的骨干和解码器及双头峰值学习率分别为1e-5和5e-4，前60步线性预热，随后余弦衰减。

EMA Teacher以温度0.8生成五级软标签，在v1.2固定水面区域内按整批保留熵最低的55%像素，与强增强图同步做CutMix。未标soft KL前200步权重为0，第201至400步余弦升至0.2，此后保持不变。按v1.5整图五级mIoU选出的`dual/best_student_fold0.pth`恰好停在第200步。

## 固定预测后，重标改变了哪些分数

从线上v1.5冻结的v1.6保留了全部260张图，47张有新保存，46张实际改变了等级像素，其中34张在原43张验证队列内。此次没有重训。我核对了两版验证图的RGB哈希，用同一组预测分别评分。四向TTA将原图、水平、垂直和双向翻转的六类联合概率还原后取平均，水面概率达到0.5才取五级最大值，否则判背景。

合并43张图的混淆矩阵后，含背景的六类mIoU从60.54%升至65.33%。计入水面漏检和背景误报的整图五级mIoU从53.97%升至59.66%，只看真值水面则从54.44%升至60.19%。模型判为3级的7,933,050个像素中，与人标相符的从2,180,948增至4,797,858，3级IoU由24.86%升至47.87%。0级IoU则由61.03%降至56.18%。这批图参与过选模，重标时也参考过模型预测。要判断跨日期泛化能力，还需要独立采集日期的评测。

延伸阅读　[v1.5 Fold0前景六分类与双头半监督对照](/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md) · [分割v1.6标注快照与固定双头权重重评分](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md)

[《双头分割的详细训练配置、Loss、源码与v1.6六类评测》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md)
