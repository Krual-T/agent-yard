---
type: Experiment Record
title: 蓝藻分类原图聚类
description: 4,161张蓝藻原图的DINOv2聚类主要显出构图和水面外观差异，适合寻找成组参照。已复核的1,949张轻中度图片在八个视觉簇中均有交叠，判级仍需对照原图讨论聚集范围和浓集程度。
tags:
- cyanobacteria
- classification
- clustering
- dinov2
- a100
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/data/image-clustering.md
  title: 蓝藻分类原图聚类（重写前全文）
- resource: "conversation://codex/01a1e85a-1346-7df1-b70c-b03fcf35cb0b"
  title: "本人明确无明显及轻度参照，补充聚集型也可为轻度，要求查找中度并查看轻中度交界"
- resource: "conversation://codex/01a1e389-9f36-7662-bb2a-e1873eaf4155"
  title: "本人要求在A100对分类原图自动聚类并可视化，查看可能的类别数量"
- resource: "https://github.com/facebookresearch/dinov2"
  title: "DINOv2官方模型与权重"
- resource: "https://scikit-learn.org/stable/modules/generated/sklearn.cluster.HDBSCAN.html"
  title: "scikit-learn HDBSCAN接口"
---

# 蓝藻分类原图聚类

## 聚类能帮少坤看出什么

少坤想从原图分组观察可能有多少类。我在A100上对4,161张原图用冻结的DINOv2 ViT-B/14提取特征。整图等比缩放、均值色补边到518×518，768维特征做L2归一化，人工标签未参与聚类和选簇。全部原图包含历史测试来源，适合探索数据结构。

K-Means比较2—15簇。固定2,000张计算余弦轮廓系数，以另外两个种子相对主运行的平均ARI衡量稳定性。两簇最稳定（0.3701、1.0000），代表图主要分出近景水面与带岸线或设施的画面。七簇为0.1498、0.8663，八簇为0.1477、0.9792，能进一步看到聚集、反光波纹、岸边植被和斜视远景。我建议先浏览七至八簇，再与五簇对照。

HDBSCAN在PCA前30维上试了18种配置，得到2—19簇。默认`eom/60/10`也分出八簇，但只覆盖1,311张（31.5%），另2,850张未归簇。簇数随参数和覆盖率变化，五级严重程度任务仍保留。A100实验目录`tsk-classification-clustering-20261116/artifacts/gallery.html`可切换各方案。

## 轻度和中度怎样挑图对照

我从分类v1.1人工快照筛出轻度1,146张、中度803张。复用全库缓存，八簇里都有两级。t-SNE近邻用于排列候选，再看原图判断。少坤给出的#3386是经典轻度，也允许聚集型轻度。因此我建议用轻度#310与中度#2446、#2316比较黄绿色聚集覆盖的水面比例、连续性和局部浓集程度。

弥散型可看#3386与中度#906，注意曝光、反光和底色。同位置的#1017轻度与#958中度可比较条带范围。#30／#1069、#2814／#1058两对画面近似却分属轻中度，文件和RGB哈希均不同。少坤给出的无明显水华#3058与中度#3059只隔75秒，适合讨论岸边局部聚集如何影响整图等级。这些候选未改标，固定阈值仍待确认。子集浏览页已生成，未完成浏览器交互验收。

[scikit-learn HDBSCAN接口](https://scikit-learn.org/stable/modules/generated/sklearn.cluster.HDBSCAN.html) · [对话《少坤明确无明显及轻度参照，补充聚集型也可为轻度，要求查找中度并查看轻中度交界》](conversation://codex/01a1e85a-1346-7df1-b70c-b03fcf35cb0b)

延伸阅读　[蓝藻严重程度分类的标签歧义与调整建议](/semantic/concepts/computer-vision/ordinal-label-ambiguity.md) · [蓝藻数据、标签与版本](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md)

[《蓝藻分类原图聚类》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/data/image-clustering.md)
