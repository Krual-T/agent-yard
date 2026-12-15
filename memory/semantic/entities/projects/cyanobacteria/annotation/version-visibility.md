---
type: Note
title: 蓝藻标注版本的弃用标识与来源说明
description: 少坤选择保留蓝藻历史标注入口，用“弃用”和悬停说明区分各版用途。分类v1.1.4接续在线人工修订，分割v1.5汇集260张人标，历史版本仍保留各自数据和权限。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md
  title: 蓝藻标注版本的弃用标识与来源说明（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "conversation://codex/01a21289-4ff9-7313-b3e8-b152fa475119"
  title: "本人确认最新分类人标命名1.1.4，旧版保留并标弃用、悬停说明，随后确认v1.2.1弃用"
---

# 蓝藻标注版本的弃用标识与来源说明

## 选版本时先看用途

分类、分割和团队分工菜单共用各版SQLite的`metadata.deprecated`和`description`。少坤希望旧版仍可打开，菜单在名称后显示“· 弃用”，悬停可读来源。分类自动入口和成员自动待办优先使用未弃用版本，手动打开旧版仍受原权限约束。分割会沿用URL或浏览器记住的版本，进入新发布版需要检查菜单。

分类v1.1.4发布时成为默认入口，完整接续在线v1.1.3的4,161张图片、预测与复核历史，其中383张有本轮保存，未重训或重新推理。弃用的v1.0保留早期标签，v1.1保留全量重标及SigLIP2 E0复核，v1.1.2和v1.1.3分别参考NIMA第13轮和第19轮EMA复核。v1.1.1是独立训练快照，工作台没有同名入口。

分割弃用版包括原始二值v1.0、旧三类v1.1和采用88张人标训练DeepLab的v1.2.1。v1.2用于汇总五级人工标注，v1.3接续156张可信人标及对应DeepLab初稿。v1.4合并202张v1.3人标和14张v1.2独有人标。v1.5再接续257张，并按实际保存者补回3张，发布时共260张已标、940张初稿。新增版本沿用了旧版原有的弃用状态。

## 为什么要区分保存和改级

我逐像素核对过v1.2.1独有的#1，原图为`DJI_20250408140617_0055_V.jpeg`，4032×3024。qirz保存时状态为`complete`，掩膜与DeepLabV3+ MiT-B3、CE＋Dice第40轮`ordinal_median`初稿逐字节相同，改级像素为0。唯一结构差异是0级A区新增`edit_locked:false`。记录里没有保存意图。后来任务转给少坤，历史保存者仍是qirz。那次核对保留了这条记录，未把它合入其他版本。

[对话《少坤确认最新分类人标命名1.1.4，旧版保留并标弃用、悬停说明，随后确认v1.2.1弃用》](conversation://codex/01a21289-4ff9-7313-b3e8-b152fa475119)

延伸阅读　[五级分割v1.4的216张可信人标合并与发布](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md) · [五级分割v1.5的260张人标与跨账号任务核查](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md) · [忽略五张图后的NIMA分类与场景探针路由重评分](/episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md) · [蓝藻标注工作台：多人协作](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md)

[《蓝藻标注版本的弃用标识与来源说明》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md)
