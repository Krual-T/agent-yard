---
type: Project
title: 蓝藻分类研究
description: 五级分类当前结论；连接标签版本、原图损失对照、NIMA专家与路由，旧形态分类独立回查
tags: [cyanobacteria, classification, severity, nima, routing]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:44:42+08:00"
sources:
  - resource: /semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md
  - resource: /episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/version-visibility.md
---

# 蓝藻分类研究

当前分类目标为整图0—4级可见水华严重程度，标签字典和各轮冻结关系见[数据页](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md)。旧形态五分类的协议与结果放在本页末尾的历史入口。

11月25日，最新在线人工修订已接续登记为 **v1.1.4**，默认入口同步更新；预测仍沿用v1.1.2训练的NIMA第19轮EMA。旧分类版标为弃用并保留入口、历史快照和实验名称，详情见[标注版本状态](/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md)。

## MAE怎样训练

正式NIMA路由用三位冻结专家的逐图EMD构造三项效用，先训练路由头，再微调编码器末端。课程筛选、图像输入和专家生成监督的范围随实验演变；最近的日期折外小试使用固定特征小头，并比较自然采样与高分差抽样。样本构造、公式及各轮具体差异统一见[MAE方法说明](/semantic/entities/projects/cyanobacteria/mae-method.md)，正式运行配方见[专家与路由实验](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md)。

## 原图分类

| 训练与评分版本 | 评价对象与选模 | 结果 | 详细记录 |
| --- | --- | --- | --- |
| v1.1.1 E0 | 710张原图验证，分别按Macro-MAE／Macro-F1选模 | 最低Macro-MAE 0.175158（16轮）；最高Macro-F1 80.6302%（17轮） | [E0重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-e0.md) |
| v1.1.1 八项损失 | 相同710张原图验证，seed42，双best分别报告 | NIMA最佳F1 82.6054%；CORN最低Macro-MAE 0.157393；八项最终报告均已存在 | [损失对照](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md) |
| v1.1.2 NIMA | 710张原图验证，双best分别报告 | 最高F1 88.6787%（19轮）；最低Macro-MAE 0.102491（13轮） | [NIMA重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md) |

同一行中两项最优值可以来自不同权重。两版验证所用的原图来源相同，其中67张图的标签有修订；按各自标签计分的同期曲线与固定旧权重按新标签重评分，均在[v1.1.2实验](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md)中单列。

v1.1.3复核版已冻结用于专家诊断。[正式路由审计](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md)另列既有NIMA预测按v1.1.3重评分；本页的原图训练结果仍对应上表所列版本。

11月25日按本人指定的五张图完成固定权重排除重评分，并回查场景探针直连及G3。全库复核统计、五张图的训练／划分排除归属、当前v1.1.3下的原图与场景验证结果，以及完整复算入口见[本次重评分](/episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md)。

## NIMA专家与路由

正式专家由v1.1.1原图NIMA第13轮EMA初始化，再分别训练暗光、低对比和反光浪纹专家；pooled是独立全场景单模型对照。训练配方、完整轮数和历史进度见[专家实验](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md)，最终逐图评分见[导出审计](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md)。

最新日期折外对照固定同一组正式专家，在25个开发日期、710张原图的6,390个场景变体上比较：

| 选法 | 教师取末轮F1 | 教师取折内最佳F1 | 重度召回 |
| --- | ---: | ---: | ---: |
| 场景直连 | 79.49% | 79.49% | 93.83%（152/162） |
| 允许改选G3 | 79.50% | 79.49% | 93.83%（152/162） |

两套均未达到预设的五折启动条件。本人的后续讨论范围为场景直连与允许改选，每次固定同一组三位专家。实验协议、三种子和条件边界见[正式实验](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)，同组专家内的对照解释见[公平性审计](/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md)。

## 诊断与研究依据

[专家泛化与过拟合](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/expert-generalization-20261122.md)、[少数类与重度标签](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md)、[路由版本与收益](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md)分别解释专家能力、标注影响和选人误差。损失的文献依据见[方法适配](/semantic/concepts/computer-vision/bloom-classification-methods.md)与[RGB无人机有序损失](/semantic/concepts/computer-vision/ordinal-rgb-uav-losses.md)。

## 按版本回查

[实验总表](/semantic/entities/projects/cyanobacteria/experiments/catalog.md)覆盖v1.1的原图与场景测试、v1.1.1筛选和专家、v1.1.2重训及后续路由。旧形态任务另见[源码恢复与数据盘点](/semantic/entities/projects/cyanobacteria/history/classification-recovery.md)、[MAE首轮](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md)、[MAE v2协议与结果](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md)，不与本页五级严重程度成绩混排。
