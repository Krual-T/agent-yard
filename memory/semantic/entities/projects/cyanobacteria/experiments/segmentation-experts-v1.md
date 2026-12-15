---
type: Note
title: 蓝藻二值分割 V1：三场景增强与专家互补
description: 蓝藻分割 V1 的三专家在增强验证集上有互补性，但按已知场景直接选择同名专家，前景 IoU 仍低于 pooled。暗光和低对比专家各自保留了约1.5个百分点的理想选择收益，值得一起进入路由验证。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md
  title: 蓝藻二值分割 V1：三场景增强与专家互补（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/semantic/entities/projects/cyanobacteria/segmentation/scene-routing.md"
  title: "蓝藻场景增强原型"
- resource: "git://lifekernel/263ccb9/wiki/projects/hhu-masters-research-planning.md"
  title: "蓝藻二值分割 V1：三场景增强与专家互补"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-epoch-20261004/report.md?versionId=6d321e72-3af1-4775-8ee2-0721d5cad199"
  title: "结果"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-epoch-20261004/complementarity.md?versionId=f7118f7f-ff63-4946-a510-806fb468d722"
  title: "互补分析"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-epoch-20261004/pool_ablation.md?versionId=2b5808fe-c3c7-4435-bdb8-91cd56fb2955"
  title: "删减对照"
---

# 蓝藻二值分割 V1：三场景增强与专家互补

少坤选定暗光／阴影、低对比、反光／波纹三个场景后，决定结束局部合成小试，先构造完整数据集，再比较三专家加路由与单个混合训练模型 pooled。E0 提供共同初始权重，pooled 独立参评，路由只在三专家中选。

## 用完整轮次比较两套系统

V1 按日期隔离的训练、验证、测试原图各有821、186、193张。每个来源在每个场景生成弱、中、强三档，单专家各用2463、558、579张，pooled 合并三场景后为7389、1674、1737张。训练只用增强图，每轮每图恰好一次，取代早期固定步数采样。两套系统的实际训练成本随早停轮次变化。

训练采用 batch 2、梯度累积4次、最多60轮、预热1轮、早停耐心12轮，按增强验证前景 IoU 选模。末尾若剩一张，就与前一批合成三张，避免 ASPP 的 BatchNorm 报错。

## 知道场景仍会选错专家

完整轮次版在同一批1674张增强验证图上，pooled、暗光、低对比、反光的前景 IoU 分别为78.15%、75.20%、74.76%、75.40%。分场景看，只有反光专家在自己的场景超过 pooled。早期另一轮同配方增强测试中胜出的是低对比专家，真实原图验证上各单专家还略低于 E0。

已知场景就选同名专家，汇总像素的前景 IoU 为77.71%。允许借助真值逐图选择、优化全局前景 IoU，三专家可达80.42%，把 pooled 也纳入分析可达81.53%。去掉暗光或低对比专家，三专家上限分别下降约1.53或1.49个百分点。两者得分虽高度相关，能救回的图仍有差别，因此保留三专家验证逐图收益路由。

后续路由采用另行完成训练和交叉评测的成像机制版，共10800张增强图。样图中能看到人工反光纹理，专家是否依赖这种纹理尚未验证。测试集已用于评测及探索性失败分析，真实天气下的泛化还需独立证据。

延伸阅读　[V1 纯增强数据、完整轮次重训](/episodic/2026/10/03/experiments/cyanobacteria/segmentation/EPOCH_RETRAIN_V1.md) · [V1 四模型 × 三场景评测](/episodic/2026/10/03/experiments/cyanobacteria/segmentation/SCENE_EVALUATION_V1.md) · [正式训练增强图对照](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/results-epoch-20261004/visual-review.md) · [蓝藻二值分割 V1：路由目标与泛化结论](/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md)

[《蓝藻二值分割 V1：三场景增强与专家互补》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md)
