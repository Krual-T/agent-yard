---
type: Research Record
title: SigLIP 2与领域MiT-B3部分解冻路由
description: 在相同三专家和两阶段课程下，部分微调的 SigLIP 2 开发前景 IoU 为75.78%，领域 MiT-B3 为74.83%。SigLIP 2 比冻结 ResNet-18 课程版高0.47个百分点，六个日期中有三个改善，成为后续排查的首选。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_ADAPTED_BACKBONES_20261006.md
  title: SigLIP 2与领域MiT-B3部分解冻路由（重写前全文）
---

# SigLIP 2与领域MiT-B3部分解冻路由

少坤同意比较两种特征提取器。两路都沿用 V1 纯增强数据和三专家性能矩阵，每张 RGB 图只执行暗光、弱分离、反光中的一个专家。混合分割模型提供 MiT 初始化权重，同时作为性能对照。

## 两种特征如何适配

SigLIP 2 使用 Google 官方 Base/16-384 视觉权重，原生注意力池化输出768维，解冻最后两个 block、输出归一化和注意力池化。MiT-B3 从混合模型的 `net.encoder` 初始化，最后一级全局平均得到512维，只解冻第四级。两路都接128维隐藏层、ReLU、0.2 Dropout 和三分类输出。专家可见的896²中心区域用双三次插值缩至384²，各用对应归一化。旧 ResNet 输入为224²，比较时分辨率也变了。

第一阶段冻结编码器，在每个最佳专家类别中取正收益差最大的前50%训练头，最多15轮，学习率1e-3。第二阶段用全部样本，最多35轮，编码器和头的学习率分别为1e-5、1e-4。两阶段都按前两名收益差加权交叉熵，内部按实际路由前景 IoU 选模。只缓存固定前段的输出，末端仍逐批更新。

## 六日期开发结果

186张源图产生1674个视图。每折用四日期训练、一日期选轮、五日期重拟合，预测剩下的外日期。以下依次为前景 IoU、背景 IoU、mIoU。

- SigLIP 2 最终训练9+7轮，75.78%、85.17%、80.48%。
- MiT-B3 最终训练4+1轮，74.83%、84.79%、79.81%。
- ResNet 课程版前景75.31%，混合模型77.91%，逐图最佳专家80.13%。

SigLIP 的最佳专家命中率44.74%，平均逐图损失4.11点，两项都逊于 ResNet 课程版，说明汇总 IoU 和逐图表现会给出不同排序。两路单图部署都选中暗光专家并输出896²掩膜。3090预热后20次单图路由 GPU 中位耗时分别为8.91和36.78毫秒，不含载入、预处理和分割。单图缓存与完整前向选择一致，全量部署路径仍待核对。最终测试未打开。

[《SigLIP 2与领域MiT-B3部分解冻路由》的完整记录与原始材料](/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_ADAPTED_BACKBONES_20261006.md)
