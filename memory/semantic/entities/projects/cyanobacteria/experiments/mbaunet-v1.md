---
type: Experiment
title: MBAUNet 的 V1 RGB 迁移实验
description: MBAUNet 的 V1 RGB 迁移版测试前景 IoU 为72.69%，比 E0 低3.64个百分点，参数约为 E0 的十分之一，GPU 前向约快三倍。低分集中在稀薄藻、反光和浑浊绿水，少坤指出的 A01、B02 还暴露了薄藻标注取舍的疑问。
tags:
- cyanobacteria
- segmentation
- mbaunet
- v1
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md
  title: MBAUNet 的 V1 RGB 迁移实验（重写前全文）
- resource: "conversation://codex/01a1d551-18d5-71a2-acd9-46a99cf10720"
  title: "查找MBAUNet并在我们的v1数据集上运行查看效果"
- resource: "https://doi.org/10.1109/JSTARS.2025.3571766"
  title: "MBAUNet 的 V1 RGB 迁移实验 · A Deep Learning Approach for Extracting Cyanobacterial Blooms in Eutrophic Lakes From Satellite Imagery"
- resource: "https://www.researchgate.net/publication/391927322"
  title: "论文全文"
- resource: "https://www.cvat.ai/resources/blog/how-to-create-data-annotation-guidelines"
  title: "CVAT标注规范建议"
---

# MBAUNet 的 V1 RGB 迁移实验

Wang 等人在 IEEE JSTARS 发表的 MBAUNet 使用 Sentinel-2 的12个波段加 FAI，输入共13通道、256×256。少坤希望看它在蓝藻 V1 上的效果。当时未找到作者代码，我按论文正文实现了 RGB 迁移版，采用 ImageNet 初始化的 MobileNetV3-Large、U-Net 跳连、空间和通道注意力。编码器版本、解码宽度及注意力接法由本次补定。损失混合 CE 与有符号距离边界项，论文对 α 初值有两种写法，本轮按公式说明从0.01逐轮增加0.01，最高0.99。

### 轻量化换来了什么

原 V1 二值掩膜按日期隔离，训练／验证／测试821／186／193张，沿用 Gamma 增强和896中心区域评测。按验证前景 IoU 选中第17轮，第32轮早停。此后训练 IoU 已升到约81%，验证仍在60%—71%波动，模型结构、损失和优化各自的影响尚未拆开。

| 模型 | 验证前景 IoU | 测试前景 IoU | 测试 mIoU | 参数量 | 前向中位耗时 |
|---|---:|---:|---:|---:|---:|
| MBAUNet RGB | 71.49% | 72.69% | 77.14% | 469万 | 12.71 ms |
| E0 | 78.47% | 76.33% | 80.29% | 4,523万 | 38.02 ms |

测速用同一 RTX 3090、batch 1、FP16，只计 CUDA 前向。V1 测试集此前已有使用历史。

### 低分图要分开看

测试集中，蓝藻占比不超过5%的38张正样本有36张 IoU 低于50%，覆盖过半的73张中只有3张。6月19日浑浊绿水贡献全部误检像素的63.70%。9月27日 IoU 低至0.69%，因藻面积很小，只贡献0.72%的漏检像素。

少坤指出 A01 很淡的大片水域被圈入，B02 更绿的水面却只圈了岸边浓绿带。我将两图的 ISAT 多边形重新栅格化，与掩膜逐像素一致，原标注没有解释薄藻取舍。两图适合成对校准可辨藻体、均匀绿水和反光区的纳入规则。现有误检、漏检均相对原标注计算，两图尚无新的人工裁决。

[对话《查找MBAUNet并在我们的v1数据集上运行查看效果》](conversation://codex/01a1d551-18d5-71a2-acd9-46a99cf10720)

延伸阅读　[SAM 3 蓝藻重标注试验](/semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md)

[《MBAUNet 的 V1 RGB 迁移实验》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md)
