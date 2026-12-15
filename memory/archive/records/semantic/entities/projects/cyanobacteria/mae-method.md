---
type: Method Record
title: 蓝藻 MAE：样本构造、监督与课程演变
description: 从逐图专家表现到路由训练，区分二值与六类分割、NIMA正式路由和日期折外小试的课程、监督、输入与选模
tags: [cyanobacteria, mae, routing, curriculum-learning, supervision]
aliases: [MAE方法细节, MAE样本构造, MAE课程学习, MAE真值矩阵]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:25:39+08:00"
sources:
  - resource: /semantic/entities/projects/cyanobacteria/segmentation.md
    title: 11月29日DeepLab原图E0与四组训练、完整系统对照
  - resource: /episodic/2026/11/29/experiments/cyanobacteria-deeplab-mae-diagnostics.md
    title: DeepLab课程矩阵、缺失类零分与冻结编码器场景探针
  - resource: /episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md
    title: 六类专家与混合基线的共同初值、800步训练及逐场景比较
  - resource: /episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md
    title: 六类真值矩阵、分差监督、两阶段课程与1024×768整图路由
  - resource: https://www.mdpi.com/2079-9292/15/2/407
    title: Okran等：折外逐图IoU软监督与Top-K专家融合
  - resource: https://arxiv.org/html/2203.13591v1
    title: CoTTA原论文的持续测试时更新、平均教师预测与随机恢复机制
  - resource: https://github.com/qinenergy/cotta/blob/main/cifar/cotta.py
    title: CoTTA作者实现中的教师EMA、条件增强平均和随机参数恢复
  - resource: /episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md
  - resource: /episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md
  - resource: /episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md
  - resource: /episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md
  - resource: /episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md
  - resource: /archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-severity-v111-nima-experts-router-20261121/router_nima_emd/history.json
    title: 11月23日只读核对的正式路由逐轮样本数与选模记录
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-severity-v111-nima-experts-router-20261121/router_nima_emd/matrix_manifest.json
    title: 矩阵覆盖、专家权重、训练来源复用和实际源码版本
  - resource: git://cyanobacteria_mae/652a8bbf622db13d26850f4407456fe8f06a34cd/src/cyanobacteria_mae/classification_mae.py
    title: 正式NIMA路由的效用公式、热身筛选、加权MSE与两阶段训练
  - resource: git://cyanobacteria_mae/594110218912af57708e67691a3e0c2020a2cd49/scripts/fit_nima_date_pilot.py
    title: 日期折外小试固定特征、65%抽样、重要性校正和残差训练
  - resource: git://cyanobacteria_mae/594110218912af57708e67691a3e0c2020a2cd49/scripts/report_nima_date_pilot.py
    title: 场景默认专家与阈值改选的实际规则
  - resource: git://cyanobacteria_mae/594110218912af57708e67691a3e0c2020a2cd49/src/cyanobacteria_mae/models/components/classification_router.py
    title: 分类路由整图预处理、768维特征及末两块解冻
  - resource: conversation://codex/01a2063d-e4cf-7690-a514-cbe4d6cccec5
    author: human:tang-shaokun
    title: 11月23日讨论MAE方法细节、CoTTA候选及研究卡点时回看相近文献的用法
---

# 蓝藻 MAE：样本构造、监督与课程演变

本页把各轮实验中的方法连接起来，回答一条MAE训练样本如何生成、路由具体学什么、课程后来怎样变化。11月23日整理后的总览偏重结果和版本，汤少坤进一步指出课程、样本构造与实现细节逐渐淡化；这里结合旧实验、冻结源码及正式训练日志补齐方法入口。成绩与停止理由仍由[实验总表](/semantic/entities/projects/cyanobacteria/experiments/catalog.md)及各实验页维护。

## MAE中的三个训练对象

本项目的MAE根据输入图片选择一位专家完成分类或分割。三个场景专家分别学习暗光、低对比、反光浪纹；pooled是在全部场景联合训练的独立单模型对照。训练专家、生成专家表现矩阵、训练路由是三个独立步骤。

离线构造监督时，对同一张图运行三位冻结专家，并借助人工真值计算各自表现。路由以RGB图像或其特征为输入，学习这些表现之间的关系。实际推理先计算路由分数，再调用所选的一位专家；真值及另外两位专家的结果用于离线监督与评价。

## 一条MAE样本怎样构造

先对独立原图按日期划分集合，再生成场景变体。同一来源的三个场景、各三档强度共九个变体继承同一集合，场景名、强度和源图日期随样本保留。专家训练只读取自己的场景；路由训练覆盖三个场景。当前各版来源与划分见[数据页](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md)。

| 步骤 | 每条记录保留什么 | 在训练中的作用 |
| --- | --- | --- |
| 原图与人工真值 | source_id、采集日期、集合、标签版本，以及分类等级或分割掩膜 | 确定来源隔离和评价标准 |
| 场景变体 | image_id、RGB路径、场景、强度、增强种子、参考图来源 | 确定本次路由面对的具体输入 |
| 三专家离线推理 | 每位专家的概率／预测，或像素混淆计数与IoU；记录所用权重 | 在同一张图上比较专家 |
| 监督目标 | 三项效用或代价，必要的两两差值、类别权重、课程筛选结果 | 决定路由学习的信号 |
| 路由输入 | 按本轮预处理得到的图像或固定特征 | 训练选择头，部分正式方案同时微调编码器 |

因此，三项专家分数属于同一条样本的监督向量。原图的九个场景变体形成九条相关样本，每条都包含三位专家的表现。

### 九个场景变体怎样生成

增强也有版本。10月4日分割机制版由`mechanism_transforms.py`生成，输入RGB、强度、随机种子与训练参考，保持像素几何；掩膜按一致尺寸最近邻缩放。每来源、每机制的弱中强三档共用种子和参考，逐图参数保存在`samples.jsonl`。

| 10月4日机制版 | 生成方式 | 弱／中／强主参数 |
| --- | --- | --- |
| 低照度与噪声 | 曝光衰减，加入shot/read噪声与12-bit量化 | EV −0.65／−1.20／−1.80；shot scale 0.00010／0.00022／0.00045；read std 0.00030／0.00060／0.00100 |
| 藻水弱分离 | 平滑基底和细节分解，迁移训练参考的低频颜色统计，保留局部亮度细节 | 迁移强度0.30／0.58／0.84；色度细节保留0.98／0.95／0.90 |
| 局部反光 | 柔边区域叠加1800个多尺度、近同向的随机耀斑 | 峰值混合0.38／0.62／0.82；长轴sigma为图像短边0.1%—1.2% |

这版使用12张训练参考，完整筛选与生成入口见[机制增强记录](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md)。更早10月2日的[三场景配方](/episodic/2026/10/02/experiments/cyanobacteria/segmentation/THREE_SCENES_V1.md#场景与增强配方)使用了另一组曝光、通道缩放及反光参数，应按日期回查。正式NIMA分类复用其已有场景缓存，低对比的四个参考来源已核对均属分类训练集；生成配方和参考归属见[正式运行记录](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md)及[导出审计](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md)。

### 各轮矩阵覆盖范围

| 实验 | 生成路由监督的训练图 | 开发验证图 | 监督来自谁 |
| --- | ---: | ---: | --- |
| 二值分割V1标准划分 | 821来源×9＝7,389 | 186来源×9＝1,674 | 固定三位分割专家的逐图前景IoU及混淆计数 |
| 六类分割v1.6 Fold 0 | 217来源（19日）×9＝1,953 | 43来源（3日）×9＝387 | 三位冻结双头专家的逐图6×6混淆矩阵及含背景六类mIoU |
| NIMA v1.1.1正式路由 | 2,128来源×9＝19,152 | 710来源×9＝6,390 | 正式三位NIMA专家按Macro-MAE选出的权重 |
| 单次日期折外小试 | 460来源（8日）×9＝4,140 | 同一外层6,390 | 样本内／严格折外两组三位临时教师；外层仍用正式三专家输出 |

二值分割、11月28—29日六类分割和NIMA正式路由均复用专家的训练来源生成监督。六类分割的共同初值分两轮：11月28日DINOv2四组从相同的公共预训练骨干与新双头初值起步，各训800次成功更新；11月29日DeepLab先在217张原图上训800步E0，再从入选的第640步教师初始化四组，各训800步。两轮均用919张未标图参与分割半监督、用有人工评分的1,953张变体生成路由监督。架构、E0阶段和物理批量随各轮分别保留。[DeepLab条件及系统成绩](/semantic/entities/projects/cyanobacteria/segmentation.md#六类-deeplab先训原图再分四组)

日期折外分类小试专门改变教师是否见过目标来源及日期；严格教师从公共预训练开始，以隔离通过共同原图初始化间接见到目标图的路径。完整分组见[折外协议](/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md#两套教师只交换哪些来源)。

## 路由学到的分数是什么

**二值分割。** 记三专家的逐图前景IoU为q。主要方案按三对专家的IoU差加权排序损失：每一对使用绝对分差作为权重，并鼓励表现更好的专家获得更高路由分数。若三者为90／89／80，三对权重依次为1／10／9；90与89接近，80与前两者的差距更大。归一化使用当前训练阶段的固定平均权重和，保留跨样本的代价大小。后续并列方案仅在前景IoU精确相同时，用背景IoU补充该对的监督。[公式及课程分析](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_ANALYSIS_20261007.md)、[并列对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md)

**五级分类v1.1。** 由预测等级与真值的距离定义效用：`u_j = 1 - abs(pred_j-y)/4`。路由为三位专家各输出一项得分，经sigmoid后以类别加权MSE拟合三项效用。该目标保留三专家全错但错距不同的样本。[原始实验](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#11月20日真值矩阵与有序路由)

**NIMA v1.1.1正式路由。** 使用完整五级概率分布：沿0—4级取累积概率，与真值所在等级的单点分布比较，`D_j = sqrt(mean((CDF(p_j)-CDF(one_hot(y)))²))`，`u_j = 1-D_j`。路由损失为`w_y × mean_j((sigmoid(z_j)-u_j)²)`，类别权重由唯一训练来源的频次计算，TCP辅助权重为0。专家本身优化NIMA-EMD，路由用该距离构造效用、再优化MSE；两处训练目标在实现中分别定义。[正式配方](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md)

**六类分割v1.6的监督。** 11月28日沿用二值版三对专家按分差加权的排序损失，将逐图效用换成含背景六类mIoU；相等时该对权重为零。矩阵额外保存严格水面五级分数，用于核对评价取舍。把逐图规则换成“严格五级优先、精确并列再看背景”后，赢家在训练86／1,953、验证10／387张上发生变化。各规则及其成绩随实验分别保留。[矩阵与监督核对](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md#与二值训练的配置核对)

## 课程具体怎样变化

样本课程控制先用哪些图、何时扩展；冻结和解冻控制更新哪些参数。早期方案将这两件事放在相同阶段边界，后续实验分别改变过它们。

| 阶段／方案 | 先训练哪些样本 | 随后怎样扩展 | 编码器与目标 |
| --- | --- | --- | --- |
| 早期分割课程 | 按第一名与第二名IoU差，在各赢家组中取正分差最大的前50% | 第二阶段使用全量训练图 | 先冻结编码器，再解冻末端；后续使用pairwise代价监督 |
| 10月7日分割新课程 | `max(q)-min(q) ≥ 0.05`，共3,378／7,389图 | 第二阶段全量7,389图 | 官方SigLIP2起点；pairwise／cost CE独立对照 |
| 分割low_lr与并列补背景 | 沿用range≥0.05的easy子集，固定训练头5轮 | 全量训练12轮 | 微调最后两块，编码器lr1e-6、头lr1e-4；并列方案两阶段共用修订后的pairwise |
| 六类分割v1.6 DINOv2路由，11月28日 | 含背景六类mIoU的range≥0.05，1,618／1,953图，训头5轮 | 全量1,953图训练12轮 | 官方SigLIP2与新头，末两块微调；沿用两两分差加权排序损失 |
| 六类分割v1.6 DeepLab路由，11月29日 | 同一分差规则，1,512／1,953图，训头5轮 | 全量1,953图训练12轮 | 同类整图SigLIP2课程与排序损失；矩阵来自本轮DeepLab三专家 |
| NIMA v1.1.1正式分类路由 | 只要求三项训练效用不全相等，实际18,646／19,152图，5轮 | 全量19,152图，12轮 | 先冻结SigLIP2，再解冻末两块及末端归一化／池化；类别加权MSE |
| 最近日期折外小试G1／G2 | 全部4,140目标图，自然打乱 | 同一集合固定12轮 | 固定特征，只训练768→128→3小头；类别加权MSE |
| 最近日期折外小试G3 | 从全部目标图中有放回抽样，高分差前25%的图占65%期望抽样量 | 12轮沿用相同抽样规则，每轮抽N个实例 | 固定特征，场景先验加残差；Expected Regret及残差惩罚，并按抽样概率校正 |

早期top2课程遗漏了313张训练变体：前两名分差小于1点，最好与最差却相差至少5点。range课程让这类“两个都可以，但第三个明显差”的图进入第一阶段。这段具体修改和当时的比较见[课程实验](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md)。

11月23日只读核对正式NIMA路由的冻结代码与`history.json`：前5轮每轮确实使用18,646张，后12轮每轮19,152张。热身已经覆盖97.36%的训练变体，样本集合的变化主要是补入训练效用相同的506张；这轮的主要阶段变化是解冻编码器。该事实对应“分类课程筛选已变弱”的判断，性能影响仍需独立的同配方课程对照。

该数量按训练代码中的float32效用判断和实际日志记录；直接对JSON序列化的EMD数值判等，会得到不同的同分样本数。复核筛选时应沿同一数值计算路径。

最近G3强调高分差图的抽样频次，整个12轮采用相同分布，属于固定的加权采样安排。其训练没有沿用早期先easy子集、再全量并微调编码器的阶段流程。

11月29日DeepLab的冻结矩阵诊断进一步发现，缺失水面等级的微量误报会让额外零分进入单图均值，影响专家排序和课程门槛；具体定义统一见[单图路由监督与整集评分](/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md#单图路由监督与整集评分2026-11-29)。同轮另做纯场景探针：固定SigLIP2编码器，以1,953张图的生成场景标签和交叉熵只训5轮头，种子42，取末轮；预测场景后直接选择同名专家。它沿用原三位分割专家的像素计数，未训练或推理分割模型，完整小试用时68秒。该探针单独检验场景信号的作用，条件与成绩保留在[诊断记录](/episodic/2026/11/29/experiments/cyanobacteria-deeplab-mae-diagnostics.md#表-3场景探针与原路由对照)。

## 最近G3怎样从场景直连改选

固定SigLIP2图像特征上，先用合成场景标签拟合岭回归探针，得到三项场景分数s，默认专家为`argmax(s)`。正式NIMA路由预热前的公共SigLIP2特征缓存被复用，教师的五级标签训练边界另按折外协议检查。

残差小头为768→128→3，隐藏层ReLU、dropout0.2，最后输出层权重与偏置初始化为0；组合分数`z = αs + Δ(x)`，α＝1。开始训练时，选择与场景探针相同。定义每位专家的遗憾代价`r_j = max(u)-u_j`，优化`w_y × sum_j(softmax(z)_j × r_j) + 0.05 × sum_j(Δ_j²)`。

高分差按三项效用的最大值减最小值排序，前四分之一占65%期望抽样量；每图总损失除以`N × 实际抽样概率`，同时校正遗憾与残差惩罚。训练12轮，AdamW，lr1e-3、wd1e-4、batch64，cosine降至1e-4；三个配对种子为42／43／44。

阈值及G4结构在目标8日内部按6日训练、2日调节后确定，再用8日全目标重训。推理时在默认场景专家之外找最高分候选，只有“候选分数−默认专家分数>δ”才改选；关闭改判则直接沿用场景专家。外层另保存全阈值曲线及最佳点，作为探索分析。正式成绩仍以[日期折外实验](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)登记的预设口径为准。

## 输入和选模也随任务分别记录

分割路由曾使用896中心ROI再缩至384；分类路由读取全RGB，最长边缩至1024、反射填充1024正方形，再bicubic缩至384，以mean/std＝0.5归一化、不裁剪。正式分类路由在线不做MixUp、随机翻转、裁剪或颜色扰动；专家另有五视图及在线增强，和路由的单幅384输入分别实现。分类预处理可回查源码`models/components/classification_router.py`。

六类分割首轮仍将路由输入中心裁剪后缩至384×384，而专家按1024×768整图评分，两侧各约128像素参与评分却未进入路由输入。本人随后指定路由训练与验证也用1024×768整图；新一轮将SigLIP2位置网格从24×24插值至48×64，全部图像保持原尺寸与比例，不裁剪、缩放或补边。冻结旧权重只换推理尺寸的短测和整图重新训练分别留档。[输入对照与正式整图训练](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md)

二值分割路由按开发集聚合前景IoU选模。六类分割专家按各自场景的严格五级mIoU选教师，混合基线按混合集选；六类路由则对三个场景分别累计像素混淆矩阵，算六类mIoU后等权平均，选同一个权重。正式分类独立保存开发集Macro-MAE最低与Macro-F1最高权重；日期折外小试的小头固定12轮，内部日期选择阈值与结构。专家所选权重、矩阵生成范围和路由选模分别记录。日期折外分类小试保留正式三专家，临时教师负责生成监督，两组角色及其绝对能力分别分析。[同组专家比较](/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md)

## 相近文献怎样指导下一步

11月23日，汤少坤强调研究迷茫时应回看相近工作如何处理问题；长期回看入口见[文献库](/semantic/concepts/computer-vision/bloom-vision-literature.md#研究卡住时怎样回看相近工作2026-11-23)。

**Okran等的裂缝路由与当前监督构造。** [原论文](https://www.mdpi.com/2079-9292/15/2/407)用四个不同架构的专家，在折外图上计算逐图IoU，直接归一化成软目标，以KL训练RGB gate，最后融合Top-2专家的概率输出。可按“评分是否来自专家未见来源”“是否保留相近专家的分差”“选一位和融合两位分别获得多少收益”回查当前方案。我们的同架构场景专家与Top-1预算由各实验独立验证；原文OOF初始化的未展开处仍按[已有核查](/episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md#分割直接先例逐图-iou-监督-rgb-gate)处理。

**CoTTA与当前矩阵的关系。** [CoTTA原论文](https://arxiv.org/html/2203.13591v1)在无目标真值的连续输入上，以平均教师预测产生伪标签、更新学生，再更新教师EMA，并随机恢复部分源模型参数。源模型置信度低时使用多次增强的教师预测平均；该安排针对自训练时预测错误随持续更新放大的机制。

当前路由矩阵由固定专家预测和人工真值共同计算，矩阵生成期间专家权重保持不变。例如专家对真值1级的图给出偏向4级的分布，会通过EMD得到较低效用；预测错误参与评价后形成监督。现有生成流程没有逐图伪标签反向更新专家的反馈链。需继续检查的候选问题包括：训练内评分偏乐观、相近专家分差对输入变化敏感，以及专家相对表现到新日期后发生变化。

[正式审计](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md#专家分差与路由代价)记录训练68.07%、验证59.89%的图专家效用分差小于0.01。这个统计提示应检查微小分差的稳定性，尚未直接测量多次增强下的排名变化。已有一次日期折外小试没有给出稳定优于场景直连的结果，具体条件和配对区间见[公平性审计](/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md)。

### 两个候选小试分别回答什么

| 候选 | 固定条件与改变 | 要回答的问题 |
| --- | --- | --- |
| 专家评分稳定性 | 冻结同一专家，对原输入和保持整图内容的翻转等变换分别预测；比较单次与多次平均的效用、排名及错选代价 | 当前矩阵的分差是否受预测波动影响，平均是否让评分更可靠 |
| CoTTA在线适应 | 固定场景直连和专家起点；按相同日期顺序比较冻结预测、仅预测平均、完整CoTTA；更新只读取当前及历史未标注输入 | 新输入上的持续适应是否改善实际识别，识别表现是否随时间下降 |

前一个小试借用增强平均思想；完整CoTTA还包含教师／学生更新与随机恢复。若修改了生成监督的专家预测方式，后续推理需采用对应预测方式，并记录额外前向成本。若让专家在线更新，逐图表现还依赖其历史状态与输入顺序，矩阵需记录这些条件。

在线适应候选先在既有开发集诊断，人工等级仅用于独立评分，报告Macro-F1、Macro-MAE、重度召回、按日期变化、源能力探针及耗时；保持同源九个变体的关联。增强应保留用于分级的画面内容，学习率与停止条件在独立校准范围确定。11月23日完成原文核对与候选范围界定，当时两个小试均尚未执行。

## 方法记录需要保持连续

每次改动路由，在对应实验中写清原图来源与变体、专家权重及其已见范围、逐图表现矩阵、效用公式、课程或抽样、编码器更新范围，以及选模规则。版本表中的变化由具体源码、配置和运行记录支撑；课程、监督和采样的收益由相应对照实验检验。

当前已确认的演变包括：分割的top2课程改为range课程，分类的效用从等级误差改为NIMA距离，正式NIMA预热使用近全量样本，最近折外诊断固定编码器并引入高分差抽样。这些方法应分别呈现在研究说明中；下一轮采用哪一种，由待检验的问题和同配方对照决定。
