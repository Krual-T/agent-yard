---
type: Experiment Record
title: DeepLab水面五级有序分割与v1.2.1
description: DeepLab v1.2.1 用88张人工标注全量训练，为其余1,112张水面图生成五级预标。少坤要求按污染等级合并分区后，每图含背景最多6区，所有像素等级和88份人标保持原样。
tags:
- cyanobacteria
- segmentation
- deeplab
- ordinal-regression
- annotation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md
  title: DeepLab水面五级有序分割与v1.2.1（重写前全文）
- resource: "conversation://codex/01a1f82f-fd22-7842-93ae-cb3cb09ac251"
  title: "人工标注全量训练DeepLab并覆盖v1.2.1；11月21日明确模型预标只按污染等级归组，同级不相连区域也合为一组"
---

# DeepLab水面五级有序分割与v1.2.1

少坤给水面分割定下的关键规则是，背景要屏蔽，水面上的无水华区域仍要学。训练时0—4级水面全部参与监督，背景5映射为忽略值255。推理时用冻结的 OV3 baseline 区域 ID 大于0的部分划定水域，域内预测0—4级，域外存5。这样清水有自己的正区域 ID，背景使用 ID 0。

### 四种损失怎样比较

v1.2.1 取 v1.2 已保存的88张人标，qirz 32张、孔星宇56张，覆盖10天。按少坤要求全部用于训练，四组从相同 ImageNet 初值微调 DeepLabV3+／MiT-B3，batch 4，固定40轮，取末轮权重。每轮每图从1024×768图像裁一次512方块，一半按位置均匀抽取，一半围绕已有等级采样，增强保留颜色。

四组分别用加权 CE＋0.5 Dice、CORN＋0.5 Dice、基线加1.0 Squared-CDF、基线加0.1 CSNP。统一按有序中位数解码，统计四个阈值中有几个满足 `P(y≥k)>0.5`。每组都预测了剩余1,112张图。全量训练没有留出成绩，正式初稿沿用 CE＋Dice。此前70张探索中，43张训练、单日27张验证，统一解码后基线 mIoU 29.20%、AMAE 0.874，CORN 为21.78%、0.812，两项指标各有取舍。

### 分区怎么改才方便人审

最初按连通块分区，每图分区数中位数达152。少坤反馈分区太多，要求只按等级划分。正式7860服务更新后，同级碎片即使互不相连也共用一组，含背景中位数降到4，最多6区。1,112张图逐像素核对无等级变化，88份人标逐字节保留。预标交给 qirz 复核，人工保存后才算完成。

整组改级会改动所有同级区域，只改一处要用自由圈选或多边形。复核可优先看清水、稀有4级和强反光。四组在 #932 的反光区出现1／2级碎片，水面分歧占17.30%，#1005 的0／1级分歧尤其突出，整体分歧达95.49%。两图当时都缺人工答案。

[对话《人工标注全量训练DeepLab并覆盖v1.2.1；11月21日明确模型预标只按污染等级归组，同级不相连区域也合为一组》](conversation://codex/01a1f82f-fd22-7842-93ae-cb3cb09ac251)

延伸阅读　[蓝藻自动五类分割试点](/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md) · [类别不平衡的蓝藻有序分割评价指标](/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md)

[《DeepLab水面五级有序分割与v1.2.1》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md)
