---
type: Research Report
title: 类别不平衡的蓝藻有序分割评价指标
description: 区分严格五级、含背景六类、水面内等级与边界容差mIoU，结合Macro-MAE及逐级表现解释取舍
status: stable
tags: [cyanobacteria, ordinal-segmentation, evaluation, class-imbalance]
generated:
  by: agent:jarvis
  at: '2026-11-27T23:36:44+08:00'
sources:
  - resource: conversation://codex/01a1f82f-fd22-7842-93ae-cb3cb09ac251
    author: human:tang-shaokun
    title: 要求背景mask、水面含无水华，并调研类别不平衡有序分割常用指标
  - resource: https://iris.cnr.it/retrieve/5bcf86c7-cd68-4884-93b5-ff86095082ec/prod_91979-doc_199135.pdf
    title: Evaluation Measures for Ordinal Regression，2009
  - resource: https://arxiv.org/html/2309.08701v1
    title: Performance Metrics for Probabilistic Ordinal Classifiers，MICCAI 2023
  - resource: https://arxiv.org/html/2407.20959v1
    title: Learning Ordinality in Semantic Segmentation，2024
  - resource: https://papers.nips.cc/paper_files/paper/2023/hash/bd3611971089d466ab4ca96a20f7ab13-Abstract-Datasets_and_Benchmarks.html
    title: Revisiting Evaluation Metrics for Semantic Segmentation，NeurIPS 2023
  - resource: https://link.springer.com/article/10.1007/s10994-024-06654-4
    title: Adapting performance metrics for ordinal classification to interval scale，2025
  - resource: https://www.mdpi.com/2075-4418/16/17/2752
    title: Ordered ER-IHC Segmentation的不平衡策略对照，2026-08-27
  - resource: ../../journal/experiments/2026/11/24/cyanobacteria-185-losses-validation.md
  - resource: ../../journal/investigations/2026/11/27/cyanobacteria-segmentation-v16.md
  - resource: ../../journal/experiments/2026/11/27/cyanobacteria-v16-dual-jump-blr.md
  - resource: ../../journal/experiments/2026/11/27/cyanobacteria-v16-fold0-solar-glint.md
  - resource: ../../journal/experiments/2026/11/29/cyanobacteria-deeplab-mae-diagnostics.md
    title: 单图缺失类零分、专家赢家与课程门槛的冻结矩阵诊断
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-20-deeplab-water-ordinal-metrics
    author: agent:jarvis
    title: 四组冻结预测的逐等级、跨级和空间指标重算
---

# 类别不平衡的蓝藻有序分割评价指标

首次调研日期为2026-11-20，复核四组DeepLab结果；11月24日补充七项汇报口径，11月27日补充分离水面／背景后的评价定义。0级无水华水面始终是有效前景；背景是否参与评分随下节口径明确。

建议将 **AMAE／Macro-MAE与mIoU作为两个主要评价维度**，同时报告QWK、各等级召回与IoU、按真实等级均衡的大跨度错误。用于辅助标注时，还应测真人修订时间与操作次数。11月20日的70张快照对照中，CORN改善等级偏差和2／3级识别，基线保留0级更好；该历史对照的条件与结果保留在下文。

## 六类、水面五级与边界容差（2026-11-27）

设整幅图像的6×6混淆矩阵为C，行是真值、列是预测，类别0—4为水面等级、5为背景，255忽略。每类IoU用该类TP除以TP＋FP＋FN；全部43张图先合并像素计数，再计算类别平均。

| 名称 | 使用的像素、预测及平均方式 |
| --- | --- |
| 严格端到端五级mIoU | 使用整幅6×6矩阵，平均0—4级IoU；水面与背景互判均计入相应FP／FN。11月27日的训练按此项选模。 |
| 含背景六类mIoU | 使用同一矩阵，平均0—5级IoU；背景作为第六类参与平均。 |
| 水面内等级mIoU | 仅取真值水面像素，直接用五级条件分布argmax，跳过水面／背景门控，再算五类IoU。 |
| 真值水面上的门控五级mIoU | 仅取真值水面行，保留门控后的六类预测；判为背景仍扣分。该口径用于边界诊断的半径0参照。 |
| Relaxed五级mIoU | 在上述边界诊断范围中，预测等级属于指定半径内的真实水面等级集合时记为本类命中；预测背景仍错。须同时给出半径及严格分数。 |

固定旧双头Student第200步、v1.6的43张验证图和四向翻转推理，同一预测得到严格五级 **59.66%**、含背景六类 **65.33%**、水面内等级 **60.19%**；边界诊断半径0为 **59.94%**，半径8的Relaxed为 **63.30%**。这些差异来自计分范围和容差定义。[固定权重复评](../../journal/investigations/2026/11/27/cyanobacteria-segmentation-v16.md)、[边界定义与拆账](../../journal/experiments/2026/11/27/cyanobacteria-v16-dual-jump-blr.md)

跨标签版本比较时，先固定权重、图像和推理方式，分别按旧／新标签重评分；训练配方比较再统一评分标签、指标及推理条件。v1.6中34张验证图实际改级，同一旧双头TTA的六类mIoU由60.54%变为65.33%，变化归于评分标签更新。新配方B的严格五级60.52%与旧权重59.66%同在v1.6上计算；其Macro-MAE为0.30级，旧权重为0.27级，选模时继续保留区域准确度与等级误差的取舍。[标签核验](../../journal/investigations/2026/11/27/cyanobacteria-segmentation-v16.md)、[过曝对照](../../journal/experiments/2026/11/27/cyanobacteria-v16-fold0-solar-glint.md)

## 单图路由监督与整集评分（2026-11-29）

整集成绩先合并所有图的6×6像素混淆矩阵，再算五级或六类mIoU；用于路由训练的质量分则逐图计算，两者的类别支持范围不同。11月29日的DeepLab诊断发现：单图真值缺少某个水面等级时，专家只要误报该级，该级IoU就成为参与平均的零分；两边都没有该级时则跳过。因此，微量误报就可能改变参与平均的类别数，影响三位专家的分差及课程筛选。[诊断条件与计数](../../journal/experiments/2026/11/29/cyanobacteria-deeplab-mae-diagnostics.md#表-2缺失类零分与赢家稳定性)

诊断中的指标A只平均该图真值实际出现的水面0—4级。每一级仍从完整6×6矩阵计算IoU，背景误判成该级、该级漏判成背景均进入分母；背景5及真值缺失的水面级不单独参加平均。指标B在真值水面上按实际出现等级计算Macro-MAE，再取`1 − Macro-MAE/4`，水面漏判背景按最大误差4计。A与B表达不同的质量目标，使用时保留各自定义。

该轮1,512个课程样本中，1,330个（87.96%）触发上述零分；保留背景计分、仅移除缺失水面类的额外零分，就有297个（19.64%）跌出原0.05分差门槛。指标A与原六类mIoU选中同一专家的比例为76.72%。这些是固定预测的指标敏感性结果，后续采用新质量分训练路由的效果由对应实验评价。正式混合验证分数继续合并387张图的像素计数，原43张未增强图另报。

## 2026-11-30：仅有6×6冻结矩阵时的水面有序指标

该次[六类MAE复算](../../journal/experiments/2026/11/30/cyanobacteria-mae-ordinal-audit.md)采用明确的端到端惩罚：只保留真值0—4级的五行，预测仍保留0—5六列；预测为水面等级j时误差为`|c−j|`，预测背景5时对任意真值等级均记误差4。Macro-MAE先按真值等级分别求像素平均误差，再对实际出现的真值等级等权平均。

QWK采用“背景最大代价扩展”：等级预测的二次代价为`(c−j)²`，漏判背景的代价统一为16；期望计数由真值水面等级边际与全部六列预测边际的外积除以水面总像素数得到，最后取`1 − 观测总代价／随机期望总代价`。背景是拒识类别，不赋予顺序等级5；本扩展分数与剔除背景预测后计算的标准五类QWK须区分口径。

Oracle按单图真值出现等级的Macro-MAE最小值从三位专家中选取，再累加完整矩阵计算整体指标。该选择优化单图等级误差，QWK还依赖边际分布；本次DINOv2低对比Oracle的Macro-MAE降低，而QWK较基线下降0.0033。汇总结果不使用单图分数的直接平均。

## 文献中实际使用什么

| 指标 | 回答的问题 | 在本项目中的位置 |
| --- | --- | --- |
| MAE | 平均每个水面像素差几级 | 报告总体误差，结合类别分布解释 |
| AMAE／Macro-MAE | 每个真实等级等权后，平均差几级 | 有序、类别均衡的主要指标，越小越好 |
| QWK，二次加权Cohen κ | 大跨度错误受到平方惩罚后的整体一致性 | 有序辅助指标，越大越好 |
| 逐类IoU、mIoU、逐类Dice、Macro-Dice | 区域是否分对，漏分与误分多少 | 区域分割主要指标；mIoU已对类别等权 |
| 逐类Recall／Precision、Macro-Recall | 是否漏掉特定等级，预测该级是否可信 | 特别检查0级、3级与4级 |
| CS，Contact Surface | 相邻异级边界中跨越多级的比例 | 空间假设的诊断项 |
| RPS，Ranked Probability Score | 整个有序概率分布是否贴近真实等级 | 分析置信度、补标与不确定性时使用 |

[Baccianella等，2009](https://iris.cnr.it/retrieve/5bcf86c7-cd68-4884-93b5-ff86095082ec/prod_91979-doc_199135.pdf)明确提出MAE的宏平均版本，以处理不平衡的有序分类。逐像素有序分割可以沿用该定义；这里均衡的是五个真实等级。

[MICCAI 2023的概率评价论文](https://arxiv.org/html/2309.08701v1)将QWK与Expected Cost列为有序硬预测的常用评价，并讨论RPS及其变体。2026年的[有序ER-IHC分割对照](https://www.mdpi.com/2075-4418/16/17/2752)实际联合报告逐类Dice、前景mIoU、宏召回、前景QWK与有序MAE，说明区域与等级误差需要共同观察。它的数值和医学结论不外推到蓝藻数据。

## AMAE的具体定义

对有效水面像素，设真实等级为y，预测等级为ŷ，Nₖ为真实k级的像素数：

\[
\mathrm{MAE}_k=\frac{1}{N_k}\sum_{y_i=k}|\hat y_i-y_i|,
\qquad
\mathrm{AMAE}=\frac{1}{5}\sum_{k=0}^{4}\mathrm{MAE}_k.
\]

本次验证集五类都存在。单图没有某一级时，该级标为N/A；汇总按全验证集的五类混淆矩阵计算，不能先把每图缺失类别填0再平均。按图片等权的统计另报，和全局类别均衡具有不同含义。

普通MAE按像素等权。11月20日70张快照的27张验证图中，0／1／2级占约94.8%，因此总体MAE容易掩盖3／4级的错误。mIoU已经分别计算各类IoU再平均，能体现稀有类别，但把相邻与跨多级错分同等计入FP／FN。[NeurIPS 2023](https://papers.nips.cc/paper_files/paper/2023/hash/bd3611971089d466ab4ca96a20f7ab13-Abstract-Datasets_and_Benchmarks.html)还指出全数据集mIoU存在大对象面积偏向，提出细粒度及最差情况指标。

MAE与QWK都依赖数字等级的代价约定。这里的“差一级”是等级步数，并不代表相同的藻密度或生物量差；这一限制与[2025年尺度分析](https://link.springer.com/article/10.1007/s10994-024-06654-4)一致。QWK的期望一致性还依赖真实与预测边际分布，因此应和类别均衡指标并列。

## 四组真实结果

数据固定为21:15快照的70张人工标签，qirz23、kongxingyu47；43张训练、2025-04-17的27张验证。背景5转255忽略。以下使用各组按验证水面mIoU选出的最佳权重；属于单seed探索，未按AMAE重新选轮次。

| 方法 | mIoU↑ | AMAE↓ | Macro-Dice↑ | QWK↑ | 均衡跨≥2级错误↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| CE＋Dice | 27.19% | 0.947 | 38.27% | 0.568 | 24.79% |
| CORN | 21.78% | **0.812** | 31.97% | 0.467 | **13.40%** |
| Squared-CDF | 26.58% | 1.164 | 36.37% | 0.505 | 36.20% |
| CSNP空间正则 | 23.44% | 1.215 | 33.03% | 0.462 | 38.69% |

“均衡跨≥2级错误”是本项目补充的工程诊断：分别计算每个真实等级中|ŷ−y|≥2的比例，再对等级等权平均。它沿用宏平均思想，本文没有将其称为统一标准指标。按全部像素直接平均的大跨度错误为5.11%／1.67%／5.57%／7.53%。

| 真实等级 | 验证像素占比 | 出现图片数 | 基线召回 | CORN召回 | 基线MAE | CORN MAE |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 22.94% | 9 | 84.17% | 2.52% | 0.178 | 0.984 |
| 1 | 43.15% | 19 | 71.24% | 90.38% | 0.317 | 0.098 |
| 2 | 28.75% | 27 | 14.27% | 27.14% | 0.878 | 0.731 |
| 3 | 4.46% | 20 | 39.44% | 59.37% | 1.188 | 0.637 |
| 4 | 0.70% | 1 | 1.21% | 0.00% | 2.174 | 1.609 |

CORN将部分重度像素预测成更接近的等级，因此4级MAE有所下降；识别出4级的能力仍很弱。它同时把大量0级判成1级。按AMAE和mIoU联合观察，应保留基线与CORN继续验证；当前四组都需要人工复核。

## 空间和概率指标如何解释

[Learning Ordinality in Semantic Segmentation](https://arxiv.org/html/2407.20959v1)使用Dice、CS及单峰像素比例UP。CS统计相邻异级像素中跨两级以上的比例；本次只统计两个端点均为人工有效水面的边，分别汇总横纵方向，再取两轴比例均值。

现有人工标签CS为3.37%；基线36.87%、CORN0.21%、CDF35.03%、CSNP33.85%。CORN更少发生空间跳级，但其0级召回很低；整片预测同一级也会消除异级边界。CS应与真实等级和区域指标联合解释。原论文同样讨论遮挡和投影造成合法跨级接触的问题。没有异级边界时本实现记N/A，不把常量图记为完美空间分割。

RPS是预测CDF与真实CDF的平方差，五级时对四个有效阈值取平均，范围0—1；与本次Squared-CDF训练项相比，评价时不使用训练类别权重，并除以4。报告总体RPS及按真实等级均衡的Macro-RPS。RPS需要概率，无法从最终彩色类别图完整恢复。

## 选模与后续验证

下一轮建议统一保存两套best：最小AMAE、最大水面mIoU。最终同时检查0／3／4级召回、大跨度低估和过估，并结合真实修订耗时选预标模型；先保留指标之间的取舍，不临时拼接一个缺乏任务代价依据的加权总分。

当前CORN使用累计阈值中位数解码，其他组使用最大概率类别。已补算统一MAP和统一有序中位数解码，复用同一批权重和留出划分：

| 方法 | 统一MAP mIoU／AMAE | 统一中位数 mIoU／AMAE | Macro-RPS↓ |
| --- | --- | --- | ---: |
| CE＋Dice | 27.19%／0.947 | 29.20%／0.874 | 0.1468 |
| CORN | 20.35%／0.851 | 21.78%／0.812 | 0.1566 |
| Squared-CDF | 26.58%／1.164 | 27.91%／1.141 | 0.2218 |
| CSNP | 23.44%／1.215 | 24.46%／1.183 | 0.2186 |

基线采用中位数后QWK为0.612，CORN为0.467。基线在区域与概率评分上更好，CORN保持更低的AMAE；解码方式会改变部分指标，应在损失对照中明确固定或交叉报告。Macro-RPS较低表示类别均衡后的有序概率评分较好，概率校准仍需另外分析。

验证只有一个拍摄日期，4级只出现于一张验证图、两张训练图。优先补充不同日期的重度、无水华及强反光示例。后续按日期或场景分组验证，给出逐日期和逐图分布；统计置信区间应以独立图片或日期组为重采样单位，保留相邻帧相关性，避免将像素当成独立样本。

完整预测、混淆矩阵、逐级与阈值指标在R740实验根`/data1/tsk/cyanobacteria_mae/deeplab-annotation-pilot-20261120/four-group-comparison/`；本机展示副本为`tmp/deeplab-annotation-pilot-20261120/four-group-comparison/`。训练与标注版本进展另见[DeepLab四组实验](../../projects/cyanobacteria/experiments/deeplab-v121.md)。


## 185张实验使用的七项汇报口径（2026-11-24）

本人要求新一轮统一报告Macro-MAE、Cumulative mIoU、QWK、SMR、mIoU及中度／重度Recall。本轮统一MAP解码，按同一56张验证图的有效水面0—4级汇总混淆矩阵；背景忽略。数值与选模条件见[185张三组损失实验](../../journal/experiments/2026/11/24/cyanobacteria-185-losses-validation.md)。

| 名称 | 本轮计算口径 |
| --- | --- |
| Macro-MAE | 对真实0—4级分别算绝对等级误差，再五级等权平均；单位为等级步数 |
| Cumulative mIoU | 对t=1、2、3、4分别将真实与预测转为“等级≥t”的二值正类，计算TP／(TP＋FP＋FN)，再四阈值平均；同时保留各阈值IoU |
| QWK | 二次加权Cohen κ；等级差平方作为不一致代价，期望矩阵由真实与预测边际构造 |
| SMR | 全部有效水面像素中，绝对等级误差≥2的比例；与本文前述“按真实等级均衡的大错分率”分别报告 |
| mIoU | 先在全验证混淆矩阵计算0—4级各IoU，再五级等权平均 |
| 中度Recall | 真实3级中预测为3级的比例 |
| 重度Recall | 真实4级中预测为4级的比例 |

Cumulative mIoU采用上述本轮明确的累计正类IoU定义；每阈值把正负两类IoU再平均属于另一口径，引用或对比外部结果时须先对齐公式。这里五个等级及四阈值均有真实支持；单图缺类继续沿用本文的N/A规则。

## 跨论文mIoU参照（2026-11-24）

本人询问有序多级分割的一般mIoU，以及本项目38.7882%是否异常偏低。跨任务参照必须同时说明等级数、背景、数据来源分组、选模与测试方式；目前检索到的实例不足以构成整个领域的“正常区间”。

已核对[Ordered ER-IHC原文Table 5](https://www.mdpi.com/2075-4418/16/17/2752)：220个512×512切片块来自44个恢复的原图来源组，按来源保持隔离的嵌套五折测试。每个外层测试折使用四个内部模型的概率集成。报告的前景mIoU平均C1阴性、C2弱阳性、C3中阳性、C4强阳性四个有序等级，背景不进入类别平均。六种配方的折均值为58.71%—60.74%；未加权随机裁剪为60.74%±1.47个百分点，误差项是五个外层折的样本标准差。该结果对应四级前景及四模型集成，应用与本项目五级水面、单模型、整日期留出均有差别。

另查到[SORD-SegFormer预印本摘要](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6898603)报告无人机建筑损伤严重程度分割mIoU73.74%；本次仅核到作者摘要，全文的计分类别、背景与划分尚未核实，保留为阅读线索，不用于推定蓝藻任务的达标阈值。[Learning Ordinality in Semantic Segmentation](https://arxiv.org/html/2407.20959v1)的主要分割结果表报告Dice，引用时保留该指标名称。

对本项目的工程判断：38.7882%属于偏低的初步基线，仍有明显改进空间。是否存在实现异常，应通过本项目同数据、同划分的运行检查判定；跨论文数值仅帮助定位研究目标。185张中只有129张用于前一轮训练，重度场景集中于少数日期，验证同时用于选模。本人随后要求五折测试，按日期分组、另留内部验证的进展见[185张五折实验](../../journal/experiments/2026/11/24/cyanobacteria-185-fivefold.md)。
