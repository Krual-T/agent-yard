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
- resource: /archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md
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

[《蓝藻标注工作台上线与分类复核历史（11月13—22日）》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md)
