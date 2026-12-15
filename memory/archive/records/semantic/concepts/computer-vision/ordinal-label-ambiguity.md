---
type: Research Report
title: 蓝藻严重程度分类的标签歧义与调整建议
description: v1.1有序分类与专家路由；绝对等级代价与双best路由已实现，11月20日确认复用训练来源，RPS保留为概率质量对照
status: stable
tags: [cyanobacteria, ordinal-classification, label-ambiguity, label-noise, contrastive-learning]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:39:11+08:00"
sources:
  - resource: conversation://codex/01a1f238-e38f-7bd0-8c93-e66ad816f188
    title: 本人要求重训v1.1 E0，并追问应否优先研究高相关SOTA方法，纠正局部细节优先的研究安排
    author: human:tang-shaokun
  - resource: https://arxiv.org/abs/2504.17813
    title: CLOC，CVPR 2025；本轮阅读2026年修订稿的方法、五级分级实验与局限
  - resource: https://github.com/dpitawela/CLOC
    title: CLOC作者损失实现与两阶段使用说明
  - resource: https://proceedings.mlr.press/v306/lee26bd.html
    title: ConOrd，ICML 2026正式论文入口
  - resource: https://arxiv.org/html/2607.08109v1
    title: ConOrd方法、同条件对比、训练与kNN推理及batch配置
  - resource: https://github.com/cwlee00/ConOrd
    title: ConOrd作者训练与推理仓库
  - resource: https://arxiv.org/html/2607.08103v1
    title: SOL，ICML 2026；随机序关系、固定噪声分布、对比实验与局限
  - resource: https://github.com/cwlee00/SOL
    title: SOL作者训练与推理仓库
  - resource: https://ojs.aaai.org/index.php/AAAI/article/view/34158
    title: SLACE，AAAI 2025；有序损失的单调性与平衡敏感性，原文主要为表格基准
  - resource: https://www.ecva.net/papers/eccv_2024/papers_ECCV/html/11339_ECCV_2024_paper.php
    title: NumCLIP，ECCV 2024；有序视觉语言对齐
  - resource: https://proceedings.iclr.cc/paper_files/paper/2026/hash/c6d8301d2235036e1d23081252158a79-Abstract-Conference.html
    title: GoR，ICLR 2026正式论文入口；自回归有序片段与动态分辨率
  - resource: /semantic/entities/projects/cyanobacteria/classification/overview.md
    title: 新标签E0的冻结协议、代码、训练入口与配方
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-19-classification-v11-e0
    title: 新标签分布、当前损失公式、固定文本原型相似度与独立训练核验
    author: agent:jarvis
  - resource: https://arxiv.org/abs/2111.08851
    title: CORN，基于条件概率的秩一致有序回归，Pattern Analysis and Applications 2023
  - resource: https://raschka-research-group.github.io/coral-pytorch/
    title: CORAL与CORN作者实现和文档
  - resource: https://openportal.isti.cnr.it/data/2009/91979/2009_91979.preprint.pdf
    title: Baccianella等，Evaluation Measures for Ordinal Regression，ISDA 2009；Macro-MAE与不均衡评价
  - resource: https://dlordinal.readthedocs.io/en/stable/metrics.html
    title: dlordinal官方AMAE定义；按真实类别计算MAE再等权平均
  - resource: https://github.com/AlirezaSM/ORDAC
    title: ORDAC作者代码
  - resource: https://www.uco.es/grupos/ayrna/publications/vargas2026soft/
    title: Soft Labelling for Deep Ordinal Classification，TKDE 2026，作者研究组摘要与方法比较
  - resource: conversation://codex/01a1e85a-1346-7df1-b70c-b03fcf35cb0b
    title: 本人询问严重程度邻近类别、单一标注及既有分类方向是否需要重做，并提供另一AI的回答待核查
    author: human:tang-shaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-17-classification-ordinal-audit
    title: R740 main源码及分类v1.1 SQLite只读核查
    author: agent:jarvis
  - resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    title: 五级严重程度、版本、原标签换算与未复核导出规则
  - resource: /semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md
    title: 旧形态分类实验、SigLIP文本与场景专家训练记录
  - resource: /episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md
    title: 类别权重与均匀标签平滑的解析交互
  - resource: https://openaccess.thecvf.com/content_CVPR_2019/papers/Diaz_Soft_Labels_for_Ordinal_Regression_CVPR_2019_paper.pdf
    title: Soft Labels for Ordinal Regression，CVPR 2019
  - resource: https://rauldiaz.github.io/pdfs/sord_cvpr_2019_poster.pdf
    title: SORD作者海报，核对软标签、交叉熵及保留分类头
  - resource: https://arxiv.org/abs/1611.01731
    title: Deep Label Distribution Learning with Label Ambiguity
  - resource: https://arxiv.org/abs/1611.05916
    title: Squared Earth Mover's Distance-based Loss for Training Deep Neural Networks
  - resource: https://arxiv.org/abs/1901.07884
    title: Rank consistent ordinal regression for neural networks with application to age estimation
  - resource: https://www.jmlr.org/papers/v12/cour11a.html
    title: Learning from Partial Labels，JMLR 2011
  - resource: https://proceedings.mlr.press/v139/berthon21a.html
    title: Confidence Scores Make Instance-dependent Label-noise Learning Possible，ICML 2021
  - resource: https://openaccess.thecvf.com/content_ICCV_2019/html/Wang_Symmetric_Cross_Entropy_for_Robust_Learning_With_Noisy_Labels_ICCV_2019_paper.html
    title: Symmetric Cross Entropy for Robust Learning With Noisy Labels，ICCV 2019
  - resource: https://openaccess.thecvf.com/content/ICCV2025/html/Wang_Joint_Asymmetric_Loss_for_Learning_with_Noisy_Labels_ICCV_2025_paper.html
    title: Joint Asymmetric Loss for Learning with Noisy Labels，ICCV 2025
  - resource: https://proceedings.mlr.press/v129/garg20a.html
    title: Robust Deep Ordinal Regression under Label Noise，ACML 2020
  - resource: https://arxiv.org/abs/2509.02351
    title: Ordinal Adaptive Correction，有序图像分类的标签分布纠错候选
  - resource: https://arxiv.org/abs/2607.23575
    title: D3O，连续语义离散分级、边界歧义与动态分布监督候选
  - resource: https://proceedings.mlr.press/v235/mao24d.html
    title: Regression with Multi-Expert Deferral，ICML 2024；固定预测器后的多专家路由与有界代价
  - resource: https://arxiv.org/html/2309.08701
    title: Performance Metrics for Probabilistic Ordinal Classifiers；RPS定义、概率质量与局限
  - resource: https://proceedings.mlr.press/v206/verma23a.html
    title: Learning to Defer to Multiple Experts，AISTATS 2023；独立正确性与置信度建模
  - resource: https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html
    title: 官方Stacking说明；折外预测与基模型训练样本复用的过拟合风险
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-20-ordinal-routing-matrix-audit
    title: c4e7090专家工作树classification_mae.py只读检查；正确性矩阵、TCP、预热筛选与选模
    author: agent:jarvis
  - resource: https://scikit-learn.org/stable/modules/generated/sklearn.metrics.cohen_kappa_score.html
    title: Cohen Kappa官方定义、随机一致性校正与quadratic权重
  - resource: https://dlordinal.readthedocs.io/en/stable/losses.html#dlordinal.losses.WKLoss
    title: Weighted Kappa可微损失、平方代价矩阵及基于整批预测的归一化
---

# 蓝藻严重程度分类的标签歧义与调整建议

初次调研日期为2026-11-17，2026-11-19在本人完成v1.1重标后继续核查论文、源码与新数据。至11月21日，v1.1有序方法、专家、路由和pooled，以及v1.1.1 E0均已完成；02:33—02:34另启动v1.1.1八项损失与E0对照。实验事实由[训练记录](/semantic/entities/projects/cyanobacteria/classification/overview.md)维护；新补充的[RGB无人机与跨领域损失对照](/semantic/concepts/computer-vision/ordinal-rgb-uav-losses.md)按输入条件区分SugarViT等先例。第1—5节保留11月17日的分析及当时快照，下文带日期的建议按其当时语境阅读。

**11月17日的判断：五级视觉严重程度可以继续作为研究目标，优先补齐水利院对整图等级的定义，再让训练监督、路由收益和评价指标共同体现等级顺序与边界不确定性。** 已有原图、标注历史、特征骨干、训练框架及场景专家工程可复用。旧形态分类的成绩继续作为旧任务记录；严重程度任务需要用新标签重新训练与评价。

本轮追问“大部分轻度、只有小片重度”的整图标签如何确定时，本人回答难以界定，尚不清楚水利院的想法。这使任务定义成为当前优先缺口；整图汇总规则待需求方确认，不能把由此产生的全部分歧直接按随机错标处理。本人反馈统一保存于[标注工作台](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)，事前判断及回应见[讨论记录](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-17--蓝藻分类是否需要重做及整图严重程度的定义)。

## 1. 需求属于什么经典问题

推荐表述：**具有相邻等级标签歧义的有序图像分类；其中可能混有错误标注。** 英文可写为 *ordinal image classification with ambiguous labels and possible annotation noise*。

| 实际情形 | 对应问题 | 适用判断 |
| --- | --- | --- |
| 无水华、无明显、轻、中、重构成递增等级 | 有序分类／有序回归（ordinal classification/regression） | 当前任务已具备这一结构；等级有顺序不等于已知物理间距相等 |
| 同一图像处于轻与中之间，合理标注者可能各选其一 | 标签歧义、标注者分歧（label ambiguity/annotator disagreement） | 适合保留不确定性或标签分布，不宜把全部分歧登记为错标 |
| 按已统一规则应为重度，却被误点成无水华 | 标签噪声（label noise） | 需要纠错、复核，必要时采用鲁棒训练 |
| 标注允许填“轻或中”，目标仍是假定存在一个真实等级 | 偏标记学习／候选标签学习（partial-label learning） | 候选集合是额外提供的监督，需明确真实等级位于集合内的假设 |
| 同图确有不同局部等级，要求分别输出各等级的存在或区域 | 多标签、区域分级或多实例任务 | 取决于输出要求，不能仅由“类别很相近”推导 |

[SORD](https://openaccess.thecvf.com/content_CVPR_2019/papers/Diaz_Soft_Labels_for_Ordinal_Regression_CVPR_2019_paper.pdf)研究等级关系，[DLDL](https://arxiv.org/abs/1611.01731)研究以分布表达标签歧义；[Learning from Partial Labels](https://www.jmlr.org/papers/v12/cour11a.html)明确候选集合中只有一个正确标签的设定。

**当前单图只保存一个等级是单标签任务的通常格式。** 对边界图像，主要损失的是标注不确定性。若图像本身包含多种局部情况，还需明确从局部到整图的汇总规则。

## 2. 对另一AI回答的修正

“标签歧义＋有序分类”与本项目直接匹配；软标签及利用等级距离的损失值得评估。以下表述需要调整：

1. **“漏标”需要输出语义支持。** 单图等级记录为一个类别，并不自动构成多标签任务中的缺失正标签。若标注者认为轻、中都合理，优先记录歧义。
2. **相邻混淆不能直接确定噪声生成机制。** 特定类别之间更容易错标可用类别条件、非均匀噪声建模；若主要是某些具体图像的边界、反光或视角导致误标，需考虑实例依赖性。当前数据没有核验出噪声比例或转移矩阵。[实例依赖噪声论文](https://proceedings.mlr.press/v139/berthon21a.html)
3. **中度误为轻度、误为重度，在等距离且升降代价相同的约定下都是相差一级。** 应用若更重视重度漏报，可以另设方向性代价；这个代价来自需求。
4. **KL与交叉熵的区别需要说准。** 固定软目标q时，`KL(q||p) = CE(q,p) - H(q)`，两者对模型参数的梯度相同。DLDL的关键是目标由单点变成分布；EMD类目标则进一步编码类别距离。[DLDL](https://arxiv.org/abs/1611.01731)、[EMD](https://arxiv.org/abs/1611.05916)
5. **SCE与JAL确有对应论文，但需要匹配噪声证据。** SCE结合CE与反向CE，JAL研究主动／被动非对称鲁棒损失；两者本身均未替本项目定义相邻等级、分档边界或图像真值。先同时叠加SORD与鲁棒损失，会增加解释效果来源的难度。[SCE](https://openaccess.thecvf.com/content_ICCV_2019/html/Wang_Symmetric_Cross_Entropy_for_Robust_Learning_With_Noisy_Labels_ICCV_2019_paper.html)、[JAL](https://openaccess.thecvf.com/content/ICCV2025/html/Wang_Joint_Asymmetric_Loss_for_Learning_with_Noisy_Labels_ICCV_2025_paper.html)

原回答中的“毁灭性梯度”夸大了机制。普通softmax CE对logit的梯度为`p-one_hot(y)`；问题是监督持续要求模型把概率集中到记录的唯一等级，容易拟合错误或过硬的边界。

## 3. 项目核查结果

实际主机：R740，SSH入口`hhu-lab-3090-tsk`。源码：`/home/tsk/projects/cyanobacteria_mae`，本轮查询时为`main@40a44f7ba7ccf9210d08d436c9d06a417e7a7a71`。适用AGENTS已读取；已有`tools/luna_annotation`修改保持原样。

| 核查项 | 本轮发现 | 对下一步的含义 |
| --- | --- | --- |
| 当前标签 | 11月13日起采用0—4五级视觉严重程度 | 后续定义与实验应围绕这一任务 |
| v1.1人工重标进度 | 查询时3349/4161张已复核，812张未复核 | 已完成部分可保留；新训练清单需明确未复核来源 |
| 已复核等级分布 | 0级763、1级596、2级1016、3级772、4级202 | 类别权重按实际训练子集重新计算，旧形态频率不再适用 |
| 导出规则 | 未复核图片沿用换算后的原类别，`reviewed=0` | 新编号不等于已完成人工严重程度重标；不得无区别作为新真值使用 |
| 训练类名 | `models/components/classification.py`的`CLASS_NAMES`仍是颗粒状、带状、片状、片状堆积、无蓝藻水华 | 新任务需接通类别顺序、名称、清单和模型产物的版本 |
| 当前监督 | `models/classification_module.py:168`为加权CE与均匀标签平滑，另有存在性和固定文本辅助项 | 没有显式利用0—4有序关系 |
| 当前路由真值 | `classification_mae.py:130`按专家argmax与单标签是否完全相等生成correct | 相差一级与相差四级都被标为错；有序效用值得单独比较 |
| 当前选模 | 实验配置监控`val/macro_f1`，分类指标为精确类别混淆 | 需补充等级偏差与严重跨级错误 |

数据库只读查询为`SELECT count(*), count(label) FROM samples`及按`label`分组计数，连接采用`mode=ro`。以上数量是11月17日本轮查询快照，后续在线标注仍可变化。

旧形态标签到新编号的换算保留了历史关系，逐图语义重标仍依赖人工决定。颗粒、条带和片状是外观形态，严重程度还与可见覆盖、聚集及整图评价范围有关。既有[标注工作台](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)与[严重程度研究问题](/semantic/entities/projects/cyanobacteria/severity-research.md)分别保存当前标签和领域目标边界。

## 4. 需要补做或重做的工作

### 4.1 先校准等级定义，保留已有人工劳动

明确图像评价范围、0与1的区别、轻中重的判据，以及“小片重度、大部分轻度”的整图汇总原则。建议用“小片浓重、大面积稀薄”“大面积中等聚集”“整图稀疏”几组对照图整理候选解释，交由水利院确认用途与等级；本轮没有发送外部消息。已有五类参考图可以继续用，建议补充各相邻等级的成对边界样例，并覆盖不同日期、光照和视角。

按已冻结的规则复核一小组跨等级、跨日期的样本，混合随机样本和典型边界图；隐藏旧模型预测，条件允许时由本人和领域人员分别定级，保留原判断与分歧。这个抽样用于区分误点、规则不一致和合理歧义，再决定批量复核范围。

对明确图像保留单一等级；对边界图像可记录`2/3`候选、等级区间或独立标注票数；图像证据不足时保留待定及原因。候选集合表达“哪些等级可接受”，票数分布表达“标注者怎样判断”，两者的训练解释需分别约定。现有3349张无需因本次讨论整体清空重标；重点补核规则变动影响的样本。

当前数据库只保存单一`label`，新增候选或分布需要另行设计和实施，本轮没有改库。未经确认的候选建议不写成既定标注规范。

### 4.2 重建新任务的数据协议

以新的标签版本建立训练、路由、验证和测试清单，逐项保留`image_id`、标注版本、人工复核状态和来源。未复核的812张可继续等待审核，或在另一个明确含弱标签的方案中使用；首轮可信基线优先使用已复核部分。

延续按日期、拍摄段和原图来源隔离的原则，同一图的裁剪及场景衍生图归于同一集合。核对每个集合的新类别支持量，尤其是重度样本；类别权重只由训练来源统计。重新训练并报告新任务成绩，旧实验保留其原标签语义。

### 4.3 优先比较SORD式软标签交叉熵

推荐首轮保留现有骨干和五分类输出，比较普通CE与有序软标签CE。SORD通过等级距离构造目标；例如：

`q_k = exp(-alpha * |r_k-r_y|^s) / sum_j exp(-alpha * |r_j-r_y|^s)`

再优化`L = -sum_k q_k log(p_k)`。等级位置r、软化强度alpha与距离形式s属于建模约定；在没有物理间距时，0—4表示序位，不能解释为等量污染差值。[SORD作者说明](https://rauldiaz.github.io/pdfs/sord_cvpr_2019_poster.pdf)

为了直观说明，中度标签的邻域软目标可以示意为`[0, 0, 0.15, 0.70, 0.15]`，给轻度与重度适量概率。这个截断示例用于解释，数值未经数据选择，也不是上式的精确输出。明确样本与歧义样本宜允许不同软化程度；只有单标签时，统一生成的分布是人为先验，真实分歧需要标注记录补充。

“有效训练”应理解为保留合理邻级的学习信号，概率分配依据边界证据确定。对全部图像一律给两个等级各分配一半概率，会削弱清晰样本的监督。

**一并修正类别权重的位置。** [既有失败分析](/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md#5-类别权重与标签平滑的交互)已发现对软目标的各维直接乘逆频率权重，会改变目标分布，向稀有类引入额外质量。本轮`main`中仍保留`targets * class_weights`写法。候选改法是先算完整软目标的CE，再按样本来源类别对整项损失加权；MixUp沿用两个来源各自加权后的凸组合。新任务的权重数值仍须重新计算。

固定文本原型需要同步改为新任务语义，文本辅助目标也需与标签不确定性一致；首轮为辨认分类损失的效果，可以统一关闭文本辅助项作简洁对照。存在性头的正负定义要核对“无明显水华”的实际含义，避免另一辅助项继续对边界图施加冲突硬目标。

### 4.4 根据结果再选择距离或抗噪方案

| 候选 | 解决的具体困难 | 本项目顺序 |
| --- | --- | --- |
| SORD／邻域软目标＋CE | 有序邻近关系及过硬的单点目标 | 首轮主对照 |
| EMD／Wasserstein或CDF类损失 | 显式区分预测分布离目标的等级距离 | 观察跨级错误后单独加入比较 |
| CORAL等累积阈值方法 | 以“是否高于某一级”学习顺序，并维持阈值输出一致性 | 有序模型对照，需改输出头 |
| SCE、JAL等鲁棒损失 | 对已经核验的错误标注减少过拟合 | 确认噪声现象后单独评估 |

[EMD原论文](https://arxiv.org/abs/1611.05916)和[CORAL](https://arxiv.org/abs/1901.07884)分别提供距离损失与阈值建模依据。单位间隔的一维等级上，Wasserstein-1可写成累计概率差的绝对值之和；累计概率差平方和是另一种CDF距离目标，实验中应写清具体公式。

有序与抗噪结合本身已有[ACML 2020工作](https://proceedings.mlr.press/v129/garg20a.html)。后续文献可继续追踪[ORDAC](https://arxiv.org/abs/2509.02351)的动态标签分布纠错，以及[D3O](https://arxiv.org/abs/2607.23575)的有序动态分布蒸馏；本轮仅核对其作者摘要中的任务和方案，不据此认定适合当前数据或已经复现。

### 4.5 补充等级评价，再调整MAE路由

保留Accuracy、Macro-F1及逐类混淆，增加等级平均绝对误差、相差至少两级的比例，以及重度被低估的比例。需要时补QWK，报告清楚所用的序位距离。正负方向代价若不相同，应在需求确认后另行记录。

这里的平均绝对误差是统计指标，与项目称为MAE的模型自适应专家选择架构分开解释。标注分歧子集可另报对候选集合或标注分布的表现，同时保留清晰样本的精确等级评价，避免宽容指标掩盖分级能力下降。

场景专家应对暗光、反光和弱对比等成像条件，能继续与有序分类结合。路由监督则建议在新专家就绪后，比较现有完全正确概率与有序代价：例如专家输出等级a，软目标为q时，代价`c_e = sum_k q_k * |a-k|`，路由学习预测较低代价的专家。这样即使专家全未命中唯一标签，也保留谁更接近的信号。这是候选目标，需要统一数据与专家后比较，不把其收益预写成结论。

## 5. 建议推进次序与改判条件

先明确整图等级和边界处理规则，冻结一份已复核标签清单；用同一E0骨干、划分、初始化和增强比较CE与SORD式软目标，其他辅助监督与类别平衡保持一致。按等级误差、跨级错误和逐类F1选择，再训练场景专家、重建表现矩阵和评价路由。

如果分歧主要集中在相邻等级、经独立复核仍有多种合理判断，优先增强分布监督；如果存在较多规则明确的错标，优先纠错并比较抗噪方案；如果同一等级内部实际混用了覆盖率与局部密集程度，先修订标签定义。五级类别能否稳定区分，依据样例规则、复标一致性和跨日期评价判断；单次模型混淆或无监督簇数不直接决定类别数。

“大部分轻度、小片重度”应怎样赋整图标签，本人已说明尚不清楚水利院的意图，继续作为需求确认项。在确认前保留原始图像和现有决定，优先准备样例与候选口径，暂缓按新猜测扩大重标。正式实现、训练和现有标签变更均未在本轮启动。

## 2026-11-19：重标完成后的改进路线

**当前路线：新五级标签E0已完成；按本人最新确认，在A100依次试CLOC、ConOrd、SOL，SOL首轮保留人工标签。SORD保留为经典有序参照，类别加权和平滑的交互作为实现诊断。** 本人已完成重标，因此冻结现有人工决定。混合画面的整图汇总规则仍按既有需求记录保留，不在这次训练中另定阈值。

同日，本人追问“是否陷入了局部细节错误”，提出着眼于高相关SOTA方法。复核后调整研究优先级：此前先修改权重、再依次尝试SORD/CDF的安排过于围绕现有实现展开；近期工作已经系统研究有序表征、非均匀等级边界与结构化标签不确定性。这些机制更直接回答本项目的研究问题。数学上的目标偏移仍是可检验事实，其实际影响通过配套诊断评价。

### 近期强方法的优先级

这属于经典的深度有序分类／有序表征学习问题。补查截至2026-11-19可确认的2025—2026年主会论文，筛选依据是五级人工分级、有限训练样本、相邻等级歧义和跨日期泛化。论文中的SOTA按各自任务、划分和指标理解；蓝藻上的优先级由任务相似度与同条件实验决定。

| 方法 | 学习什么 | 与本项目的关系和当前建议 |
| --- | --- | --- |
| [CLOC，CVPR 2025](https://arxiv.org/abs/2504.17813) | 用累计多间隔对比损失学习有序特征，同时学习不同相邻等级的间隔 | 膝骨关节炎、糖网病均为0—4级，任务相似度最高；建议作为第一项方法迁移 |
| [ConOrd，ICML 2026](https://proceedings.mlr.press/v306/lee26bd.html) | 按等级差对批内全部样本对连续加权，结合中心损失学习等级远近 | 近期强对照；与CLOC比较有序特征的不同建模方式 |
| [SOL，ICML 2026](https://arxiv.org/abs/2607.08103) | 用随机序关系及样本—等级中心关系建模带噪声的有序监督 | 与邻级不确定性相关；新E0与人工复核显示该问题后推进 |

CLOC的IDRiD实验训练图只有413张，具有小样本五级分级的参考价值；原文Table 1中Accuracy为73.79%、等级MAE为0.4078。它使用ResNet-50及两阶段训练，作者仓库当前提供损失实现和接入说明；迁移时需要补齐训练协议。原文Table 2还显示，强制扩大关键边界间隔会改变整体准确率，应先学习间隔，再依据实际代价讨论人工约束。

ConOrd在同一ViT-B、训练协议与kNN推理的CLAP2015对照中，MAE为2.461，CLOC的MMNP+CE为2.777，RnC为2.531（Table 4）。这为研究近期有序表征提供了直接对比依据。它的主要基准是年龄和图像／视频质量，五级水华仍需迁移验证；作者提供训练代码。

SOL的图像实验主要采用合成标签噪声，真实噪声实验采用文本回归。方法使用固定噪声分布和每轮更新的等级中心；附录E明确把实例／标注者相关分布留作未来工作。其纠错模块单独作为可选实验，人工标注库保持冻结。作者训练代码可访问。

三种方法都需要按原机制处理样本关系。CLOC明确要求每批至少两个等级、每等级至少两张图；ConOrd论文的年龄任务batch为128。当前E0的microbatch2与梯度累积6提供优化器层面的有效batch12，批内对比关系需要另行构建。适配应先核对显存、分级采样和真实参与对比的样本数，并记录与原协议的差异。

[SLACE，AAAI 2025](https://ojs.aaai.org/index.php/AAAI/article/view/34158)可作另一项较轻的强损失对照，其原论文主要报告表格基准；[NumCLIP，ECCV 2024](https://www.ecva.net/papers/eccv_2024/papers_ECCV/html/11339_ECCV_2024_paper.php)可连接现有图文骨干。[GoR，ICLR 2026](https://proceedings.iclr.cc/paper_files/paper/2026/hash/c6d8301d2235036e1d23081252158a79-Abstract-Conference.html)将有序预测改成自回归片段生成，动态分辨率是主要特点；当前只有五个固定等级，优先级低于直接适配的有序表征。GoR论文给出的GitHub地址本轮访问为404，代码状态待后续核实。

### 基础方法、分布监督与其他对照

以已有SORD等代表性工作为种子，向后追踪阈值方法，向前查找有序分布纠错与自蒸馏。本轮阅读SORD作者稿、CORAL/CORN作者摘要及实现文档、ORDAC和D3O的方法与实验段，以及2026年软标签实验综述的作者摘要。后者只采用作者公开摘要中的研究设计和结论，未作全文复现。

| 论文 | 具体机制 | 对本项目的用途 |
| --- | --- | --- |
| [SORD，CVPR 2019](https://rauldiaz.github.io/pdfs/sord_cvpr_2019.pdf) | 用等级距离构造软目标，继续使用分类网络和CE | 经典有序监督参照，五视图骨干及五分类输出可保留 |
| [Squared EMD，2016预印本／2017修订](https://arxiv.org/abs/1611.05916) | 通过类别间距离惩罚预测分布偏移 | 支持距离敏感目标；本项目先明确采用哪一种CDF公式 |
| [CORAL，PRL 2020](https://arxiv.org/abs/1901.07884)与[CORN，2023](https://arxiv.org/abs/2111.08851) | 把五级拆成四个阈值任务；CORAL共享输出权重，CORN通过条件概率链维持一致性 | 阈值输出模型的对照；CORN值得与软标签方法同时阅读 |
| [ORDAC，2025预印本](https://arxiv.org/abs/2509.02351) | 多折交叉训练，用折外预测调整每个标签分布的均值与标准差，并校正类别偏置 | 与本人11月16日提出的“两半轮流预测、查看疑似错标”接近；提供可复用的方法起点 |
| [D3O，2026预印本](https://arxiv.org/abs/2607.23575) | 视觉文本对齐、实例分布恢复、EMA教师与跨层CDF蒸馏，同时保留硬标签CE锚定 | 动态歧义监督的进一步研究参考；接入组件较多 |
| [Soft Labelling for Deep Ordinal Classification，TKDE 2026](https://www.uco.es/grupos/ayrna/publications/vargas2026soft/) | 作者在统一架构下比较损失、输出层与软标签策略，覆盖12个有序图像数据集 | 为实验设计提供依据：各因素存在交互，候选应在本项目同条件比较 |

CORAL/CORN有[作者PyTorch实现](https://raschka-research-group.github.io/coral-pytorch/)，ORDAC有[作者仓库](https://github.com/AlirezaSM/ORDAC)。D3O摘要仍写代码将公开，本轮检索未定位到可确认的作者实现，暂按论文候选管理。D3O采用CLIP ViT-B/16、224裁剪和batch64；本项目是SigLIP2、五视图512和microbatch2，训练行为与成本需要重新核验。原论文中的跨任务结果不作为蓝藻效果预期。

### 实现诊断：类别加权和固定文本

**类别权重会改变平滑目标。** 首轮旧划分训练来源的五级权重约为`[1.0459,1.0779,0.5740,0.8994,3.8162]`。代码先均匀平滑0.1，再将各目标维度乘对应类别权重；在单个轻度样本的CE项中，归一化后的有效目标约为`[3.15%,3.24%,79.43%,2.71%,11.48%]`。这是该CE项独立优化时的目标解释；实际模型还受到共享参数和辅助损失影响。轻度到重度相差两级，这份额外质量值得做诊断对照。

候选设计是对来源样本的整项损失加权：若Q的第y行是该类的目标分布，MixUp来源比例为t，则加权目标写作`(t * w) @ Q`，再与`log_softmax`计算损失。这样两个来源分别携带自己的权重，目标内的邻级比例保持原定义。当前E0按本人要求保留原配方；这项诊断单独成run，实际收益由实验判断。

**固定文本暂未显示清晰的轻中重结构。** 新E0文本原型已换成五级名称，未加入未经确认的面积阈值。实测余弦相似度为：轻／中0.9942、轻／重0.9961、中／重0.9953；轻／重甚至比轻／中更相似。后续先比较保留和关闭文本辅助项，并检查文本几何与标签序位的关系。D3O中关于文本有序结构的前提，需要在本项目实际文本和SigLIP2空间中单独验证。

### 后续实验建议

本人随后确认三个方法逐个试，并指定A100和分类v1.1。A0已按6∶2∶2新划分在R740完成21轮早停，B1完成36轮早停；至11月20日，B2、B3亦完成训练和双best验证。助手额外安排的普通CE对照暂停在16轮。比较采用相同数据来源、日期划分与图像预训练；实际源码、批内配对、阶段、推理、曝光预算和结果统一见[训练记录](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#a100有序方法串行比较)。共享骨干的迁移实验与原论文的基准复现分别记录。

| 实验 | 变化 | 要回答的问题 |
| --- | --- | --- |
| A0，已完成21轮早停 | 新人工标签与匹配文本；沿用旧正则化配方 | 重标后的原配方基线怎样，主要错误落在哪些等级与日期 |
| CE对照，暂停在第16轮 | 采用相同的有序采样，同样关闭正则与辅助项，仅用加权CE | 在共同训练条件下，序位目标相对普通分类带来多少收益 |
| B0，经典参照 | 用SORD式目标替换均匀平滑 | 简单序位监督可带来多少收益 |
| B1，已完成36轮早停 | CLOC有序表征及其配对采样、两阶段训练 | 学习非均匀等级间隔能否改善五级分类与跨日期泛化 |
| B2，已完成35轮 | ConOrd；保留中心项和训练特征库kNN预测 | 全样本对软序关系相对多间隔方案有何收益 |
| B3，已完成50轮 | SOL；保留人工标签、逐轮更新随机等级中心，关闭纠错模块 | 邻级不确定性建模能否改善新标签任务 |
| A1，实现诊断 | 仅将类别权重改为来源样本加权 | 损失交互在新标签任务中造成多大影响 |
| A3，距离项消融 | CE加CDF距离项 | 增加距离惩罚能否减少跨两级以上错误 |

本轮B1/B2/B3统一关闭文本及存在性辅助项、EMA、MixUp和均匀平滑，使用真实batch12。每轮覆盖全部2128个训练来源，并补足批内正负关系，首轮曝光为2556次；这些共同变化及方法特定的阶段、归一化和预测规则已写入训练记录。A1、文本消融仍是后续候选；SORD已在11月21日纳入v1.1.1八项损失正式队列，运行事实见[训练记录](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md#v111八项有序损失对照2026-11-21)。

11月19日检查修复批内重复来源后，本人确认按日期整组、兼顾五级分布的6∶2∶2，并要求Macro-MAE与Macro-F1双保存；新实验已从外部预训练统一重启。数据核查、五级分布、日期覆盖、源提交和回归结果统一见[训练检查记录](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#11月19日详细检查与划分候选)。

SORD目标可写为`Q[y,k] ∝ exp(-alpha * |r_k-r_y|^s)`。先使用0—4序位和固定距离形式，软化强度依据训练／验证选择，完整记录。先替换已有均匀平滑；同一次训练重复叠加两种平滑会使目标更软。所有图像统一生成的Q属于建模先验，人工单标签中没有额外的标注票数分布。

CDF候选写清公式：令`F_p(k)=sum_{j<=k} p_j`，使用`L_CDF=sum_{k=0}^3 (F_p(k)-F_q(k))^2`；总损失为原CE加`lambda * L_CDF`及相同辅助项。另一个可比较的距离是`sum |F_p-F_q|`，在单位间隔序位上对应一维Wasserstein-1。二者分别记录名称与公式。只固定类别顺序时，距离形式和相邻间隔仍是建模约定。

CE、SORD及输出五类概率的共同对照保留argmax。ConOrd等依赖特定预测规则的方法先保留其原推理，再单列统一分类头或解码的消融；解码规则的收益与训练目标的收益分别报告。若比较以等级绝对误差为代价的概率解码，可单列后验中位数方案。

选模现按本人要求分别保存验证Macro-MAE最低和Macro-F1最高的模型。五项主指标为Macro-MAE、MAE、QWK、跨两级及以上错误率、Macro-F1，保留Accuracy、逐类Precision／Recall／F1、混淆矩阵与重度低估数量；两套模型分别报告。新验证重度38张，仍需结合日期覆盖和具体错误解释波动。本人随后询问E0测试成绩并要求与CLOC比较，E0和CLOC分别于11月19日21:53、22:38完成固定双best的同709张原图测试。相同Macro-MAE选模标准下CLOC五项主指标更好；相同Macro-F1选模标准下E0的Macro-MAE、F1和QWK更好，MAE相同，CLOC跨两级错误较少。CLOC F1 best重度低估25/38张，需要在整体分数之外保留该错误结构。结果解释包含两套完整训练配方的差异；ConOrd、SOL与专家继续既定训练和验证选模，后续报告披露本次测试查看范围。全部测试指标、逐类结果和混淆矩阵统一见[训练记录](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#e0与cloc原图测试2026-11-19)。

### 11月20日：MAE与Macro-MAE的选模惯例

本人询问有序分类领域更常用MAE还是Macro-MAE保存最佳权重。本次抽查经典方法与当前迁移方法的论文、作者训练代码，**按验证MAE选best更常见**；这是代表性方法的抽查判断，范围为下表所列来源。

| 方法／来源 | 核实到的最佳权重选择规则 |
| --- | --- |
| [CORAL论文§4.3](https://arxiv.org/html/1901.07884#S4.SS3)及[作者Lightning示例](https://raschka-research-group.github.io/coral-pytorch/tutorials/pytorch_lightning/ordinal-coral_cement/) | 论文明确用验证MAE选择训练轮次；官方示例为`ModelCheckpoint(save_top_k=1, mode="min", monitor="valid_mae")` |
| [ConOrd作者train.py](https://github.com/cwlee00/ConOrd/blob/main/train.py#L132-L152)及[指标实现](https://github.com/cwlee00/ConOrd/blob/main/utils/util.py#L207-L211) | 验证集`val_mae`下降时保存；指标为全部验证样本绝对误差的均值 |
| [SOL作者train.py](https://github.com/cwlee00/SOL/blob/main/train.py#L371-L384)及[指标实现](https://github.com/cwlee00/SOL/blob/main/utils/util.py#L727-L743) | 验证集`val_mae`下降时保存；不同数据集分支的MAE均按样本平均 |
| [CLOC论文§4.2](https://arxiv.org/html/2504.17813#S4.SS2)与作者仓库 | 论文报告Accuracy和普通MAE，第二阶段10轮未改善早停；停止／保存所监控的具体指标未明确，公开仓库主要提供损失及接入说明，此项选模口径待补充 |

Macro-MAE已有[ISDA 2009评价论文](https://openportal.isti.cnr.it/data/2009/91979/2009_91979.preprint.pdf)的明确依据，目标是让不均衡有序数据中的各真实等级等权。其形式为先求每级MAE再对等级平均；[dlordinal](https://dlordinal.readthedocs.io/en/stable/metrics.html#dlordinal.metrics.amae)将同一定义称为AMAE。完全类别平衡时，Macro-MAE与普通MAE相同。

蓝藻当前验证集轻度253张、重度38张：普通MAE中这两级分别约占35.63%与5.35%，Macro-MAE中每级均占20%。同样跨一级的误差，每张重度图在Macro-MAE中的影响约为每张轻度图的6.66倍；只有38张重度也会使该类的逐轮表现更易波动。当前按Macro-MAE保存best体现类别等权的任务选择，与ConOrd／SOL作者普通MAE选模存在差异。若后续以论文普通MAE比较为主要目标，建议预先增加验证MAE best并统一应用到各方法；本轮既定双best协议继续由[训练记录](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#数据与评价)维护。

### 什么情况下继续ORDAC或动态歧义监督

如果新E0的错例主要集中在清晰的跨级误判，先处理损失目标、域偏移或可见证据；如果复核后仍有大量合理的邻级分歧，再推进实例相关的软目标宽度。可以把人工等级作为锚，结合训练内折外预测或EMA的一致性，估计每张图需要多大程度的邻级容忍。这是待验证假设，模型不确定性还可能来自罕见场景或训练不足。

采用ORDAC时，只在`expert_train`内部按日期／拍摄组划分折，验证与测试标签保持冻结。纠正后的分布保存为新实验监督，不自动回写人工标注库。先生成候选及查看错例，再决定是否需要训练内纠错；研究成本包括多个模型的训练与持续折外预测。

本人提出的两半轮流预测已有接近的先行工作。后续论文问题可以进一步聚焦：航拍成像变化与严重程度边界如何区分、怎样避免把少数重度样本向中间等级纠偏，以及有序表征与不确定性监督能否改善跨日期泛化。候选方法的迁移效果由本项目对照建立，研究贡献需要相应的问题证据和机制验证。

### 与现有MAE的连接：11月20日真值矩阵建议

本人要求三个专家完成后继续MAE，并重新研究真值矩阵的指标。这里MAE指项目的专家路由系统；下文的等级MAE是分类误差指标。方案为**用绝对等级误差作为矩阵主目标，按类别平衡训练路由，RPS作为概率质量对照**。11月20日已实现并通过CPU及真实GPU短流程；三个专家均已训练完成，正式矩阵与路由的实时状态统一见[训练记录](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#11月20日真值矩阵与有序路由)。

这属于代价敏感的多专家选择。[ICML 2024的Regression with Multi-Expert Deferral](https://proceedings.mlr.press/v235/mao24d.html)研究了固定预测器后的两阶段路由，允许有界损失及依赖样本、标签的专家代价，为以任务代价定义路由提供依据。以下矩阵与回归方案是面向本项目的适配建议；论文的替代损失与一致性保证有其具体条件。

#### 主矩阵：每张图、每个专家错了几级

令`a_ie = argmax_k p_ie(k)`，保持当前三个专家实际部署的分类解码；矩阵每格保存`C_ie = |a_ie-y_i|`，取值0—4，越低越好。若沿用“分数越高越好”的三输出头，可训练等价效用`S_ie = 1-C_ie/4`并按预测分数最大选择专家。路由只读取RGB，真值仅用于离线制表。

例如真实等级4，三个专家分别预测3、2、0：

| 专家预测 | 当前正确性目标 | 等级代价C | 等价效用S |
| --- | ---: | ---: | ---: |
| 3 | 0 | 1 | 0.75 |
| 2 | 0 | 2 | 0.50 |
| 0 | 0 | 4 | 0.00 |

三个专家全错时，等级代价仍保留选择依据。两专家同为最小代价时保留并列，不强制生成唯一专家标签。等级单位间隔沿用现有评价约定。

| 候选目标 | 对本项目的用途与取舍 |
| --- | --- |
| 正确性0/1、TCP=`p(y)` | 保留旧路由对照；正确性只有完全命中与未命中，TCP只读取真值类别的概率 |
| 绝对等级误差`abs(a-y)` | 主目标；直接对应最终输出等级的MAE，训练时类别等权可对齐Macro-MAE |
| RPS，累积概率平方差 | 连续的有序概率质量评价；作为矩阵附加字段和后续单独对照 |
| 概率加权距离`sum_k p(k)*abs(k-y)` | 描述按该分布随机取类别时的平均距离；与实际argmax输出的误差可能给出不同专家排序 |
| QWK、Macro-F1 | 依赖整批混淆统计，保留为最终系统评价与选模指标 |

**Macro-MAE通过类别权重进入训练。** 在单图单专家层面仍使用绝对等级误差；路由训练按真实类别加权`w_y ∝ 1/n_y`，频次仅统计路由训练的唯一来源，并使训练图平均权重为1。矩阵保留原始C，样本权重另存。完整目标可用`mean_i w_yi * mean_e (s_e(x_i)-S_ie)^2`：均方误差拟合类别加权后每位专家的条件平均效用，选择最大者；参数共享与有限数据下的实际收益由验证确认。

#### RPS保留完整概率信息

对五级概率，`F_p(t)=sum_{k=0}^t p(k)`，`RPS=(1/4)*sum_{t=0}^3 (F_p(t)-1[y<=t])^2`，范围0—1，越低越好。[Galdran的有序概率指标研究](https://arxiv.org/html/2309.08701#S2.SS2)给出定义及proper scoring rule性质，同时讨论其局限与sa-RPS变体。

RPS与部署等级误差可能偏好不同专家。例如真值2，A的概率为`[0,0,.49,.51,0]`，预测3、绝对误差1、RPS为0.065025；B为`[.49,0,.51,0,0]`，预测2、误差0、RPS为0.12005。因此首轮主目标先对齐最终等级代价，RPS用于观察概率分布质量，收益明确后再比较独立的RPS监督版本。重度低估与跨两级错误继续单独统计；增加低估惩罚的幅度需有任务成本依据。

#### QWK与平方等级代价的用途

本人随后询问使用QWK是否更好。**QWK适合评价最终分级系统；真值矩阵值得增加平方等级代价作为独立对照。** QWK全称Quadratic Weighted Kappa，中文为二次加权Kappa。它结合等级距离和随机一致性校正：令O为真实与预测的混淆计数，E为保持真实与预测各自的边际分布不变且二者相互独立时的预期计数，`w_ij=(i-j)^2/16`，则`QWK=1-sum(w*O)/sum(w*E)`。1表示完全一致，0表示与该随机基准相当，负值表示更差；越高越好。错一级、两级、四级的平方惩罚之比为1∶4∶16。[官方Kappa定义](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.cohen_kappa_score.html)与[WKLoss公式](https://dlordinal.readthedocs.io/en/stable/losses.html#dlordinal.losses.WKLoss)给出依据。

矩阵可另存`C2_ie=(a_ie-y_i)^2`，范围0—16，沿用同样的RGB路由回归工程。对某张已知真值的图，平方变换保留各专家的距离排序和并列关系，扩大不同距离的代价差；在多图训练与条件期望预测时会更强调跨大级的错误。QWK还包含随整个系统预测分布变化的分母，直接以C2监督对应平方等级风险，完整QWK仍需在整组预测上计算。QWK对等距离的高估和低估使用相同权重，也未保证五个真实等级等权；重度低估数量、Macro-MAE与逐类召回继续保留。

具体建议保持原有绝对等级代价为首个路由参照，增加平方等级代价版本，统一用验证QWK、Macro-MAE、跨两级错误率及Macro-F1比较。若直接优化QWK，可研究已有的可微Weighted Kappa loss；它需要整批类别分布归一化，训练批次、软路由与最终硬选择之间的差异应另作验证。现已提供`rank_mae`／`rank_mse`两种代码入口，首轮启动`rank_mae`，双best协议保持。

#### 代码适配与验证

最初核查源码`c4e7090`的`src/cyanobacteria_mae/classification_mae.py`，确认已有每位专家的完整五类概率、预测、正确性及存在性概率，可直接由此计算新代价。旧目标为正确性BCE加0.1倍TCP均方误差。以下三处已在`be375fb`完成适配，旧目标保留为独立入口：

1. 矩阵增加绝对／平方／有符号等级误差、跨至少两级标志、重度低估标志与RPS，保留图像对应关系与权重来源。三专家池保持不变，冻结验证选出的专家后生成矩阵。
2. `fit_siglip_router`的等级代价预热保留专家代价存在差异的图，纳入有优劣区别的全错样本；全量阶段保留全部样本。第一版只拟合等级效用，TCP辅助权重为0。
3. 接入验证Macro-MAE最低／Macro-F1最高双best，完整轮恢复保留两套状态。按五项主指标、逐类结果及低估结构报告，并增加`routing_regret = C_i,chosen-min_e C_ie`的样本平均与按真实等级等权平均；同时给出逐图最小代价oracle和验证选出的固定单专家参照。oracle是同一专家池、绝对等级代价口径下的下界。

另外修正旧形态分类的类别名、存在性真值硬编码与场景／原图输入范围。CPU回归、真实图片两阶段训练、双导出独立加载及单专家在线预测均通过，具体来源与工程记录见[有序路由实施](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#11月20日真值矩阵与有序路由)。

#### 路由训练数据：沿用现有训练来源

`router_train`是训练RGB路由器的数据视图：三个专家学习“这张图属于哪个等级”，路由器学习“这张图交给哪个专家预期代价更低”。专家与路由的参数分别优化；路由的监督目标取决于冻结专家的输出。路由仍用外层验证来选权重。

11月20日本人明确允许专家与路由共享训练来源，因此本轮复用[6∶2∶2协议](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#11月19日详细检查与划分候选)中全部2,128个训练来源，三场景×三强度共19,152张图。冻结专家为这些图生成训练内代价，外层验证710来源用于选模，测试709来源用于冻结后的路由系统报告；三组来源及拍摄日期保持隔离。协议明确记录`router_expert_source_overlap=true`，不做交叉验证。

训练内专家误差可能随来源熟悉程度而偏低；本轮保留这一数据性质，并通过外层独立来源评价整套系统。相关机制可参照[scikit-learn官方Stacking说明](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html#sklearn.ensemble.StackingClassifier)。此前提出的训练内按日期折外预测需要重训多套专家；它保留为未来独立对照，已撤回“必须补齐独立路由来源才能启动”的前提，本轮按本人确认直接推进。
