---
type: Research Record
title: 正式训练增强图对照
description: 少坤想知道蓝藻增强是否过于保守。对照正式训练的36张增强图后，我发现强档光度变化已很明显，最值得先改的是反光纹理与真实水面高光的差异。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/04/experiments/cyanobacteria/segmentation/results-epoch-20261004/visual-review.md
  title: 正式训练增强图对照（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/results-epoch-20261004/visual-review.md"
  title: "正式训练增强图对照 · original-research-record"
---

# 正式训练增强图对照

我从 `hhu-lab-3090-tsk` 取了4张 V1 训练原图和对应的36张现成 JPEG，逐张核对了混合模型的训练名单。对照图只等比例缩放，保留实际训练时的颜色和画面范围。四张图特意选了稀薄水华与弱边界、岸边藻带、天然强反光、大片绿色藻带，方便观察不同内容下的变化。没有抽取测试图，也没用这四张估算问题占比。

弱档确实温和，部分低对比图缩小后很像原图。强档暗光已到 −1.5 EV，另有平滑阴影，低对比系数降到0.4，肉眼能清楚看出变化。两种变换仍保留清晰结构，模型是否需要不同能力来应对，单看样图还回答不了。

最有用的参照是 `DJI_20250915110257_0028_V`。原图水面高光细碎、有方向，合成反光中强档却出现蜿蜒闭合的等高线。反光专家可能学会了适应程序纹理，它在合成验证集上的优势还需要真实反光图检验。

我建议先改反光形态和作用范围，暗光考虑噪声与局部欠曝，低对比关注藻水局部可辨性。调强度时要看目标是否仍可辨，避免证据已经消失却照用原标签。这次对照没有改数据或重训，少坤此前提过的异构专家也仍是候选。

[《正式训练增强图对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/04/experiments/cyanobacteria/segmentation/results-epoch-20261004/visual-review.md)
