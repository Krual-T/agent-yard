---
type: Research Report
title: 无人机 RGB 水体分割：近期领先方法与十张随机试跑
description: 2026-11-18核对无人机水体领先方法；同10张完成512至2048分块、重叠及融合对照，当前优先使用SegEarth-OV3整图
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:15+08:00"
sources:
  - id: request
    resource: conversation://codex/01a1edf5-796c-7900-86c8-e4e4c9e4d02b
    author: human:tang-shaokun
  - id: rlgd
    resource: https://www.mdpi.com/2072-4292/18/21/3656
    title: RLGD — A High-Resolution UAV Dataset and Benchmark for Semantic Segmentation and Revetment Extraction in Waterway Scenes
  - id: rlgd-repo
    resource: https://github.com/yang199809/RLGD
  - id: antarctica
    resource: https://research.itu.edu.tr/en/publications/deep-learningbased-water-body-extraction-using-high-resolution-rg/
  - id: narrow-rivers
    resource: https://doi.org/10.1016/j.rsase.2026.101970
  - id: segearth
    resource: https://github.com/earth-insights/SegEarth-OV-3
  - id: sam3
    resource: https://github.com/facebookresearch/sam3
  - id: pilot
    resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/water-segmentation-pilot-20261118/
  - id: sliding-window-reference
    resource: https://github.com/Project-MONAI/MONAI/blob/dev/monai/inferers/utils.py
---

# 无人机 RGB 水体分割与随机试跑

截至2026年11月18日，本轮找到的、最贴近本项目内陆无人机水域场景的近期领先结果是 **GHJNet 在 RLGD 上的水体 IoU 98.19% ± 0.14%**。该结果对应长江航道同域测试；公开 GitHub 仓库当前只有数据说明和许可证，本轮未获得作者模型权重。已完成 SAM3 和 SegEarth-OV3 的同样本对照，并补做大窗、重叠、高斯及全局融合试验；**当前优先使用 SegEarth-OV3 整图作为这批图的水域候选**。

本人本轮要求找水体分割 SOTA、抽样10张自己的分割图像看效果，随后明确为无人机，并允许试验其他方法。本轮围绕普通 RGB、可见水域开展检索和推理，水域范围暂按包含水华覆盖的水面、排除陆地、岸边植被、桥梁和船体处理。该范围是本次试跑假设，尚未作为正式标注规范确认。

## 公开研究中的近期领先结果

按各论文的测试集、水体类别 IoU 分别读取成绩；跨数据集的数字保留原适用范围。

| 方法 | 场景与时间 | 水体 IoU | 对本项目的意义 |
| --- | --- | --- | --- |
| GHJNet | RLGD，长江 RGB 无人机航道，2026-10 | **98.19% ± 0.14%** | 该论文七模型同域测试的领先方法，场景最接近 |
| SegFormer-B0 | 同一 RLGD 测试 | 97.90% ± 0.29% | 同集结果接近，值得作为有监督训练基线 |
| MA-Net | Horseshoe Island，南极 RGB 无人机水域，2026-07 | **95.13%** | 六模型比较中领先；冰岸与本项目绿水环境差异较大 |
| SegFormer | 大河与狭窄河流航空 RGB，2026-04 | **75.42%** | 狭窄水道任务的参考，需结合其采集与测试条件使用 |

RLGD 共100张原始图，按70/20/10分为训练、验证、测试，表8汇报五次训练的均值与标准差；GHJNet 的八类 mIoU 为77.02% ± 0.41%。这些成绩对应原论文训练及测试设置。[RLGD论文表4、表8](https://www.mdpi.com/2072-4292/18/21/3656)、[作者仓库](https://github.com/yang199809/RLGD)

南极研究使用287张 RGB 无人机图像，比较 U-Net++、DeepLabv3+、MA-Net、SegFormer、ConvNeXt 和 DINOv3。作者大学页面给出 MA-Net 的 IoU 0.9513、整体准确率0.9814。[作者研究页面](https://research.itu.edu.tr/en/publications/deep-learningbased-water-body-extraction-using-high-resolution-rg/)、[论文 DOI](https://doi.org/10.1007/s10661-026-15519-3)

狭窄河流论文同时测试卷积网络、SegFormer和原版SAM；SegFormer 的 IoU 为75.42%、F1为85.99%。不同河道尺度下的结果为后续选择验证样本提供参考。[论文](https://doi.org/10.1016/j.rsase.2026.101970)

**本轮可运行候选：SegEarth-OV3。** 作者实现使用 SAM3 的语义、实例分支融合及存在性过滤，提供航空/遥感零样本分割配置，适合在现有 RGB 图像上免训练试跑。其仓库包含 UAVid、UDD5、VDD 等无人机场景配置；本轮采用的 WBS-SI 水体配置原本面向卫星数据，迁移到我们的无人机图像后单独观察效果。[论文](https://arxiv.org/abs/2512.08730)、[作者代码](https://github.com/earth-insights/SegEarth-OV-3)

补充查到船载视角的 WaterFormer（LaRS语义榜Q=84.0）和 PanSR Swin-L（LaRS全景榜PQ=57.3）。两榜的指标、任务和视角分别保留为补充线索，本轮实际推理方法见下表。[LaRS语义榜](https://macvi.org/embed/lars/semantic-segmentation)、[全景榜](https://macvi.org/embed/lars/panoptic-segmentation)、[PanSR代码及权重入口](https://github.com/lojzezust/PanSR)

## 固定10张的实际推理

数据源为 R740 上的 `cyanobacteria-segmentation-1200` 原始图像清单，路径 `/data1/tsk/cyanobacteria_mae/datasets/segmentation/raw/catalog.jsonl`。从1200条按清单顺序用 `random.Random(42).sample(rows, 10)` 抽取，再按 `image_id` 排序展示。固定编号为 **52、179、210、229、286、458、502、564、865、1117**，跨2025年4—9月采集。保留原图全幅，原尺寸为4032×3024或4000×3000。

| 已执行配置 | 推理方式 | 本次单图耗时中位数 |
| --- | --- | --- |
| SAM3 `water` | 原图整幅；概念置信度0.5，mask阈值0.5，实例并集 | 0.42秒 |
| SegEarth-OV3 整图 | `background`/`water`；概念阈值0.3，最终阈值0.3 | 0.44秒 |
| SegEarth-OV3 分块512 | 同配置，原生分辨率crop/stride均512，按作者实现拼接边缘块 | 14.04秒 |

均在物理GPU1（RTX 3090）运行，batch=1、BF16，未训练、未加手工点框、未做人为修补或形态学处理。整图输入由各自SAM3处理器缩放到1008×1008，输出再恢复原尺寸；分块版先在原生图上按512的尺寸分块，再分别送入处理器。SAM3另保留概念阈值0.2的敏感性结果。耗时是本次脚本记录的单图推理阶段时间，包含首图预热影响；模型加载、磁盘保存及网页展示另计。SAM3和SegEarth-OV3使用同一份SAM3权重，属于两种推理方法、三种主展示配置。

**这10张目前没有独立水体ROI真值，本轮按图观察效果。** 已有蓝藻分割标签描述另一种目标；后续计算水体IoU需先补相应真值。清单中的 `water_fraction` 是预测水域占全图面积的比例。

人工查看全部10张对照后的观察：

- 两种整图方法都能较清楚地排除岸边树丛、道路、大桥和船体，保留多数反光水面。#229、#502可查看桥梁和岸线，#179可查看反光。
- SegEarth-OV3整图在#210、#458等图补进SAM3部分未覆盖区域，同时在桥面附近有零星误选；具体取舍需逐像素真值评价。
- #52、#286可重点查看浓绿色水华边缘，存在局部漏分。它们适合作为后续水域ROI人工验收的难例。
- 512分块在多张图中出现矩形漏检。例如#564的预测水域占比为13.28%，整图为91.68%，对照图中可见大片水面未被选中。当前不建议采用这组分块参数。

下一步建议先给这10张补水体真值，重点核对浓藻、桥边、植被边缘和反光区域，再比较 Water IoU、Precision/Recall 与边界误差。若需要训练专用模型，可将 SegFormer-B0 作为基线，并追踪 GHJNet 作者权重的发布。

## 更大分块与重叠对照（2026-11-18）

本人继续询问512以外的分块方案，随后查看效果认为SegEarth-OV3整图较好，并询问整图和分块的区别。Jarvis结合本轮补充结果，维持整图优先的建议。

固定上述10张、权重、类别词和阈值，新增6种配置，并重新运行整图作为对照。10张整图重跑掩膜与上一轮逐像素一致。分块先从原生4K图裁窗，各窗再缩放至1008×1008送入模型；重叠区域先融合分数，再统一取类别及阈值。常规重叠、高斯加权属于现有滑窗推理做法，高斯模式降低窗口边缘的权重。[MONAI官方实现](https://github.com/Project-MONAI/MONAI/blob/dev/monai/inferers/utils.py)

| 配置 | crop / stride | 单图窗口数 | 单图推理耗时中位数 |
| --- | --- | --- | --- |
| 整图重跑 | 整幅 | 1 | **0.48秒** |
| 1024均匀融合 | 1024 / 1024 | 12 | 3.33秒 |
| 1024重叠25% | 1024 / 768 | 20 | 5.56秒 |
| 1536重叠约33% | 1536 / 1024 | 12 | 3.39秒 |
| 1536重叠＋高斯 | 1536 / 1024 | 12 | 3.39秒，共用上一行的窗口推理 |
| 1536高斯＋整图各50% | 1536 / 1024，再加入整图 | 13 | 3.87秒 |
| 2048重叠25% | 2048 / 1536 | 6 | 1.74秒 |

窗口数包含作者实现对四边的自动补齐，边缘实际重叠量可能大于配置比例。高斯 `sigma_scale=0.125`、权重下限0.001；全局融合为 `0.5*whole_scores + 0.5*gaussian_tile_scores`。这些参数对全部10张固定，未根据单图修改。

人工查看两张总览后，大窗口在多张图上恢复了512/1024分块漏掉的水域，但纯2048分块在#564、#1117仍有大面积漏检；对应预测水域占图53.71%、38.77%，整图分别为91.68%、75.62%。增加重叠和高斯加权也没有统一消除整块漏检。1536＋整图融合恢复了上述大面积水面，整体表现接近整图，耗时约为整图的8倍。本次定性检查未发现足以改变整图优先选择的收益。

当前目标是提取水域整体范围，整图能保留岸线、桥梁及周围地物的关系。分块适合进一步核查缩放后消失的细小目标或岸线细节；水面纹理均匀、裁块丢失周围参照，是当前分块漏检的一个合理解释。后续先采用整图候选，再依据实际错误决定是否局部细化。

补充脚本 `source/run_water_tiling.py`、`tiling/manifest.json`、`tiling/cases/<id>/*-native.png` 和 `tiling.log` 保存在同一R740运行根目录。全部70份原尺寸掩膜成功生成，形状、有限值与滑窗覆盖检查通过；试跑结束后GPU1恢复18MiB基础占用。本地另保存 `tiling-overview-{1,2}.jpg` 和 `water-tiling-results.zip`，后者包含原尺寸掩膜、manifest、复跑脚本和两张总览。

## 可复查入口

运行与全部原尺寸掩膜位于 R740：`/data1/tsk/cyanobacteria_mae/water-segmentation-pilot-20261118/`。

- `source/run_water_sample.py`、`sam3/manifest.json`、`sam3/cases/<id>/sam3-t050-native.png`。
- `source/run_segearth_water.py`、`segearth/manifest.json`、`segearth/cases/<id>/{whole,tile512}-native.png`。
- SAM3源码提交 `eef6839bcfc3458dd52ea80535dc6bd62aea86b1`；SegEarth-OV3源码提交 `87e5cc18c8bc9c0b4713b975587281ac1c97c79a`。
- SAM3既有权重：`/data1/tsk/cyanobacteria_mae/sam3-v1-pilot-20261114/weights/sam3.pt`；torch `2.7.1+cu126`，环境复用该独立试跑目录的 `.venv`。
- SegEarth-OV3入口从作者源码原样提取 `_inference_single_view` 和 `slide_inference` 方法，单独处理输入输出，跳过本轮用不到的mmseg评测依赖；此适配记录在manifest中。

本地展示副本位于 `/home/Shaokun.Tang/.codex/visualizations/2026/11/18/01a1edf5-796c-7900-86c8-e4e4c9e4d02b/`，含 `uav-water-comparison.html`、`water-comparison-1.jpg`、`water-comparison-2.jpg` 和两份manifest、掩膜。`water-masks-10.zip` 汇集原尺寸掩膜、manifest、复跑脚本及两张总览。浏览器验证通过30组样本/方法组合及320像素宽度检查，无页面脚本错误；两张静态总览已人工查看。GPU试跑进程已结束，GPU1回到18MiB基础占用。

原始影像和模型权重保留在项目外置数据目录，Wiki保存结论与路径。当前项目源码及标注服务均未由本次试跑修改。
