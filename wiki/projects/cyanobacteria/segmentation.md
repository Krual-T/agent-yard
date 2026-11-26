---
type: Project
title: 蓝藻分割研究
description: 分开组织二值V1与五级水面分割；连接专家路由、MBAUNet对照、DeepLab全量训练及标注版本
tags: [cyanobacteria, segmentation, ordinal-segmentation]
status: stable
generated:
  by: agent:jarvis
  at: '2026-11-26T22:20:00+08:00'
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
  - resource: ../../journal/experiments/2026/11/26/cyanobacteria-v14-fold0-ssl.md
  - resource: ../../journal/experiments/2026/11/26/cyanobacteria-v14-fold0-fast800.md
  - resource: ../../journal/experiments/2026/11/26/cyanobacteria-v15-dinov2-regional.md
  - resource: ../../journal/experiments/2026/11/26/cyanobacteria-v15-class3-400.md
  - resource: annotation/auto-annotation-pilot.md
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

最新人工标注版本为11月26日16:21发布的 **v1.5：260张已标注、940张待复核**。相对最初v1.4的216张增加44张，其中41张为后续新增保存，3张为实际由qirz保存、仍归杜名下而漏筛的旧记录；这3张任务已转至tangshaokun。本人重新标注的25张原杜任务全部保留，筛选依据改为实际保存者。来源、任务归属与发布证据见[v1.5核查记录](../../journal/investigations/2026/11/26/cyanobacteria-segmentation-v15.md)。下文既有Fold0实验继续使用当时冻结的v1.4／216张口径。

当前标签为水面0—4级、背景5、忽略255。11月20日晚的DeepLab v1.2.1使用v1.2中88份人工保存标签全部训练，四种损失各40轮，使用末轮权重，对其余1,112张生成初稿；该轮验证与测试清单为空。

正式初稿采用CE＋Dice基线、有序中位数解码。11月21日已按等级归组，最多含背景的6个分区，逐像素等级保持一致。完整实验、旧70张留出探索、正式发布与恢复见[DeepLab实验](experiments/deeplab-v121.md)。

11月24日本人要求使用孔星宇与qirz的标注重训初步模型，明确排除杜星宇，并要求调大batch、覆盖临时v1.3。DeepLab基线已用156张人标、batch32完成40轮全量训练；正式v1.3继承两人最新156份人标，导入其余1,044张预测，按等级归组。训练标签筛选、检查点、发布与核验见[本轮实验](experiments/deeplab-v13-20261124.md)。本轮沿用全量训练协议，验证与测试清单为空。

同日补跑SORD＋Dice与EMD²＋Dice，同一156张快照、初值、batch32和40轮。SORD在训练集整图mIoU及Macro-MAE上领先，0、1级IoU降低，RPS升高；这轮记录训练拟合，后续185张的日期留出与五折测试见下文。完整配方、逐级结果与运行产物见[损失对照](../../journal/experiments/2026/11/24/cyanobacteria-sord-emd-dice.md)。

11月24日晚新增29份可信人标后，本人确认合并185份、统一回v1.2，并将qirz全部进度与任务迁到tangshaokun。三组已按129张训练／56张验证的日期隔离划分完成batch32、各40轮训练，按验证mIoU选模；统一MAP的mIoU为CE35.0807%、SORD38.7882%、EMD²36.4971%。SORD的Macro-MAE较低、EMD²的重度Recall较高；来源、像素占比和七项指标见[185张留出验证](../../journal/experiments/2026/11/24/cyanobacteria-185-losses-validation.md)。

随后按本人要求完成同一185张的整日期五折，另留内部验证选模，三组共15次、batch32、各40轮。外层测试mIoU折均值为CE29.66%±2.06、SORD30.06%±2.68、EMD²28.39%±3.35，误差项为样本标准差的百分点；三组区域分割差距较小，并有明显的跨日期拟合落差。完整七项指标、185张各测试一次的汇总与诊断见[五折测试记录](../../journal/experiments/2026/11/24/cyanobacteria-185-fivefold.md)。

11月25日按本人要求加入重度区域复制粘贴、随机丢弃、大角度旋转与柔化边缘，完成同一日期五折的SORD对照。重度识别改善，综合指标下降，当前保留原SORD基线；重度日期覆盖、实际预览规则和完整对照见[Copy-Paste实验](../../journal/experiments/2026/11/25/cyanobacteria-severe-copy-paste.md)。

11月26日本人补充人标后，已重新盘点在用v1.2与v1.3，排除杜来源记录并按最新人工保存去重。本人确认合并后命名为v1.4；正式工作台已上线该版本，初始216张可信人标、984张待复核。相对185张的新增与改级、来源范围、数据导出和发布核验见[v1.4合并与发布](../../journal/investigations/2026/11/26/cyanobacteria-segmentation-annotations.md)。

随后按本人要求完成v1.4的Fold0纯监督与在线半监督对照，使用1024×768整图。新日期五折的Fold0为173张训练／43张人工验证，984张未标池按验证日期隔离后剩963张；3090 GPU1串行两组40轮，于11月26日06:02结束。验证best mIoU为纯监督41.03%、Teacher51.15%，3／4级IoU分别18.47%→21.96%、34.31%→42.86%。半监督组在人标重复曝光与更新预算上更高，未标损失权重0的第6轮Student已达52.81%。完整结果、机制与运行入口见[本轮实验](../../journal/experiments/2026/11/26/cyanobacteria-v14-fold0-ssl.md)，其余折尚未启动。

本人随后明确优先最快提高mIoU，完成[800步快速增强监督与后续退步核查](../../journal/experiments/2026/11/26/cyanobacteria-v14-fold0-fast800.md)：同一Fold0、整图batch8／累积2／有效16，增强、CutMix、平滑权重及EMA，3090 GPU1用时33分04秒，Student／Teacher最佳TTA分别45.51%／43.36%。本人质疑退步后，核查确认批内Dice和BatchNorm受物理batch影响；360步对照中，关闭新增增强后Student TTA为44.13%，再恢复物理2／累积8后为52.86%、原图49.19%，后者用时20分27秒，权重已保存。相对最初独立纯监督239步、有效batch32的41.03%，修正360步、有效batch16的原图提高8.16个百分点；旧半监督热身Student的365步52.81%另作参照，仍高3.62个百分点。旧半监督损失权重0时也会通过未标前向更新BN，学习率、类权重、EMA及采样等完整差异见实验记录。已有Teacher TTA为52.78%；其3级偏置1.0的54.96%单列为本折验证调参候选，3级Recall降至19.92%，待折外确认。当前保留物理2／累积8作为准确率基线，在线服务预测未更新。

v1.3最初的GPT五图预标已由上述DeepLab结果覆盖，旧预标和试点评测保留为[历史实验](annotation/auto-annotation-pilot.md)。在线人工保存数量按实际版本读取。

本人随后指出360步未完成原定800步，并要求分析欠拟合。修正配方已于14:46累计完成800次成功更新，保留优化器、EMA、AMP与原800步学习率轨迹，累计fit45分07秒；Student最佳仍为360步原图49.19%、TTA52.86%，末次800步为39.91%／43.75%。同协议固定权重复测中，训练原图mIoU从77.44%升至84.88%，验证49.18%降至39.90%，验证损失0.570升至0.700，后半程呈现明显过拟合和跨日泛化差距，退步主要在0／4级。四路best、完整800步last、拟合复测与曲线均已保存，详见同一[实验记录](../../journal/experiments/2026/11/26/cyanobacteria-v14-fold0-fast800.md)。

## 标注与后续分析

### 11月26日：按范围赋等级与预测连贯性

本人说明，标注时会“一个范围视为某个等级”，不会细致地按颜色把每个像素单独描出。本人提出用DINOv2 ViT-B/14、SLIC超像素概率平均，以及SORD＋0.5 Dice之外的1/16分辨率区域分布KL损失。该说明记录本人的实际操作方式；区域的最小尺度、何种小块必须另分等级仍需结合样例确定。

Jarvis建议按“局部范围的整体严重程度”理解这类监督：允许圈内颜色和纹理变化，同时在真实等级变化处保留边界。现有MiT-B3本身已使用Transformer上下文；DINOv2可以提供另一套预训练特征，区域连贯性还需要在解码或监督中体现。优先比较轻量多尺度分割头和区域一致性辅助监督；Mask2Former一次预测区域掩膜及类别，更贴近显式区域建模，可以作为后续对照。逐像素自回归会引入生成顺序和串行推理成本，当前建议排在这些并行方案之后。这些是方案判断。

SLIC联合颜色与位置形成紧凑小块，与人工整体判级的范围可能不同；反光、波纹和真实细藻带需要分别观察。建议先复用已有Fold0权重及原43张冻结验证标签，对比原概率解码、轻度概率平滑、300／600块SLIC区域平均，报告实测mIoU、3级Precision、4级Recall和耗时，并检查预测小连通块面积与人工标签的差异。后处理只读取原图、预测概率及部署可获得的水域范围，人工验证标签用于评分。该对照记录每种后处理的实际收益，区域模型效果后续单独验证。

AvgPool＋KL约束局部类别占比。例如同样一半1级、一半2级，左右各一大片与棋盘状交错可以得到同一分布损失；成片性需要另加区内一致性或由区域解码结构表达。在原SORD＋0.5 Dice上，0.2倍区域KL可作为待验证候选：真值先转成五通道one-hot，再与预测概率按有效水面像素池化；背景5、忽略255和全无效块分别屏蔽，按有效块归一化。区域一致性建议限定在同一人工等级的局部内部，保护跨级边界；当前同级分区可能含多个不相连块，不能直接将一个区域ID当作一个连续几何区域。边界模糊的样例可进一步评估降低边界监督权重，原人工标签继续保留。

后续训练使用v1.5时，按日期隔离建立新快照，并分别记录标签版本与选模条件；已有216张／43张验证的成绩继续按原冻结口径解释。原图输入保持整图，DINOv2的patch尺寸整除要求可通过补边及输出还原处理。

本人随后明确以提点为重心、争取80%mIoU，要求独立使用推理后处理，把DINOv2与区域KL合并为一次训练。独立后处理已完成：旧43张冻结标签下原TTA52.8560%，5×5概率均值52.8970%，SLIC300／600为52.6410%／52.6786%，未见明显提点。首版训练在80次成功更新后按本人核查要求中断，确认骨干实际更新、整图补边及完整反向，低显存来自FlashAttention和梯度检查点。按本人要求修订为reg4全量微调、Batch Dice、ColorJitter／Blur／CutMix、骨干峰值1e-5／头部5e-4、60步预热，EMA自动爬坡且上限0.99；整图batch32反向短测通过。本人明确“开跑”后，18:53在3090 GPU1从官方reg4权重重新开始800步，v1.5训练217张／验证43张；本人随后改为batch16，19:09从40步完整检查点接续，保留优化器、EMA及原学习率进度，物理16／累积1／有效16。19:53正常完成800次成功更新、实际人标曝光13,456次、AMP跳步1次；完整检查点的优化器及调度器均已核实到800。Student TTA最佳58.85%在240步，较同一v1.5验证标签的旧Student53.51%提高5.34个百分点；Teacher TTA最佳52.10%在680步，末次800步Student／Teacher TTA为51.93%／52.03%，交付240步Student最佳权重。258项CPU检查通过，GPU1已释放，其余折尚未执行该配方。完整配置、#274标签修订、显存证据和最终产物见[本轮实验](../../journal/experiments/2026/11/26/cyanobacteria-v15-dinov2-regional.md)。

随后按本人明确配置，先完成240步Student的43张四向TTA诊断：预测3级中真值2／4级分别占33.97%／33.36%，99.06%的3级假阳性集中在2025-08-24；delta=−0.40的验证诊断mIoU为60.10%，Macro-MAE升至0.31，偏置未参与选模。A／B均已完成400次成功更新、batch16、Warmup40、EMA上限0.97，分别耗时29.89／30.18分钟，Student最佳TTA为55.67%／55.27%，Teacher为52.02%／52.62%。B触发“原SORD有加权”分支，只把SORD权重改为全1，区域KL保留0.20；两组共用官方reg4加seed42解码头初值。全候选最高为A的220步Student原图59.46%，同一步TTA为55.33%；严格重载8份best并复评43张后确认，原图和TTA分别保存。最高可用权重为A的`best_student_raw_fold0.pth`，比原800步最佳58.85%提高0.61个百分点，主要改善4级IoU；3级仍是短板。CPU门禁261项通过，完整检查点的优化器与调度器均核对到400，学习率归零；其余折未启动。完整诊断、日期表、探针、误报拼图与三组对照见[400步对照](../../journal/experiments/2026/11/26/cyanobacteria-v15-class3-400.md)。

实际操作见[分割编辑器](annotation/segmentation-editor.md)、[区域判级参照](annotation/reference-stars.md)和[多人协作](annotation/multiuser.md)。水华、均匀绿水与RGB标签的适用范围见[标注口径研究](../../topics/computer-vision/bloom-definition-and-labeling.md)，五级评价定义见[有序分割指标](../../topics/computer-vision/ordinal-segmentation-metrics.md)。

二值阶段的已试路线与过程回查[研究资料](.)；所有独立实验由[实验总表](experiments/catalog.md)导航。
