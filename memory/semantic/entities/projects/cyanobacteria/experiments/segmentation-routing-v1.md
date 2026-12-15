---
type: Note
title: 蓝藻二值分割 V1：路由目标与泛化结论
description: V1 机制版三专家路由的低学习率方案在增强测试上取得75.71949%的全局前景 IoU，比 pooled 高约2.64个百分点。主要损失来自把专家优劣排错，尤其集中在藻体覆盖1%至10%的图上，调整并列规则几乎无收益。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md
  title: 蓝藻二值分割 V1：路由目标与泛化结论（重写前全文）
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_UTILITY_20261007.md"
  title: "路由像素收益监督对照"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_FAILURE_ANALYSIS_20261007.md"
  title: "路由失败分析：监督目标、场景捷径与专家能力边界"
- resource: "git://lifekernel/263ccb9/wiki/projects/hhu-masters-research-planning.md"
  title: "蓝藻二值分割 V1：路由目标与泛化结论"
---

# 蓝藻二值分割 V1：路由目标与泛化结论

V1 路由要从三个冻结专家中为每张 RGB 图选一个，pooled 单独作系统对照。早期只用186个验证来源的1674张增强图做六折，训练拟合强，折外表现弱，日期内置乱也未显示稳定的逐图选择优势。少坤随后将路由改为增强训练／验证／测试7389／1674／1737张，三份均不混入原图。

## 路由学到了多少逐图差异

后期用官方 SigLIP 初始化和新路由头，让编码器与头按同一目标反传。课程先看最好与最差专家的差距，这样前两名接近、第三名很差的图也能提供监督。选模保留 epoch 0，微调全部退化时可以退回起点。

冻结编码器、原学习率、低学习率三个版本的测试前景 IoU 分别为75.47249%、75.35845%、75.71949%。低学习率版的背景 IoU 为84.76899%，两类 mIoU 为80.24424%。它比 pooled 高约2.64个百分点，比上一版只高0.0364个百分点。

测试图中91.02%被送往同名场景专家，但在有前景的图里，同名专家表现最佳的比例从训练集76.76%降至测试集55.48%。609张图选到了严格较差的专家，191张差距超过5个百分点，其中90张的路由权重仍达0.9。专家对训练图的拟合和日期差异各起多大作用，尚未分清。

## 两种上限对应不同目标

逐图选前景 IoU 最高者，固定 `argmax` 打破并列得到76.34265%，允许在并列中优化全局结果可达78.22305%。低学习率版距后者2.50356个百分点，其中严格错选占2.44370，并列处理只占0.05986。

直接优化汇总像素的全局前景 IoU，上限为80.96183%。总缺口5.24234个百分点中，藻体覆盖1%至10%的378张图贡献2.69483点。用训练集固定的 λ=0.940567，借助真值按 `TP−λFP` 选专家可达80.95784%，但换成该目标训练12轮都没超过阶段一起点，测试仅75.32296%。前景精确并列时补背景监督也只改变15张选择，得75.73078%。

少坤希望先解释失败。测试集已用于探索分析，错例里既有路由错选，也有三专家共同误报水面或漏掉水华。固定专家、仅重采样训练增强以增加同场景下不同专家胜出的样本，当时仍是未试的设想。

延伸阅读　[官方 SigLIP 初始化的课程与代价对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md) · [前景IoU并列时使用背景IoU的最小对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md) · [SigLIP路由解冻对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md) · [蓝藻水华视觉识别项目总览](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)

[《蓝藻二值分割 V1：路由目标与泛化结论》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md)

[怎样判断下一轮该改专家还是改路由](/semantic/methods/expert-routing-evaluation.md)
