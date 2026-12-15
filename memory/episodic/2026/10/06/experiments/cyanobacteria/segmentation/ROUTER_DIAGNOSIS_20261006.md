---
type: Research Record
title: MAE路由失败分析与下一版方案
description: 冻结 ResNet-18 的软监督路由在六个留出日期都输给混合模型，但三专家逐图最优选择的汇总前景 IoU 可达80.13%。少坤否决了默认回退混合模型的建议，项目继续解决三专家之间的性能排序与高代价错选。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSIS_20261006.md
  title: MAE路由失败分析与下一版方案（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_DIAGNOSIS_20261006.md"
  title: "MAE路由失败分析与下一版方案 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/diagnose_rgb_router.py?versionId=748bc0a5-5849-4ac4-9c24-09e946e5b6c4"
  title: "MAE路由失败分析与下一版方案 · diagnose_rgb_router.py"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-router-20261006/diagnosis.json?versionId=5ebba766-e5e3-4336-8bdf-f0c992f1ff70"
  title: "MAE路由失败分析与下一版方案 · diagnosis.json"
---

# MAE路由失败分析与下一版方案

## 三专家还有多少可用的互补空间

第一次路由开发前景 IoU 只有75.11%，混合模型为77.91%。1674个视图里有478个，三位专家逐图前景 IoU 全都低于混合模型。我一度建议默认执行混合模型，预测某位专家能带来足够收益时再切换。少坤指出，合作项目要解决的是如何选对现有三位专家。这项建议随即撤回，没有实施。

用真值逐图选前景 IoU 最高的专家，汇总前景、背景、mIoU 可达80.13%、88.02%、84.08%。如果直接最大化全组 `sum(TP)/sum(Union)`，则为80.77%、88.62%、84.70%。前者对应逐图赢家标签，后者是整体前景比值上限。两者都显示三专家有整体互补空间，实际 RGB 路由还得学会识别这些优势。

## 损失为什么这么大

实际选择有686张赢过混合模型，942张落后，46张打平，其中312张落后超过5点。用混合模型整体前景 IoU 作 `rho`，按 `ΔTP − rho × ΔUnion` 分解，负贡献绝对值是正贡献的2.91倍。

训练把每图三专家 IoU 除以总和，73.89%的视图最大软标签不到0.4，前两名标签差的中位数只有0.01688。归一化保留了排序，却把很多目标压得接近均匀。内部早停只看 KL，哪怕分布拟合更好，排第一的专家也可能选错。这里的 softmax 表达归一化质量，拿来判断选对概率还缺少校准。

## 单靠识别场景能走多远

同一冻结特征改做场景分类，六折准确率74.55%，按预测场景选同名专家得到76.12%前景 IoU。直接给出真实增强场景也只有77.96%。要接近80.13%，还得学习同一场景内各专家的表现差异。

六折训练日期中也有三折落后于混合模型，留出日期全部落后。1674个视图只有186张源图、六个日期，图像缩至224²后局部纹理也可能损失。此次诊断保留原专家与部署权重，最终测试未打开。

[《MAE路由失败分析与下一版方案》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSIS_20261006.md)
