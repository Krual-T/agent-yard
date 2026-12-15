---
type: Project Profile
title: 蓝藻水华视觉识别项目总览
description: 蓝藻资料总入口；按数据版本、分类、分割、实验及交付查找当前结论与原始证据
tags: [project, research, computer-vision, cyanobacteria, mae]
aliases: [蓝藻项目, 蓝藻水华项目, 蓝藻水华图像自适应智能识别模型库及水华面积算法研发]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:58:30+08:00"
sources:
  - resource: /semantic/entities/projects/cyanobacteria/classification/overview.md
    title: 五级分类的当前状态与实验入口
  - resource: /semantic/entities/projects/cyanobacteria/segmentation.md
    title: 二值与五级分割的当前状态
  - resource: /semantic/entities/projects/cyanobacteria/data/labels-and-versions.md
    title: 标签含义、冻结版本及划分
  - resource: /semantic/entities/projects/hhu-masters-research-planning.md
    title: 论文范围与最新开题稿
  - resource: /semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md
    title: 原项目职责、交付范围和阶段记录
---

# 蓝藻水华视觉识别项目总览

本页是蓝藻项目的资料入口。合作项目涵盖分类、分割、专家模型库、动态模型选择和面积测算；毕业论文的研究范围与写作安排见[学业与开题规划](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)。职责、合作交付与早期决定见[项目背景](/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md)。

## 从这里查

| 想查什么 | 入口 |
| --- | --- |
| MAE样本怎样构造，课程、监督与路由如何训练 | [MAE方法说明](/semantic/entities/projects/cyanobacteria/mae-method.md) |
| 标签是什么意思，当前有哪些数据版本 | [数据与标签版本](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md) |
| 哪些实验可以比较，结论是什么 | [实验总表](/semantic/entities/projects/cyanobacteria/experiments/catalog.md) |
| 五级分类、NIMA专家和路由的当前结果 | [分类研究](/semantic/entities/projects/cyanobacteria/classification/overview.md) |
| 二值分割与五级分割的当前结果 | [分割研究](/semantic/entities/projects/cyanobacteria/segmentation.md) |
| 图片、标签快照、权重、预测和报告在哪里 | [数据与实验产物位置](/semantic/entities/projects/cyanobacteria/data/artifacts.md) |
| 怎样使用标注工作台与分割编辑器 | [工作台](/semantic/entities/projects/cyanobacteria/annotation/workspace.md)、[分割操作](/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md)、[判级参照](/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md) |
| 相关论文、方法和原因分析 | [蓝藻研究资料](/semantic/entities/projects/cyanobacteria/index.md)、[领域论文脉络](/semantic/concepts/computer-vision/bloom-vision-literature.md) |
| 开题、专利及合作项目汇报 | [学业与开题规划](/semantic/entities/projects/hhu-masters-research-planning.md)、[专利资料](/semantic/entities/projects/cyanobacteria/patent/index.md)、[交付与汇报](/semantic/entities/projects/cyanobacteria/delivery-and-report.md) |
| 师兄面积算法、旧交付资料与新业务流程 | [蓝藻业务平台](/semantic/entities/projects/cyanobacteria/platform.md) |

## 当前研究状态

以下按已核对的记录说明，分割状态更新至11月24日，各项成绩的评价对象随结果保留。

**五级分类。** v1.1.2 NIMA原图训练已经完成；验证Macro-F1最佳为88.6787%，评价对象是710张原图。v1.1.3用于后续人工复核与诊断，已有旧预测按该标签重评分的分析；重评分与按该版重新训练分别记录。详见[分类研究](/semantic/entities/projects/cyanobacteria/classification/overview.md)。

**分类专家路由。** 最新单次日期折外实验中，同一组正式专家在6,390张开发变体上，场景直连F1为79.49%，允许改选为79.50%／79.49%（教师取末轮／折内最佳）。两套均未达到五折启动条件。后续讨论按本人已确定的场景直连与允许改选两种办法组织，详见[正式实验](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)。

**分割。** 旧二值V1已有专家及路由实验；MBAUNet RGB迁移对照也已完成。11月24日，五级分割训练仅用孔星宇与qirz的156张人标、batch32训练DeepLab基线40轮，并覆盖正式v1.3；继承156份可信人标，导入其余1,044张预测。杜星宇的人标按本人要求排除；本轮没有留出集成绩。详见[分割研究](/semantic/entities/projects/cyanobacteria/segmentation.md)。

**标注。** 当时分类已迭代至v1.1.3复核版；分割v1.2.1保留，v1.3已覆盖为本轮DeepLab辅助标注，原GPT五图试点作为历史记录保留。不同任务的版本号独立解释，人工保存与自动预标分别计数。标签、来源与冻结边界统一见[数据页](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md)。

## 研究中仍需回答的问题

- 固定专家后，路由怎样在新日期上取得稳定收益；最新小试的具体结论与继续条件见[日期折外对照](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)。
- 重度样本的独立原图与日期较少，标签修订会改变指标；现有证据见[重度标签复核](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md)。
- 混合轻重区域如何形成整图等级，局部等级与整图覆盖怎样对应；本人已确认的判据和待确认项见[标签字典](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md)。
- 合成场景上的专家互补能在多大程度上迁移到真实天气与采集变化；历史分割与当前分类分别回查[实验总表](/semantic/entities/projects/cyanobacteria/experiments/catalog.md)。

## 资料维护

当前摘要放在本页、分类页和分割页；每项独立实验由详细实验页维护配方、结果、选模与限制，汇总表注明评价条件并链接原文。方法调研和原因分析放在研究目录；按日期保留的旧方案、上线记录和试验过程从[历史记录](/semantic/entities/projects/cyanobacteria/history/index.md)及[标注历史](/semantic/entities/projects/cyanobacteria/annotation/history/index.md)回查。

新增实验沿用已有运行目录名称，关联训练标签、评分标签、来源划分、选模规则、种子、代码版本和产物位置。标签或评分口径变化时另列比较。源图及同源变体的数量同时保留；测试集的使用范围按每项实验记录。
