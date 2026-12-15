---
type: ExperimentReport
title: 蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断
description: v1.1.1 八项有序损失筛选中，CORN取得最低验证Macro-MAE，NIMA式EMD取得最高Macro-F1，少坤选择NIMA继续训练专家和路由。CORAL改用原生解码后仍有大量极端错分，固定特征实验将主要问题定位到输出阈值的优化。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md
  title: 蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断（重写前全文）
---

# 蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断

## 同一批原图上的选择

八项方法都完成训练和双模型独立验证。它们沿用v1.1.1的2,128张训练图、710张验证图、SigLIP2 Base五视图、种子42及E0增强和辅助任务，从同一外部预训练权重各自起训。比较包含输出头、损失和解码差异，测试集未打开。

按最低Macro-MAE和最高Macro-F1分别选模，E0为0.175158／80.6302%。CORN第14轮Macro-MAE为0.157393，比E0低约10.1%，第16轮F1为81.8059%。NIMA式EMD把单人标签视作点分布，优化预测与真值CDF的均方根距离。第13轮同时取得0.158479和82.6054%，F1比E0高1.9752个百分点。少坤选定NIMA用于后续场景实验。

CE＋RPS和SORD两项均优于E0。SLACE降低了Macro-MAE，F1略低。CE＋期望分数MSE的取舍相反。SugarViT三项KL两项均落后。

## CORAL为何偏向两端

我最初将四个阈值概率转换成五类概率再取argmax，在当时的偏置范围内只能选中0、4级。错误预测影响选模和早停，前15轮成绩退出比较。改为统计大于0的原始阈值logit数量后从头训练60轮，最佳Macro-MAE仍为0.467914，最高F1仅39.5023%。

第12轮五级共享分数均值已按等级递增，四条分界线却挤在−1.093至−0.146之间。125张1级中94张判成0，130张3级中110张判成4。固定该轮特征，只用训练图重拟合四个偏置，验证F1从33.06%升至74.96%，再加入分数缩放升至77.68%。这解释了为什么值得单独调阈值学习率。

固定分数的控制实验中，偏置学习率1e-3取得最低Macro-MAE。端到端追加对照按少坤要求停在第5轮，F1为33.0049%，Macro-MAE为0.602742，尚未进入骨干解冻阶段。

延伸阅读　[蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md) · [提问前判断记录](/semantic/entities/projects/lifekernel-pre-question-judgments.md)

[《蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md)
