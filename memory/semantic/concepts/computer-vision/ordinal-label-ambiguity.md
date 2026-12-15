---
type: Research Report
title: 蓝藻严重程度分类的标签歧义与调整建议
description: 蓝藻五级视觉严重程度适合按有序分类研究，合理的邻级分歧、明确错标和整图定级规则不清需要分别处理。v1.1 已将绝对等级误差用于专家路由，并按 Macro-MAE 和 Macro-F1 分别选模。
tags:
- cyanobacteria
- ordinal-classification
- label-ambiguity
- label-noise
- contrastive-learning
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/computer-vision/ordinal-label-ambiguity.md
  title: 蓝藻严重程度分类的标签歧义与调整建议（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/classification/overview.md"
  title: "蓝藻分类研究"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md"
  title: "蓝藻分类 E0 失败场景与过拟合分析"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/lifekernel-pre-question-judgments.md"
  title: "提问前判断记录"
- resource: "/semantic/entities/projects/cyanobacteria/severity-research.md"
  title: "蓝藻水华严重程度的研究问题"
---

# 蓝藻严重程度分类的标签歧义与调整建议

## 一张图应该有几个等级

无水华、无明显水华、轻度、中度、重度依次编码为0—4。等级差表示跨了几档，实际藻密度间隔未知。单图只存一个等级，容易丢失轻、中之间的合理分歧。若大部分水面轻度、只有一小片重度，整图该看覆盖面积还是局部浓度，少坤当时也不清楚水利院的意图。v1.1重标完成后冻结了人工判断，训练中没有另设面积阈值。

要厘清分歧，可用跨日期对照图让标注者独立定级，隐藏旧预测，保留各自判断。规则明确的误点直接纠正，多个等级都合理时可保存候选或票数。若需求是分别指出各处程度，则转向区域分级。旧形态分类的骨干和场景专家工程可以复用，成绩需按新语义重测。

## 让监督和评价体现等级顺序

少坤提醒我优先研究与任务接近的强方法。v1.1完成了CLOC、ConOrd和SOL，分别学习非均匀等级间隔、样本对远近和随机序关系。三组使用真实批量12，SOL关闭自动纠错。梯度累积无法补出批内样本对。

SORD按等级距离生成软目标，宽度属于人为假设。旧配方将平滑0.1后的目标逐类乘权重，轻度样本的有效目标竟给重度11.48%。可单独比较按来源样本整项加权，MixUp也分别加权后再混合。

验证集轻度253张、重度38张。普通MAE按样本平均，Macro-MAE先算各级误差再等权平均，单张重度的影响约为轻度的6.66倍。双选模还需结合QWK、跨至少两级错误和重度低估解读。

## 专家全错时仍有选择依据

项目中的MAE指专家选择系统。`rank_mae`用冻结专家的实际预测计算 `C=|argmax(p)-y|`，RGB路由器按真实类别逆频率加权，回归效用 `1-C/4`。真值4、预测3／2／0时，效用分别为0.75／0.5／0，并列最优可保留。RPS另评完整概率分布，平方代价更重罚跨级错误，QWK还需整组预测的边际分布。

少坤同意路由与专家共享2,128个训练来源，三场景各三强度共19,152张，未做折外预测。训练内代价可能偏低，另按日期隔离710个验证来源和709个测试来源评价整套系统。

[dlordinal官方AMAE定义；按真实类别计算MAE再等权平均](https://dlordinal.readthedocs.io/en/stable/metrics.html) · [对话《少坤要求重训v1.1 E0，并追问应否优先研究高相关SOTA方法，纠正局部细节优先的研究安排》](conversation://codex/01a1f238-e38f-7bd0-8c93-e66ad816f188)

延伸阅读　[旧形态分类实验、SigLIP文本与场景专家训练记录](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md) · [蓝藻五级分类v1.1：日期划分、专家与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md) · [蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md) · [RGB无人机与跨领域有序分类损失对照](/semantic/concepts/computer-vision/ordinal-rgb-uav-losses.md)

[《蓝藻严重程度分类的标签歧义与调整建议》的完整记录和引用](/archive/records/semantic/concepts/computer-vision/ordinal-label-ambiguity.md)
