---
type: Experiment Record
title: 蓝藻分类原图聚类
description: A100完成4161张原图的DINOv2聚类；7—8簇适合细看视觉差异，自动8簇覆盖31.5%，簇数尚未转成严重程度标签
status: stable
tags: [cyanobacteria, classification, clustering, dinov2, a100]
generated:
  by: agent:jarvis
sources:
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

此前A100副本主要用于场景专家训练，复制了增强后的训练／验证图；11月12日另补362张验证原图。此次从R740的 `/data1/tsk/cyanobacteria_mae/datasets/classification/raw/` 完整复制4161张分类原图和catalog到A100，核对图片数与总大小19307209176字节一致。原标注和原训练划分保持原样。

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

Jarvis查看典型、随机和边界样例后，建议先用7—8簇浏览视觉细分，再与5簇对照。2簇的代表图主要体现近景水面与含岸线／设施画面的构图差异；8簇进一步呈现水华聚集、波纹反光、岸边植被、斜视远景等视觉差异。这些是代表图观察，尚未成为全簇语义或新的分类标签。现行严重程度标签仍见[标注工作台](classification-review.md#当前分类标签)。

本次显式探索全部原图，包含历史测试划分；结果用于理解数据结构，不作为独立分类测试成绩。

## 查看与复现

- `artifacts/gallery.html`：内嵌全部4161张208px缩略图，默认8簇，可切换2—15簇及18种自动聚类配置，按簇浏览典型、随机、边界或全部图片。
- `artifacts/overview.png`、`representatives-*.jpg`：整体分布与各方案样例拼图。
- `artifacts/assignments.csv`：全部方案逐图分组，编号从0开始，-1表示未归簇。
- `artifacts/{feature_manifest,summary,schemes,images}.json` 与 `features.npy`、`pca50.npy`、`tsne2d.npy`：运行环境、指标、索引和全量特征。
- `scripts/cluster_originals.py`、`scripts/gallery-template.html` 与 `README.md`：执行入口和复现说明；`run-status.json` 为success。

本机预览副本在 `tmp/cyanobacteria-clustering-20261116/`；会话内交互样例保存于本轮visualizations目录。A100实验目录为完整产物入口。
