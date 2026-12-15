---
type: Research Record
title: V1 ResNet-18 路由试运行
description: 少坤选择用冻结的 ResNet-18 加小型分类头试跑蓝藻三专家路由。六日期开发前景 IoU 为75.11%，每个日期都低于混合模型，单图推理已能从 RGB 选择并只执行一位专家。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_RESNET18_20261006.md
  title: V1 ResNet-18 路由试运行（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_RESNET18_20261006.md"
  title: "V1 ResNet-18 路由试运行 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/train_rgb_router.py?versionId=3b0e63b3-5a7d-4133-aa08-4826108c7455"
  title: "V1 ResNet-18 路由试运行 · train_rgb_router.py"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-router-20261006/report.md?versionId=a63745a7-f319-4df3-bb6c-2aec146b3a4d"
  title: "评估报告"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-router-20261006/summary.json?versionId=5260a0af-b76b-40c8-b919-478f0269cf82"
  title: "逐日期与训练历史"
---

# V1 ResNet-18 路由试运行

这次先验证蓝藻合作项目能否用已有 V1 数据和专家权重跑通 MAE 路由。少坤选了 ResNet-18 加小头。我冻结 torchvision `IMAGENET1K_V1` 编码器及 BatchNorm 统计，从与专家相同的896²中心裁剪提取 RGB，按面积插值缩至224²并做 ImageNet 归一化。分类头为 `512→128→ReLU→Dropout(0.2)→3`，依次输出暗光、弱分离、反光。分割掩膜覆盖中心裁剪区域，原图全幅面积还需另算。

## 训练和评价怎样分开

既有性能矩阵包含186张源图的1674个增强视图、三位专家和混合模型。训练把三专家逐图前景 IoU 除以总和做 KL 软监督，全零时取均匀分布。为保持性能标签对应原图，不再追加增强。用 AdamW、学习率1e-3、权重衰减1e-4、batch 64、余弦调度，最多50轮，seed 42。

六折各留出一个日期，在其余五日期中循环取一个作内部验证，四日期训练，按 KL 早停选轮，再用五日期从头拟合。选中轮次依次为11、4、5、25、5、1。最终部署头用全部开发数据训练5轮，报告成绩来自六折留出预测，按所选专家原有混淆计数汇总。专家选模已用过这些开发日期，机制增强最终测试本轮未打开。

## 跑通后看到了什么

路由前景、背景、mIoU 为75.11%、85.00%、80.05%，混合模型为77.91%、86.77%、82.34%。暗光、弱分离、反光专家分别被选683、552、439次，命中逐图最佳专家的比例43.67%，平均前景损失4.31点，382个视图损失超过5点。

`router.pt` 单图试跑选中暗光专家，裁剪和混淆计数与原评测脚本 batch 1 一致。历史 batch 2 混合精度结果有少量边缘像素差异，开发成绩统一沿用原矩阵。本轮先暴露了这套冻结特征加软监督的不足，骨干、监督和日期变化各自的影响还需分开查。

[《V1 ResNet-18 路由试运行》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_RESNET18_20261006.md)
