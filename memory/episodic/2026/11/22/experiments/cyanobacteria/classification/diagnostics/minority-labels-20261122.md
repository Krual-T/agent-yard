---
type: Research Report
title: NIMA专家的少数类数据与重度标签复核
description: 少坤复核的四张旧重度图揭示了分歧筛查会漏过人工和模型一致沿用的旧判级。42组短程实验中，新标签下放宽梯度更新限制或改用均衡抽样的收益，比单纯扩大现有重度样本的日期覆盖更稳定。
tags:
- cyanobacteria
- minority-data
- long-tail
- label-noise
- evaluation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md
  title: NIMA专家的少数类数据与重度标签复核（重写前全文）
- resource: "conversation://codex/01a1fecb-8f63-7501-9642-68e7b676ba91"
  title: "本人要求刨根问底、调研并实验，提出重度图不足；判断四张均为中度偏重，随后确认v1.1.3改标完成并授权分析"
- resource: "https://arxiv.org/abs/1910.09217"
  title: "NIMA专家的少数类数据与重度标签复核 · Decoupling Representation and Classifier for Long-Tailed Recognition，ICLR 2020"
- resource: "https://openaccess.thecvf.com/content_CVPR_2019/html/Cui_Class-Balanced_Loss_Based_on_Effective_Number_of_Samples_CVPR_2019_paper.html"
  title: "NIMA专家的少数类数据与重度标签复核 · Class-Balanced Loss Based on Effective Number of Samples，CVPR 2019"
- resource: "https://proceedings.mlr.press/v202/francazi23a.html"
  title: "NIMA专家的少数类数据与重度标签复核 · A Theoretical Analysis of the Learning Dynamics under Class Imbalance，ICML 2023"
- resource: "https://aclanthology.org/2025.naacl-long.171/"
  title: "NIMA专家的少数类数据与重度标签复核 · Upsample or Upweight? Balanced Training on Heavily Imbalanced Datasets，NAACL 2025"
- resource: "https://datasets-benchmarks-proceedings.neurips.cc/paper/2021/hash/f2217062e9a397a1dca429e7d70bc6ca-Abstract-round1.html"
  title: "NIMA专家的少数类数据与重度标签复核 · Pervasive Label Errors in Test Sets Destabilize Machine Learning Benchmarks，NeurIPS Datasets and Benchmarks 2021"
- resource: "https://arxiv.org/abs/1709.05424"
  title: "NIMA专家的少数类数据与重度标签复核 · NIMA Neural Image Assessment，IEEE TIP 2018"
- resource: "https://www.lamda.nju.edu.cn/gaobb/projects/DLDL.html"
  title: "Deep Label Distribution Learning With Label Ambiguity，IEEE TIP 2017，作者项目入口"
---

# NIMA专家的少数类数据与重度标签复核

少坤怀疑重度图片不足，又逐张看了四张旧重度原图，判断都是“中度，但是是比较严重的中度”。他完成v1.1.3改标后，我冻结了4161张有效标签。#2758已存为3级，#612、#2405、#2757仍继承旧值4，模型也预测4。我保留数据库原值，另算三张改为3的结果。

### 人工和模型答得一样，也值得复核

工作台开新轮时继承上轮有效标签。v1.1.3训练中的59张重度原图和验证中的19张，全部属于人工曾存4、模型预测4、本轮未重新保存的一组。只筛分歧会跳过全部78张。我建议与邻级3的原图一起看，先独立判断，再对照旧值。

低对比第15轮把那四个来源的12张变体全判为3。按完整v1.1.3，第3／15轮Macro-F1为81.46%／78.80%，补入三张口头判断后变成79.94%／80.62%。两种口径下第3轮Macro-MAE都更低。仅回退第15轮融合层，完整版本重度命中从31/57升到48/57，补入三张后从31/48升到45/48。

### 稀少的重度图怎样影响训练

重度占2128张训练原图的2.77%，其中49张集中在两个拍摄日。固定初始化检查532个自然批次，386批没有重度。含重度批次使用反频率权重后，平均梯度范数从0.483升到0.962，超过全局裁剪阈值1的比例从9.59%升到22.60%，整批梯度随之被压小。

我完成旧标签24组、新标签18组短程对照。新组冻结编码器、复用固定增强特征、关闭MixUp，每种方案跑三个种子。自然抽样加反频率权重和裁剪的平均Macro-MAE为0.216478。只取消裁剪降到0.186039，均衡抽样配单位权重、保留裁剪降到0.184775，三个种子均改善。固定9天把重度从30张增到59张，平均改善5.67%。固定30张从2天扩至9天只改善0.56%，仅一个种子受益。

起点已见过完整旧训练集，删图改变的是本轮适配机会。全量微调的稳定性和新水面补采的价值仍待实测，正式配方未改。

[对话《少坤要求刨根问底、调研并实验，提出重度图不足；判断四张均为中度偏重，随后确认v1.1.3改标完成并授权分析》](conversation://codex/01a1fecb-8f63-7501-9642-68e7b676ba91)

延伸阅读　[蓝藻数据、标签与版本](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md)

[《NIMA专家的少数类数据与重度标签复核》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md)
