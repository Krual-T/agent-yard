---
type: Experiment Record
title: v1.4 Fold0快速纯监督：800步、增强、EMA与TTA
description: v1.4 Fold0修正后的纯监督训练完成800次成功更新，最佳Student仍在360步，原图49.19%、四向TTA 52.86%。放大物理batch和叠加强增强都伴随退步，补足预算后确认后半程过拟合明显。
tags:
- cyanobacteria
- segmentation
- sord
- ema
- tta
- augmentation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md
  title: v1.4 Fold0快速纯监督：800步、增强、EMA与TTA（重写前全文）
- resource: "conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888"
  title: "不纠结归因，优先最快提高mIoU；提出混淆矩阵诊断及800步增强监督、平滑权重、EMA和翻转TTA"
- resource: "https://scikit-learn.org/stable/modules/learning_curve.html"
  title: "scikit-learn训练与验证曲线说明"
---

# v1.4 Fold0快速纯监督：800步、增强、EMA与TTA

少坤选择先追求mIoU，要求看旧Teacher的混淆矩阵，再试800步增强纯监督。旧Teacher最难识别的是3级，IoU仅21.96%，查准率27.95%。3级误报里，53.31%来自真4级，46.47%来自真2级。旧权重四向翻转概率平均后，mIoU从51.14%升到52.78%。

### 有效batch相同，训练行为仍会改变

助手用v1.4按日期隔离的173张训练图、43张验证图，从共同的ImageNet编码器和随机五类头重新训练DeepLabV3+／MiT-B3。输入为1024×768整图，seed42，损失为SORD＋0.5 Dice，类别权重开根号，EMA上限0.99，预热20步后按800步余弦衰减。

改用SDPA后，物理batch8能装进3090。助手通过容量短测就同时启用了ColorJitter、Blur和每批CutMix，缺了准确率对照。800步耗时33分04秒，Student最佳TTA仅45.51%。少坤追问后，助手保留原学习率曲线，逐项比较同一360步的Student成绩。

| 增强与物理batch／累积 | 原图 | 四向TTA |
|---|---:|---:|
| 强增强加翻转，8／2 | 36.87% | 39.34% |
| 仅翻转，8／2 | 44.12% | 44.13% |
| 仅翻转，2／8 | 49.19% | 52.86% |

后两组有效人标batch都是16。batch8节省5分06秒，却损失8.73个百分点TTA。Dice先跨物理batch汇总像素再平均有真值的类别，BatchNorm也按物理batch统计。此后这套MiT配方保留2／8作基线，各增强组件、Dice和BatchNorm的独立贡献仍未拆分。

### 360步之后发生了什么

助手把诊断停点当成了交付终点。少坤要求补足800步并检查欠拟合后，助手恢复优化器、EMA、AMP和原调度进度。累计训练45分07秒，人标曝光12,832次，另计2次AMP跳步，20次验证齐全。

固定权重、关闭增强复测，360至800步训练mIoU从77.44%升至84.88%，验证从49.18%降至39.90%，验证损失从0.570升至0.700。0／4级验证IoU分别从57.65%／25.20%跌至28.42%／11.70%。这轮继续训练改善了拟合，却扩大了跨日期差距。

另在同一验证集上给旧Teacher的四向平均概率`log(p_3)`减1.0，mIoU达到54.96%，仍低于56%目标。3级召回从55.50%降至19.92%，严重错级率从1.60%升至4.29%，因此保留作探索候选，未改线上预测。

[对话《不纠结归因，优先最快提高mIoU；提出混淆矩阵诊断及800步增强监督、平滑权重、EMA和翻转TTA》](conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888)

延伸阅读　[v1.4整图Fold0的SORD纯监督与在线半监督对照](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md)

[《v1.4 Fold0快速纯监督：800步、增强、EMA与TTA》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md)
