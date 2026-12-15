---
type: Research Record
title: MAE 在 V2 原图上的分割效果与标注复核
description: V2 原图对照显示，MAE 在部分未见日期上能识别绿色主体、靠岸细带和窄水带。争议集中在均匀泛绿水面、渐变区和强反光区，判断漏检前需要明确项目要识别的水华范围。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md
  title: MAE 在 V2 原图上的分割效果与标注复核（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/MAE_V2_VISUAL_REVIEW_20261015.md"
  title: "MAE 在 V2 原图上的分割效果与标注复核 · original-research-record"
---

# MAE 在 V2 原图上的分割效果与标注复核

少坤看过第一批效果图后，对样本 1 和 4 提出疑问。复核时把完整原图放在五联图前面，先看水面、岸线和植被，再比较同一 896 中心区域里的 V2 标注、MAE、旧 V2 模型和误差。样本拍摄日期与 V1 的训练、验证及旧测试日期均不重叠。旧模型在 V2 上训练过，用来观察两种训练来源怎样影响分割。

样本 1（`DJI_20250531110324.jpg`）从灰黄水面逐渐过渡到绿色，MAE 覆盖了大部分主体，也保留了设施周围的轮廓。左下角水色渐变，标注却划出明显折线。类似差异也出现在两侧绿色主体和左绿右灰的样本中，即使总面积接近，局部仍有扩张和收缩。

样本 4（`DJI_20250409145731.jpg`）的黄绿色水面较均匀，缺少清晰聚集纹理。V2 将大部分水面标作前景，MAE 全判背景，旧模型接近标注。另一张带设施和植被的泛绿水面也出现近乎整片的分歧。靠岸样本中，MAE 找到了细带和斑块，两种模型却都漏掉了左侧大片淡色水面。

有波纹和反光时，MAE 有时仍能找到右侧绿带，也能把深绿色窄水带与陆地、植被和下方水面分开。遇到强反光遮挡，部分图几乎没有检出，模型能力也需要复核。

最需要请老师确认的是，项目是否把没有明显聚集纹理的泛绿水面算作前景，颜色渐变和反光遮挡处又该怎样划线。复核保留了原标注和正式成绩。

[《MAE 在 V2 原图上的分割效果与标注复核》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md)
