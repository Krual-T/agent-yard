---
type: Research Record
title: V1 成像机制增强与专家训练
description: V1 成像机制实验生成了10,800张增强图，三专家和混合模型于次日凌晨完成训练与交叉评测。按场景选专家的前景 IoU 只比混合模型高0.05个百分点，逐图选择的全局理论上限则高2.86个百分点。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md
  title: V1 成像机制增强与专家训练（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/MECHANISM_SCENES_V1.md"
  title: "V1 成像机制增强与专家训练 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mechanism-20261005/report.md?versionId=00dfd406-1b44-44a6-83c7-8399d1f61c49"
  title: "四模型报告"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mechanism-20261005/complementarity.md?versionId=730049eb-fc91-4f3b-a955-a06379b38038"
  title: "互补分析"
---

# V1 成像机制增强与专家训练

少坤要求从蓝藻分割依赖的颜色、纹理和边界出发重做增强。旧数据、权重和结果保留，新实验固定模型结构，把专家分工落在三种信息损失上。

## 三种增强怎样作用于图像

`mechanism_transforms.py` 不接收真值掩膜，也不移动像素。低照度 `dark_shadow` 近似逆转色调、gamma 和白平衡，按 −0.65／−1.20／−1.80 EV 降曝光，加入 Poisson 散粒噪声、Gaussian 读出噪声和12位量化后再成像。

弱分离 `low_contrast` 将亮度和色度拆成平滑基底与细节，按0.30／0.58／0.84限幅迁移低频颜色统计，保留亮度细节。12张参考图来自 V1 train，优先选藻水亮度接近、反光少的图，每日期最多2张，每采集段最多1张。

反光 `glare_wave` 在线性 RGB 的柔边区域加入1,800个方向相近、非周期的耀斑。4张原图共预览36个变体后，把大条纹改为细碎亮斑，长轴 σ 为短边的0.1%–1.2%，70%取最小档，峰值混合系数为0.38／0.62／0.82。

## 训练与次日结果

V1 按日期划分821／186／193张原图，每图三场景各三档，同一机制共用种子和参考。每位专家训练／验证／测试为2,463／558／579张，混合模型取并集。四个 MiT-B3 DeepLabV3+ 从 E0 初始化，seed 42，896裁剪，batch 2、累积4次，最多60轮，验证前景 IoU 连续12轮不升即停。

4日18:21启动，19:33生成完毕。5日中午查到最后一个模型已于03:40完成，四模型交叉评测成功。混合、低照度、弱分离、反光的最佳轮依次为9、12、17、15。

统一1,674张增强验证图上，混合、同名专家、三专家全局前景最优 oracle、加入混合后的 oracle 前景 IoU 依次为77.91%、77.96%、80.77%、81.59%。低照度和反光专家在各自场景领先混合0.09和0.56个百分点，弱分离落后0.49点。下一步值得检验逐图优势能否被路由学到。实际路由尚未训练，测试集留待方案固定后评测。

延伸阅读　[蓝藻场景增强：按论文证据重新选方法](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/EVIDENCE_REVIEW_20261004.md)

[《V1 成像机制增强与专家训练》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md)
