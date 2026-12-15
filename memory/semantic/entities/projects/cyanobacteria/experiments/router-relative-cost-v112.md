---
type: ExperimentReport
title: v1.1.2标签下冻结特征路由的相对代价对照
description: 在 v1.1.2 标签和冻结专家、特征下，相对代价监督让三个配对种子的 F1 和 Macro-MAE 都有小幅改善。六次40轮训练用四线程 CPU 共约4分19秒，平均每轮1.08秒。
tags:
- cyanobacteria
- classification
- routing
- relative-cost
- experiment
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/router-relative-cost-v112.md
  title: v1.1.2标签下冻结特征路由的相对代价对照（重写前全文）
- resource: "conversation://codex/01a1ff1e-1dd5-7561-a6eb-64303290f802"
  title: "本人要求先试相对代价监督，并询问路由训练耗时"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-router-relative-cost-v112-20261122/formal/run_manifest.json"
  title: "正式运行配方、来源版本、标签分布、开始结束时间及成功状态"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-router-relative-cost-v112-20261122/formal/comparison.json"
  title: "六次冻结头训练的双best、逐场景指标和三种子汇总"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-router-relative-cost-v112-20261122/independent_audit.json"
  title: "独立重读76680条预测，复算F1、Macro-MAE和误选数；核对配对初始化及完整轮checkpoint"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/scripts/compare_frozen_router_losses.py"
  title: "R740提交be7f8b85cf106eb043f47193535cf8cf5ca0ea66；冻结特征对照入口"
---

# v1.1.2标签下冻结特征路由的相对代价对照

少坤想先试相对代价监督，也关心路由训练要多久。我沿用 v1.1 的三位专家和已缓存的 SigLIP2 整图特征，把训练和验证标签统一换成冻结的 v1.1.2。训练2,128个来源、19,152个变体，验证710个来源、6,390个变体，按日期隔离。相对原专家矩阵所用标签，训练和验证分别改了299和128个来源。

### 相对代价给路由什么信号

第 j 位专家的代价为 `C_j = abs(pred_j-y)/4`，相对权重为 `r_j = max_k C_k − C_j`。训练时把各专家的 `−r_j log softmax(logits)_j` 求和，再按真实等级加权取样本均值。比最差专家少错得越多，权重越大。并列较好的专家都能得到权重，三位代价相同的图没有排序梯度。训练中有3,915个变体提供了差异信号，占20.44%。

两种损失都只训练 `768→128→3` 的路由头，种子42／43／44逐组配对，初始参数和每轮数据顺序相同。batch 64，AdamW，学习率从1e-3余弦降至1e-4，各跑40轮。六次训练、逐轮验证和保存合计258.74秒，含加载导出约263.45秒，省去了图像编码和专家推理。

### 收益主要来自反光场景

按验证 Macro-MAE 最低选模，相对代价把平均 Macro-F1 从70.3318%提高到70.9141%，Macro-MAE 从0.207433降至0.205657。反光浪纹的 Macro-MAE 从0.211287降至0.205432，低对比略降，暗光略升。改按 F1 最高选模，两组平均 F1 分别为70.5356%和71.4495%，对应 Macro-MAE 为0.212982和0.209576。

同批 pooled 单模型的 F1 为71.0120%，Macro-MAE 为0.193678。相对代价值得保留为候选，主选模结果仍落后于 pooled。三组种子共用同一开发集，测试集未打开。NIMA 专家的预测和代价定义另有一套，收益还需单独比较。

[对话《少坤要求先试相对代价监督，并询问路由训练耗时》](conversation://codex/01a1ff1e-1dd5-7561-a6eb-64303290f802) · [现场记录《独立重读76680条预测，复算F1、Macro-MAE和误选数；核对配对初始化及完整轮checkpoint》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-router-relative-cost-v112-20261122/independent_audit.json)

延伸阅读　[20号原路由、pooled与固定三专家选择上限的冻结预测诊断](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md) · [相对代价目标的推导与相关论文](/semantic/concepts/computer-vision/expert-routing.md)

[《v1.1.2标签下冻结特征路由的相对代价对照》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/router-relative-cost-v112.md)
