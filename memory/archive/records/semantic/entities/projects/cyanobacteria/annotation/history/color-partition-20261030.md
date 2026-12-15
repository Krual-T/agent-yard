---
type: Research Record
title: 蓝藻颜色分区：8 张随机原图小试
description: Lab 颜色聚类能分出部分可见藻带；逐图三分类缺少统一含义，需处理水体范围、反光及颜色分级口径
status: draft
tags: [cyanobacteria, mae, segmentation, color-clustering, weak-supervision]
sources:
  - id: owner-request
    resource: conversation://lifekernel/2026-10-30-mae-color-partition-probe
    author: human:tang-shaokun
  - id: experiment-manifest
    resource: file:///home/Shaokun.Tang/.codex/visualizations/2026/10/30/01a18c4f-1585-7352-8095-a8773528e36c/manifest.json
    author: process:codex
  - id: water-roi-manifest
    resource: file:///home/Shaokun.Tang/.codex/visualizations/2026/10/30/01a18c4f-1585-7352-8095-a8773528e36c/water-roi/manifest.json
    author: process:codex
  - id: cyanohabs-synthetic-2023
    resource: https://doi.org/10.1016/j.asoc.2023.110315
    author: Barrientos-Espillco et al.
  - id: uav-rgb-density-2025
    resource: https://doi.org/10.1093/inteam/vjae003
    author: Silva et al.
  - id: pseudo-water-color-2023
    resource: https://doi.org/10.3390/rs15010215
    author: Cao et al.
generated:
  by: agent:jarvis
  at: "2026-12-15T20:09:02+08:00"
---

# 蓝藻颜色分区：8 张随机原图小试

2026-10-30，汤少坤认为目前难以稳定区分轻度与重度，提出先用颜色区分，要求随机选取真实图片试验并查找类似论文。本轮完成颜色小试；轻重标签和最终方案尚未冻结。

## 结果与判断

Jarvis 的视觉判断：颜色分组具有继续小试的价值。第 5、6 张的可见绿色条纹和斑块能被分出；较均匀的水面在逐图拟合时仍被硬分成三组，多图共用颜色中心可减少这种相对等级漂移。岸边植被与蓝藻有相近颜色，水面反光也会改变分组，需要先限定水体范围并单独处理难以判读的反光区域。

建议先定义可复现的水面颜色等级，使用跨图固定的颜色中心或阈值，将连续颜色指标保留下来。`0 / 1 / 2` 与轻重名称的对应仍是待确定的业务口径。均匀灰褐或泛绿水面在本轮均没有新增生态标签，颜色组不自动等于无藻、轻度或重度。

本轮共用中心也是在这 8 张图上拟合，属于解释性试验。没有独立轻重真值，未计算分级准确率，未形成跨日期、跨相机泛化结论；没有训练或修改 MAE 和专家模型，也没有改动原始图像和掩膜。

## 样本与复现

- 实际计算主机：`hhu-lab-3090-tsk` / `R740`，复用 `/home/tsk/projects/cyanobacteria_mae/.venv/bin/python`，CPU 运行，未安装依赖。项目根仍为 `/home/tsk/projects/cyanobacteria_mae`；试验输出写入独立临时目录。
- 总体：既有 `splits/v2-group-s42/test.txt` 的 502 张图。该集合此前已用于诊断，本次继续作为开发观察材料。
- 抽样：`random.Random(20261030).sample(sorted(names), 8)`，无放回抽样；没有按结果更换样本，包含两张同一采集日期的图片。
- 输入：`data/蓝藻-分割/v2/dataset/images/<文件名>`，完整原图等比缩小到长边 960，不进行 MAE 的 896 中心裁剪。
- 方法：OpenCV float RGB → Lab，取 `a*b*` 两个颜色通道，省略亮度 `L*`，用 K-Means++，固定 `K=3`。逐图拟合与共用中心两种设置并行比较；共用中心每图均匀抽 12,000 像素拟合，图像权重相同。
- 组序：按各组像素的归一化 `ExG=(2G-R-B)/(R+G+B)` 中位数，从低到高编号 A/B/C。该指标按当前 sRGB 像素计算，没有辐射或水质标定；各图独立拟合时的 A/B/C 含义随本图颜色分布变化。
- 水面对照：保持相同 8 张源图，人工圈定矩形水面 ROI 后重复上述方法。矩形框用于排除大部分岸线和植被，不提供轻重标签；保留水面设施、波纹和反光。

| 序号 | 随机样本 | 可见现象与本轮观察 |
| --- | --- | --- |
| 1 | DJI_20250905110151_0012_V.jpeg | 大片陆地、植被与右侧绿色水面，颜色相近导致植被与部分水面同组 |
| 2 | DJI_20250531110612.jpg | 较均匀黄绿色水面，逐图颜色组随波纹和颜色渐变变化；共用中心后主要属于中间组 |
| 3 | DJI_20250905110316_0033_V.jpeg | 设施旁绿色水面与强反光区域；能得到明显分区，同时反光影响颜色 |
| 4 | DJI_20250616111135.jpg | 水面反光突出；逐图拟合分出较大“相对更绿”组，共用中心后该组接近零 |
| 5 | DJI_20251016100847.jpg | 可见旋涡状绿色条纹，颜色组能跟随较明显的条纹与颜色过渡 |
| 6 | DJI_20250811110633_0064_V.jpeg | 左上绿色斑块能分出，中央反光与其余水面形成另外分区 |
| 7 | DJI_20250401092148.jpg | 较均匀灰褐水面；逐图拟合的 C 组占整图 85.8%，共用中心的 C 组仅占 0.1% |
| 8 | DJI_20251009100207.jpg | 泛绿水面、隔离设施与岸边植被；全图颜色聚类混入植被，水面框内主要为中间组 |

第 7 张水面 ROI 的逐图 C 组占 71.3%，共用中心后整个 ROI 落入 A 组。这反映分组规则的差异。第 5、6 张水面 ROI 在共用中心下仍保留明显绿色区域，第 6 张的强反光区域继续影响分组。

## 已核查的论文

1. **Barrientos-Espillco 等，Applied Soft Computing，2023。** *Semantic segmentation based on Deep learning for the detection of Cyanobacterial Harmful Algal Blooms (CyanoHABs) using synthetic images*。文中真实蓝藻斑块提取环节将 RGB 转 HSV，采用 K-Means++，示例设置 `K=4`，再处理目标簇以获取斑块。作者同时讨论同一藻区可能占多个颜色簇、不同图片所需簇数不同的问题，后续主体方法为合成数据加深度分割。可借鉴颜色辅助提取和预标注；轻重分级需另行定义。[原文](https://doi.org/10.1016/j.asoc.2023.110315)。此前已收录该文，其他结论见[论文库](/semantic/concepts/computer-vision/bloom-vision-literature.md#蓝藻直接证据真实斑块合成优先)。
2. **Silva 等，Integrated Environmental Assessment and Management，2025。** *RGB sensor integrated into unmanned aerial vehicle for monitoring cyanobacterial density in reservoirs*。使用无人机 RGB 图像建立蓝藻密度等量的预测模型，现场水样与影像同日、同地点采集，测量浮游植物密度、生物体积和叶绿素 a。它提供 RGB 外观与实测量建立联系的先例；部署到本项目的浓度或生物量解释仍需相应标定。[摘要与题录](https://pubmed.ncbi.nlm.nih.gov/39879207/)。
3. **Cao 等，Remote Sensing，2023，15(1):215。** *Innovative Remote Sensing Identification of Cyanobacterial Blooms Inspired from Pseudo Water Color*。以伪水色的色相、饱和度、亮度构建 P-FUI 和决策树识别蓝藻，可借鉴颜色空间和阈值规则的组织方式。采用多光谱卫星及伪彩色波段组合，含近红外、短波红外等信息，阈值不可直接搬到无人机 RGB。[原文](https://www.mdpi.com/2072-4292/15/1/215)。

## 交付文件

桌面会话产物根为 `/home/Shaokun.Tang/.codex/visualizations/2026/10/30/01a18c4f-1585-7352-8095-a8773528e36c/`，图像和 JSON 不进入 Git。

- `color_probe.py`：服务器 CPU 计算脚本，新增 `--water-rois` 可重复水面矩形框对照。
- `render_probe.py`：本机 Pillow 对照图生成脚本；传入水面结果目录可渲染对应结果。
- `manifest.json` 与 `water-roi/manifest.json`：抽样规则、文件名、颜色中心、各组比例及 ROI 坐标。
- `color-cases.png`：第 5、6、7 张的三列对照；列依次为原图、逐图拟合、共用颜色中心。
- `samples-01-04.png`、`samples-05-08.png`：完整 8 张结果，`water-roi/` 下保存同名水面区域对照。
- 每张的缩小原图、类别编号 PNG 和独立对照图均保留在该根及水面对照子目录，可按编号查看。
