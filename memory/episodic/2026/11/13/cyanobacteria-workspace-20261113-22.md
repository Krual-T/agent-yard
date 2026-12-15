---
type: Project
title: 蓝藻标注工作台上线与分类复核历史（11月13—22日）
description: 蓝藻标注工作台把分类与分割合并到同一入口，原图共享，各版人工标签独立保存。少坤通过逐轮对照人工标签与模型预测寻找容易误判的图片，分类迭代到 v1.1.3 时，4161 张中有 111 张相对上一版改级。
tags:
- cyanobacteria
- classification
- segmentation
- annotation
- gradio
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md
  title: 蓝藻标注工作台上线与分类复核历史（11月13—22日）（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/annotation/multiuser.md"
  title: "蓝藻标注工作台：多人协作"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md"
  title: "蓝藻自动五类分割试点"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md"
  title: "蓝藻五级分割区域编辑器"
- resource: "/episodic/2026/11/14/cyanobacteria-segmentation-editor-20261114-21.md"
  title: "蓝藻五级分割编辑器开发与上线历史（11月14—21日）"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-recovery.md"
  title: "蓝藻分类源码恢复与数据盘点"
- resource: "/semantic/entities/projects/cyanobacteria/patent/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "蓝藻多级标注转换专利扩检与智能体技术定位"
- resource: "conversation://codex/01a1fd48-a2eb-7f23-87bb-fc4a87828b6d"
  title: "本人要求逐轮对照上一版人工标签，完成v1.1.2后重训NIMA、移除分割SAM3，11月22日继续创建v1.1.3复核"
- resource: "conversation://codex/01a1dddd-79f1-7692-9bcb-855b8dcb3060"
  title: "本人确定分割版本与1200张重新待审核，授权数据隔离改造，并追加分类v1.0原始、v1.1重新标注"
- resource: "conversation://codex/01a1fecb-8f63-7501-9642-68e7b676ba91"
  title: "本人确认v1.1.3改标完成并授权分析，另给出四张中度偏重的看图判断"
- resource: "conversation://codex/01a1f863-b0f6-7e23-b4ee-fa77dd2e663a"
  title: "本人要求以v1.1人工标注和SigLIP预测组合筛选分歧、重置复核并优化UI；授权上线后继续复核，要求冻结v1.1.1并重训E0"
- resource: "conversation://codex/01a1f238-e38f-7bd0-8c93-e66ad816f188"
  title: "本人确认分类v1.1重标完成，要求沿用此前代码重训E0并继续有序分类研究"
- resource: "conversation://codex/01a1e85a-1346-7df1-b70c-b03fcf35cb0b"
  title: "本人描述严重程度邻近类别难分、单一标签未表达歧义，询问经典问题及分类工作是否需要重做"
- resource: "conversation://codex/01a1e447-a5b6-7243-855e-bbd00d4f3395"
  title: "本人反馈分类图片经常难以定级，提出两半轮流训练预测、复核疑似错标的迭代思路"
- resource: "https://www.sqlite.org/wal.html"
  title: "SQLite官方WAL-reset缺陷影响范围、修复版本与低概率触发条件"
- resource: "conversation://codex/01a1d764-a9dc-73f1-85a1-e06f015b41a5"
  title: "本人补充分级实践观察：无／轻度／重度易出现标注口径不一致，推荐五级划分"
- resource: "conversation://codex/01a1d08c-0a3c-7bc3-bcc0-05995f4aa942"
  title: "本人要求分类重标注工作台、统一侧栏和0—4严重程度新标签"
- resource: "conversation://codex/01a1d551-18d5-71a2-acd9-46a99cf10720"
  title: "基于现有标签重标，要求合并分区、框选生成待分级分区，并明确参考分类五级类别"
- resource: "http://127.0.0.1:7860"
  title: "工作台"
- resource: "http://127.0.0.1:7860/#classification"
  title: "分类标注"
- resource: "http://127.0.0.1:7860/#segmentation"
  title: "分割标注"
---

# 蓝藻标注工作台上线与分类复核历史（11月13—22日）

## 为什么要固定上一轮的人工判断

少坤在给水华定级时发现，相邻等级经常难分，单个标签也很难表达犹豫。他想逐张看清哪些图自己标错了，哪些图模型认错了。分类采用五级，0—4 依次为无水华、无明显水华、轻度、中度、重度水华。

每轮把上一版有效人工标签冻结为 `original_label`，固定模型预测，用两个类别下拉框取交集。例如选出人工轻度、模型中度的图片，按固定顺序连续翻看原图。新决定写入本版 `label`，留空时继承上一版。改级后图片仍留在原筛选组，便于回看和再次修改。训练另行冻结有效标签 `coalesce(label, original_label)`。

## 三轮复核看到了什么

4161 张图全量对照时，v1.1 与 SigLIP2 Base E0 第14轮 EMA 有875张分歧。冻结 v1.1.1 后，用 NIMA 式 EMD 第13轮 EMA 对照，754张有分歧，进入 v1.1.2 复核。该模型在710张验证图上判对577张，准确率81.2676%，Macro-F1 为82.6054%。人工重度18张全部判对，中度130张判对116张，其中10张错分为轻度。

用 v1.1.2 重训的 NIMA 第19轮 EMA 与人工有422张分歧，最多的是轻度判成中度100张。各轮全量预测均包含训练来源，分歧数用于挑图。少坤完成 v1.1.3 改标后，382张有保存记录，111张改级，五级分布为 `[710,707,1968,666,110]`。另有3张口头判为中度偏重，冻结标签仍为4，主评分沿用冻结值，口头判断另算。

## 工作台如何保留各版成果

R740 上的分类与分割合并到7860，切换时保留未保存编辑。两套数据分别在 `datasets/` 下共享各自的 `raw`，标注版本平级存入 `annotations/`。分割1200张保留 v1.0 二值原标、v1.1 三类和 v1.2 五级，三类全部重新待审，五级延续已有进度。

旧分区图曾随外部文件变化，影响复核基线。隔离改造把基线和参考图一并冻结，浏览器草稿写入 IndexedDB，后台任务落库。重启后排队任务继续，运行中断的任务可重试。回退旧布局前须备份新旧库并回迁新增审核，避免丢失后续人工决定。

[对话《少坤要求逐轮对照上一版人工标签，完成v1.1.2后重训NIMA、移除分割SAM3，11月22日继续创建v1.1.3复核》](conversation://codex/01a1fd48-a2eb-7f23-87bb-fc4a87828b6d) · [对话《少坤确定分割版本与1200张重新待审核，授权数据隔离改造，并追加分类v1.0原始、v1.1重新标注》](conversation://codex/01a1dddd-79f1-7692-9bcb-855b8dcb3060)

延伸阅读　[v1.1.2复核完成后的冻结数据、固定划分与NIMA正式重训记录](/semantic/entities/projects/cyanobacteria/classification/overview.md) · [NIMA专家的少数类数据与重度标签复核](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md) · [蓝藻水华、均匀绿水与分割标注口径](/semantic/concepts/computer-vision/bloom-definition-and-labeling.md) · [蓝藻标注工作台](/semantic/entities/projects/cyanobacteria/annotation/workspace.md)

[《蓝藻标注工作台上线与分类复核历史（11月13—22日）》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md)
