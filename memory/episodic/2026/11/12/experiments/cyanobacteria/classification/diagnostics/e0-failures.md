---
type: ResearchReport
title: 蓝藻分类 E0 失败场景与过拟合分析
description: 正则化 SigLIP2 E0 在第18轮后明显过拟合，颗粒与带状互混、无藻误报占最佳模型验证错误的70.4%。复算还发现逆频率加权与标签平滑共同抬高了堆积概率，次日的局部干预则把一张无藻误报的主要疑点指向岸边绿植。
tags:
- cyanobacteria
- classification
- error-analysis
- imbalance
- overfitting
- siglip
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md
  title: 蓝藻分类 E0 失败场景与过拟合分析（重写前全文）
- resource: "conversation://codex/01a1d050-ebe1-7082-8936-62d9c06b526b"
  title: "本人要求中文正确与错误样例对照，并提出反光、绳索及颗粒误标为带状的复核线索"
- resource: "conversation://codex/01a1cb72-8ba4-7580-b5b0-6a1b72c97ad2"
  title: "本人要求从类别不均衡、过拟合等多方面分析E0失败场景，随后指出部分标注疑似有误"
- resource: "https://arxiv.org/abs/1910.09217"
  title: "蓝藻分类 E0 失败场景与过拟合分析 · Decoupling Representation and Classifier for Long-Tailed Recognition，ICLR 2020"
- resource: "https://arxiv.org/abs/1901.05555"
  title: "蓝藻分类 E0 失败场景与过拟合分析 · Class-Balanced Loss Based on Effective Number of Samples，CVPR 2019"
- resource: "https://arxiv.org/abs/2202.10054"
  title: "蓝藻分类 E0 失败场景与过拟合分析 · Fine-Tuning can Distort Pretrained Features and Underperform Out-of-Distribution，ICLR 2022"
- resource: "https://arxiv.org/abs/1906.02629"
  title: "蓝藻分类 E0 失败场景与过拟合分析 · When Does Label Smoothing Help?，NeurIPS 2019"
- resource: "https://arxiv.org/abs/1911.00068"
  title: "Confident Learning，JAIR 2021，标签质量与疑似错标排序"
- resource: "https://docs.cleanlab.ai/stable/tutorials/indepth_overview.html"
  title: "Cleanlab官方文档，使用样本外预测审核标签"
- resource: "https://arxiv.org/abs/1611.03530"
  title: "Understanding deep learning requires rethinking generalization，ICLR 2017，随机标签记忆实验"
- resource: "https://arxiv.org/abs/2004.07780"
  title: "蓝藻分类 E0 失败场景与过拟合分析 · Shortcut Learning in Deep Neural Networks，Nature Machine Intelligence 2020"
- resource: "https://arxiv.org/abs/1311.2901"
  title: "Visualizing and Understanding Convolutional Networks，ECCV 2014，区域遮挡分析"
- resource: "https://aclanthology.org/2020.acl-main.385/"
  title: "Quantifying Attention Flow in Transformers，ACL 2020，注意力流与多层解释"
---

# 蓝藻分类 E0 失败场景与过拟合分析

少坤希望弄清蓝藻分类 E0 为什么效果不理想，尤其关心类别不均衡和过拟合。我把正则化 SigLIP2 的第18轮最佳权重和第30轮末轮权重放回同一套评估条件，关闭增强、MixUp 和 Dropout，用硬标签复算2,118张训练原图和362张验证原图，保留最终测试集。

### 主分类头和图文支路的学习进度不同

第18到30轮，EMA 的训练 Macro-F1 从94.49%升到99.76%，验证从81.51%降到78.35%，验证硬标签 NLL 从0.802升到0.895。末轮训练只错7张，验证错例的平均最高置信度却从0.551升到0.603。原日志按 MixUp 标签计算训练 F1，容易低估过拟合程度。

第18轮 EMA 比原始参数高2.94个百分点，值得保留。同期全局图文支路的验证 F1 却从41.88%升到81.05%。继续训练让辅助支路学会了区分类别，融合头的泛化已经回落。旧图文版最佳验证 F1 为83.92%，按日期分组估计的新旧差值95%区间为−8.68至＋1.60个百分点，多项训练改动各自的影响仍待分开比较。

### 类别权重改变了平滑目标

训练最大类与最小类相差16.6倍，43张堆积图中33张来自两天，验证只有7张。仅多一张片状误报为堆积，就让 Macro-F1 损失1.32个百分点。

平滑系数0.1时，每个目标类别都乘自己的逆频率权重。单看这项交叉熵，纯颗粒图的最优堆积概率竟达24.34%，验证颗粒图实测均值25.88%。我建议先比较按整张原始样本加权再平滑的做法，MixUp 时组合两张图各自的加权损失。

### 少坤提出的错标和背景干扰线索

最佳模型71个验证错误中，颗粒与带状互混32张，无藻判颗粒18张，其中15张连存在性头也判有藻。少坤怀疑反光、绳索会干扰判断，也发现疑似颗粒误标为带状的画面。

次日我从110张候选中挑出16张做中文正误对照和类别归因，在4张图上做了22次局部干预。02号无藻图用同图水面替换右岸绿植后，颗粒分数从70.92%降到50.73%，等面积水面对照只降0.43个百分点。修改反光区影响很小，另一张图去掉中间细索也没降低带状分数。

这批定向样例保留了原标签。复核时最要紧的是先看原图，明确局部藻带与主体形态谁决定整图类别，分开记录混合形态、证据不足和明显错标，再用冻结的新标签重评各版模型。

[对话《少坤要求中文正确与错误样例对照，并提出反光、绳索及颗粒误标为带状的复核线索》](conversation://codex/01a1d050-ebe1-7082-8936-62d9c06b526b) · [对话《少坤要求从类别不均衡、过拟合等多方面分析E0失败场景，随后指出部分标注疑似有误》](conversation://codex/01a1cb72-8ba4-7580-b5b0-6a1b72c97ad2)

延伸阅读　[第12—13节，图文适配与正则化配方](/semantic/concepts/computer-vision/bloom-classification-methods.md) · [实验版本、完整队列、数据协议和训练状态](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md)

[《蓝藻分类 E0 失败场景与过拟合分析》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md)
