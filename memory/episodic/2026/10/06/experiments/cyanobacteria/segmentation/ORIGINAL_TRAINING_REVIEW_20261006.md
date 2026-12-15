---
type: Research Record
title: 原MAE训练方案与ResNet-18试运行对照
description: 少坤指出原 MAE 方案有更细的训练策略后，我对照架构图和实施方案，发现 ResNet-18 试运行遗漏了课程学习、收益差加权和按实际路由效果选模。75.11%是简化配置的开发前景 IoU。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ORIGINAL_TRAINING_REVIEW_20261006.md
  title: 原MAE训练方案与ResNet-18试运行对照（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ORIGINAL_TRAINING_REVIEW_20261006.md"
  title: "原MAE训练方案与ResNet-18试运行对照 · original-research-record"
---

# 原MAE训练方案与ResNet-18试运行对照

我重新核对了蓝藻项目实施方案3.3.4和 MAE 架构图里的“核心训练机制”。试运行已经有逐图性能矩阵、最佳专家和收益差，却从第一轮起就把所有视图一起训练，用归一化 IoU 做等权 KL 监督，内部也只按 KL 选轮次。学习率虽然做了余弦衰减，训练样本始终没有切换。

原方案要求先筛简单样本建立选择能力，再继承第一阶段权重，用全量样本、低学习率精调。实施方案把每张图得分最高的专家记为 `winner`，最高分减第二名得分记为 `Gain_Delta`，用 `1 + beta × norm(Gain_Delta)` 加权最佳专家交叉熵。

这里有两个容易混淆的差值。前两名差距衡量赢家优势，实际错选损失 `regret` 衡量最佳专家与所选专家的差距。前两名几乎打平时，第三名仍可能差得很远。恢复加权交叉熵后，还需要单独观察每种选择的代价。

少坤要求保留三专家选择，混合模型只作对照。下一版沿用 V1 数据、专家权重和日期隔离，只在当折训练日期内筛样本、算权重，内部验证按实际路由汇总前景 IoU 选模。架构图用 mIoU 举例，简单样本算法、比例、骨干、解冻范围、轮次和 beta 都留给实现决定。另一本教师汇报版讲的是水葫芦历史实验。核对结束时，两阶段训练尚未启动。

[《原MAE训练方案与ResNet-18试运行对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ORIGINAL_TRAINING_REVIEW_20261006.md)
