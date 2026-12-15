---
type: ResearchReport
title: 蓝藻分类的专家路由、数据增强与架构论文调研
description: 蓝藻五类形态分类的首要问题是三个专家共同漏判片状堆积。MDCS 和 RIDE 值得优先借鉴来改善专家互补性，再固定专家池，用 Expert Gate 和正确性、错选代价监督比较单专家路由。
tags:
- cyanobacteria
- classification
- literature
- expert-routing
- augmentation
- long-tail
- fine-grained
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/computer-vision/bloom-classification-literature.md
  title: 蓝藻分类的专家路由、数据增强与架构论文调研（重写前全文）
---

# 蓝藻分类的专家路由、数据增强与架构论文调研

## 先看专家有没有答对的可能

项目中的 MAE 指 Model Adaptive Engine。输入水面 RGB 图像后，先路由，再从暗光、弱对比、反光三个完整的 ConvNeXt V2 Base 专家中执行一个，识别颗粒状、带状、片状、片状堆积和无蓝藻水华。形态分类第二版诊断发现，三个专家在一批堆积样本上共同误判。即使路由每次都选到表现最好的专家，这批错误仍会保留。

我建议先比较专家各自的表现、堆积召回率、至少一位专家答对的样本比例和理想选择下的 Macro-F1。MDCS（ICCV 2023）用不同类别分布偏置培养专长，只在预测正确的样本上把弱增强结果蒸馏给强增强。RIDE（ICLR 2021）用分布感知的多样性损失照顾少数类。两者原版都共享骨干并组合多位专家，迁移时要验证类别专长与三个场景分工能否兼容。

## 再比较路由能找回多少正确答案

Expert Gate（CVPR 2017）比较各任务自编码器的重建误差，选出一个完整分类模型。项目三个专家共享五类标签，场景也有重叠，需检验域适配度能否预测逐图正确性。固定专家池后，可与 Verma 等的正确概率监督、Mao 等的样本错选代价监督比较，计入路由特征提取成本。此前裂缝分割论文用折外逐图 IoU 监督 RGB 路由，在 RCFD 上 Hard Top-1 为 65.48%，Top-2 为 67.82%，后者需执行并融合两个专家。

## 增强要保住形态信息

Tan 等的巢湖 RGB 研究贴近真实光照、岸线和水草干扰。显微蓝藻论文多做属级识别，指标难与水面五类 Macro-F1 直接比较。可用 TransFG 检查五视图聚合是否丢掉片状与堆积的局部纹理和整体布局，用 AugMix、MixStyle 测外观变化，同时检查藻色和颗粒边缘是否保留。

先按原图和拍摄日期划分数据，再用训练来源拟合增强规则或生成器，派生图随原图分组。稀有堆积图反复增强仍共享同一份形态信息，合成图还需人工筛选和复核标签。这次调研形成了实验候选，尚未复现新配方，也未找到同时满足全部项目条件的论文。

[Expert Gate，CVPR 2017](https://openaccess.thecvf.com/content_cvpr_2017/html/Aljundi_Expert_Gate_Lifelong_CVPR_2017_paper.html) · [RIDE，ICLR 2021，作者论文与代码入口](https://people.eecs.berkeley.edu/~xdwang/projects/RIDE/)

延伸阅读　[当前专家共同误判、堆积类覆盖与路由损失的实测诊断](/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md) · [上次裂缝分割性能监督路由的原文核查](/episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md) · [既有蓝藻论文库、合成数据及专家文献](/semantic/concepts/computer-vision/bloom-vision-literature.md) · [蓝藻分类论文深读与方法适配](/semantic/concepts/computer-vision/bloom-classification-methods.md)

[《蓝藻分类的专家路由、数据增强与架构论文调研》的完整记录和引用](/archive/records/semantic/concepts/computer-vision/bloom-classification-literature.md)
