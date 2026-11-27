---
type: Project
title: 蓝藻分割研究
description: v1.6冻结260张；Fold 0纯监督双头采用水面过曝模拟后，严格五级60.52%、含背景六类66.08%
tags: [cyanobacteria, segmentation, ordinal-segmentation]
status: stable
generated:
  by: agent:jarvis
  at: '2026-11-27T21:36:54+08:00'
sources:
  - resource: experiments/segmentation-experts-v1.md
  - resource: experiments/segmentation-routing-v1.md
  - resource: experiments/mbaunet-v1.md
  - resource: experiments/deeplab-v121.md
  - resource: experiments/deeplab-v13-20261124.md
  - resource: ../../journal/experiments/2026/11/24/cyanobacteria-185-losses-validation.md
  - resource: ../../journal/experiments/2026/11/24/cyanobacteria-185-fivefold.md
  - resource: ../../journal/experiments/2026/11/25/cyanobacteria-severe-copy-paste.md
  - resource: ../../journal/investigations/2026/11/26/cyanobacteria-segmentation-annotations.md
  - resource: ../../journal/investigations/2026/11/26/cyanobacteria-segmentation-v15.md
  - resource: ../../journal/investigations/2026/11/27/cyanobacteria-segmentation-v16.md
  - resource: ../../journal/experiments/2026/11/26/cyanobacteria-v14-fold0-ssl.md
  - resource: ../../journal/experiments/2026/11/26/cyanobacteria-v14-fold0-fast800.md
  - resource: ../../journal/experiments/2026/11/26/cyanobacteria-v15-dinov2-regional.md
  - resource: ../../journal/experiments/2026/11/26/cyanobacteria-v15-class3-400.md
  - resource: ../../journal/experiments/2026/11/27/cyanobacteria-v15-foreground-ssl.md
  - resource: ../../journal/experiments/2026/11/27/cyanobacteria-v16-dual-jump-blr.md
  - resource: ../../journal/experiments/2026/11/27/cyanobacteria-v16-fold0-solar-glint.md
  - resource: annotation/auto-annotation-pilot.md
  - resource: annotation/workspace.md
  - resource: conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888
    author: human:tang-shaokun
    title: 本人说明按范围整体赋等级而非细致按颜色逐像素描绘，询问区域连贯性、自回归、DINOv2及区域损失
  - resource: https://www.epfl.ch/labs/ivrl/research/slic-superpixels/
    title: SLIC原作者说明颜色与空间联合聚类
  - resource: https://github.com/facebookresearch/dinov2
    title: DINOv2官方骨干与语义分割头
  - resource: https://arxiv.org/abs/2112.01527
    title: Mask2Former区域掩膜预测与masked attention
  - resource: https://arxiv.org/abs/2105.15203
    title: SegFormer分层Transformer与多尺度特征
---

# 蓝藻分割研究

分割材料包含两个任务：旧V1/V2的背景／蓝藻二值分割，以及水域内0—4级的五级严重程度分割。二者的掩膜含义、划分与指标分别记录，版本关系见[数据页](data/labels-and-versions.md)。

## MAE怎样训练

二值V1先对每张训练变体运行三位冻结专家，以逐图IoU差构造路由监督。课程从按前两名差距筛选，改为最好与最差专家相差至少5个百分点先训，再扩展到全量图；low_lr及后续并列方案沿用5轮头部训练、12轮末端微调。完整样本、损失、选模与后续分类版本的变化统一见[MAE方法说明](mae-method.md)。

## 二值分割

| 实验 | 条件与已知结果 | 入口 |
| --- | --- | --- |
| V1三场景专家与pooled | 日期隔离821／186／193原图；比较完整系统和专家互补，后续采用机制版专家路由 | [专家训练](experiments/segmentation-experts-v1.md) |
| V1机制版路由 | 增强test 1,737张；low_lr前景IoU 75.71949%，并列补背景版本75.73078%，基本持平 | [路由结论](experiments/segmentation-routing-v1.md) |
| MBAUNet RGB迁移 | 原V1测试193张、896中心ROI；前景IoU 72.69%，同口径E0为76.33% | [完整对照](experiments/mbaunet-v1.md) |
| V2原图复评 | 与V1有重合来源且掩膜口径变化；保留性能和逐图标注复核 | [V2评测](../../journal/experiments/2026/10/15/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md)、[视觉复核](../../journal/experiments/2026/10/15/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md) |

机制版场景专家与原图E0、MBAUNet对应不同输入范围和实验配方，按各自表格比较。V1/V2测试均已有历史使用，具体开发边界随各实验保留。

## 五级水面分割

11月27日晚，在同一 v1.6 Fold 0 上，全量微调的纯监督双头只做翻转时，最佳严格五级 mIoU 为 56.92%；再加训练时的水面过曝模拟后，第 200 步 Teacher 四向翻转达到 60.52%，超过旧双头 59.66%。指定五张强光图里四张提高，五图合并从 56.45% 到 59.13%；这是单折结果。[两组成绩、逐级对照与强光拼图](../../journal/experiments/2026/11/27/cyanobacteria-v16-fold0-solar-glint.md)

对上段的无过曝 A 组与旧双头，固定两份最佳权重、同用 v1.6 的 43 张验证图：旧 Student 第 200 步原图 57.15%、四向翻转 59.66%；A 的 Teacher 第 180 步原图 56.92%、四向翻转 56.77%。两组原图仅差 0.23 个百分点。按各自最佳推理方式，A 更常把真 1 判成 2（12.57%→27.23%）、真 2 判成 3（14.38%→20.33%）。两次初值的 203 份张量完全相同；重标实际改了 12 张训练图，学习率调度和采样也不同，第 200 步旧模型仍未使用无标注损失。交叉评分用相同预测只替换验证标签：v1.5→v1.6，旧 Student 四向 53.97%→59.66%，A Teacher 原图 50.44%→56.92%。[固定权重与新旧标签交叉复评](/home/Shaokun.Tang/Projects/LifeKernel/tmp/cyano-v16-glint/old-vs-A-diagnosis.json)

11月27日完成 v1.6 Fold 0 两组 400 步纯监督双头对照。旧双头水面错分中 85.09% 在半径 8 像素的核心区。固定 Student 四向翻转推理，常规基线与分层边界松弛的严格端到端五级 mIoU 分别为 51.72% 和 51.61%；后者的 3、4 级 IoU 提升，0–2 级下降。两组各选四个版本中最高分仍低于旧双头在同标签上的 59.66%。未启动其他折，保留旧权重作分数基准。[边界拆账、训练配置与完整对照](../../journal/experiments/2026/11/27/cyanobacteria-v16-dual-jump-blr.md)

最新人工标注冻结快照为 **11月27日15:26的v1.6，260张已完成人标、940张待标、待重标0张**。对全部260张核对后，47张有新保存、46张像素等级改变，其中12张在原43张待重标队列之外；原尺寸分区与语义标签均保留，另导出兼容既有训练的1024×768数据。线上编辑仍为v1.5。固定双头Student第200步在同一43张验证图上按新标签重评分，四向TTA六类mIoU为 **65.33%**，旧标签同权重为60.54%；完整图五级／水面内等级mIoU为59.66%／60.19%。[v1.6差异、尺寸与复评](../../journal/investigations/2026/11/27/cyanobacteria-segmentation-v16.md)

上版v1.5于11月26日16:21发布，初始260张已标注、940张待复核，标签为水面0—4级、背景5、忽略255。相对最初v1.4的216张增加44张：41张后续新增保存，3张为实际由qirz保存、因任务仍归杜名下而漏筛的旧记录。三张已转至tangshaokun，本人重新标注的25张原杜任务全部保留；后续筛选按最新可信实际保存者，任务归属单独记录。[v1.5来源与发布](../../journal/investigations/2026/11/26/cyanobacteria-segmentation-v15.md)

11月26日先将3级误报Top-5转为待重标；11月27日按本人要求扩展至 **Fold0全部43张验证图**，均归`tangshaokun`。操作完成时在线计数为 **217张已标注、43张待重标、940张未标注**，当前人工标签及260张训练冻结快照保留。界面可加入、筛选和完成重标，并查看保留的第240步模型预测；操作、图ID及核验统一见[工作台重标队列](annotation/workspace.md#分割重标队列)。三个验证日期的逐级表现与集中错误位置见[诊断记录](../../journal/experiments/2026/11/26/cyanobacteria-v15-class3-400.md#3-按验证日期拆账)。

### 当前模型候选与评价范围

截至11月26日22:17，最高可用权重为 **A组220步Student原图解码，mIoU 59.46%**；同一权重四向翻转平均（TTA）为55.33%。统一TTA选模时，原800步DINOv2为58.85%，A／B各400步为55.67%／55.27%。原图与TTA分别保存best，按实际结果选择；3级偏置探针的60.10%保留为诊断结果。[400步对照与权重重载](../../journal/experiments/2026/11/26/cyanobacteria-v15-class3-400.md)

三组使用v1.5冻结260张、217张训练／43张验证，按日期隔离，整图1024×768、seed42；验证日期为20250416、20250420、20250824。现有成绩来自同一Fold0反复选模，Fold1—4尚未执行新配方。v1.5修订过验证图#274：旧Student的同一预测按旧标签为52.8560%、按v1.5为53.5070%；DINOv2合并配方的58.8516%相对后者提高5.3446个百分点，保留新增人标、骨干及配方的共同变化。[标签重评分与800步训练](../../journal/experiments/2026/11/26/cyanobacteria-v15-dinov2-regional.md)

v1.5旧标签上最高A原图的3级IoU为23.39%、4级IoU为61.57%；原800步TTA相应为27.00%、52.30%。A的主要收益来自4级，3级继续待改进。上述候选权重已保存并复评；截至这些实验记录，在线标注服务预测未更新。

11月27日按本人要求测试前景六分类与DINOv2水面／等级双头的两组半监督对照。背景5单独学习，SORD仅覆盖水面0–4级，0级清水保留为前景。Jarvis误恢复40轮后，按本人纠正停止旧运行，于03:36从共同初值按每组800次有效更新重跑，06:20前两组均完成。六分类最佳Student为160步原图，v1.5水面内等级mIoU51.94%；双头最佳Student为200步TTA、v1.5水面内54.44%。上述两份权重的含背景六类mIoU分别58.39%／60.54%，完整图五级mIoU分别51.54%／53.97%。两组使用冻结217／43张及919张未标、整图、每流batch16、EMA0.99，在3090 GPU1串行完成。预算修正见[前景半监督实验](../../journal/experiments/2026/11/27/cyanobacteria-v15-foreground-ssl.md)；双头的实际Loss、源码、新旧标签六类混淆矩阵汇总于[训练与评测完整文档](../../journal/experiments/2026/11/27/cyanobacteria-dual-head-config-code.md)。

### 历史实验与已确认的机制

| 阶段 | 条件、结论与详细入口 |
| --- | --- |
| v1.2.1正式初稿 | 88张人标全量训练，四种损失各40轮；正式采用CE＋Dice末轮、有序中位数解码，为1,112张生成初稿，随后按等级归组。该轮无验证／测试；[DeepLab记录](experiments/deeplab-v121.md)保留旧70张留出探索与发布。 |
| v1.3与156张损失对照 | 按本人要求仅用qirz和孔星宇的156张，排除杜，batch32、40轮全量训练，导入1,044张预测；[发布](experiments/deeplab-v13-20261124.md)。同初值SORD／EMD²对照记录训练拟合，SORD在mIoU及Macro-MAE领先，逐级取舍见[损失对照](../../journal/experiments/2026/11/24/cyanobacteria-sord-emd-dice.md)。 |
| 185张日期留出与五折 | 本人确认新增29张合并回v1.2并迁移qirz任务。129／56留出下MAP mIoU为CE35.08%、SORD38.79%、EMD²36.50%；[留出记录](../../journal/experiments/2026/11/24/cyanobacteria-185-losses-validation.md)。整日期五折另留内部验证，外层mIoU折均值29.66%／30.06%／28.39%，存在跨日拟合落差；[五折记录](../../journal/experiments/2026/11/24/cyanobacteria-185-fivefold.md)。 |
| 重度Copy-Paste | 固定185张五折、供体限训练日期，重度Recall折均值40.03%→51.26%，mIoU30.06%→28.92%；原SORD保留为基线，详见[增强规则及结果](../../journal/experiments/2026/11/25/cyanobacteria-severe-copy-paste.md)。 |
| v1.4合并及监督／半监督 | 初始216张人标、984张待复核；[发布快照](../../journal/investigations/2026/11/26/cyanobacteria-segmentation-annotations.md)。Fold0为173／43，日期隔离后未标963张；两组40轮Student／Teacher为41.03%／51.15%，实际更新239／2,439次。未标损失权重0的第6轮Student已52.81%，未标前向仍更新BN及随机状态；[完整预算与结果](../../journal/experiments/2026/11/26/cyanobacteria-v14-fold0-ssl.md)。 |
| v1.4快速800步与修正 | 新增强和物理batch8／累积2的Student TTA最高45.51%。同360步下，仅翻转batch8为44.13%，恢复物理2／累积8后为52.86%。Batch Dice与BatchNorm均受物理batch影响，该MiT配方后续放大batch需先做准确率对照。修正版已补足800步，累计45分07秒，best仍在360步；固定复测训练mIoU77.44%→84.88%、验证49.18%→39.90%，后半程过拟合，0／4级退步突出。[相邻对照、完整续训及权重](../../journal/experiments/2026/11/26/cyanobacteria-v14-fold0-fast800.md) |

v1.3最初的GPT五图预标及DINOv2早期试点保留在[历史实验](annotation/auto-annotation-pilot.md)。完整七项指标、逐级结果、训练预算和产物由各实验页维护，[实验总表](experiments/catalog.md)统一导航；在线人标数量按实际版本读取。

## 标注与后续分析

### 11月26日：按范围赋等级与预测连贯性

本人说明，标注时会“一个范围视为某个等级”，不会细致地按颜色把每个像素单独描出。本人提出用DINOv2 ViT-B/14、SLIC超像素概率平均，以及SORD＋0.5 Dice之外的1/16分辨率区域分布KL损失。该说明记录本人的实际操作方式；区域的最小尺度、何种小块必须另分等级仍需结合样例确定。

Jarvis建议按“局部范围的整体严重程度”理解这类监督：允许圈内颜色和纹理变化，同时在真实等级变化处保留边界。DINOv2多尺度分割头与区域KL的合并训练已完成，组件贡献留待后续消融。Mask2Former显式预测区域掩膜及类别，可作为后续候选；逐像素自回归涉及生成顺序和串行推理成本，建议排在并行区域方案之后。这些是方案判断。

独立后处理已复用旧Fold0权重和原43张冻结标签完成：直接TTA52.8560%，5×5概率均值52.8970%，SLIC300／600为52.6410%／52.6786%。这组设置收益有限；SLIC按颜色与位置形成的小块，需结合反光、波纹和真实细藻带理解。后处理只读取原图和预测概率，人工验证标签用于评分。[实际耗时与对照](../../journal/experiments/2026/11/26/cyanobacteria-v15-dinov2-regional.md#两项实验)

AvgPool＋KL约束局部类别占比。例如同样一半1级、一半2级，左右各一大片与棋盘状交错可以得到同一分布损失；成片性需要另加区内一致性或由区域解码结构表达。本日合并训练已在SORD＋0.5 Dice上采用0.2倍区域KL，其单独作用待消融：真值先转成五通道one-hot，再与预测概率按有效水面像素池化；背景5、忽略255和全无效块分别屏蔽，按有效块归一化。区域一致性建议限定在同一人工等级的局部内部，保护跨级边界；当前同级分区可能含多个不相连块，不能直接将一个区域ID当作一个连续几何区域。边界模糊的样例可进一步评估降低边界监督权重，原人工标签继续保留。

本人随后明确优先提点、争取80%mIoU，选择把DINOv2与区域KL合并训练，后续再做消融。800步最终配置为reg4全量微调、Batch Dice、区域KL0.2、骨干／头峰值1e-5／5e-4、预热60步、EMA上限0.99。本人将batch32改为16后，从40步完整状态续到800步；实际曝光13,456次。低显存已核实来自FlashAttention与梯度检查点，整图右／下补边后还原，骨干实际更新。A／B后续各400步，batch16、预热40步、EMA0.97，共同初值；B仅把SORD类别权重改为全1，区域KL仍为0.2。具体配置、恢复和检查记录均在上述两份v1.5实验页。

第240步DINOv2的43张四向TTA诊断显示：预测3级中真值2／4级各占33.97%／33.36%，3级假阳性的99.06%集中在2025-08-24。实验页逐图目视核对记录指出，误报Top-5的有效水面真值均只有2级与4级；其中#284、#275、#287有细碎的2／4级交错，模型在较大连续范围预测3级。**Jarvis建议优先复核这些过渡区域应如何按范围判级，区分等级标准、日期外观变化和模型错误的影响；该建议尚未形成本人的新判级决定。** 偏置−0.40的60.10%会降低3级Recall、增大Macro-MAE，保留诊断用途。原图、冻结标签、混淆矩阵及五图入口见[400步记录](../../journal/experiments/2026/11/26/cyanobacteria-v15-class3-400.md)。

实际操作见[分割编辑器](annotation/segmentation-editor.md)、[区域判级参照](annotation/reference-stars.md)和[多人协作](annotation/multiuser.md)。水华、均匀绿水与RGB标签的适用范围见[标注口径研究](../../topics/computer-vision/bloom-definition-and-labeling.md)，五级评价定义见[有序分割指标](../../topics/computer-vision/ordinal-segmentation-metrics.md)。

二值阶段的已试路线与过程回查[研究资料](.)；所有独立实验由[实验总表](experiments/catalog.md)导航。
