---
type: ExperimentReport
title: 蓝藻分类 v1.1.2：NIMA 原图重训
description: 蓝藻分类 v1.1.2 的 NIMA 原图重训在第25轮早停，最佳验证 Macro-F1 为88.6787%。统一用修订后的标签评分，旧模型第13轮达到90.6912%，复核标签对两版成绩的影响值得单独看。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md
  title: 蓝藻分类 v1.1.2：NIMA 原图重训（重写前全文）
- resource: "git://lifekernel/b0ee6b84/wiki/projects/cyanobacteria/classification-severity-training.md"
  title: "整理前的完整记录与原始来源"
---

# 蓝藻分类 v1.1.2：NIMA 原图重训

少坤完成 v1.1.2 标注后，要求重训 NIMA。上一版人工标签与模型预测有分歧的754张图全部经过复核，400张改类，其余3,407张沿用 v1.1.1 人工基线。冻结时共4,161张有效标签，0—4级分别为724、754、1,883、686、114张。

沿用原来的图片顺序和日期分组，排除614张日期不可靠的图。训练、验证、测试分别为2,128张／37天、710张／25天、709张／22天，其中178、67、77张改过标签。人工复核时看过旧模型全量预测，包括固定测试来源。本轮训练和选模没有打开测试集。

### 两份权重各有什么优势

SigLIP2 Base 五视图配合 NIMA 式 EMD，从相同外部预训练起点重新训练，按新标签计算权重。骨干和分类头学习率分别为5e-6和1e-4，冻结骨干5轮，batch 2、累积6次，种子42。第13轮后验证 Macro-MAE 连续12轮未改善，第25轮正常早停。

在710张原图上分别重载 EMA 权重复验，结果与训练日志相符。

| 轮次 | Macro-F1 | Macro-MAE | 准确率 | 跨至少两级错误 |
|---|---:|---:|---:|---:|
| 13 | 87.1306% | 0.102491 | 87.6056% | 3张 |
| 19 | 88.6787% | 0.110276 | 88.3099% | 6张 |

第19轮重度答对19/20张，重度 F1 为92.6829%。重视平均错级和大跨度错误时，第13轮更合适。

### 为什么旧模型也要重评分

同一批验证图中，67张修订有58张改成了旧模型预测的类别。复用 v1.1.1 第13轮逐图预测，换用新标签后，Macro-F1 从82.6054%升至90.6912%，Macro-MAE 从0.158479降至0.065839，跨至少两级错误从9张降至1张。新模型最佳 F1 仍低2.0126个百分点。各版按自身标签画出的同期曲线混合了标签变化和重训效果，比较权重时应把两版放到同一套标签上。

[《蓝藻分类 v1.1.2：NIMA 原图重训》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md)
