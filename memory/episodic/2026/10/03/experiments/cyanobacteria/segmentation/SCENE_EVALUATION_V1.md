---
type: Research Record
title: V1 四模型 × 三场景评测
description: V1 四模型交叉评测发现，即使准确知道合成场景，直接调用同名专家仍输给混合模型。逐图理想选模在增强验证集和测试集上分别有3.29和2.75个百分点的提升空间，关键在于识别同一场景内哪些图适合交给专家。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/03/experiments/cyanobacteria/segmentation/SCENE_EVALUATION_V1.md
  title: V1 四模型 × 三场景评测（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/SCENE_EVALUATION_V1.md"
  title: "V1 四模型 × 三场景评测 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-heldout-20261003/report.md?versionId=8513cbd2-8f6f-4fe0-a195-87bed3784dd4"
  title: "场景与强度报告"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-heldout-20261003/matrix.csv?versionId=880d9616-fed0-4350-8420-1a6d41a06a24"
  title: "V1 四模型 × 三场景评测 · matrix.csv"
---

# V1 四模型 × 三场景评测

10月3日，少坤要看混合模型在三位专家各自场景中的表现。评测沿用首轮训练的 `best.pt`，混合、暗光、低对比、反光分别取第33、21、17、17轮，均由原图验证集前景 IoU 选出。读取测试图前，权重和增强配方都已固定。

186张验证原图和193张测试原图分别生成三场景、每场景三档增强。四模型共用落盘图，含原图每模型评测3,790个视图。测试集仍只有193个独立来源。增强图还经过最长边1,996像素缩放和 JPEG95 编码，原图与增强图的差异也包含预处理影响。

### 知道场景名够不够

按汇总像素算前景 IoU，混合模型在验证集三个增强场景都领先。测试集低对比专家在对应场景以76.96%胜过混合的76.16%，弱、中、强分别领先0.98、0.81、0.62个百分点。暗光和反光专家在各自场景都落后。含原图的测试整体成绩为混合76.14%、暗光72.73%、低对比73.99%、反光74.58%。

去掉原图，按已知合成场景直接调用同名专家，验证集为77.9482%，混合为78.2892%。测试集为75.7825%，混合为76.2546%。即使场景分类全对，这种路由依然落后。

### 同一场景里，赢家会随图变化

借助真值在混合与三专家间逐图选优，不含 E0，同分优先混合。1,674个增强验证视图的逐图平均 IoU 从61.5041%升至64.7977%，1,737个增强测试视图从46.6681%升至49.4180%。分别有535和448个视图上，至少一位专家领先混合超过2个百分点。真值和预测都为空时计0分，原图中心裁剪后验证和测试各有4和44个空前景视图，两组均值受此影响。

这些上限还要靠实际路由验证。混合模型到最佳轮累计看过270,930次输入，约为专家的3.9至4.9倍，专家选模又都用了原图。我当时建议改用各自增强验证集选模，讲清训练预算，再从验证图里找推理时能识别的赢家特征。此次已读取测试集，后续调参应优先用验证集。

[《V1 四模型 × 三场景评测》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/03/experiments/cyanobacteria/segmentation/SCENE_EVALUATION_V1.md)
