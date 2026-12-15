---
type: Research Record
title: V1两阶段课程学习与收益感知路由
description: 恢复两阶段课程、收益差加权和按实际路由效果选模后，冻结 ResNet-18 的开发前景 IoU 从75.11%升到75.31%。高代价错选有所减少，改善集中在暗光场景，六个日期中只有两个提高。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_CURRICULUM_20261006.md
  title: V1两阶段课程学习与收益感知路由（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_CURRICULUM_20261006.md"
  title: "V1两阶段课程学习与收益感知路由 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/train_curriculum_router.py?versionId=05659ccf-9125-4617-a985-f9cfb7d85fde"
  title: "V1两阶段课程学习与收益感知路由 · train_curriculum_router.py"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/train_rgb_router.py?versionId=3b0e63b3-5a7d-4133-aa08-4826108c7455"
  title: "V1两阶段课程学习与收益感知路由 · train_rgb_router.py"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-curriculum-20261006/report.md?versionId=2a6c2e17-fd7c-4d5d-a14b-2aca5e7e4be0"
  title: "结果表"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-curriculum-20261006/summary.json?versionId=714f3f97-fc62-420f-81f3-552c716311a3"
  title: "逐折训练与指标"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-curriculum-20261006/protocol.json?versionId=c7a9df5a-d31a-4c88-94a7-5c550256c83e"
  title: "配置"
---

# V1两阶段课程学习与收益感知路由

少坤同意先把原 MAE 训练思路补回来。为观察训练方法变化，我沿用 V1 纯增强数据、固定三专家、冻结的 ImageNet ResNet-18 和 `512→128→3` 分类头。混合模型只作对照。

## 怎样安排先易后难

每图按三专家前景 IoU 确定赢家，并列按固定顺序处理。第一名减第二名得到 `Gain_Delta`。每个赢家类别分别取正差值最大的前50%，向上取整，作为优势明确的简单样本。零差图留到第二阶段。这个筛法衡量专家优势，图像在视觉上是否容易识别仍需另验。

权重为 `1 + 4 × clip(Gain_Delta / P95_train, 0, 1)`，加权交叉熵除以当阶段平均权重。第一阶段只训简单样本，最多15轮，学习率1e-3。第二阶段继承最佳头、重置优化器，用全量样本最多35轮，学习率1e-4。两阶段都用 AdamW、batch 64、余弦衰减和 patience 8，内部按汇总前景 IoU 选轮，同分看未加权交叉熵。这些数值是本次实现选择。

## 哪些地方改善了

六折每次留一个日期，余下四日期训练、一日期选轮，再用五日期重拟合。筛选阈值和权重随训练集重算。最终头按六折轮次中位数训练8+3轮，第一阶段815个视图，第二阶段1674个，均来自186张源图。

折外汇总前景、背景、mIoU 为75.31%、85.02%、80.17%。相对 KL 版，暗光前景提高1.46点，弱分离和反光分别下降0.05、0.75点。最佳专家命中率从43.67%升至45.28%，平均逐图损失从4.31降至3.98点，损失超过5点的视图从382减至356。混合模型前景77.91%，逐图最佳专家80.13%。本轮同时改变了课程、监督和选模，三者各自贡献尚未拆开。单图推理成功执行一个专家，最终测试未打开。

[《V1两阶段课程学习与收益感知路由》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_CURRICULUM_20261006.md)
