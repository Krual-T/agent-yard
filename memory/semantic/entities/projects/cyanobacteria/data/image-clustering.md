---
type: Experiment Record
title: 蓝藻分类原图聚类
description: 4161张原图DINOv2聚类；11月17日筛出1949张已复核的轻度和中度图片，整理中度参照与近似画面分级分歧
status: stable
tags: [cyanobacteria, classification, clustering, dinov2, a100]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
sources:
  - resource: conversation://codex/01a1e85a-1346-7df1-b70c-b03fcf35cb0b
    title: 本人明确无明显及轻度参照，补充聚集型也可为轻度，要求查找中度并查看轻中度交界
    author: human:tang-shaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-17-classification-boundary-snapshot
    title: 分类v1.1只读快照、缓存DINOv2分簇筛选、65张原图预览及相似图对核对
    author: agent:jarvis
  - resource: conversation://codex/01a1e389-9f36-7662-bb2a-e1873eaf4155
    title: 本人要求在A100对分类原图自动聚类并可视化，查看可能的类别数量
    author: human:tang-shaokun
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-16-classification-original-clustering
    title: 4161张原图复制、真实GPU提取、聚类参数对比及完整可视化
    author: agent:jarvis
  - resource: https://github.com/facebookresearch/dinov2
    title: DINOv2官方模型与权重
  - resource: https://scikit-learn.org/stable/modules/generated/sklearn.cluster.HDBSCAN.html
    title: scikit-learn HDBSCAN接口
---

# 蓝藻分类原图聚类

2026-11-16，汤少坤要求在A100对蓝藻分类原图自动聚类，并查看各簇样例，判断可能的类别数量。本轮已完成4161张原图的特征提取、K-Means与HDBSCAN对比及交互浏览页。

## 数据与运行位置

此前A100副本主要用于场景专家训练，复制了增强后的训练／验证图；11月12日另补362张验证原图。此次从R740的 `/data1/tsk/cyanobacteria_mae/datasets/classification/raw/` 完整复制4161张分类原图和catalog到A100，核对确认复制前后的图片数与总大小均一致，总大小为19307209176字节。原标注和原训练划分保持原样。

实际运行主机为 `amax`，SSH入口 `hhu-lab-a100-zhoujunyu`；独立实验根目录为 `/home/zhoujunyu/tsk-classification-clustering-20261116/`。`raw/` 保存完整原图，`scripts/` 保存本轮脚本，`artifacts/` 保存特征、指标和浏览页。原训练环境保持原样，新建环境复用固定PyTorch依赖，另装scikit-learn1.7.2、joblib1.5.2和threadpoolctl3.6.0。

## 方法与结果

冻结DINOv2 ViT-B/14，整图等比缩放、均值色补边至518×518，提取768维特征并L2归一化。人工标签未参与特征提取、聚类或簇数选择。GPU0完成真实提取约301秒，峰值分配约1.04GiB。

K-Means直接使用768维特征，比较2—15簇；主种子42、n_init=10，额外种子43／44各n_init=5。轮廓系数采用固定2000张样本的余弦距离；ARI记录额外种子相对主运行的平均分组一致性。

| 簇数 | 余弦轮廓系数 | 平均ARI | 各簇图片数 |
| --- | --- | --- | --- |
| 2 | 0.3701 | 1.0000 | 3473、688 |
| 5 | 0.1219 | 0.7737 | 1029、956、870、761、545 |
| 7 | 0.1498 | 0.8663 | 973、950、660、563、403、382、230 |
| 8 | 0.1477 | 0.9792 | 911、826、650、459、433、342、308、232 |

HDBSCAN在归一化的PCA前30维上运行，对比eom／leaf、最小簇30／60／100、min_samples5／10／20，共18种配置，得到2—19簇。预先固定的默认配置eom／60／10得到8簇，共1311张归簇，覆盖31.5%；另有2850张未归簇。自动分簇数量依赖参数和归簇覆盖范围。二维t-SNE仅显示位置，所有聚类均在二维投影前完成。

## 如何解释

Jarvis查看典型、随机和边界样例后，建议先用7—8簇浏览视觉细分，再与5簇对照。2簇的代表图主要体现近景水面与含岸线／设施画面的构图差异；8簇进一步呈现水华聚集、波纹反光、岸边植被、斜视远景等视觉差异。这些是代表图观察，尚未成为全簇语义或新的分类标签。现行严重程度标签仍见[标注工作台](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)。

本次显式探索全部原图，包含历史测试划分；结果用于理解数据结构，不作为独立分类测试成绩。

## 查看与复现

- `artifacts/gallery.html`：内嵌全部4161张208px缩略图，默认8簇，可切换2—15簇及18种自动聚类配置，按簇浏览典型、随机、边界或全部图片。
- `artifacts/overview.png`、`representatives-*.jpg`：整体分布与各方案样例拼图。
- `artifacts/assignments.csv`：全部方案逐图分组，编号从0开始，-1表示未归簇。
- `artifacts/{feature_manifest,summary,schemes,images}.json` 与 `features.npy`、`pca50.npy`、`tsne2d.npy`：运行环境、指标、索引和全量特征。
- `scripts/cluster_originals.py`、`scripts/gallery-template.html` 与 `README.md`：执行入口和复现说明；`run-status.json` 为success。

本机预览副本在 `tmp/cyanobacteria-clustering-20261116/`；会话内交互样例保存于本轮visualizations目录。A100实验目录为完整产物入口。

## 2026-11-17：轻中度交界样本复核

本人给出的无明显／轻度视觉参照及“聚集型也可为轻度”的定义保存在[标注工作台](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)。本轮按这些参照查找现有中度样例，检查轻／中度的视觉交界，所有候选继续沿用人工标签快照。

**数据范围。** 2026-11-17 16:55:20（北京时间），只读导出分类v1.1的`samples.label`，筛出已复核轻度1146张、中度803张，共1949张；按`relative_path`与原图`source_id`逐一匹配，同时核对4161个图片编号一致。未复核、原标注和模型预测均未作为本轮类别真值。

**方法范围。** A100当时不可达，本轮复用11月16日缓存完整的原图DINOv2聚类，未重新提特征，也未在1949张子集上重新拟合。筛选2—15簇各方案，默认展示原8簇。相似图候选取自同一视觉簇内的t-SNE投影近邻，参考2—15簇的共同归簇情况后查看原图；投影距离只服务于浏览排序，未作为原始特征的余弦距离。另从各簇中心附近分别提取已复核轻／中度样例。已有划分包含历史测试图，本轮用于理解标注与挑样例。

| 原8簇编号（从1开始） | 已复核轻度 | 已复核中度 |
| --- | --- | --- |
| 1 | 264 | 122 |
| 2 | 233 | 197 |
| 3 | 125 | 121 |
| 4 | 156 | 63 |
| 5 | 104 | 100 |
| 6 | 70 | 141 |
| 7 | 36 | 19 |
| 8 | 158 | 40 |

8簇均包含两类。代表图仍有较强的岸线、近景水面和斜视构图差异；这个结果用于挑选成组样例，不据此判断等级一定可分或不可分。

**原图观察与待校准对象。** 以下描述为Jarvis的图像观察和候选建议，尚未经本人或水利院确认成正式规则。

- **中度候选参照：#2446、#2316。** 均已复核为中度，有较大范围的黄绿色聚集、连片或连续条带。与已复核轻度#310对照，可讨论聚集覆盖的水面比例、连续性和局部浓集程度；“出现聚集”本身需要结合本人允许聚集型轻度的说明解释。
- **弥散型交界：#3386轻度与#906中度。** 前者为本人给定参照；后者整体较绿，右侧有更明显的浅亮绿色区域。反光、曝光和水体底色仍需控制，当前未据此制定颜色阈值。
- **同位置的变化：#1017轻度与#958中度。** 分别摄于2025-10-16和2025-10-13；后者的绿色条带更显著、范围更广，可作为轻／中度排序讨论样例。
- **近似画面却不同级：#30轻度／#1069中度，#2814轻度／#1058中度。** 两对画面非常接近，建议成对复核；原文件哈希与解码RGB像素哈希均不同，当前记为近似图候选，不认定为完全重复或确定错标。
- **跨级候选：#3058无明显／#3059中度。** 两图源文件时间为2025-05-24 10:09:06和10:10:21，场景、水色和反光相近；#3059快照标签为3、修订号2。应与本人给定#3058参照一起复核，确认局部岸边聚集与整图等级的关系。当前未改标。

**当前建议。** 保留五级任务，优先以这些图对校准轻／中度及少数跨级样例；同时记录聚集形态、明显聚集的水面覆盖范围、局部浓集程度和标注把握。是否采用软标签及具体损失，继续结合[有序分类调研](/semantic/concepts/computer-vision/ordinal-label-ambiguity.md)。本轮未变更正式标注、训练代码或标注服务。

**产物。** R740独立目录`/data1/tsk/cyanobacteria_mae/classification-boundary-20261117/`保存快照、分析JSON、复现脚本、65张960px预览和完整浏览页。本机副本为`tmp/cyanobacteria-light-medium-20261117/`：`gallery.html`可切换2—15簇、标签及中心样例／全部1949张，`cached-analysis-summary.json`保存统计，`candidate-pairs.json`保存候选检索结果。会话内对照选取26张图，分别展示中度对照、交界图对和8簇样例。

数量、编号、标签映射、嵌入图像及JavaScript语法已核对；当前浏览器连接无可用实例，未完成浏览器内交互验收。
