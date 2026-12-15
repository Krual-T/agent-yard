---
type: ExperimentReport
title: 蓝藻分类 v1.1.1：人工复核后的 E0 重训
description: 蓝藻分类 v1.1.1 沿用原日期划分，在人工复核标签后重新训练E0。第16轮验证Macro-MAE最低，为0.175158，第17轮Macro-F1最高，为80.6302%，第28轮早停。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/classification-v111-e0.md
  title: 蓝藻分类 v1.1.1：人工复核后的 E0 重训（重写前全文）
- resource: "git://lifekernel/b0ee6b84/wiki/projects/cyanobacteria/classification-severity-training.md"
  title: "整理前的完整记录与原始来源"
---

# 蓝藻分类 v1.1.1：人工复核后的 E0 重训

## 两种改标数量的含义

少坤把这轮分歧复核后的标签定为v1.1.1。4,161张图中人工复核380张，相对本轮冻结的v1.1基线改类271张，其余3,781张沿用此前人工标签。有效标签取`coalesce(label, original_label)`。与上一次E0实际使用的快照相比，共281张变化，包含两次冻结之间的人工修改，分别落在训练129张、验证65张、测试48张和缺日期排除组39张。

复核参考了旧E0对全量图片的预测，包含验证和测试来源。两版沿用相同来源、顺序和日期分组，各按自己的标签计分。710张验证图中，轻度从253张增至298张，重度从38张减至18张。比较跨版本成绩时，标签和类别分布的变化都要算进去。

## 重训与选模

E0沿用SigLIP2 Base五视图配方，从外部图像预训练权重重新开始，按2,128张训练图的新标签重算类别权重。前几轮新版F1多低于旧版，解冻后回升，从第8轮起两项选模指标均优于旧版同期。前10轮各自最佳F1为75.5249%和67.9005%。

第16轮EMA独立验证Macro-MAE为0.175158，Macro-F1为80.3065%，跨至少两级错误9/710。第17轮分别为0.177848、80.6302%和10/710。两份模型对18张重度均只低估1张，差一级。第17至28轮训练损失从1.0094降至0.9045，验证损失从1.0348升至1.1610。Macro-MAE连续12轮未改善后早停，保留第16、17轮两份模型。这轮未对709张测试图推理。

[《蓝藻分类 v1.1.1：人工复核后的 E0 重训》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/classification-v111-e0.md)
