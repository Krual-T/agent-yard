---
type: Artifact Catalog
title: 蓝藻数据与实验产物位置
description: 蓝藻项目在R740用data_hub组织数据版本，训练与诊断产物分布在R740和A100。复现实验要读取独立冻结快照，六类伪标优先查看修正了逐类筛选偏差的v2。
tags:
- cyanobacteria
- artifacts
- datasets
- storage
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/data/artifacts.md
  title: 蓝藻数据与实验产物位置（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/catalog.md"
  title: "蓝藻实验总表"
---

# 蓝藻数据与实验产物位置

## 数据与实验去哪里找

R740正式源码在`/home/tsk/projects/cyanobacteria_mae`，数据根为`/data1/tsk/cyanobacteria_mae/`。先查`data_hub/CATALOG.md`，各节点的README和manifest解释来源，`data`软链接指向原目录。纳入两版伪标后，共有8个数据版本和1个DINOv2 reg4预训练节点。二值v2中524张无JSON的全背景样本，少坤确认按正常清水保留。

在线库在`datasets/{classification,segmentation}/annotations/<版本>/`，持续接收人工保存。复现时读实验自己的`data/protocol.json`、`data/source/review.sqlite3`和划分清单。分类v1.1.1冻结数据在`classification-severity-v111-622-20261120/data/`。新增待标原图另放`/data1/tsk/蓝藻样本/`。

A100训练目录通常在`/home/zhoujunyu/tsk-*/`，batch24日期折外正式结果在`/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/`。旧R740折外试跑已被替代。保存实验时要一起保留代码、协议、训练CSV、选模规则与权重、逐图预测及报告。清理前检查软链接和共享预训练资产。一次获授权的清理只删除已完成运行的78份`last.ckpt`，释放91.26 GiB，保留最佳权重和未确认运行的续训文件。

## 六类伪标为什么换到v2

`annotations/sixclass_pseudo/`两版沿用2,844张去重原图和v1.6组B DINOv2第200步Teacher。843张来自19个训练日期，2,001张来自59个新日期，排除了三个验证日期及金标、验证原图内容。

v1的绝对概率阈值使跨日有效像素仅剩19.63%，其中背景占89.66%，1级和3级全失，已弃用。v2改用逐类SORD峰值相对阈值和前两名概率差，保留三条二值纠错。同日／跨日保留率从36.89%／19.63%升至79.94%／66.42%，两组水面类别占比均通过检查，无整图被忽略。后续整数版本的manifest需写明排除日期、教师权重和筛选规则。

旧Wiki引用的88份本机临时证据已按固定版本迁入RustFS，早期场景增强材料另有207份打包保存。本机文稿和副本在`projects/lab/`，现行记忆由Mneme维护。

[现场记录《11月30日依授权仅删除78份已完成运行last.ckpt的实际回执》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v2-deeplab-upper-bound-20261130/cleanup-receipt.json) · [现场记录《修正SORD逐类阈值与概率差过滤的2844张离线伪标，两档均通过水面类别占比熔断》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/data_hub/annotations/sixclass_pseudo/v2/manifest.json)

延伸阅读　[蓝藻五级分类v1.1：日期划分、专家与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md) · [2026-11-09 蓝藻原图样本导入与盘点](/semantic/entities/projects/cyanobacteria/data/sample-inventory-20261109.md) · [蓝藻分割的 MAE：从二值方案到六类整图训练](/semantic/entities/projects/cyanobacteria/mae-v16-six-class-handoff.md) · [河海硕士学业与蓝藻项目规划](/semantic/entities/projects/hhu-masters-research-planning.md)

[《蓝藻数据与实验产物位置》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/data/artifacts.md)
