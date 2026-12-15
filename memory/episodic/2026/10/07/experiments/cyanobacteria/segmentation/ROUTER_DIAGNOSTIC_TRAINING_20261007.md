---
type: Research Record
title: SigLIP路由解冻对照
description: 从同一阶段一权重出发，冻结、原学习率解冻和低学习率解冻各训练 12 轮。降低学习率缓和了验证损失上升，测试前景 IoU 达到 75.72%，与上一版基本持平。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md
  title: SigLIP路由解冻对照（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md"
  title: "SigLIP路由解冻对照 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-router-diagnostic-20261007/comparison.json?versionId=cb710ace-aace-40bc-8641-ff80187d94cc"
  title: "SigLIP路由解冻对照 · comparison.json"
---

# SigLIP路由解冻对照

为弄清解冻是否破坏了已有的专家选择能力，三组都从官方 SigLIP 和 pairwise 第一阶段选中的第 5 轮路由头出发。共同起点验证前景 IoU 为 77.34130%。一组保持编码器冻结，另两组解冻最后两个 block 及池化、归一化层，学习率分别为 `1e-5` 和 `1e-6`。

路由头学习率统一为 `1e-4`，沿用 pairwise、原 35 轮 cosine 调度和有效 batch 64。每组固定跑满 12 轮，每轮用评估模式检查全部 7,389 张增强训练图和 1,674 张增强验证图，损失共用训练集归一化。按验证集累计前景 IoU 选模，允许保留第 0 轮。三组完整 RGB 验证复评和逐图选择核对均通过。

| 方案 | 选中轮次 | 验证前景 IoU | 后补测试前景／背景／mIoU（%） |
|---|---:|---:|---:|
| 冻结 | 12 | 77.38403% | 75.47／84.59／80.03 |
| 解冻 `1e-5` | 4 | 77.60314% | 75.36／84.52／79.94 |
| 解冻 `1e-6` | 12 | 77.54412% | 75.72／84.77／80.24 |

原学习率组从第 0 轮到第 12 轮，训练损失从 0.1648 降至 0.0111，验证损失却从 0.4923 升至 1.1269。低学习率组验证损失只升到 0.6153，最好成绩出现在观察窗口末尾，是否收敛仍不清楚。三组弱对比验证前景 IoU 都在 76.54%～76.56%，值得逐图检查共同错选。

少坤随后要求补评测试集，沿用验证选出的权重，对 1,737 张增强图做 RGB 路由推理，再汇总已有专家混淆计数。低学习率组排名第一，比混合模型高 2.64456 点，距全局前景最优仍差 5.24234 点。相对原学习率，暗光和弱对比分别提高 0.71、0.79 点，反光下降 0.43 点。与上一版场景初始化路由相比，总体只高 0.03640 点。

[《SigLIP路由解冻对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md)
