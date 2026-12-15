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
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/ordinal-label-ambiguity.md
  title: 蓝藻严重程度分类的标签歧义与调整建议（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/classification/overview.md"
  title: "蓝藻分类研究"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md"
  title: "蓝藻分类 E0 失败场景与过拟合分析"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "/semantic/entities/projects/cyanobacteria/severity-research.md"
  title: "蓝藻水华严重程度的研究问题"
- resource: "conversation://codex/01a1f238-e38f-7bd0-8c93-e66ad816f188"
  title: "本人要求重训v1.1 E0，并追问应否优先研究高相关SOTA方法，纠正局部细节优先的研究安排"
- resource: "https://arxiv.org/abs/2504.17813"
  title: "CLOC，CVPR 2025；本轮阅读2026年修订稿的方法、五级分级实验与局限"
- resource: "https://github.com/dpitawela/CLOC"
  title: "CLOC作者损失实现与两阶段使用说明"
- resource: "https://proceedings.mlr.press/v306/lee26bd.html"
  title: "ConOrd，ICML 2026正式论文入口"
- resource: "https://arxiv.org/html/2607.08109v1"
  title: "ConOrd方法、同条件对比、训练与kNN推理及batch配置"
- resource: "https://github.com/cwlee00/ConOrd"
  title: "ConOrd作者训练与推理仓库"
- resource: "https://arxiv.org/html/2607.08103v1"
  title: "SOL，ICML 2026；随机序关系、固定噪声分布、对比实验与局限"
- resource: "https://github.com/cwlee00/SOL"
  title: "SOL作者训练与推理仓库"
- resource: "https://ojs.aaai.org/index.php/AAAI/article/view/34158"
  title: "SLACE，AAAI 2025；有序损失的单调性与平衡敏感性，原文主要为表格基准"
- resource: "https://www.ecva.net/papers/eccv_2024/papers_ECCV/html/11339_ECCV_2024_paper.php"
  title: "NumCLIP，ECCV 2024；有序视觉语言对齐"
- resource: "https://proceedings.iclr.cc/paper_files/paper/2026/hash/c6d8301d2235036e1d23081252158a79-Abstract-Conference.html"
  title: "GoR，ICLR 2026正式论文入口；自回归有序片段与动态分辨率"
- resource: "https://arxiv.org/abs/2111.08851"
  title: "CORN，基于条件概率的秩一致有序回归，Pattern Analysis and Applications 2023"
- resource: "https://raschka-research-group.github.io/coral-pytorch/"
  title: "CORAL与CORN作者实现和文档"
- resource: "https://openportal.isti.cnr.it/data/2009/91979/2009_91979.preprint.pdf"
  title: "Baccianella等，Evaluation Measures for Ordinal Regression，ISDA 2009；Macro-MAE与不均衡评价"
- resource: "https://dlordinal.readthedocs.io/en/stable/metrics.html"
  title: "dlordinal官方AMAE定义；按真实类别计算MAE再等权平均"
- resource: "https://github.com/AlirezaSM/ORDAC"
  title: "ORDAC作者代码"
- resource: "https://www.uco.es/grupos/ayrna/publications/vargas2026soft/"
  title: "Soft Labelling for Deep Ordinal Classification，TKDE 2026，作者研究组摘要与方法比较"
- resource: "conversation://codex/01a1e85a-1346-7df1-b70c-b03fcf35cb0b"
  title: "本人询问严重程度邻近类别、单一标注及既有分类方向是否需要重做，并提供另一AI的回答待核查"
- resource: "https://openaccess.thecvf.com/content_CVPR_2019/papers/Diaz_Soft_Labels_for_Ordinal_Regression_CVPR_2019_paper.pdf"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · Soft Labels for Ordinal Regression，CVPR 2019"
- resource: "https://rauldiaz.github.io/pdfs/sord_cvpr_2019_poster.pdf"
  title: "SORD作者海报，核对软标签、交叉熵及保留分类头"
- resource: "https://arxiv.org/abs/1611.01731"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · Deep Label Distribution Learning with Label Ambiguity"
- resource: "https://arxiv.org/abs/1611.05916"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · Squared Earth Mover's Distance-based Loss for Training Deep Neural Networks"
- resource: "https://arxiv.org/abs/1901.07884"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · Rank consistent ordinal regression for neural networks with application to age estimation"
- resource: "https://www.jmlr.org/papers/v12/cour11a.html"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · Learning from Partial Labels，JMLR 2011"
- resource: "https://proceedings.mlr.press/v139/berthon21a.html"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · Confidence Scores Make Instance-dependent Label-noise Learning Possible，ICML 2021"
- resource: "https://openaccess.thecvf.com/content_ICCV_2019/html/Wang_Symmetric_Cross_Entropy_for_Robust_Learning_With_Noisy_Labels_ICCV_2019_paper.html"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · Symmetric Cross Entropy for Robust Learning With Noisy Labels，ICCV 2019"
- resource: "https://openaccess.thecvf.com/content/ICCV2025/html/Wang_Joint_Asymmetric_Loss_for_Learning_with_Noisy_Labels_ICCV_2025_paper.html"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · Joint Asymmetric Loss for Learning with Noisy Labels，ICCV 2025"
- resource: "https://proceedings.mlr.press/v129/garg20a.html"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · Robust Deep Ordinal Regression under Label Noise，ACML 2020"
- resource: "https://arxiv.org/abs/2509.02351"
  title: "Ordinal Adaptive Correction，有序图像分类的标签分布纠错候选"
- resource: "https://arxiv.org/abs/2607.23575"
  title: "D3O，连续语义离散分级、边界歧义与动态分布监督候选"
- resource: "https://proceedings.mlr.press/v235/mao24d.html"
  title: "Regression with Multi-Expert Deferral，ICML 2024；固定预测器后的多专家路由与有界代价"
- resource: "https://arxiv.org/html/2309.08701"
  title: "Performance Metrics for Probabilistic Ordinal Classifiers；RPS定义、概率质量与局限"
- resource: "https://proceedings.mlr.press/v206/verma23a.html"
  title: "Learning to Defer to Multiple Experts，AISTATS 2023；独立正确性与置信度建模"
- resource: "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html"
  title: "官方Stacking说明；折外预测与基模型训练样本复用的过拟合风险"
- resource: "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.cohen_kappa_score.html"
  title: "Cohen Kappa官方定义、随机一致性校正与quadratic权重"
- resource: "https://dlordinal.readthedocs.io/en/stable/losses.html#dlordinal.losses.WKLoss"
  title: "Weighted Kappa可微损失、平方代价矩阵及基于整批预测的归一化"
- resource: "https://arxiv.org/abs/2607.08103"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · SOL，ICML 2026"
- resource: "https://rauldiaz.github.io/pdfs/sord_cvpr_2019.pdf"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · SORD，CVPR 2019"
- resource: "https://arxiv.org/html/1901.07884#S4.SS3"
  title: "CORAL论文§4.3"
- resource: "https://raschka-research-group.github.io/coral-pytorch/tutorials/pytorch_lightning/ordinal-coral_cement/"
  title: "作者Lightning示例"
- resource: "https://github.com/cwlee00/ConOrd/blob/main/train.py#L132-L152"
  title: "ConOrd作者train.py"
- resource: "https://github.com/cwlee00/ConOrd/blob/main/utils/util.py#L207-L211"
  title: "指标实现"
- resource: "https://github.com/cwlee00/SOL/blob/main/train.py#L371-L384"
  title: "SOL作者train.py"
- resource: "https://github.com/cwlee00/SOL/blob/main/utils/util.py#L727-L743"
  title: "指标实现"
- resource: "https://arxiv.org/html/2504.17813#S4.SS2"
  title: "CLOC论文§4.2"
- resource: "https://dlordinal.readthedocs.io/en/stable/metrics.html#dlordinal.metrics.amae"
  title: "蓝藻严重程度分类的标签歧义与调整建议 · dlordinal"
- resource: "https://arxiv.org/html/2309.08701#S2.SS2"
  title: "Galdran的有序概率指标研究"
- resource: "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html#sklearn.ensemble.StackingClassifier"
  title: "scikit-learn官方Stacking说明"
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

[《蓝藻严重程度分类的标签歧义与调整建议》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/ordinal-label-ambiguity.md)
