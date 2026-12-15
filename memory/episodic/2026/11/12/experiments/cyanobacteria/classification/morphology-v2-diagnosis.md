---
type: ResearchReport
title: 蓝藻分类 MAE v2 上限与低收益诊断
description: ConvNeXtV2 seed42 v2 在4,869张派生测试图上的 Macro-F1 为69.98%，固定三专家逐图理想选择的上限为77.62%。近七成错误来自专家共同误判，尤其缺少能识别片状和堆积的专家，单改路由达不到80%的目标。
tags:
- cyanobacteria
- classification
- mae
- oracle
- error-analysis
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md
  title: 蓝藻分类 MAE v2 上限与低收益诊断（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-mae-20261109/router/seed42/performance_matrix.jsonl"
  title: "medium 首轮三专家的路由训练和验证逐图预测"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-mae-20261109/router/seed42-bce-comparison-20261111/bce_disagreement/validation_predictions.jsonl"
  title: "此前 77.73% BCE 路由的冻结验证选择及预测"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-mae-seed42-v2-20261111/runs/seed42/"
  title: "E0、三专家的初始化记录、训练契约、最佳权重及 CSV 曲线"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-mae-seed42-v2-20261111/router/seed42/performance_matrix.jsonl"
  title: "路由训练和验证的冻结三专家逐图预测"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-mae-seed42-v2-20261111/reports/seed42-test/performance_matrix.jsonl"
  title: "最终测试的冻结三专家逐图预测"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-mae-seed42-v2-20261111/reports/seed42-test/evaluation_predictions.jsonl"
  title: "最终路由的逐图预测、分数及错误归因"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-mae-seed42-v2-20261111/router/seed42/history.json"
  title: "路由两阶段训练曲线"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-mae-seed42-v2-20261111/splits/"
  title: "专家训练、路由训练、验证和测试的原始来源及日期清单"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/worktrees/cyanobacteria_mae/classification-seed42-v2-20261111/src/cyanobacteria_mae/classification_mae.py"
  title: "ca2b7a1 的损失、选模、逐图归因和项目指标实现"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/worktrees/cyanobacteria_mae/classification-seed42-v2-20261111/src/cyanobacteria_mae/classification_router.py"
  title: "ca2b7a1 的 SigLIP2 路由输入与冻结范围"
- resource: "https://deslib.readthedocs.io/en/latest/modules/static/oracle.html"
  title: "固定分类器池的 oracle 选择上限定义"
- resource: "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html"
  title: "逐类 F1 与 Macro-F1 定义"
- resource: "https://arxiv.org/abs/1910.09217"
  title: "蓝藻分类 MAE v2 上限与低收益诊断 · Decoupling Representation and Classifier for Long-Tailed Recognition，ICLR 2020"
- resource: "https://proceedings.mlr.press/v139/koh21a.html"
  title: "WILDS，ICML 2021，真实日期与环境分布迁移的评估"
- resource: "https://research.google/pubs/long-tail-learning-via-logit-adjustment/"
  title: "蓝藻分类 MAE v2 上限与低收益诊断 · Long-tail Learning via Logit Adjustment，ICLR 2021"
---

# 蓝藻分类 MAE v2 上限与低收益诊断

排查蓝藻分类 MAE v2 收益偏低时，我先把旧 BCE 路由的77.73%和新版的69.98%拆开看。前者来自 medium 单档开发验证，后者来自三档并集最终测试。把两版放回逐字节相同的1,086张 medium 验证图，路由 Macro-F1 从77.73%降到77.36%，专家池的理想选择上限却从89.32%降到83.89%。

### 专家越来越容易犯同一种错

21张堆积验证图来自7个来源，旧版有20张至少一位专家答对，新版只剩12张。其余9张全被判成片状，堆积一类解释了上限降幅的约82%。我用共同初始化的 E0 最佳权重重跑这9张及对应的3张原图，12张已经全部判成片状，三专家微调后仍保留了这些错误。

v2 从完整 E0 权重出发，骨干和分类头学习率均降至旧版的五分之一。每场景训练图从2,118张增至6,354张，独立来源没增加，在线颜色增强也取消了。三专家第一轮训练 F1 已接近99%或更高。我优先怀疑低学习率微调保留了共同初始化的偏差，各项改动还需单独验证。

### 固定专家池能做到多少

我复算了 `ca2b7a1` 冻结预测。541张测试原图错121张，Macro-F1 为72.73%。同一批来源各生成暗光、弱对比、反光三场景各三档，4,869张派生图错1,152张，其中804张三专家全错，348张路由错选。相对验证选出的固定暗光专家，路由救回137张，又丢掉136张。

允许事后知道真类时，凡有专家答对就选对，其余按可选错误类别分组，枚举64种顶点分配，得到精确 Macro-F1 上限77.62%，比实际高7.64个百分点。

派生图片状、堆积召回率只有50.19%、40.40%，理想选择也只有58.24%、46.46%。11个堆积测试来源中，6个连原图和全部九种派生图都判错。训练堆积仅43个来源，33个集中在两天。优先补独立日期、复核形态并改善专家表征，比继续延长路由训练更有希望。

路由本身也漏用了反光专家。1,623张反光图只分给它66张，该切片路由 F1 为69.07%，反光专家为74.54%。专家池固定后，值得重新检查能力分数排序及分配。此次测试已用于诊断，新配置应在训练和验证集选择，另留独立日期确认效果。

[现场记录《medium 首轮三专家的路由训练和验证逐图预测》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-mae-20261109/router/seed42/performance_matrix.jsonl) · [现场记录《此前 77.73% BCE 路由的冻结验证选择及预测》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-mae-20261109/router/seed42-bce-comparison-20261111/bce_disagreement/validation_predictions.jsonl)

延伸阅读　[seed42 v2 冻结协议、执行版本与最终验证测试矩阵](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md)

[《蓝藻分类 MAE v2 上限与低收益诊断》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md)
