---
type: Research Record
title: 路由失败分析：监督目标、场景捷径与专家能力边界
description: 低学习率路由的测试前景 IoU 距全局最优差 5.24 个百分点，其中覆盖率 1%～10% 的藻体图贡献 2.69 点。失败样本同时暴露了场景内错选、逐图监督与总体指标冲突，以及三位专家共同漏检的问题。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_FAILURE_ANALYSIS_20261007.md
  title: 路由失败分析：监督目标、场景捷径与专家能力边界（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_FAILURE_ANALYSIS_20261007.md"
  title: "路由失败分析：监督目标、场景捷径与专家能力边界 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-router-failures-20261007/analysis.json?versionId=a187f5b1-e4d6-4ea7-9c0d-290d80e6e190"
  title: "路由失败分析：监督目标、场景捷径与专家能力边界 · analysis.json"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-router-failures-20261007/cases.json?versionId=9e8f0500-d4cc-4f65-bab7-119ce9904463"
  title: "路由失败分析：监督目标、场景捷径与专家能力边界 · cases.json"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-router-failures-20261007/visual-audit.json?versionId=cf3fc33f-0f9f-4bbf-b151-cfc25f18d326"
  title: "路由失败分析：监督目标、场景捷径与专家能力边界 · visual-audit.json"
---

# 路由失败分析：监督目标、场景捷径与专家能力边界

少坤要求先看失败样本。分析固定低学习率组验证选出的第 12 轮权重，使用全部增强训练、验证、测试图及三专家混淆计数，另取 6 张图重推掩膜。

## 为何逐图最高分仍会损失总体 IoU

测试前景 IoU 实际为 75.71949%。逐图取最高分并按固定顺序破并列得到 76.34265%，在并列中做全局最优选择可达 78.22305%，允许牺牲单图分数则达 80.96183%。全局最优策略在 162 张图上放弃了单图最高分。

总体前景 IoU 为 `sum(TP)/(sum(GT_foreground)+sum(FP))`。给定总体比值 R，专家间应比较 `TP−R×FP`。一张藻体仅占 1.20% 的暗光图上，暗光专家命中 9,501 像素、误报 641,395，弱对比专家只命中 140、误报为零，两者逐图 IoU 却都约 1.46%。优化累计指标可能牺牲稀疏藻体召回。

## 哪些错误值得先查

按全局最优比值分解 5.24234 点缺口，覆盖率 1%～10% 的 378 张图贡献 2.69 点，396 张空前景图只占 0.03 点。暗光、弱对比、反光分别贡献 2.21、1.97、1.06 点。最严重的 10 个拍摄来源合计占 2.81 点。

测试图中 91.02% 选了同名场景专家，有藻图里同名专家属于最优的比例却只有 55.48%。191 张错选超过 5 点，其中 90 张最高路由权重至少 0.9。一张暗光图只有右侧窄带有藻，路由以 0.943 选中几乎涂满全图的暗光专家，IoU 仅 6.83%，反光专家达 68.18%。另有一张图三位专家最高也只有 26.18%，换路由无法补救。18 次掩膜重推中 14 次计数略有差异，最大 IoU 差 0.132 点，精确分析沿用冻结矩阵。

当时建议只把第二阶段监督换成 `(TP−λ×FP)/802816`。取训练集比值 `λ=0.9405673138`，用真值选择可得测试 80.95784%。实际训练收益待测，还要观察稀疏召回和面积误差。测试图已参与方案构思。

[《路由失败分析：监督目标、场景捷径与专家能力边界》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_FAILURE_ANALYSIS_20261007.md)
