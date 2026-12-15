---
type: Note
title: 蓝藻三类标注：初始口径、SLIC准备与操作指令
description: 蓝藻早期三类预标把固定颜色组与 SLIC 空间分区相交，由 GPT-6 Luna 看原色图和高亮卡片给区域编号赋级。试标暴露出同一编号混合藻体、普通水色和反光的问题，三张裁图中只有第7张完成掩膜导出。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/luna-slic-preparation-20261102.md
  title: 蓝藻三类标注：初始口径、SLIC准备与操作指令（重写前全文）
- resource: "git://lifekernel/b0ee6b84/wiki/research/cyanobacteria-scene-augmentation/LUNA_ANNOTATION_PREPARATION_20261102.md"
  title: "整理前的完整记录与原始来源"
- resource: "https://developers.openai.com/api/docs/models/gpt-6-luna"
  title: "OpenAI Docs 的 Luna 模型页"
- resource: "https://developers.openai.com/api/docs/guides/images-vision"
  title: "图像使用文档"
- resource: "https://www.epfl.ch/labs/ivrl/research/slic-superpixels/"
  title: "SLIC 原作者页面"
- resource: "https://scikit-image.org/docs/stable/api/skimage.segmentation.html#skimage.segmentation.slic"
  title: "scikit-image 的 SLIC 接口"
---

# 蓝藻三类标注：初始口径、SLIC准备与操作指令

## 三类标签怎样判

早期任务依据 RGB 中可见的藻体外观划分像素。少坤认可用局部视觉浓重感区分轻重。水面仍占视觉主体、藻体淡薄的判1，局部明显浓实、厚重、凝聚或堆积的判2，即使面积很小也可判重度。普通水面、陆地、岸边植被和设施归0。反光遮得看不清藻体时也归0，另存 `glare-background.png`，统计面积时需交代这部分比例。反光处仍能辨认藻体就照常分级。后来固定旧藻区的两组流程改变了反光处理方式。

## 把像素定位交给程序

为减少 Luna 精确描边的困难，程序先用经复核的水域掩膜限定范围。旧蓝藻二值掩膜只圈出藻区，缺少其余水面。水域内沿用颜色小试冻结的三个 Lab `a*b*` 中心，与 SLIC 空间分区取交集。单图默认约12个空间分区，全量约24个，相交后编号数最多约增至三倍。

Luna 对照完整原图、编号总览和每页12区的原色高亮卡片，检查同一编号的所有碎片。每个编号只能归入背景、轻度、重度或 `review` 之一。混合等级、难辨水色和反光混杂都留待复核。程序检查编号覆盖、反光子集及图像对应关系，清空疑点后才按输入像素网格导出三类预标。

8张 V2 开发裁图中，GPT-6 Luna 试标了第5、6、7张。前两张分别有8和10个编号待复核，第7张11个编号全判背景并导出。编号大小各异，无法用数量比例估算面积。裁图长边约960像素，正式原图仍需按原分辨率重新准备并补齐框外水域。

延伸阅读　[蓝藻标注工作台](/semantic/entities/projects/cyanobacteria/annotation/workspace.md) · [蓝藻颜色分区：8 张随机原图小试](/episodic/2026/10/30/cyanobacteria-color-partition-20261030.md)

[《蓝藻三类标注：初始口径、SLIC准备与操作指令》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/luna-slic-preparation-20261102.md)
