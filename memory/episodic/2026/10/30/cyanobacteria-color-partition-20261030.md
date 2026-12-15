---
type: Research Record
title: 蓝藻颜色分区：8 张随机原图小试
description: 8张无人机原图的小试表明，Lab 颜色聚类能提取部分可见绿色藻带，但逐图强分三组会让均匀水面也出现大面积相对高绿区域。跨图固定颜色中心、限定水域和处理反光，是建立可重复外观分级的前提。
tags:
- cyanobacteria
- mae
- segmentation
- color-clustering
- weak-supervision
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/annotation/history/color-partition-20261030.md
  title: 蓝藻颜色分区：8 张随机原图小试（重写前全文）
---

# 蓝藻颜色分区：8 张随机原图小试

少坤觉得轻度和重度暂时难以稳定区分，提出先看颜色能把哪些区域分开。我从已用于诊断的 V2 测试集502张图中，用随机种子 `20261030` 无放回抽取8张，保留完整构图，长边缩至960像素，再用同一批图的手工水面矩形框做对照。

在 Lab 的 `a*b*` 通道上用 K-Means++ 分三组，按归一化 `ExG=(2G-R-B)/(R+G+B)` 中位数从低到高排为 A/B/C。逐图拟合与每图等量抽取12000像素共拟合一套中心，产生了很不同的解释。

第5张的旋涡状绿色条纹和第6张左上的绿色斑块，在共用中心下仍清楚。第7张是均匀灰褐水面，逐图拟合时 C 占整图85.8%，共用中心后只占0.1%。只看水面框，C 也从71.3%降至零，全部落入 A。逐图排序回答的是本图哪里相对更绿，直接拿来跨图分轻重会产生很大偏差。岸边植被与绿色水面容易同组，圈出水面后，强反光仍会改变分区。

我建议保留连续颜色指标，先定义跨图可复现的外观等级。Barrientos-Espillco 等用 HSV 聚类提取藻斑，适合借鉴预标方法。Silva 等用同日同地点水样标定无人机 RGB 与蓝藻密度的关系。Cao 等的伪水色方法用到近红外和短波红外，阈值无法直接移植。这8张图缺独立轻重标签和水质标定，共用中心也在同批图上拟合，跨日期、跨相机表现仍未知。

延伸阅读　[蓝藻视觉识别论文库与研究脉络](/semantic/concepts/computer-vision/bloom-vision-literature.md)

[《蓝藻颜色分区：8 张随机原图小试》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/color-partition-20261030.md)
