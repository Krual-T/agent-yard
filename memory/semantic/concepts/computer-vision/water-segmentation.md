---
type: Research Report
title: 无人机 RGB 水体分割：近期领先方法与十张随机试跑
description: 在固定十张无人机RGB原图的零样本试跑中，SegEarth-OV3整图推理最适合先生成水域候选。分块容易整片漏掉水面，加入整图融合后效果接近整图，耗时约增至八倍。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/water-segmentation.md
  title: 无人机 RGB 水体分割：近期领先方法与十张随机试跑（重写前全文）
- resource: "conversation://codex/01a1edf5-796c-7900-86c8-e4e4c9e4d02b"
  title: "无人机 RGB 水体分割：近期领先方法与十张随机试跑 · request"
- resource: "https://www.mdpi.com/2072-4292/18/21/3656"
  title: "无人机 RGB 水体分割：近期领先方法与十张随机试跑 · RLGD — A High-Resolution UAV Dataset and Benchmark for Semantic Segmentation and Revetment Extraction in Waterway Scenes"
- resource: "https://github.com/yang199809/RLGD"
  title: "无人机 RGB 水体分割：近期领先方法与十张随机试跑 · rlgd-repo"
- resource: "https://research.itu.edu.tr/en/publications/deep-learningbased-water-body-extraction-using-high-resolution-rg/"
  title: "无人机 RGB 水体分割：近期领先方法与十张随机试跑 · antarctica"
- resource: "https://doi.org/10.1016/j.rsase.2026.101970"
  title: "无人机 RGB 水体分割：近期领先方法与十张随机试跑 · narrow-rivers"
- resource: "https://github.com/earth-insights/SegEarth-OV-3"
  title: "无人机 RGB 水体分割：近期领先方法与十张随机试跑 · segearth"
- resource: "https://github.com/facebookresearch/sam3"
  title: "无人机 RGB 水体分割：近期领先方法与十张随机试跑 · sam3"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/water-segmentation-pilot-20261118/"
  title: "无人机 RGB 水体分割：近期领先方法与十张随机试跑 · pilot"
- resource: "https://github.com/Project-MONAI/MONAI/blob/dev/monai/inferers/utils.py"
  title: "无人机 RGB 水体分割：近期领先方法与十张随机试跑 · sliding-window-reference"
- resource: "https://doi.org/10.1007/s10661-026-15519-3"
  title: "论文 DOI"
- resource: "https://arxiv.org/abs/2512.08730"
  title: "论文"
- resource: "https://macvi.org/embed/lars/semantic-segmentation"
  title: "LaRS语义榜"
- resource: "https://macvi.org/embed/lars/panoptic-segmentation"
  title: "全景榜"
- resource: "https://github.com/lojzezust/PanSR"
  title: "PanSR代码及权重入口"
---

# 无人机 RGB 水体分割：近期领先方法与十张随机试跑

## 航道基准与本项目的距离

少坤想看近期水体分割方法在自己的无人机图上表现如何。最接近的公开基准是长江航道RLGD，100张RGB原图按70／20／10划分。五次训练中GHJNet水体IoU为98.19%±0.14%，八类mIoU为77.02%±0.41%，SegFormer-B0水体IoU也有97.90%±0.29%。当时作者仓库未提供GHJNet权重，若做有监督训练，SegFormer-B0可作基线。

## 十张原图上的实际差异

我从1,200张原图清单用 `random.Random(42).sample(rows, 10)` 抽出52、179、210、229、286、458、502、564、865、1117号。试跑暂把水华覆盖区算入水面，排除陆地、岸边植被、桥梁和船体。十张都缺独立水体真值，以下判断来自目视比较。

SAM3与SegEarth-OV3共用权重，在RTX 3090上用BF16、单图推理，无点框和后处理。整图缩至1008×1008再恢复原尺寸。SAM3用 `water`，概念与掩膜阈值均为0.5。SegEarth-OV3借用卫星水体配置，使用 `background` 和 `water`，两个阈值均为0.3。两者整图耗时中位数分别为0.42和0.44秒。后者补进了210、458号部分漏检水面，桥边有零星误选，52、286号浓绿水华边缘仍会漏分。

分块从约4K原图裁窗，每窗再缩至1008。564号图整图预测水域占91.68%，512分块仅13.28%，2048重叠分块仍只有53.71%。均匀水纹裁掉岸线等参照后可能更难辨认。重叠和高斯加权都未稳定消除整块漏检。1536窗、步长1024的高斯分数与整图各占一半，恢复了大片水面，耗时3.87秒，整图重跑仅0.48秒。

提取整体范围优先用整图。若要判断岸线精度是否值得局部细化，先补浓藻、桥边、植被和反光处的水体真值，再比较IoU、精确率、召回率和轮廓误差。

[《无人机 RGB 水体分割：近期领先方法与十张随机试跑》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/water-segmentation.md)
