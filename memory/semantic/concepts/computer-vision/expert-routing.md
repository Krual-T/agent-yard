---
type: ResearchReport
title: 分类专家路由相关工作与改进方案
description: 调研MixQualNet、动态分类器选择与多专家Learning to Defer；相对代价冻结头对照已完成，场景组监督与pooled通用候选待验证
status: draft
tags: [cyanobacteria, classification, routing, mixture-of-experts, literature-review]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:15+08:00"
sources:
  - resource: /episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md
    title: 20号冻结权重的失效分析、v1.1.2重计分、概率融合与四候选上限
  - resource: https://arxiv.org/html/1703.08119
    title: Dodge与Karam，Quality Resilient Deep Neural Networks，2017；分退化专家、分组权重监督与hard／soft mixture原文
  - resource: https://doi.org/10.1109/TIP.2018.2855966
    title: Dodge与Karam，Quality Robust Mixtures of Deep Neural Networks，IEEE TIP 2018，MixQualNet
  - resource: https://arxiv.org/html/1811.00217
    title: Cruz等，META-DES.Oracle，Information Fusion 2017；2018年上传的公开全文
  - resource: https://cs.nyu.edu/~mohri/pub/tdef.pdf
    title: Mao等，Two-Stage Learning to Defer with Multiple Experts，NeurIPS 2023
  - resource: https://arxiv.org/html/2604.27723
    title: Cortes等，Optimized Deferral for Imbalanced Settings，ICML 2026；MILD正文及图像专家构造附录
  - resource: https://proceedings.mlr.press/v306/cortes26b.html
    title: MILD的ICML 2026正式出版记录
  - resource: https://proceedings.mlr.press/v206/verma23a.html
    title: Verma等，Learning to Defer to Multiple Experts，AISTATS 2023；一致损失、置信校准和图像分类实验
  - resource: https://people.eecs.berkeley.edu/~xdwang/projects/RIDE/
    title: Wang等，RIDE，ICLR 2021；作者项目页与官方代码入口
  - resource: https://deslib.readthedocs.io/en/latest/modules/des/meta_des.html
    title: DESlib官方META-DES实现文档；该实现对应META-DES系列，不等同完整META-DES.Oracle
---

# 分类专家路由相关工作与改进方案

2026年11月22日，汤少坤在讨论20号分类路由及v1.1.2重计分后，要求调研类似分类专家路由及解决办法。首次检索以图像分类、退化专项专家、冻结专家的第二阶段路由为主，阅读原文的方法、实验和适用条件，并补算已有冻结预测。随后本人要求先试相对代价监督，已完成[三种子冻结头配对对照](/semantic/entities/projects/cyanobacteria/experiments/router-relative-cost-v112.md)。

**类似方法已有明确先例。最接近当前场景专家设计的是MixQualNet；固定专家后的选择目标可参考多专家Learning to Defer。相对代价的小路由器对照已完成，三组种子均有小幅收益；详细结果见实验记录。pooled作为通用候选仍待单独验证。专家共同错误仍占多数，后续提高上限需要改善专家本身的能力和互补性。**

## 1. 已有工作怎样做

| 工作 | 训练与选择依据 | 与当前任务的关系及边界 |
| --- | --- | --- |
| [Quality Resilient DNN／MixQualNet](https://arxiv.org/html/1703.08119)，2017预印本；[IEEE TIP 2018期刊版](https://doi.org/10.1109/TIP.2018.2855966) | 分别训练干净、噪声、模糊分类专家；按退化类型×强度优化共享融合权重，再训练小RGB gate预测权重 | 最接近暗光、低对比、反光专家。原文比较hard top-1与soft mixture，测试不提供退化标签；细节依据2017公开全文 |
| [META-DES.Oracle](https://arxiv.org/html/1811.00217)，Information Fusion 2017 | 元分类器预测各分类器在当前样本上是否胜任；结合局部表现、概率及输出行为等特征，动态选择并加权 | 支持根据表现学选择、重点处理低共识样本。原实验使用传统分类器池，使用全池输出有额外计算成本 |
| [Two-Stage Learning to Defer with Multiple Experts](https://cs.nyu.edu/~mohri/pub/tdef.pdf)，NeurIPS 2023 | 先训练预测器，再学习选择函数；为多专家代价设计代理损失并进行一致性分析 | 可作为冻结专家后训练gate的参照。原式包含基础预测器选项，迁移为纯专家选择需按实际动作空间调整 |
| [MILD](https://arxiv.org/html/2604.27723)，[ICML 2026](https://proceedings.mlr.press/v306/cortes26b.html) | 将多专家选择转为代价敏感学习，用专家相关margin处理强势专家占优 | 适合检查路由忽略少数专长专家。图像实验的专长按类别构造，包含合成专家与子集训练专家；退化场景专家仍需另验 |
| [Learning to Defer to Multiple Experts](https://proceedings.mlr.press/v206/verma23a.html)，AISTATS 2023 | 研究softmax／OvA路由损失、专家正确概率校准及多专家查询 | 有星系与皮肤病变分类实验，提醒检查置信校准。当前sigmoid效用MSE与论文OvA损失分别解释 |
| [RIDE](https://people.eecs.berkeley.edu/~xdwang/projects/RIDE/)，ICLR 2021 | 共享骨干联合训练多个专家，以分布相关多样性损失提高互补；疑难图追加专家并组合输出 | 用于改善专家池和按需追加计算。原任务是长尾识别，架构及计算方式与三独立专家top-1不同 |

MixQualNet的一个实用发现是：同一退化类型、强度下，各图片的最优权重变化较大，逐图预测困难；作者用组内共享权重稳定监督，并用专家未用于拟合的验证数据求组权重。对本项目的迁移应使用外层训练内部的校准划分，保留现有外层验证集评估。[原文§3](https://arxiv.org/html/1703.08119)

可复用代码包括[DESlib的META-DES](https://deslib.readthedocs.io/en/latest/modules/des/meta_des.html)、[AISTATS 2023官方Multi_L2D](https://github.com/rajevv/Multi_L2D)和[RIDE官方实现](https://github.com/frank-xwang/RIDE-LongTailRecognition)。已核对论文／作者页链接，尚未在项目环境中运行。DESlib对应META-DES系列；没有核实MILD与MixQualNet的官方代码入口。

## 2. 当前证据怎样决定修法

冻结权重、标签、数据范围及完整数值统一保存在[诊断报告§3.3—3.4](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md#33-同一批旧预测按v112冻结标签重计分)，本页仅据其选择方向。

- **相对监督集中在少数样本。** 原训练矩阵79.17%的图三专家代价相同；全量阶段的MSE继续下降，验证很早达到最佳。优先比较如何分配排序监督及模型容量。
- **场景可用作稳定线索。** 按v1.1.2重计分，已知场景选同名专家的F1与现有路由接近，Macro-MAE更低。场景能提供参照；组内还存在表现差异。
- **通用模型具有额外覆盖。** pooled答对了一部分三专家全错样本，加入候选后选择上限提高。这个变化支持四候选对照。
- **直接等权融合的收益较弱。** 本轮三／四模型等权融合均低于pooled。学习融合权重和概率校准留作后续问题。
- **多数现有错误来自专家共同失败。** 仅优化gate时，上限由固定专家池决定；提高上限需要新增或改进能解决这些样本的专家。

## 3. 路由依据怎样选

**建议用真实任务代价确定“怎样选更好”，用场景、强度和视觉内容提供可泛化的判断线索。** 场景与最佳表现可以服务于同一个目标。

第一种低成本参照是先训练小模型估计场景与强度，再用各组的实际验证代价确定专家或混合权重。组内策略依据各专家的实测表现确定；对真实混合退化也需另作验证。第二种参照直接学习当前图上各专家的相对代价。先分别比较两种监督，确认各自收益后再考虑多任务或残差组合。

现有MSE在容量和学习充分时可对齐条件期望代价，继续使用有数学依据。当前要检验的是有限来源、有限优化预算下，相对代价监督是否更容易泛化。

以下是本次提出的简化对照，**属于项目适配提议**；MILD的原式另见下文：

```text
C_j = |专家j预测等级 − 真值| / 4
r_j = max_k C_k − C_j
q = softmax(gate(x))
L = −α_y Σ_j r_j log q_j
```

`α_y`沿用类别权重。所有专家代价相同的样本权重为零；存在差异时，较好专家获得正权重，并保留并列较好候选。若实现为归一化软标签，样本损失还需乘`Σr_j`，才能保留上述目标。

该目标下的理想排序满足`argmax_j E[α_y r_j|x] = argmin_j E[α_y C_j|x]`，因为`E[α_y max_k C_k|x]`对各专家相同。这给出代价排序依据，实际收益仍取决于特征与泛化。它直接面向错级代价；Macro-F1需独立评估。

MILD原式使用`r_j = Σ_{k≠j} C_k`及专家相关margin。只有统计出专家最优／并列最优分布，并发现专长专家被系统性忽略后，才优先加入这项对照。选择次数本来就可能不均衡，评估应看误选代价与各等级表现。[MILD §5.3与附录C.1](https://arxiv.org/html/2604.27723)

## 4. 建议的最小实验顺序

| 顺序 | 固定什么、比较什么 | 结果怎样影响下一步 |
| --- | --- | --- |
| 1. 三候选小gate | 固定专家权重、标签、384特征、头结构及预算；比较原效用MSE、上述相对代价目标、场景×强度组监督。先用冻结骨干＋线性头／小MLP | 相对代价与MSE的三种子对照已完成，见[实验记录](/semantic/entities/projects/cyanobacteria/experiments/router-relative-cost-v112.md)；场景组监督、全量解冻和追加轮次随后再决定 |
| 2. 加入pooled | 复用第1步较好的设定，单独增加pooled为第四候选，重新生成四列代价 | 检验通用候选的覆盖能否转化为实测收益。部署仍可由RGB gate选择后只运行一个分类模型 |
| 3. 根据失败切片改专家 | 检查共同错误、各专家独有正确及跨等级严重错误；再选择标签边界、视野、训练方法或异质模型的一项改变 | 以共同错误减少、Oracle改善及整体代价判断新专家的价值；多样化需同时保住分类能力 |

若以上仍表现为训练好、验证弱，再做监督来源的小对照：在外层训练内部按来源／日期留出，比较训练内代价与样本外代价。严格样本外需要共同E0及专家微调均未见该来源；仅微调留出应标为较弱对照。来源复用是原实验已经批准的协议，此建议用于定位偏差，不改变该授权，也不要求先完成全量交叉拟合。

允许多模型推理时，可继续比较校准后的加权融合、top-2或疑难图追加专家。使用所有专家置信特征需要运行对应专家，必须计入成本。此类融合的可输出类别还可能超出已有专家的top-1，需单独计算参照上限。

## 5. 比较范围

使用v1.1.2标签研究旧权重时，训练和验证代价矩阵都须按该版本重建。首次调研只重计分已有验证输出；随后相对代价实验已统一更新两部分标签并训练冻结特征gate。正在进行的NIMA实验使用概率分布与EMD目标，其专家池需要另算上限和互补性。

实验同时报告Macro-MAE、Macro-F1、跨至少两级错误、关键差异图上的路由regret及推理开销。第1步在共同冻结特征条件下重新建立MSE参照，避免把不同骨干训练方式的变化混入损失比较。外层验证保持同一来源和日期划分，校准或组权重只在外层训练内部拟合。当前验证已用于多轮开发；最终选定方案应再用未参与选择的测试集确认，并按来源／日期处理九变体的相关性。
