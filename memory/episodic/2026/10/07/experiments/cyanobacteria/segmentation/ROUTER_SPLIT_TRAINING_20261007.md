---
type: Research Record
title: 增强训练集上的性能路由
description: 少坤确认固定三位正式专家，改用完整的 7,389 张增强训练图学习路由，1,674 张验证图选模，1,737 张测试图评估。该标准划分流水线已完成训练、测试和部署烟测。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_SPLIT_TRAINING_20261007.md
  title: 增强训练集上的性能路由（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_SPLIT_TRAINING_20261007.md"
  title: "增强训练集上的性能路由 · original-research-record"
---

# 增强训练集上的性能路由

此前性能路由主要在增强验证集上做六折开发。少坤确认改回项目原有的训练、验证、测试分工，让路由和特征提取器充分使用已有训练数据。

V1 数据按拍摄日期隔离。训练集来自 17 天的 821 个来源，验证集来自 6 天的 186 个来源，测试集来自另 6 天的 193 个来源。每个来源生成暗光、弱分离、反光各三个强度，共九张增强图，全部留在同一集合。三组分别有 7,389、1,674、1,737 张图，不混入原图。

固定三位专家的最佳权重，逐图计算混淆计数和前景 IoU。训练矩阵中暗光、弱分离、反光专家分别赢了 3,520、1,925、1,944 张。这些分数包含专家在自己训练图上的表现，可能比未见图像乐观。混合模型 pooled 只进入验证和测试对照。

路由沿用做过增强场景预训练的 SigLIP2 Base/16-384 编码器，随机初始化 768→128→3 性能头。输入取与专家相同的 896 中心区域，再缩到 384。先冻结编码器，按各赢家组前两名分差挑图训头，最多 15 轮。再用全部训练图，解冻最后两个 block、输出归一化和 attention pooling，最多 35 轮，编码器和头的学习率分别为 `1e-5`、`1e-4`。两阶段均按三对专家的 IoU 差加权排序，课程阈值和归一化只用训练数据计算。

验证集累计前景 IoU 决定保留哪轮，同分比较 CE，连续 8 轮无改善则停。第二阶段允许保留解冻前的权重，选定后直接测试。完整流水线最终输出 `SPLIT_ROUTER_COMPLETE`，测试矩阵、性能路由和直接场景路由评测均已生成。历史旧配方也使用过相同测试来源。后续汇报集中比较实际路由、pooled 和三专家全局前景最优选择，方差与置乱留作专项诊断。

延伸阅读　[官方 SigLIP 初始化的课程与代价对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md)

[《增强训练集上的性能路由》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_SPLIT_TRAINING_20261007.md)
