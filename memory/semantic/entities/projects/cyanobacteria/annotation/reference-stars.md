---
type: Technical Design
title: 蓝藻分割操作与判级参照设计
description: 蓝藻分割工作台用原图中的典型和临界区域帮助标注者统一判级尺度。五个分割版本均已接入，参照可以直接取自当前选区，独立于训练标签保存。
tags:
- cyanobacteria
- segmentation
- annotation
- reference-examples
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md
  title: 蓝藻分割操作与判级参照设计（重写前全文）
- resource: "git://cyanobacteria_mae/43eccb68d699c778d8e02afbe966fc80168f65c5/tools/annotation_workspace/"
  title: "参照选区复用分割配色和透明度，卡片、表单及大图共用绘制组件，孔洞逐像素核对；17:38正式上线"
- resource: "git://cyanobacteria_mae/dcc359ae98da41a6b70d10e0b0d7398e806ea7f9/tools/annotation_workspace/"
  title: "全部判级类别纵向展示，典型与临界独立翻页放大；五版、添加移出及手机布局通过，17:27静态资源上线"
- resource: "git://cyanobacteria_mae/5d937bad45507e85535c4798edc35fceb9d43eb8/tools/annotation_workspace/"
  title: "悬停放大镜、点击大图及单条1像素参照边界；五版本、键盘、嵌套表单与触屏通过，17:05静态资源上线"
- resource: "git://cyanobacteria_mae/438f6cc586fb757c7ab761d8fc4a79a395ca5f8e/tools/annotation_workspace/"
  title: "参照边界收细并支持隐藏；真实密集轮廓、小区域、五版本及窄屏通过，正式静态资源已核对"
- resource: "conversation://codex/01a20221-b5a4-70b3-a031-767fe52c46c0"
  title: "本人要求1像素边界、放大镜、五类向下排列，去掉完整原图角标；随后要求选区半透明覆盖并复用分割的颜色与组件"
- resource: "git://cyanobacteria_mae/69331fb76bdccf859474870286cd406f685b010b/tools/annotation_workspace/"
  title: "当前选区直接作为判级参照；已有分区沿用原生像素边界，孔洞与不相连部分保留，正式五版及手机验收通过"
- resource: "git://cyanobacteria_mae/aaa1e9529a46ed83934adc174b75a84e5adeffcc/tools/annotation_workspace/"
  title: "判级参照应用到全部分割版本；同五级版本共享，旧两类和三类各自保存，正式逐版验收通过"
- resource: "conversation://codex/01a1f82f-fd22-7842-93ae-cb3cb09ac251"
  title: "本人要求在分割界面明显对照典型与临界区域，连同原图展示，边界圈出且内部保留纹理；名称应表达用途"
- resource: "git://cyanobacteria_mae/a216b2c1fd341ddd40e88a9ee817304c6e670587/tools/annotation_workspace/"
  title: "R740本地main的区域选择、坐标、保存、账号权限和原子文件写入实现"
- resource: "https://qupath.readthedocs.io/en/stable/docs/tutorials/pixel_classification.html"
  title: "QuPath使用小而多样、可追溯原图位置的局部样例"
- resource: "https://www.ncbi.nlm.nih.gov/projects/gap/cgi-bin/document.cgi?phd=4533&study_id=phs000280.v5.p1"
  title: "ARIC原始视网膜分级协议使用标准照片比照程度"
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

[《蓝藻分割操作与判级参照设计》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md)
