---
type: Research Record
title: 蓝藻待重评：Terra 复核与反光两阶段试验
description: 少坤打回的首批 30 张蓝藻图片经 GPT-6.1 Terra max 复核，25 张建议改级，5 张维持原判。随后对 74 张待重评图试行先分离反光再聚类，仍能看到光照对分组的影响，正式标签未改动。
tags:
- cyanobacteria
- annotation
- segmentation
- evaluation
- terra
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/terra-reassessment-20261104.md
  title: 蓝藻待重评：Terra 复核与反光两阶段试验（重写前全文）
- resource: "conversation://codex/01a1a437-19b1-72b3-8ec5-bed0b551d488"
  title: "蓝藻待重评：Terra 复核与反光两阶段试验 · owner-reassessment-request-20261104"
- resource: "https://openaccess.thecvf.com/content/WACV2024/papers/Qin_Revolutionize_the_Oceanic_Drone_RGB_Imagery_With_Pioneering_Sun_Glint_WACV_2024_paper.pdf"
  title: "Qin 等，WACV 2024"
---

# 蓝藻待重评：Terra 复核与反光两阶段试验

## 整组改级解决不了组内混级

少坤提出重评时打回了 28 张，我冻结 V1 双等级 A/B 队列时已有 30 张，便一起交给 3 个 GPT-6.1 Terra 审阅员，每人 10 张，推理强度设为 `max`。审阅员用同一张已采纳参考图，对照原图、分组图、原色组卡和两份 Luna 方案。旧前景外固定为背景 0，前景内按局部可见藻体的浓重程度判轻度 1 或重度 2，A、B 可以同级。

原标注与原审核有 29 张判级一致，只有 #94 存在分歧。Terra 相对原标注建议改动 25 张、维持 5 张，最终提案为 20 张 A=1/B=2、10 张 A=1/B=1。我回看了 #46、#94、#151 等图。#46 的 B 组同时包含左侧浓藻和右侧薄过渡，#94 还要辨别左下规则选区是否混入普通水面。30 张都留给人工核对范围和局部等级。这批图由少坤挑错选出，25/30 是这批样本的建议改级比例。

## 反光会改变颜色分组

少坤补充的截图对应 #260，未列入首批 30 张。A 组多落在上方强反光带，平均 L* 为 76.89，归一化 ExG 为 0.0836；B 组多在下方绿色水面，两项分别为 57.65 和 0.3242。两份 Luna 方案都判 A 轻 B 重。即使聚类只取 Lab a*b*，反光仍会改变色度和纹理。

按少坤指定的范围，我锁定当时全部 74 张待重评图，含首批 30 张及 #260。先在旧前景内按 HSV 明度和反饱和度分两组，从偏亮低饱和组取 V≥0.80 且 S≤0.35 的像素，标蓝供复核。剩余前景再按 Lab a*b* 分两组，按平均相对绿度排列 A/B。

74 张均生成最长宽高不超过 1280×960 的四图对照，67 张检出反光候选。#260 的候选占旧前景约 10.3%。我和 Terra 分别查看后都发现，余下分组仍沿光照梯度分布。复核时应对照右上高光、中部过渡和左下弱反光处，高光遮挡下的藻体仍难辨认。蓝色候选未归入背景，试验未替换正式 A/B 包，也未导出训练标签。

[《蓝藻待重评：Terra 复核与反光两阶段试验》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/terra-reassessment-20261104.md)
