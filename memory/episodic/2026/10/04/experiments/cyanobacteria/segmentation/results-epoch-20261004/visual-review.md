---
type: Research Record
title: 正式训练增强图对照
description: 2026-10-04 对真实训练样图的来源核对、视觉观察与增强机制建议
status: draft
sources:
  - id: original-research-record
    resource: git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/results-epoch-20261004/visual-review.md
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:30:35+08:00"
---

# 正式训练增强图对照

2026-10-04，用户要求查看原图与三个场景，并判断增强是否保守。

## 来源与展示

直接从 hhu-lab-3090-tsk 的 `data/scene-experts/nationalday-three-scenes-v1/` 下载已生成的36张增强JPEG，以及4张V1原始照片；未重新调用增强函数。已逐一确认36张图属于本轮 `experiments/v1-epoch-scenes-20261003/dataset/splits/train-pooled.txt`，来源manifest标记为train。图片仅等比例缩放排版，没有调色、归一化或裁剪。原图仅供对照，不加入训练集。

选择4张具有不同可见内容的train图片：

- `DJI_20250408140917_0091_V`：稀薄水华、弱边界。
- `DJI_20250417153430_0098_V`：岸边藻带。
- `DJI_20250915110257_0028_V`：原图自带明显反光。
- `DJI_20250918144210_0030_V`：大片绿色藻带。

这是为观察差异选择的示例，不是随机抽样，也不据此估算全数据集问题比例。没有读取test图片。

本地预览目录：`/home/Shaokun.Tang/Projects/LifeKernel/tmp/cyanobacteria-training-visuals-20261004-8xGAjX/`。`overview-medium.jpg`为4张图片的中档对照，4份`*-levels.jpg`按弱/中/强逐行排列；`provenance.json`保存对应服务器来源、参数与seed。原始及派生图像不进入Git，服务器原文件是可恢复来源。

复现入口：

```bash
python3 -B projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/场景增强与路由归档-202610/show_training_augmentations.py \
  --output tmp/cyanobacteria-training-visuals-new \
  --scene-index tmp/cyanobacteria-scenes-20261002-wAQq7f/scene_index.csv
```

`scene_index.csv`的服务器权威来源为`docs/analysis/v1-scene-index/scene_index.csv`。脚本读取现有图片，不修改服务器数据。

## 视觉观察与判断

弱档变化温和，部分低对比图片缩小时与原图相近；强档暗光和低对比已有清楚可见的亮度/对比变化，不能统称增强强度太低。暗光最强EV=-1.5，加平滑阴影；低对比最强系数0.4。它们仍主要保留清晰结构，通过平滑的光度变换改变外观。即使人眼能看出明显差异，模型是否需要不同的能力来处理这些图片，仍需另行验证。

反光中/强档出现明显蜿蜒闭合线条，类似等高线，与第三张原图里的细碎方向性高光、真实水面反射形态存在明显差别。这支持“程序纹理伪影值得调整”的判断；反光专家可能适应了这类人工纹理，但尚未证明这是其领先的原因，也不能将现有增强validation上的领先直接解释成真实反光鲁棒性。

Jarvis建议先调整机制，再考虑整体提高强度：暗光若目标是真实低照度，应考虑有现实依据的噪声/局部欠曝；低对比关注水华与水面的局部可辨性，不仅全图向均值压缩；反光优先修正纹理形态与水面范围。方案需要保留可辨目标，避免把目标证据抹去却保留原标签。以上仅为候选建议，未冻结新配方、未修改数据集、未启动重训。用户上一轮提出异构专家，当前仍为候选，尚未执行。
