---
type: Research Record
title: 路由像素收益监督对照
description: 蓝藻路由把第二阶段监督改为像素收益后，训练损失下降47.57%，验证损失却上升28.89%。验证集最终选回公共起点，旧 `low_lr` 继续保留。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_UTILITY_20261007.md
  title: 路由像素收益监督对照（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_UTILITY_20261007.md"
  title: "路由像素收益监督对照 · original-research-record"
---

# 路由像素收益监督对照

逐图选前景 IoU 最高的专家，即使并列时采用对全局最有利的选择，测试集汇总前景 IoU 也只有78.22305%，全局最优选择可达80.96183%。少坤同意做一次对照，看看直接计入误报的像素代价，能否缩小这段差距。

同一张图的真值前景数固定，汇总 IoU 可写成 `sum(TP)/(sum(GT)+sum(FP))`。第二阶段据此把专家质量改为 `(TP−λ×FP)/802816`。λ 固定为0.940567313775123，取旧 `low_lr` 经验证集选中的第12轮在完整训练集上的汇总前景 IoU。固定 λ 近似表达误报代价，实际收益仍取决于路由能否学会排序。

沿用 V1 纯增强训练7,389张、验证1,674张、测试1,737张，固定三专家和公共第一阶段第5轮起点。SigLIP 末端学习率1e-6、头1e-4，seed43，有效批量64，训练12轮。每轮监控完整训练集与验证集，允许保留第0轮。测试集此前用于探索错误，本轮没有用来定参或选轮。

12个新轮次的验证前景 IoU 都没超过起点77.34130%，末轮降至77.20377%。训练损失从0.15570降到0.08163，验证损失从0.60896升到0.78487。最终选回公共起点，测试前景 IoU 为75.32296%，mIoU 为79.90768%，分别低于旧模型0.39653和0.33656个百分点。误报与漏检都增加了。

再查真值矩阵，像素收益赢家严格低于逐图最高前景 IoU 的比例，训练集为2.67%，验证集为11.95%。有前景的图中，同名场景专家属于收益最优的比例分别为75.54%和48.78%。训练中场景与赢家的对应关系强得多，改损失没有消除这种差异。

当时建议固定专家，用已有训练源图和三场景配方重新采样，先看同场景能否产生足够多的不同赢家和高代价错选，再决定是否补训。新增视图仍来自原有源图，跨日期泛化问题可能继续存在。尚未生成新数据。

[《路由像素收益监督对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_UTILITY_20261007.md)
