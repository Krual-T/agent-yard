---
type: Implementation Plan
title: 蓝藻旧形态分类 MAE v2：协议与历史结果
description: 旧形态分类 MAE v2 完成了 seed42 的三专家训练、单专家推理验收和一次最终测试。三场景测试 Macro-F1 为 69.98%，比固定暗光专家高约 0.12 个百分点，主要困难是专家共同误判和反光场景错选。
tags:
- cyanobacteria
- classification
- mae
- plan
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md
  title: 蓝藻旧形态分类 MAE v2：协议与历史结果（重写前全文）
- resource: "/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md"
  title: "蓝藻分类 MAE v2 上限与低收益诊断"
- resource: "/episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_WORK_SUMMARY_20261009.md"
  title: "蓝藻项目分割阶段工作整理"
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-recovery.md"
  title: "蓝藻分类源码恢复与数据盘点"
- resource: "/semantic/entities/projects/cyanobacteria/engineering.md"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/cyanobacteria/data/image-clustering.md"
  title: "蓝藻分类原图聚类"
- resource: "/episodic/2026/10/09/cyanobacteria-advisor-report-20261009.md"
  title: "蓝藻分割项目进度汇报"
- resource: "conversation://codex/01a1cb72-8ba4-7580-b5b0-6a1b72c97ad2"
  title: "本人要求改用SigLIP，并询问其损失、固定蓝藻文本及其他参考论文"
- resource: "conversation://lifekernel/2026-11-12-cyanobacteria-original-head-no-tcp"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · original-head-no-tcp-request"
- resource: "conversation://lifekernel/2026-11-12-cyanobacteria-method-trials"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · classification-method-trials-request"
- resource: "conversation://codex/01a1c940-404b-75e3-a3d5-5a04b16c49d0"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · three-expert-parallel-request"
- resource: "conversation://codex/01a1c09d-31c0-7da0-857c-86051e06d412"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · request"
- resource: "https://www.jmlr.org/papers/v2/crammer01a.html"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · multiclass-margin"
- resource: "https://proceedings.mlr.press/v70/guo17a.html"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · confidence-calibration"
- resource: "https://proceedings.neurips.cc/paper/2019/hash/757f843a169cc678064d9530d12a1881-Abstract.html"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · confidnet-tcp"
- resource: "https://proceedings.neurips.cc/paper/2019/hash/8558cb408c1d76621371888657d2eb1d-Abstract.html"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · uncertainty-under-shift"
- resource: "https://proceedings.mlr.press/v206/verma23a.html"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · multi-expert-correctness"
- resource: "https://scikit-learn.org/stable/modules/neural_networks_supervised.html#tips-on-practical-use"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · small-data-mlp"
- resource: "https://docs.nvidia.com/deploy/nvidia-smi/index.html"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · nvidia-clocks"
- resource: "https://github.com/Lightning-AI/pytorch-lightning/blob/2.5.6/docs/source-pytorch/common/checkpointing_basic.rst"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · lightning-resume"
- resource: "https://deslib.readthedocs.io/en/latest/modules/static/oracle.html"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · oracle"
- resource: "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果 · meta-learning-isolation"
---

# 蓝藻旧形态分类 MAE v2：协议与历史结果

## 旧形态任务怎样划分数据

v2 区分颗粒状、带状、片状、片状堆积、无蓝藻水华，另判蓝藻是否存在。少坤后来将分类改为五级视觉严重程度，新训练清单从新标注导出。这里的模型、文本和成绩都沿用旧形态标签。

3547 张原图按来源和拍摄日期隔离，专家训练、路由训练、验证、测试各占 2118、526、362、541 张。614 张来源待查图及新增图未纳入。每张原图派生暗光、弱对比、反光各弱中强三档，共 31923 张。ConvNeXtV2 Base 五视图模型 E0 用原图训练，三个专家从同一最佳权重出发，各用本场景 6354 张图微调。完整比较还缺用三场景合计 19062 张图训练的通用基线 pooled。

## 路由收益为什么小

SigLIP2 路由先冻结编码器训练 5 轮，再解冻末两层等部分训练 12 轮。主支路用 BCE 预测各专家能否答对，辅助支路以 0.1 权重回归专家给真实类别的概率 TCP。实测推理只凭 RGB 选出并执行一个专家，输出形态和阈值为 0.5 的存在性判断。

按三场景并集 Macro-F1 选模，MAE 在 3258 张验证图上得 77.01%，冻结后在 4869 张测试图上得 69.98%，准确率分别为 80.51%、76.34%。验证选出的最佳固定暗光专家分别得 75.72%、69.85%。反光测试图只有 4.07% 分给反光专家，MAE 得 69.07%，反光专家单独得 74.54%。

1152 次测试错误中，804 次三专家全错，348 次有专家答对却选错。即使逐图借助真值选专家，Macro-F1 上限也只有 77.62%。三张堆积原图从 E0 起就被共同判成片状。重训反光分类头进一步降低堆积召回，匹配对照中去掉 TCP 只提高 0.010 个百分点，因而保留原头和 TCP。

后续 SigLIP2 用固定类别文本辅助训练，推理仍只需图片。原图验证 E0 的 Macro-F1 从 81.95% 升至 83.92%，准确率从 84.25% 降至 81.49%。后期出现过拟合，加入 MixUp、EMA 等后最佳 Macro-F1 为 81.51%。正则化版已进入专家训练，缺完整路由结果。堆积验证原图仅 7 张，部分标注及类别权重与标签平滑的相互影响仍待复核。

[对话《少坤要求改用SigLIP，并询问其损失、固定蓝藻文本及其他参考论文》](conversation://codex/01a1cb72-8ba4-7580-b5b0-6a1b72c97ad2)

延伸阅读　[第12节，固定类别文本、Sigmoid辅助损失、LP++与ProLIP／RLA](/semantic/concepts/computer-vision/bloom-classification-methods.md) · [少坤确定的五级严重程度标签、新标注导出与旧标签保留方式](/semantic/entities/projects/cyanobacteria/annotation/workspace.md) · [E0同口径复算、标注复核候选、日期长尾与加权标签平滑交互](/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md) · [蓝藻旧形态分类 MAE 首轮与监督探索](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md)

[《蓝藻旧形态分类 MAE v2：协议与历史结果》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md)

[怎样判断下一轮该改专家还是改路由](/semantic/methods/expert-routing-evaluation.md)
