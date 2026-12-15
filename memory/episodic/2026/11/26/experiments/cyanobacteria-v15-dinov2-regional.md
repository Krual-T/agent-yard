---
type: Experiment Record
title: v1.5 Fold0冲分：DINOv2与区域KL合并训练
description: 少坤选择独立评估后处理，并将DINOv2 reg4与区域分布KL合并训练。v1.5 Fold0完成800次更新，240步Student四向TTA达到58.8516%，比同标签下旧模型提高5.3446个百分点，主要改善了4级。
tags:
- cyanobacteria
- segmentation
- dinov2
- regional-loss
- slic
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md
  title: v1.5 Fold0冲分：DINOv2与区域KL合并训练（重写前全文）
- resource: "conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888"
  title: "独立使用推理后处理，DINOv2与区域损失合并训练，代码检查后先确认配置，重心放在提点并争取80mIoU"
- resource: "https://arxiv.org/abs/2205.14135"
  title: "FlashAttention原论文：避免显式存储完整注意力矩阵"
- resource: "https://docs.pytorch.org/docs/stable/checkpoint.html"
  title: "PyTorch梯度检查点以反向重计算换取更低激活显存"
- resource: "https://github.com/facebookresearch/dinov2"
  title: "DINOv2官方带register权重"
---

# v1.5 Fold0冲分：DINOv2与区域KL合并训练

少坤标注蓝藻时会给一片范围定级。沿着这个观察，他提出用DINOv2和区域分布损失，先合并训练争取80% mIoU，再拆分组件效果。已有模型的推理后处理独立测试，方便判断单靠平滑能改善多少。

### 同一预测换了标签，分数也会变

旧MiT模型360步Student在v1.4的43张验证图上，四向翻转概率平均后直接解码为52.8560%，5×5均值为52.8970%，SLIC分300／600块分别为52.6410%／52.6786%。均值只提升0.0410个百分点，SLIC更慢且分数下降。v1.5修订了#274，同一份直接解码预测重算为53.5070%，这是与新训练比较的起点。

### 整图、骨干更新和显存

v1.5共260张人标，沿用三个验证日期，217张训练、43张验证。1024×768原图右补12、下补2，输出裁回原尺寸。正式配方全量微调官方`vit_base_patch14_reg4_dinov2.lvd142m`，取第3／6／9／12层特征接128通道四尺度卷积头。损失为SORD＋0.5 Batch Macro Dice＋0.2区域KL。每个16×16块只统计有效水面，比较真值和预测的等级分布，空块跳过。

少坤对低显存提出疑问后，助手检查了实际输入、反向算子和参数更新。修订版175组骨干参数都有非零有限梯度及更新。FlashAttention省去完整注意力矩阵，梯度检查点用反向重算节省激活显存。首版合成整图batch16峰值分配10.07 GiB，关闭梯度检查点后到22.87 GiB仍发生显存不足。batch16／32吞吐约9.26／9.22张每秒，固定更新数时加倍batch也会加倍样本量。

### 最佳权重与完整预算

首版中断后，助手按修订配置从官方reg4权重重新训练，骨干／头峰值学习率为1e-5／5e-4，预热60步，启用翻转、外观增强和CutMix。少坤随后选用16，助手从batch32第40步完整状态恢复，后760步用batch16，保留优化器、EMA、AMP和学习率进度。

19:53完成800次成功更新，另有1次AMP跳步，实际曝光13,456次，20次验证齐全。Student第240步原图56.90%、四向TTA 58.85%，末步TTA回落到51.93%。同标签下4级IoU从30.03%升至52.30%，3级仅从24.97%升至27.00%。交付240步TTA权重，保留800步完整检查点。80%目标仍有距离，组件贡献和其余折泛化尚未验证。

[FlashAttention原论文：避免显式存储完整注意力矩阵](https://arxiv.org/abs/2205.14135) · [对话《独立使用推理后处理，DINOv2与区域损失合并训练，代码检查后先确认配置，重心放在提点并争取80mIoU》](conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888)

延伸阅读　[v1.4 Fold0快速纯监督：800步、增强、EMA与TTA](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md) · [五级分割v1.5的260张人标与跨账号任务核查](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md)

[《v1.5 Fold0冲分：DINOv2与区域KL合并训练》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md)
