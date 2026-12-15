---
type: Note
title: 2026-11-21 复盘准备：校准分级与实验比较，收拢开题主线
description: 少坤完成蓝藻分类v1.1.2的754张分歧图复核，其中400张改类。统一标签重计分后，旧NIMA仍领先当晚重训模型，开题则形成了一份覆盖分类、分割和水华分级的七部分完整稿。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/21/days/review.md
  title: 2026-11-21 复盘准备：校准分级与实验比较，收拢开题主线（重写前全文）
- resource: "/episodic/2026/11/17/days/review.md"
  title: "2026-11-17 复盘准备：用样例校准分级，沿实际操作检查交付"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/2026/11/11/days/review.md"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/semantic/entities/projects/cyanobacteria/classification/overview.md"
  title: "蓝藻分类研究"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md"
  title: "蓝藻分类路由版本核对与收益分析"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md"
  title: "蓝藻五级分割区域编辑器"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md"
  title: "蓝藻分割操作与判级参照设计"
- resource: "/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md"
  title: "Codex Yard 11月交互与宿主修复"
- resource: "/semantic/entities/projects/codex-yard/independent-scheduling.md"
  title: "Codex Yard 独立定时任务"
- resource: "/semantic/entities/projects/codex-yard/conversation-load-timeout.md"
  title: "Yard 特定对话进入慢与插件查询超时"
- resource: "/semantic/entities/infrastructure/dcf-xingyao-yard.md"
  title: "星曜 Yard 部署与兼容性排查"
- resource: "/episodic/2026/11/13/cyanobacteria-workspace-20261113-22.md"
  title: "蓝藻标注工作台上线与分类复核历史（11月13—22日）"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md"
  title: "蓝藻五级分类v1.1：日期划分、专家与路由"
- resource: "conversation://codex/01a1feba-daab-7023-b735-20208d3c15a4"
  title: "2026-11-21 复盘准备：校准分级与实验比较，收拢开题主线 · preparation-conversation"
- resource: "git://lifekernel/3afbee60e7a5ab12cd4a6a5c2549bff6c457ac88/wiki/"
  title: "2026-11-21 复盘准备：校准分级与实验比较，收拢开题主线 · notes-at-window-end"
- resource: "git://lifekernel/8d361f5f87a98fbc2622728354f04247ed775989/wiki/"
  title: "2026-11-21 复盘准备：校准分级与实验比较，收拢开题主线 · notes-before-window"
- resource: "https://scikit-learn.org/stable/common_pitfalls.html#data-leakage"
  title: "测试数据与模型选择分离的通用原则"
---

# 2026-11-21 复盘准备：校准分级与实验比较，收拢开题主线

## 标签改了，模型成绩该怎样比

少坤要求逐张判断“是我标错还是模型认错”。工作台固定上一版人工标签和NIMA预测，筛出分歧图，人工决定写入新版本，保留旧标签、预测与修改历史。18:17冻结的v1.1.2已复核全部754张分歧图，400张改类，训练、验证、测试中分别有178、67、77张标签变化。改类中有多少来自明显误标、整图规则调整或邻级取舍，还缺具体理由。

重训沿用原日期划分，验证仍是同一批710张图。22:53已完成17轮，第13轮同时取得最佳Macro-F1 87.1306%和Macro-MAE 0.102491，训练仍在继续。

各用各版标签时，新模型第13轮F1高出旧版同期4.5252个百分点。把旧预测按v1.1.2重算，旧模型却达到90.6912%。67张验证修订中有58张改成了旧模型预测类别。要判断重训收益，得固定评分标签。此前全量预测和人工复核还涉及原测试来源，独立泛化评估需要另留未参与迭代的数据。

六项损失比较中，NIMA以82.6054%领先F1，CORN以0.157393领先Macro-MAE。少坤选定后续专家和路由只用NIMA，暗光专家因训练改善而验证回落被叫停。旧v1.1路由复算仍略逊于pooled单模型。

## 开题保留分类MAE的研究空间

少坤要求题目兼顾分类和分割，分类MAE最终是否采用留给实验判断。第二项从水利监测需要的程度信息出发，研究水华分级。七部分Markdown完整稿已交付，建议题名为《基于无人机遥感影像的蓝藻水华视觉感知与分级方法研究》，题名和两项贡献的独立性尚待少坤与导师审阅。

## 已有操作习惯也要验收

分割工具加画笔、锁定和参照时，把同级分区合并展示，取消勾选仍留覆盖层。少坤指出后恢复独立分区和勾选显隐。直接使用当前选区作参照的修订已验收，等v1.2第45张保存关闭后切换。

星曜后端能回复，Yard网页却被认证判断拦住，修复后补验网页发送、识图与重试。本机点击显示历史测得365毫秒。日程入口和旧项目ID映射已修复，18至20日失败的每日准备未补跑，Markdown与Mermaid修订当晚仍待上线。

延伸阅读　[蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md) · [Yard 对话与文件的 Markdown 渲染回归](/semantic/entities/projects/codex-yard/markdown-rendering.md) · [蓝藻分类 v1.1.2：NIMA 原图重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md) · [蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md)

[《2026-11-21 复盘准备：校准分级与实验比较，收拢开题主线》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/21/days/review.md)
