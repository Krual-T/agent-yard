---
type: Project Profile
title: 蓝藻水华视觉识别项目总览
description: 蓝藻水华合作项目涵盖五级分类、分割、专家模型选择与面积测算。分类原图验证、开发变体路由和分割辅助标注采用不同数据与评价口径，成绩需要分别解读。
aliases:
- 蓝藻项目
- 蓝藻水华项目
- 蓝藻水华图像自适应智能识别模型库及水华面积算法研发
tags:
- project
- research
- computer-vision
- cyanobacteria
- mae
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria-water-bloom-vision.md
  title: 蓝藻水华视觉识别项目总览（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/classification/overview.md"
  title: "蓝藻分类研究"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/semantic/entities/projects/cyanobacteria/mae-method.md"
  title: "蓝藻 MAE：样本构造、监督与课程演变"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/catalog.md"
  title: "蓝藻实验总表"
- resource: "/semantic/entities/projects/cyanobacteria/data/artifacts.md"
  title: "蓝藻数据与实验产物位置"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md"
  title: "蓝藻分割操作与判级参照设计"
- resource: "/semantic/concepts/computer-vision/bloom-vision-literature.md"
  title: "蓝藻视觉识别论文库与研究脉络"
- resource: "/semantic/entities/projects/cyanobacteria/delivery-and-report.md"
  title: "蓝藻项目交付与导师汇报"
- resource: "/semantic/entities/projects/cyanobacteria/platform.md"
  title: "蓝藻业务平台与师兄历史交付"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md"
  title: "NIMA专家的少数类数据与重度标签复核"
---

# 蓝藻水华视觉识别项目总览

## 分类与专家选择

v1.1.2 的 NIMA 原图训练已完成，在 710 张验证原图上的最佳 Macro-F1 为 88.6787%。v1.1.3 用于人工复核和诊断，已有旧预测按新标签重评分的结果。比较模型时要分别列出训练标签和评分标签，避免把标签修订带来的分数变化算成重新训练的收益。

少坤确定的两种专家选择办法是场景直连和允许改选。单次日期折外实验固定同一组正式专家，在 6,390 张开发变体上，直连 F1 为 79.49%。允许改选时，教师取末轮为 79.50%，取折内最佳为 79.49%，两套均未达到启动五折的条件。路由能否在新日期稳定获益，以及合成场景中的专家互补能否迁移到真实天气变化，仍待验证。

## 分割与标注

旧二值 V1 已做专家和路由实验，MBAUNet RGB 迁移对照也已完成。五级分割 v1.3 采用 DeepLab 辅助标注，训练只用孔星宇与 qirz 的 156 张人标，按少坤要求排除杜星宇的人标。batch 32 训练 40 轮后保留 156 份人标，另导入 1,044 张预测，没有留出集成绩。v1.2.1 仍保留。

分类和分割各自编号。比较实验还要区分独立原图、同源变体和采集日期，保留划分、选模规则及测试集用途。重度样本的独立原图和日期较少，混合轻重区域如何折算整图等级也仍有待确认之处。合作交付范围与毕业论文选题分别安排。

延伸阅读　[蓝藻单次日期折外路由对照：A100 与 batch 24](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md) · [原项目职责、交付范围和阶段记录](/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md) · [二值与五级分割的当前状态](/semantic/entities/projects/cyanobacteria/segmentation.md) · [蓝藻五级分割区域编辑器](/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md)

[《蓝藻水华视觉识别项目总览》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)
