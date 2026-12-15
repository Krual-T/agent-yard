---
type: Research Report
title: 蓝藻分割人工修订：跨领域交互实践与工作台建议
description: 蓝藻标注工作台 v1.2.1 已支持按等级归组、限制可修改的原等级、独立显隐、整级或局部锁定和像素画笔。智能涂鸦仍是候选功能，尚缺真实蓝藻图上的修订效率对照。
tags:
- cyanobacteria
- segmentation
- annotation
- interaction
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/interactive-segmentation.md
  title: 蓝藻分割人工修订：跨领域交互实践与工作台建议（重写前全文）
- resource: "conversation://codex/01a1f82f-fd22-7842-93ae-cb3cb09ac251"
  title: "本人询问怎样局部调整分割结果、能否按图层保护其他分区，并要求多参考其他领域"
- resource: "https://slicer.readthedocs.io/en/latest/user_guide/modules/segmenteditor.html"
  title: "3D Slicer Segment Editor：Editable area、覆盖规则、画笔及撤销"
- resource: "https://www.ilastik.org/documentation/pixelclassification/pixelclassification"
  title: "ilastik Pixel Classification：涂鸦、随机森林、实时预测及不确定性引导"
- resource: "https://qupath.readthedocs.io/en/stable/docs/tutorials/pixel_classification.html"
  title: "QuPath Pixel classification：小而多样的训练样例与预测覆盖层"
- resource: "https://docs.qgis.org/3.44/en/docs/user_manual/working_with_vector/editing_geometry_attributes.html"
  title: "QGIS 3.44：共享边界拓扑编辑、吸附和避免重叠"
- resource: "https://docs.gimp.org/3.0/en/gimp-dialogs-structure.html"
  title: "GIMP 3.0：可见性、像素锁及透明通道锁"
- resource: "https://docs.cvat.ai/docs/annotation/annotation-editor/objects-sidebar/"
  title: "CVAT：独立控制对象和类别的锁定与显隐"
- resource: "git://cyanobacteria_mae/2e65da7da011c6b22bdd9337f0637108fca15fbe/tools/annotation_workspace/"
  title: "02时22分调研时的v1.2.1源码及隔离浏览器验收，后续实施见区域编辑器记录"
- resource: "https://slicer.readthedocs.io/en/latest/user_guide/modules/segmenteditor.html#masking-options"
  title: "蓝藻分割人工修订：跨领域交互实践与工作台建议 · 3D Slicer"
- resource: "https://docs.qgis.org/3.44/en/docs/user_manual/working_with_vector/editing_geometry_attributes.html#topological-editing"
  title: "蓝藻分割人工修订：跨领域交互实践与工作台建议 · QGIS"
- resource: "https://qupath.readthedocs.io/en/stable/docs/tutorials/pixel_classification.html#annotating-effectively"
  title: "QuPath官方说明"
---

# 蓝藻分割人工修订：跨领域交互实践与工作台建议

少坤想在模型初稿上修一小块错分，同时保护旁边已经确认的区域。蓝藻标签图中，每个水面像素只属于 0–4 级中的一级，0 级表示无水华，背景另算。列表按背景和五个等级归组，同级区域即使互不相连也放在一起，局部修订保留在操作历史里。

例如左下角一片 2 级应改为 3 级，旁边的 4 级已经正确。选 2 级为允许修改的原等级，目标设为 3 级，再圈选或刷过错误位置。实际改动取笔触或圈选范围、允许的原等级、可编辑水面和未锁定区域的交集。改动的像素同时退出 2 级、进入 3 级。整组改级会影响全图多处，适合整级都需要调整时使用。

这套操作借鉴了 3D Slicer 的可编辑范围，以及 GIMP、CVAT 对显隐和锁定的独立控制。隐藏只改变画面显示，保护像素要用锁定。v1.2.1 已完成上述限制、整级与局部锁定、像素画笔和持续按等级归组的操作验收，支持撤销、重做和自动保存。

画笔直接写入最终标签。ilastik、QuPath 式涂鸦则用少量多样的类别样例预测相似区域，适合尝试扩展细碎纹理。若引入，应分开保存样例、候选和人工标签，先预览，再局部应用。验收先查圈外和保护区零改动、标签互斥、撤销及刷新一致，再比较单图耗时、误改次数和标签质量。智能涂鸦与效率对照尚未开展。

[QuPath Pixel classification：小而多样的训练样例与预测覆盖层](https://qupath.readthedocs.io/en/stable/docs/tutorials/pixel_classification.html) · [3D Slicer Segment Editor：Editable area、覆盖规则、画笔及撤销](https://slicer.readthedocs.io/en/latest/user_guide/modules/segmenteditor.html)

延伸阅读　[DeepLab水面五级有序分割与v1.2.1](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md) · [蓝藻五级分割编辑器开发与上线历史（11月14—21日）](/episodic/2026/11/14/cyanobacteria-segmentation-editor-20261114-21.md)

[《蓝藻分割人工修订：跨领域交互实践与工作台建议》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/interactive-segmentation.md)
