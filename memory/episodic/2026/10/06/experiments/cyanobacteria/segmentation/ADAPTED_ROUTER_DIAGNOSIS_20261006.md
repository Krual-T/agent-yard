---
type: Research Record
title: 路由仍不理想的实证排查
description: 重放六折权重发现，SigLIP 在训练日期能较好地预测最佳专家，到了未见日期准确率明显下降。排查还发现高代价错选集中在少数图像，第二阶段选模会强制丢掉更好的第一阶段权重。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ADAPTED_ROUTER_DIAGNOSIS_20261006.md
  title: 路由仍不理想的实证排查（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ADAPTED_ROUTER_DIAGNOSIS_20261006.md"
  title: "路由仍不理想的实证排查 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-adapted-diagnosis-20261006/diagnosis.json?versionId=1d7ddfc6-a90b-450f-b32f-148cd35c2e78"
  title: "矩阵与错误分解"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-adapted-diagnosis-20261006/siglip-replay.json?versionId=f1f56e0e-db5f-4afa-b66d-28360288d72f"
  title: "SigLIP重放"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-adapted-diagnosis-20261006/mit-replay.json?versionId=965dd091-6c40-458a-a431-39c5093bc922"
  title: "MiT重放"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-adapted-diagnosis-20261006/split_probe.json?versionId=e534dfca-1183-4121-a0b3-63c59ee8b5ea"
  title: "分组对照"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-adapted-diagnosis-20261006/epoch0_regression.json?versionId=0aa5a498-085f-45c1-b911-70468ec65418"
  title: "epoch0真实回归"
---

# 路由仍不理想的实证排查

## 同一模型换个日期，选择能力掉了多少

我重放 SigLIP 和 MiT-B3 的六个外折模型，两路都完整复现了原来的专家选择。SigLIP 在五个训练日期上的最佳专家预测准确率中位数为85.67%，拼接六个留出日期后只有44.74%。MiT 训练准确率中位数为61.93%，两种骨干的拟合程度差别很大。

1674个视图来自186张源图，六日期各有9、25、16、32、54、50张。裁剪内人工标注前景占比的日期中位数从5.2%到83.2%不等。固定 SigLIP 特征、分类头和训练协议，保持每折规模及同源九视图完整，把整日期留出改成混合日期按源图分组，前景 IoU 从75.37%升至76.64%，仍低于混合模型77.91%。这次单种子对照沿用修复前选模，同航次邻图也可能相关。日期变化解释了部分差距。

## 哪些错选最值得查

前两名相差至少5点的592个视图中，SigLIP 仍选错249个。相对最佳专家损失超过5点的388个视图中，131个的最大 softmax 输出至少0.8。有一张强弱分离图，弱分离专家前景 IoU 为74.79%，路由却以约99.8%的输出选了只有12.05%的暗光专家。按全局最优策略分解差额，损失最大的100个视图占61.09%，前10张源图占38.18%。

按前两名差距加权的交叉熵也容易忽略第三名。矩阵里有105个视图前两名相差不足1点，第三名却落后超过5点，值得把三位专家的相对代价都交给路由学习。

## 微调前的模型也要参加选模

旧代码从第二阶段第一轮开始选，SigLIP 有3折、MiT 和 ResNet 各有4折的第二阶段最佳内部前景 IoU 低于第一阶段。修复后，继承权重作为第0轮按同一精度路径比较，允许跳过微调。外折20250514、内折20250811实测选中8+0轮，重拟合后编码器和头的参数逐值一致。此时六折还没重跑，正式权重未替换。

[《路由仍不理想的实证排查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ADAPTED_ROUTER_DIAGNOSIS_20261006.md)
