---
type: Experiment Catalog
title: 蓝藻实验总表
description: 按任务、训练标签与评分口径导航已有实验；当前结论、旧方案、重评分和部署试点分别标明
tags: [cyanobacteria, experiments, reproducibility]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:14+08:00"
sources:
  - resource: /episodic/2026/11/30/experiments/cyanobacteria-deeplab-pseudo-v2-upper-bound.md
  - resource: /episodic/2026/11/30/experiments/cyanobacteria-deeplab-v2-upper-bound.md
  - resource: /semantic/entities/projects/cyanobacteria/classification/overview.md
  - resource: /semantic/entities/projects/cyanobacteria/segmentation.md
  - resource: /semantic/entities/projects/cyanobacteria/data/labels-and-versions.md
  - resource: /semantic/entities/projects/cyanobacteria/data/artifacts.md
  - resource: /episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md
  - resource: /episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md
  - resource: /episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md
  - resource: /episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md
  - resource: /episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md
  - resource: /episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md
  - resource: /episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md
  - resource: /episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md
---

# 蓝藻实验总表

按任务和数据口径分组查找。表中结果是带条件的摘要，详细页维护完整配方、代码版本、指标、选模规则及运行目录；源文件位置汇总在[产物清单](/semantic/entities/projects/cyanobacteria/data/artifacts.md)。原图分类F1、场景变体F1、二值像素IoU和五级分割指标分别比较。

各轮共用及变化的方法细节见[MAE样本构造、监督与课程](/semantic/entities/projects/cyanobacteria/mae-method.md)。下表按每次实际采用的配方回查结果。

## 五级分类：原图、专家与路由

| 实验与问题 | 训练标签 → 评分标签／对象 | 状态与主要结论 |
| --- | --- | --- |
| [v1.1原图、专家、路由与pooled](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md) | v1.1 → v1.1；原图710验证／709测试，场景各自另列 | 11月19—21日结果；有序方法、三场景专家、路由和单模型对照；测试已使用 |
| [v1.1.1 E0重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-e0.md) | v1.1.1 → v1.1.1；710原图验证 | 28轮早停；Macro-MAE最优0.175158（16轮），F1最优80.6302%（17轮） |
| [v1.1.1八项损失](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md) | v1.1.1 → v1.1.1；同一710原图验证，seed42 | 八项均有最终双best报告；NIMA最高F1 82.6054%，CORN最低Macro-MAE 0.157393 |
| [v1.1.1 NIMA专家与pooled](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md) | v1.1.1 → v1.1.1；同场景2,130变体或全场景6,390变体 | 暗光／低对比／反光8／15／13轮，pooled14轮；不同评价范围分别报告 |
| [NIMA正式路由导出审计](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md) | v1.1.1 → v1.1.1；固定专家，6,390开发变体 | Macro-MAE选模路由F1 77.63%，pooled77.79%，路由重度召回85.80% |
| [v1.1.2 NIMA原图重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md) | v1.1.2 → v1.1.2；710原图验证 | 25轮早停；F1最佳88.6787%（19轮），Macro-MAE最佳0.102491（13轮） |
| [旧预测按新标签重评分](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md) | 固定v1.1.1专家／路由 → v1.1.3标签 | 只改变计分标签；结果与重新训练分开记录 |
| [相对代价监督配对对照](/semantic/entities/projects/cyanobacteria/experiments/router-relative-cost-v112.md) | 冻结v1.1专家，路由用v1.1.2 → v1.1.2；6,390开发变体 | 冻结特征小头、同配方三种子；F1均值70.3318%→70.9141%，训练与评分条件独立于NIMA专家组 |
| [NIMA场景直连](/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md) | v1.1.1；场景标签训练探针 → v1.1.1水华标签评分 | 固定正式专家，场景探针直连F1 79.49%，作为后续参照 |
| [NIMA遗憾、采样与软融合](/semantic/entities/projects/cyanobacteria/experiments/nima-router-probes.md) | 固定NIMA预测与特征；详页逐组配对 | 记录低成本配对试验与其适用范围，保留有效与失败的候选 |
| [首轮单次日期折外准备](/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md) | v1.1.1，训练内部另分教师与目标日期 | 原R740／迁移试跑被A100 batch24版本替代，保留设计和接续证据 |
| [A100 batch24日期折外正式实验](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md) | v1.1.1；正式同组三专家、25开发日／6,390变体 | 教师取末轮／折内最佳分别比较；G3 F1 79.50%／79.49%，直连79.49%，未达五折启动条件 |
| [固定专家与八日公平性审计](/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md) | 同组专家、同训练日、同开发图；主实验与事后补充分开 | 在样本内／严格折外专家各组比较直连、打分及改选，未见稳定改进 |
| [11月25日排除五图及固定预测重评分](/episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md) | 固定v1.1.2第19轮NIMA、既有专家和G3 → 当天v1.1.3标签 | 五图均不在710张验证原图中，排除对验证指标影响为0；原图F1 92.2613%，同场景同专家的直连／G3为82.9320%／82.9422%，两种输入范围分开比较 |

同一实验的双best对应不同权重时分别列出；上述损失筛选的最低Macro-MAE与最高F1也可以来自不同方法。三种子表示路由头随机性的重复，不等于三个日期折。日期折外实验按v1.1.1计分时，重度162变体来自18张原图、2个开发日期；11月25日按v1.1.3重评分时，重度为19张原图、171个场景变体，真实支持随计分标签分别记录。

11月25日晚，最新在线分类人标已接续为v1.1.4，旧版保留并标记弃用；训练与重评分继续按发生时的版本解释，未因改名重训或改变预测。工作台当前入口与来源说明见[版本状态](/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md)。

## 二值分割与五级分割

| 实验与问题 | 数据与评价对象 | 状态与主要结论 |
| --- | --- | --- |
| [三强Hard全量日期五折交叉验证](/episodic/2026/12/02/experiments/cyanobacteria-heterogeneous-hard-fivefold.md) | v1.6 260张／22日；复用Fold0，Fold1–4各3全量＋9内折专家，路由固定5＋12轮 | 运行至Fold2，22／48新模型完成；Fold1五级42.26%、较DINO+0.78点、暗光零选YOLO，有序指标略退步；九份内折权重已清，全量2,340图结果待完成 |
| [补原图OOF的四域均衡Hard路由](/episodic/2026/12/02/experiments/cyanobacteria-hard-router-original-repair.md) | 冻结九份旧OOF专家；新增217原图矩阵，原图三份配平2,604条，路由固定5＋12轮 | 分割更新0；Hard混合五级48.73%、原图58.79%，均低于旧Hard，原图较旧版再降0.68点；暗光零选YOLO，25组全局成绩CPU复算通过 |
| [异构三强日期OOF质量路由](/episodic/2026/12/01/experiments/cyanobacteria-heterogeneous-oof-routing.md) | DINO／修复M2F／YOLO；三折九模型各400步，1953行指标A，路由固定5＋12轮、温度仅按OOF选择 | 混合五级Hard49.40%、Soft49.74%，Soft较DINO+2.50、较静态+1.03点；原图59.60%退步，暗光Hard零选YOLO，全部CPU复算通过 |
| [四强异构互补体检](/episodic/2026/12/01/experiments/cyanobacteria-four-model-complementarity.md) | v1.6 Fold0；DINO／Swin／修复M2F／YOLO均冻结，430张图采用四向TTA | 原图全部精确复现；混合五级DINO47.24%、四强Oracle59.00%；三强最佳Oracle58.37%、软融合48.34%，没有启动新训练 |
| [ConvNeXt-Base／Swin-Base固定配方对照](/episodic/2026/11/30/experiments/cyanobacteria-v16-convnext-swin-base.md) | v1.6 Fold0，217人标／43原图，最高DINOv2 B的过曝400步配方 | 两组各400步、八份权重复评通过；Swin五级／六类57.44%／63.49%，ConvNeXt48.71%／55.97%，均低于DINO60.61%／66.15% |
| [DINOv2／YOLO26异构互补](/episodic/2026/11/30/experiments/cyanobacteria-dino-yolo-complementarity.md) | v1.6 Fold0；冻结两模型、387场景变体＋43原图，四向TTA | 仅推理114秒；混合五级DINO47.24%、Oracle49.87%、0.7／0.3融合48.42%；YOLO暗光失稳，混合QWK略降 |
| [早期基线与数据隔离](/semantic/entities/projects/cyanobacteria/experiments/early-baselines.md) | 二值V1/V2；历史日期划分和E0 | 保存迁移、基础增强、数据重合与测试使用边界 |
| [V1三场景专家](/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md) | 二值V1，821／186／193原图；三场景三强度 | 完整轮次与机制版训练完成；pooled独立对照，三专家保持候选 |
| [V1路由目标与泛化](/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md) | 机制版固定专家；增强test1,737 | low_lr前景IoU75.71949%；并列背景对照75.73078%，基本持平；test已用于诊断 |
| [MBAUNet RGB迁移](/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md) | 原二值V1；193测试原图、896中心ROI | 测试前景IoU72.69%，E0 76.33%；参数与前向耗时另有同机测量 |
| [V2原图测试](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md) | 二值V2原图，掩膜与V1口径不同 | 评测、失败样例与标注差异；不作为V1独立外部验证 |
| [SAM3重标试验](/semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md) | 28图文字预标与A01/B02点框辅助 | 对提示与阈值敏感，保留实际效果及适用条件 |
| [DeepLab水面五级](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md) | 旧70张快照43训练／27验证；随后88人标全量训练 | 两次协议独立记录；正式v1.2.1为四组40轮末轮预测，1,112张初稿，本轮无留出质量排名 |
| [156张重训与v1.3覆盖](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md) | 仅qirz和孔星宇人标；156张全量训练，无验证／测试 | batch32、CE＋Dice、固定40轮；v1.3继承156份可信人标，导入1,044张预测，排除杜的人标 |
| [156张SORD／EMD＋Dice对照](/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md) | 同一156张、同初值，batch32固定40轮；训练集整图评分 | mIoU为CE73.7591%／SORD74.0749%／EMD73.0980%；SORD的Macro-MAE最低，后续日期留出对照已在下行185张实验完成 |
| [185张三组损失与留出验证](/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md) | 合并29份新增人标；129训练／56验证，日期隔离，seed42 | 三组batch32、各40轮完成；MAP mIoU为CE35.0807%／SORD38.7882%／EMD²36.4971%，完整七项指标见原记录 |
| [185张整日期五折测试](/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md) | 16日期，训练／内部验证／外层测试隔离；185张每图外层测试一次，seed42 | 三组共15次训练，batch32、各40轮；MAP mIoU折均值CE29.66%／SORD30.06%／EMD²28.39%，SORD训练拟合均值67.77%；合并混淆矩阵结果另列 |
| [重度区域Copy-Paste五折对照](/episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md) | 固定上行日期划分和SORD基线；供体仅来自当前折训练日期，seed42 | A100 80GB、batch32、五次40轮，正式运行37分03秒；重度Recall折均值40.03%→51.26%，mIoU30.06%→28.92%，当前建议保留原SORD基线 |
| [v1.4整图Fold0监督／半监督对照](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md) | 216张新日期五折，Fold0为173训练／43验证，984张未标池日期隔离后963张 | 3090整图两组40轮完成，验证mIoU纯监督41.03%／Teacher51.15%；实际更新239／2,439次，未标损失权重0时Student已52.81%；后续按本人要求先快速提点，其余折未启动 |
| [v1.4 Fold0快速增强监督800步与退步核查](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md) | 同一173训练／43验证，整图；独立纯监督239步／有效batch32、增强800步及修正800步／有效batch16，逐项保留配置差异 | 三组Student原图best为41.03%→43.09%→49.19%；修正版已完整800步，用时45分07秒，最佳仍在360步，TTA52.86%。训练拟合77.44%→84.88%、验证49.18%→39.90%，后半程过拟合；旧半监督热身365步原图52.81%另列，旧Teacher偏置54.96%仍为本折验证调参候选 |
| [v1.5 Fold0 DINOv2与区域KL合并800步](/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md) | v1.5冻结260张，217训练／43验证；整图1024×768，reg4全量微调 | 已完成800次成功更新；Student TTA最佳58.85%在240步，Teacher最佳52.10%在680步；原图最佳56.90%；仅Fold0 |
| [v1.5 Fold0的3级误报诊断与400步对照](/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md) | 同一217／43，A／B共用初值、batch16、400步、EMA0.97，B只关闭SORD类别权重 | 两组均已完成；Student TTA为55.67%／55.27%，原图为59.46%／56.03%；A组原图成绩最高，比原800步最佳成绩高0.61个百分点。原240步3级误报99.06%集中在8月24日；偏置探针60.10%仅作诊断 |
| [自动五级标注试点](/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md) | 五图留出与DINOv2覆盖；原v1.3试点 | 历史预标、定级和涂鸦像素学习探索；自动预标与人工完成分别计量 |
| [DeepLab V2域内预训练与离线伪标扩容终审](/episodic/2026/11/30/experiments/cyanobacteria-deeplab-v2-upper-bound.md) | 日期与内容隔离3,061张；217金标＋843同日＋2,001跨日，固定387变体＋43原图验证 | 二值400步→六类G0 480步→四分支各200步；Pooled六类／五级49.89%／41.60%，同名专才低1.60／1.91点，Oracle高0.91／1.13点；未过OOF启动线，跨日伪标1／3级为零 |
| [SORD修正伪标v2的DeepLab上限终审](/episodic/2026/11/30/experiments/cyanobacteria-deeplab-pseudo-v2-upper-bound.md) | 同一217金标＋843同日＋2,001跨日；复用二值400步，固定387变体＋43原图 | G0 480步＋四分支各200步；Pooled六类／五级55.99／48.85%，同名专才差+0.66／+0.75点、Oracle差+2.86／+3.40点；终审未全部通过，未启动OOF |

二值V1路由的逐项试验包括预算、初始化、课程、代价、并列和收益监督；完整文档已按主题归入[二值分割研究记录](/semantic/entities/projects/cyanobacteria/index.md)，[路由结论页](/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md)集中维护各路线的结果和停止理由。

## 旧形态分类与标注准备

| 材料 | 范围与用途 |
| --- | --- |
| [分类源码恢复与数据盘点](/semantic/entities/projects/cyanobacteria/history/classification-recovery.md) | 旧ConvNeXtV2及4,161张全量复测；可能含训练来源，按历史资产恢复理解 |
| [MAE首轮与监督探索](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md) | 11月9—11日旧形态任务，medium专家和BCE／TCP监督 |
| [MAE v2协议与结果](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md) | 11月11—12日旧形态任务，统一验证、最终测试及后续正则化方案 |
| [颜色分区8图小试](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/color-partition-20261030.md) | 原图颜色分区准备与观察，供标注方法回查 |
| [Terra与反光两阶段试验](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/terra-reassessment-20261104.md) | 人工重评和反光处理的早期证据 |
| [三类工作台与审核Agent](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/luna-workbench-20261102-10.md) | 三类标注工具、反馈、重聚类及实际验收 |
| [旧范围映射与双Luna](/semantic/entities/projects/cyanobacteria/annotation/history/luna-three-class-pipeline.md) | 保存已被替代流程、停止状态和来源 |

## 新结果怎样接入

先找到所属问题和数据版本，在已有详细实验页补充；新问题或独立协议才单独成页。每个结果关联训练标签、评分标签、来源及日期划分、输入范围、推理时的专家数量、选模指标、种子和实际运行目录。重评分、诊断、短测、正式验证和测试在原页中分别注明。

原始图像、标签库、模型权重和逐图预测由所属数据目录或已归档对象保存，Wiki保留结论、必要理由和可访问来源。
