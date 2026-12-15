---
type: Technical Design
title: 蓝藻分割操作与判级参照设计
description: 蓝藻分割工作台用原图中的典型和临界区域帮助标注者统一判级尺度。五个分割版本均已接入，参照可以直接取自当前选区，独立于训练标签保存。
tags:
- cyanobacteria
- segmentation
- annotation
- reference-examples
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md
  title: 蓝藻分割操作与判级参照设计（重写前全文）
---

# 蓝藻分割操作与判级参照设计

## 典型和临界样例怎样选

少坤希望标注时能同时看到各级最有代表性的区域，以及接近相邻等级、仍应判在本级的区域。典型程度说的是像不像这一类，0级清水也有典型样例。临界样例最好附一句判断理由，说明接近哪一级，以及光照、形态或聚集程度怎样影响判断。

我建议起步时由人工为0—4级各选一条典型和一条临界，共10条，再补充不同光照和形态。模型置信度不参与指定。这个设计借鉴了ARIC用标准照片比照程度、QuPath保留局部样例原图位置的做法，实际能否提高蓝藻判级一致性还需观察。

## 收藏与对照

选中已有分区或画好圈选后，点“当前选区设为参照”。已有手绘范围优先，否则取全部已选分区，沿原图像素边缘保留孔洞和分离部分。锁定、显隐和修改范围不裁切收藏区域。分区等级一致时自动预填，混选时需确认。表单打开后固定原图、尺寸、选区和UUID，重试沿用同一份内容。

参照区放在原标注区下方，保留画布和工具布局。五级全部纵向展开，背景5有收藏时单列。每级两组样例在桌面并排、手机上下排列，各自翻页和放大。原图#35的一条参照有6,668个闭合环，粗描边缩到卡片后会遮住纹理。最终上线的`43eccb6`让卡片、表单和大图共用`referencePicture`，沿用分割配色和主画布透明度，默认32%，同色细边固定为1屏幕像素。点击可看完整原图或放大区域，也能隐藏选区检查纹理。

## 保存与共享

v1.2、v1.2.1、v1.3共用`annotations/v1.2.1/region-stars.json`，旧二类v1.0和三类v1.1各自保存。参照按原图坐标定位，替换模型初稿后仍能找到原处。创建沿用图片权限，v1.0允许收藏可浏览图片，标签仍只读。创建人或管理员可移出，修改内容需移出后重加。

共享文件用同一把锁、修订号和原子替换防止并发覆盖。验收覆盖五版、手机、重试和任务转交，逐像素检查了孔洞及独立小区域。收藏与移出均保持标签和完成状态，训练数据也不会自动增加。

[仓库记录《参照选区复用分割配色和透明度，卡片、表单及大图共用绘制组件，孔洞逐像素核对；17:38正式上线》](git://cyanobacteria_mae/43eccb68d699c778d8e02afbe966fc80168f65c5/tools/annotation_workspace/) · [QuPath使用小而多样、可追溯原图位置的局部样例](https://qupath.readthedocs.io/en/stable/docs/tutorials/pixel_classification.html)

延伸阅读　[蓝藻五级分割区域编辑器](/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md)

[《蓝藻分割操作与判级参照设计》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md)
