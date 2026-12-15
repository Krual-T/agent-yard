---
type: Research Record
title: SigLIP 2与领域MiT-B3部分解冻路由
description: 在相同三专家和两阶段课程下，部分微调的 SigLIP 2 开发前景 IoU 为75.78%，领域 MiT-B3 为74.83%。SigLIP 2 比冻结 ResNet-18 课程版高0.47个百分点，六个日期中有三个改善，成为后续排查的首选。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_ADAPTED_BACKBONES_20261006.md
  title: SigLIP 2与领域MiT-B3部分解冻路由（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_ADAPTED_BACKBONES_20261006.md"
  title: "SigLIP 2与领域MiT-B3部分解冻路由 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/train_adapted_router.py?versionId=3c2c13a7-2d9d-446f-8b80-bdd31742329c"
  title: "SigLIP 2与领域MiT-B3部分解冻路由 · train_adapted_router.py"
- resource: "https://huggingface.co/timm/vit_base_patch16_siglip_384.v2_webli"
  title: "timm视觉塔说明"
- resource: "https://google-research.github.io/big_vision/big_vision/configs/proj/image_text/README_siglip2.html"
  title: "Google官方发布页"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mit-adapted-20261006/report.md?versionId=6d132721-bbb1-4907-a81a-0efbfa200f17"
  title: "MiT报告"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mit-adapted-20261006/summary.json?versionId=09d604ea-d038-42b9-a469-ea54bfe1da5b"
  title: "完整历史"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-siglip2-adapted-20261006/report.md?versionId=364c7869-c201-4d91-979a-da7405cc4fd8"
  title: "SigLIP报告"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-siglip2-adapted-20261006/summary.json?versionId=587f71b6-2bfc-4035-9346-c7e33c0fda90"
  title: "完整历史"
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

[《SigLIP 2与领域MiT-B3部分解冻路由》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_ADAPTED_BACKBONES_20261006.md)
