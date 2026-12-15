---
type: Project
title: 蓝藻分割研究
description: 三强Hard五折运行至Fold2；Fold1五级42.26%、较DINO高0.78点，暗光零选YOLO；原图单模型最高仍DINO60.61%
tags: [cyanobacteria, segmentation, ordinal-segmentation]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:32:25+08:00"
sources:
  - resource: /episodic/2026/12/02/experiments/cyanobacteria-heterogeneous-hard-fivefold.md
  - resource: /episodic/2026/12/02/experiments/cyanobacteria-hard-router-original-repair.md
  - resource: /episodic/2026/12/01/experiments/cyanobacteria-heterogeneous-oof-routing.md
  - resource: /episodic/2026/11/30/experiments/cyanobacteria-deeplab-pseudo-v2-upper-bound.md
  - resource: /episodic/2026/11/30/experiments/cyanobacteria-deeplab-v2-upper-bound.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md
  - resource: conversation://codex/01a21fa3-019a-7442-9a2b-359b0bd86d24
    author: human:tang-shaokun
    title: 六类MAE沿用旧版三场景专家训练，另训混合三场景的baseline，结合近期半监督方法
  - resource: /episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md
  - resource: /episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md
  - resource: /episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md
  - resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md
  - resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md
  - resource: /episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md
  - resource: /episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md
  - resource: /episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md
  - resource: /episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md
  - resource: /episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md
  - resource: /episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md
  - resource: /episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md
  - resource: /episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md
  - resource: /episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md
  - resource: /episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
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

分割材料包含两个任务：旧V1/V2的背景／蓝藻二值分割，以及水域内0—4级的五级严重程度分割。二者的掩膜含义、划分与指标分别记录，版本关系见[数据页](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md)。

## MAE怎样训练

二值V1先对每张训练变体运行三位冻结专家，以逐图IoU差构造路由监督。课程从按前两名差距筛选，改为最好与最差专家相差至少5个百分点先训，再扩展到全量图；low_lr及后续并列方案沿用5轮头部训练、12轮末端微调。完整样本、损失、选模与后续分类版本的变化统一见[MAE方法说明](/semantic/entities/projects/cyanobacteria/mae-method.md)。

### 六类 MAE 的四组训练

11月28日15:14，暗光、低对比、反光浪纹三位六类专家，以及混合三个场景的单模型基线（pooled），均完成800次成功更新和公共验证集评测。专家沿用[二值版的分场景训法](/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md)，基线独立比较、不参与路由。四组共用217张训练、43张验证、919张未标原图以及相同的预训练骨干和新双头初值，使用[近期半监督训练方法](/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md)。

汤少坤明确要求按场景比较：每位专家只与同一个混合基线在该专家场景的同一批129张验证图上对照。本折单次推理，专家相对基线的六类mIoU差值依次为暗光−0.31、低对比−2.04、反光浪纹+0.37个百分点。[三组逐场景对照与权重入口](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md#四组最终成绩)

11月28日20:06完成本人指定的1024×768整图路由：1,953张有标变体训练，分场景在同一开发折的387张变体上验证。暗光、低对比、反光浪纹六类mIoU分别为54.57%、59.46%、64.71%，相对同一混合基线为−9.74、−3.81、+0.32个百分点。验证重载后逐张选择一致。此前18:33的中心裁剪权重保留作历史记录。[矩阵、两次正式训练与分场景成绩](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md)。

11月29日本人补充最终评测口径：除了每个场景 129 张上的专家对照，还要在三场景混合验证集上比较“路由自动选专家”和单一混合基线。对两套系统分别合并 387 张增强图的像素混淆矩阵，计算六类 mIoU；43 张未增强原图另外报告。按此口径复算 11 月 28 日的原分辨率 DINOv2 系统，路由 59.64%，混合基线 64.01%，差 −4.37 个百分点。[完整对照](/semantic/entities/projects/cyanobacteria/mae-v16-six-class-handoff.md#8-最终成绩混合集上的系统对照以及各自场景的对照)

### 六类 DeepLab：先训原图，再分四组

2026-11-29 本人确认复现二值版的分支顺序。R740 于 10:40 启动正式队列（代码 `be46d7a`）：DeepLabV3+ 的 MiT-B3 编码器从 ImageNet 权重开始，用当前训练折 217 张有标、919 张未标原图训练六类 E0。训练和验证全程用 1024×768 整图。E0 满 800 次更新后，按 43 张原图上水面五级 mIoU 最高的 EMA 教师权重，分别初始化暗光、低对比、反光专家和混合基线；每个分支重新建立优化器、各训 800 步。常规每批 2 张，累积 8 批，半监督按原配方从第 201 步起加入。四组评分结束后，以三位新专家的单图六类 mIoU 重建矩阵，重训整图 SigLIP2 路由，最终逐场景比较各自专家、混合基线与路由。与 11 月 28 日 DINOv2 相比，同时变更了架构、共同原图训练阶段和物理批量。

11月29日 12:03，原图 E0 完成 800 步；按水面五级 mIoU 选中第 640 步，43 张验证原图上的五级／六类 mIoU 为 53.69%／60.26%。三位专家都从这份 E0 权重起步，各训练 800 步。下表在各自的 129 张场景验证图上复评，输入为 1024×768，单次推理。

| 专家 | 完成复评（北京时间） | 入选步数 | 入选时水面五级 mIoU | 入选时六类 mIoU | 末步六类 mIoU |
|---|---:|---:|---:|---:|---:|
| 暗光 | 13:35 | 120 | 49.24% | 56.51% | 51.01% |
| 低对比 | 15:04 | 320 | 44.20% | 52.40% | 49.39% |
| 反光浪纹 | 16:36 | 120 | 50.61% | 57.71% | 54.17% |

混合基线同样从 E0 训练 800 步，选中第 120 步教师，18:25 完成复评。三位专家对 1,953 张有标训练变体打分后，SigLIP2 整图路由完成 5＋12 轮、492 次参数更新。11 月 29 日 18:46，全队列结束。387 张混合验证图上的六类 mIoU：**自动路由 53.33%，混合基线 54.29%，差 −0.96 个百分点**。暗光和反光的同名专家分别领先同场景基线 3.23、2.26 个百分点，但自动路由在三个场景均低于基线。逐图复算的像素计数与正式报告一致。[最终分场景对照、选模与路由诊断](/semantic/entities/projects/cyanobacteria/mae-v16-six-class-handoff.md#10-deeplabv3原图-e0四组微调及路由的最终结果)

两次两步整图试跑已分别验证半监督和 E0 权重接力，常规两张／三张尾批的峰值分配显存为 12.50／18.24 GiB。R740 运行目录为 `/home/tsk/projects/cyanobacteria_mae/experiments/v16-deeplab-e0-mae-20261129/`；`pipeline.json` 记录完成时间，`original/metrics.csv` 保存 E0 验证曲线，`router/comparison.md` 列出混合总分、分场景及原图成绩，`router/comparison.json` 保留对应的像素计数。

11 月 29 日晚冻结专家继续做路由诊断：纯场景探针只训练五轮选择头，混合六类 mIoU 为 55.30%，在这个开发折比混合基线高 1.02 个百分点。课程训练行里 87.96% 存在缺失等级的误报零分，去掉该项后 19.64% 的行跌出原门槛。[赢家、指标敏感性、探针及三折日期摸底](/episodic/2026/11/29/experiments/cyanobacteria-deeplab-mae-diagnostics.md)

11 月 29 日深夜另启 DeepLab 修复实验。按本人锁定的日期在 217 张有标图内留出 75／72／70 张，三个训练子集与留出子集均含 0–4 级；每折低对比增强的参考图也从该折训练日期重新选择。全程不加载未标图。原图 E0 固定 320 步，各专家和全量混合基线固定 240 步，统一取末步 EMA（上限 0.97），微调时每 16 张严格含 4 张未增强原图。1,953 行路由监督使用专家未训练过的日期；单图质量只平均真值实际出现的水面等级 IoU。11 月 29 日原有的 387 张验证变体、43 张原图继续单列比较。R740 [本轮进度](ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/experiments/v16-deeplab-oof-repair-20261129/pipeline.json)；[划分与冻结配方](ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/experiments/v16-deeplab-oof-repair-20261129/preflight.json)。

11 月 30 日 02:18，17 个分割模型和两套路由完成。折外矩阵的暗光／低对比／反光赢家占比为 41.88%／29.70%／28.42%；旧同源矩阵按同一指标 A 重算，低对比占 39.68%（旧六类口径 44.24%）。387 张混合验证变体上，修复版质量路由六类／水面五级 mIoU 为 53.04%／45.12%，超过纯场景探针 52.52%／44.49%，低于混合基线 56.01%／48.70%。按 A 事后逐图选专家也只有 56.40%／49.16%。43 张原图上，质量路由和混合基线六类分数分别由旧版 53.32%、54.54% 升至 55.21%、59.04%；本轮 E0 为 52.49%。[完整五块报告、权重与复算数据入口](ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/experiments/v16-deeplab-oof-repair-20261129/report.md)。

### V2域内预训练与离线伪标扩容终审

11月30日13:50，按本人新锁定配方完成6个短分割阶段：3,061张真实V2二值图先训400步，217张金标＋843张同日伪标＋2,001张跨日伪标再训六类通才480步，随后同一G0分叉混合基线和三位专才，各200步。三场景387张冻结验证图上，混合基线六类／严格五级mIoU为49.89%／41.60%，比上一轮56.01%／48.70%下降6.12／7.10点；同名专才相对本轮混合基线低1.60／1.91点，按单图指标A事后选专家仅高0.91／1.13点。两种口径均未越过本人设定的“同名专才至少高1.5点且Oracle至少高2.5点”，本轮配方止损，未训练OOF或路由。

扩容入口 `data_hub/annotations/sixclass_pseudo/v1` 已冻结2,844张静态伪标签，日期及原始图像内容均与43张验证图隔离。同日／跨日有效像素保留率为36.89%／19.63%；跨日有效像素89.66%是背景，1级、3级为零，2级仅出现在1张图。后续优先修正筛选后的等级覆盖。全部1,680次成功更新完成，独立像素复算与报告一致。[完整配方、质检、成绩和产物](/episodic/2026/11/30/experiments/cyanobacteria-deeplab-v2-upper-bound.md)。

### 修正SORD阈值的伪标v2终审

11月30日16:31，改用逐类SORD参考峰值和前两名概率差筛选，2,844张伪标两档均通过水面等级占比硬熔断；原伪标v1已在总索引标为deprecated。复用原400步V2-Pretrain，更新为每批8金标＋4同日＋4跨日、权重1／0.5／0.25、Dice仅合并8金标，完成G0 480步及四个分支各200步。

冻结387张混合验证图上，Pooled六类／水面五级为55.99／48.85%，较旧纯人标56.01／48.70%变化-0.02／+0.16点；同名专才较Pooled为+0.66／+0.75点，按指标A事后从三位专才中逐图选择为+2.86／+3.40点。Oracle六类与水面五级均越过2.5点，同名专才均未达到1.5点；按本人锁定的双门槛，本轮DeepLab六类MAE止损，不接OOF路由。[本轮完整配方、质量分布、成绩与验收](/episodic/2026/11/30/experiments/cyanobacteria-deeplab-pseudo-v2-upper-bound.md)。

11月30日仅用CPU补算两套已保存六类MAE预测的Macro-MAE与QWK，43张原图、387张变体逐图GT支持完全对齐；漏判水面统一施加最大等级误差，Oracle重新按单图Macro-MAE选专家。DeepLab同名专才在混合集小幅改善，DINOv2同名专才两项均退步；两套Oracle均改善混合集的有序指标。[完整对照、背景代价与复算验收](/episodic/2026/11/30/experiments/cyanobacteria-mae-ordinal-audit.md)。

## 二值分割

| 实验 | 条件与已知结果 | 入口 |
| --- | --- | --- |
| V1三场景专家与pooled | 日期隔离821／186／193原图；比较完整系统和专家互补，后续采用机制版专家路由 | [专家训练](/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md) |
| V1机制版路由 | 增强test 1,737张；low_lr前景IoU 75.71949%，并列补背景版本75.73078%，基本持平 | [路由结论](/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md) |
| MBAUNet RGB迁移 | 原V1测试193张、896中心ROI；前景IoU 72.69%，同口径E0为76.33% | [完整对照](/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md) |
| V2原图复评 | 与V1有重合来源且掩膜口径变化；保留性能和逐图标注复核 | [V2评测](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md)、[视觉复核](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md) |

机制版场景专家与原图E0、MBAUNet对应不同输入范围和实验配方，按各自表格比较。V1/V2测试均已有历史使用，具体开发边界随各实验保留。

## 五级水面分割

最新人工标注冻结快照为 **11月27日15:26的v1.6，260张已完成人标、940张待标、待重标0张**，线上编辑仍为v1.5。全部260张逐一核对：47张新保存、46张像素等级改变，其中34张在原验证重标队列内、12张在队列外。原尺寸分区与语义标签均保留，另导出兼容既有训练的1024×768数据。[快照差异与尺寸核验](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md)

### 当前模型候选与评价范围

截至12月1日，在v1.6 Fold0的43张未增强验证原图上，单模型最高为11月30日复跑的DINOv2双头过曝模拟B组：第200步Teacher四向翻转推理，**严格五级mIoU 60.61%、含背景六类66.15%**。A／B各跑400次成功更新，217张人标训练、0张未标，整图1024×768。[复跑成绩及完整结果入口](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md)

若纳入三专家自动路由，11月28日DINOv2整图MAE在相同43张原图上的补评为**严格五级61.98%、六类67.32%**；在387张三场景混合变体上则为六类59.64%。混合集当前最高的实测模型仍是当日DINOv2混合基线第360步Teacher，单次推理**严格五级57.99%、六类64.01%**。这些分别使用原图与场景变体，成绩按各自评测集保留。[路由结果](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md)；[混合基线及逐场景对照](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md)。

11月30日20:57完成同一过曝B组配方的四架构对照，各400次纯监督成功更新、43张原图验证：YOLO26m-sem严格五级55.11%、UNet51.35%、SegFormer47.56%、Mask2Former双头查询适配46.31%，均低于DINOv2 B的60.61%。随后CPU排查确认Mask2Former的查询同质化与归一化掩码融合抵消空间差异，四份最佳版本均43／43张整图单类，标为双头适配失败；尚未修改默认读出或重训。[完整成绩、故障机制及产物](/episodic/2026/11/30/experiments/cyanobacteria-v16-architecture-glint.md)。

同日晚间复用DINOv2 B与YOLO26m-sem最佳权重做四向TTA，原43张矩阵与历史精确一致，430张推理约114秒。混合387张上DINO六类／五级54.95%／47.24%，YOLO35.44%／35.39%；指标A Oracle57.07%／49.87%，YOLO赢97张。0.7DINO＋0.3YOLO融合55.89%／48.42%，原图43张为67.45%／62.13%，为双模型融合分数；单模型最高仍为DINO60.61%。YOLO暗光五级仅6.40%，互补主要在低对比与反光；融合混合QWK略降。[完整异构对照与有序指标](/episodic/2026/11/30/experiments/cyanobacteria-dino-yolo-complementarity.md)。

11月30日23:35，补充的ConvNeXt-Base与Swin-Base对照全部完成，固定沿用最高单模型DINOv2 B的400步纯监督配方，217／43日期隔离、实际batch16。ConvNeXt最佳Student TTA第200步严格五级48.71%、六类55.97%；Swin最佳Student TTA第240步57.44%／63.49%，五级分别低于DINO11.89／3.16点，当前单模型最高保持DINO60.61%。两组均400次成功更新、零跳步、零未标、全量微调，八份权重独立重载的像素计数和CPU重算一致。[完整对照与产物](/episodic/2026/11/30/experiments/cyanobacteria-v16-convnext-swin-base.md)。

12月1日，冻结DINO／Swin／修复版M2F／YOLO完成430张四向TTA互补体检。修复版M2F第360步Student原图严格五级55.68%、六类62.14%；四模型原图及旧DINO／YOLO全部430张矩阵精确复现。混合集DINO单模型五级47.24%，四强Oracle59.00%；三模型中DINO＋Swin＋M2F的Oracle58.37%，DINO＋Swin＋YOLO的软融合48.34%，后者略低于旧双模型融合48.42%。助手建议先验证既有冻结模型的质量路由，再决定场景微调；本轮未训练新实验模型或路由。[四强单打、赢家与组合表](/episodic/2026/12/01/experiments/cyanobacteria-four-model-complementarity.md)。

同日完成DINO／修复M2F／YOLO异构三强日期OOF质量路由。三折九模型各400步、0张未标，拼齐1,953行；指标A赢家占42.81%／42.14%／15.05%。SigLIP固定5＋12轮，温度0.05仅在OOF上选择；最终专家直接复用全量Fold0旧权重。混合387张Hard六类／五级56.35%／49.40%，Soft56.71%／49.74%，Soft较单DINO高2.50点、较固定0.5／0.25／0.25静态融合高1.03点；原图Soft65.35%／59.60%，低于DINO60.61%和静态62.96%。暗光Hard选DINO／M2F／YOLO为96／33／0；混合Macro-MAE由0.4664降至0.4395，QWK由0.7593微降至0.7577。最终30组全局成绩独立CPU复算通过，训练全程关闭在线半监督及last.ckpt。[完整协议、三折权重、探针与最终成绩](/episodic/2026/12/01/experiments/cyanobacteria-heterogeneous-oof-routing.md)。

12月2日，为纯Hard补齐217张日期折外正常原图，复用九份OOF专家，新增分割更新为0。原图指标A赢家DINO／M2F／YOLO为71／104／42；正常原图重复三份后，四域各651条，共2,604条，仍从同一SigLIP初值固定训练5＋12轮。新版Hard原图六类／五级64.69%／58.79%，五级较旧Hard低0.68点、较DINO低1.82点；混合集55.77%／48.73%，低于旧Hard49.40%，与静态融合48.71%接近，修复未达标。暗光选人92／37／0，仍零选YOLO；混合Macro-MAE改善但QWK下降，原图两项均下降。25组全局成绩及430张选人经CPU复算，旧输入保持不变，未在最终验证集挑轮次或追加调参。[完整配方、原图OOF及失败结果](/episodic/2026/12/02/experiments/cyanobacteria-hard-router-original-repair.md)。

随后按本人指令启动全量v1.6日期五折Hard交叉验证，复用12月1日Fold0（混合五级49.40%），串行补Fold1–4各3全量＋9内折专家、固定5＋12轮质量路由及5轮场景探针，共48个新分割模型。外折验证原图43／54／55／54／54张，合计2,340张三场景变体；路由仅使用退化OOF，不混正常图，不做动态Soft或温度搜索，分割全程纯监督、save_last=false，内折矩阵通过CPU核验才清九份权重。Fold0历史最终专家曾在43张验证原图上选best，本轮原样复用；补跑四折仅用训练侧24张图选模。12月2日10:38已完成Fold1验收、22／48个新模型，Fold2第三内折M2F运行中。Fold1混合六类／五级50.19%／42.26%，五级较DINO高0.78点、较静态高0.72点，暗光零选YOLO；低对比及反光退步，混合Macro-MAE与QWK两项也均略退步。九份Fold1内折权重已清理，全量成绩待完成。[冻结划分、阶段结果与接续入口](/episodic/2026/12/02/experiments/cyanobacteria-heterogeneous-hard-fivefold.md)。

下表保留11月27日的历史单模型对照，各行采用各组独立选出的较高分版本。

| 权重／推理方式 | 严格五级mIoU | 含背景六类mIoU | Macro-MAE（级，越低越好） |
| --- | ---: | ---: | ---: |
| 旧v1.5双头Student第200步／四向翻转，固定权重按v1.6重评 | 59.66% | 65.33% | 0.27 |
| v1.6沿用旧双头训练配方，修复后Student第360步／四向翻转 | 59.93% | 65.70% | 0.33 |
| 无过曝A组Teacher第180步／原图 | 56.92% | 63.10% | 0.32 |
| 过曝模拟B组Teacher第200步／四向翻转 | **60.52%** | **66.08%** | 0.30 |

B比A严格五级高3.60个百分点，比旧权重高0.86个百分点；指定五张强光图中四张提高，合并mIoU为56.45%→59.13%，#275仍下降12.65个百分点。旧权重的Macro-MAE更低，指标取舍继续保留。同用Teacher四向翻转时，A／B为56.77%／60.52%。

严格五级从整幅6×6混淆矩阵平均0—4级IoU，水面与背景互判照常扣分；六类再把背景5纳入平均。水面内等级mIoU则限定真值水面并跳过水岸门控，边界Relaxed另有指定容差。定义和固定预测示例统一见[有序分割指标](/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md#六类水面五级与边界容差2026-11-27)。

验证日期为20250416、20250420、20250824，分别4／6／33张；现有成绩在同一Fold0反复选模，人工复核也曾查看模型预测。当时的新配方尚未运行Fold1—4，独立日期的泛化及实际逐图修订用时仍待验证。上述新权重用于离线实验，截至所读记录，在线工作台预测继续沿原来源。

旧双头与A的原图分数仅差0.23个百分点；两者的标签、学习率调度、采样及推理收益分别留有记录。详细交叉复评已归入[过曝实验的差距核对](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md#5-旧双头与无过曝-a-组的差距核对2222记录复盘时归并)，原件按固定S3版本保存。

11月28日补完[旧配方的同条件对照](/episodic/2026/11/28/experiments/cyanobacteria-v16-dual-historical-matched.md)。在相同43张v1.6验证图上，固定第200步Student四向翻转，两项代码修复合计对应 −2.85 个百分点；修复后再换训练标注，对应 −3.92 个百分点。新标注组跑满800步，严格五级从第360步峰值59.93%回落至末步49.98%。只跑了Fold 0。

### v1.5来源与重标经过

v1.5于11月26日16:21发布，初始260张已标注、940张待复核，标签为水面0—4级、背景5、忽略255。相对最初v1.4增加44张：41张后续新增保存、3张实际由qirz保存但仍归杜名下的漏筛记录。三张已转至tangshaokun，本人重新标注的25张原杜任务全部保留；筛选按最新可信实际保存者，任务归属单独记录。[来源与发布](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md)

11月26日23:57先将3级误报Top-5转为待重标；11月27日01:23扩展至Fold0全部43张，均归tangshaokun，当时为217张已标注、43张待重标、940张未标注。**15:26冻结v1.6时，43张均已完成重标，队列归零。** 界面保留原模型第240步预测供对照；操作及状态变化统一见[工作台重标队列](/semantic/entities/projects/cyanobacteria/annotation/workspace.md#分割重标队列)，此前集中错误位置见[逐日期诊断](/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md#3-按验证日期拆账)。

### 历史实验与已确认的机制

| 阶段 | 条件、结论与详细入口 |
| --- | --- |
| v1.6边界诊断与松弛对照，11月27日 | 旧双头水面错分的85.09%在半径8像素核心区。两组各400步，固定Student四向翻转的严格五级为51.72%／51.61%；松弛使3／4级改善、0—2级下降，各组最高版本均低于旧权重59.66%。[边界拆账与配置](/episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md) |
| v1.5前景六分类／双头半监督，11月27日 | 背景单独学习，SORD只覆盖水面0—4级。Jarvis误恢复40轮后按本人纠正改为每组800次有效更新，06:20前均完成。六分类／双头的最佳水面内等级为51.94%／54.44%，完整图五级为51.54%／53.97%，含背景六类为58.39%／60.54%。best均在未标权重为0的阶段；[预算、训练与结果](/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md)、[双头配置／Loss／源码](/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md)。 |
| v1.5 DINOv2＋区域KL及A／B对照，11月26日 | 260张、217／43按日期隔离。800步Student四向TTA的水面内等级为58.85%；后续各400步，A／B同口径为55.67%／55.27%。A第220步原图为当日最高59.46%，3／4级IoU为23.39%／61.57%；原图与TTA分别保存best。3级偏置60.10%作诊断。[800步记录](/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md)、[400步配对与重载](/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md) |
| v1.2.1正式初稿 | 88张人标全量训练，四种损失各40轮；正式采用CE＋Dice末轮、有序中位数解码，为1,112张生成初稿，随后按等级归组。该轮无验证／测试；[DeepLab记录](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md)保留旧70张留出探索与发布。 |
| v1.3与156张损失对照 | 按本人要求仅用qirz和孔星宇的156张，排除杜，batch32、40轮全量训练，导入1,044张预测；[发布](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md)。同初值SORD／EMD²对照记录训练拟合，SORD在mIoU及Macro-MAE领先，逐级取舍见[损失对照](/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md)。 |
| 185张日期留出与五折 | 本人确认新增29张合并回v1.2并迁移qirz任务。129／56留出下MAP mIoU为CE35.08%、SORD38.79%、EMD²36.50%；[留出记录](/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md)。整日期五折另留内部验证，外层mIoU折均值29.66%／30.06%／28.39%，存在跨日拟合落差；[五折记录](/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md)。 |
| 重度Copy-Paste | 固定185张五折、供体限训练日期，重度Recall折均值40.03%→51.26%，mIoU30.06%→28.92%；原SORD保留为基线，详见[增强规则及结果](/episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md)。 |
| v1.4合并及监督／半监督 | 初始216张人标、984张待复核；[发布快照](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md)。Fold0为173／43，日期隔离后未标963张；两组40轮Student／Teacher为41.03%／51.15%，实际更新239／2,439次。未标损失权重0的第6轮Student已52.81%，未标前向仍更新BN及随机状态；[完整预算与结果](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md)。 |
| v1.4快速800步与修正 | 新增强和物理batch8／累积2的Student TTA最高45.51%。同360步下，仅翻转batch8为44.13%，恢复物理2／累积8后为52.86%。Batch Dice与BatchNorm均受物理batch影响，该MiT配方后续放大batch需先做准确率对照。修正版已补足800步，累计45分07秒，best仍在360步；固定复测训练mIoU77.44%→84.88%、验证49.18%→39.90%，后半程过拟合，0／4级退步突出。[相邻对照、完整续训及权重](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md) |

v1.3最初的GPT五图预标及DINOv2早期试点保留在[历史实验](/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md)。完整七项指标、逐级结果、训练预算和产物由各实验页维护，[实验总表](/semantic/entities/projects/cyanobacteria/experiments/catalog.md)统一导航；在线人标数量按实际版本读取。

## 标注与后续分析

### 11月26日：按范围赋等级与预测连贯性

本人说明，标注时会“一个范围视为某个等级”，不会细致地按颜色把每个像素单独描出。本人提出用DINOv2 ViT-B/14、SLIC超像素概率平均，以及SORD＋0.5 Dice之外的1/16分辨率区域分布KL损失。该说明记录本人的实际操作方式；区域的最小尺度、何种小块必须另分等级仍需结合样例确定。

Jarvis建议按“局部范围的整体严重程度”理解这类监督：允许圈内颜色和纹理变化，同时在真实等级变化处保留边界。DINOv2多尺度分割头与区域KL的合并训练已完成，组件贡献留待后续消融。Mask2Former显式预测区域掩膜及类别，可作为后续候选；逐像素自回归涉及生成顺序和串行推理成本，建议排在并行区域方案之后。这些是方案判断。

独立后处理已复用旧Fold0权重和原43张冻结标签完成：直接TTA52.8560%，5×5概率均值52.8970%，SLIC300／600为52.6410%／52.6786%。这组设置收益有限；SLIC按颜色与位置形成的小块，需结合反光、波纹和真实细藻带理解。后处理只读取原图和预测概率，人工验证标签用于评分。[实际耗时与对照](/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md#两项实验)

AvgPool＋KL约束局部类别占比。例如同样一半1级、一半2级，左右各一大片与棋盘状交错可以得到同一分布损失；成片性需要另加区内一致性或由区域解码结构表达。本日合并训练已在SORD＋0.5 Dice上采用0.2倍区域KL，其单独作用待消融：真值先转成五通道one-hot，再与预测概率按有效水面像素池化；背景5、忽略255和全无效块分别屏蔽，按有效块归一化。区域一致性建议限定在同一人工等级的局部内部，保护跨级边界；当前同级分区可能含多个不相连块，不能直接将一个区域ID当作一个连续几何区域。边界模糊的样例可进一步评估降低边界监督权重，原人工标签继续保留。

本人随后明确优先提点、争取80%mIoU，选择把DINOv2与区域KL合并训练，后续再做消融。800步最终配置为reg4全量微调、Batch Dice、区域KL0.2、骨干／头峰值1e-5／5e-4、预热60步、EMA上限0.99。本人将batch32改为16后，从40步完整状态续到800步；实际曝光13,456次。低显存已核实来自FlashAttention与梯度检查点，整图右／下补边后还原，骨干实际更新。A／B后续各400步，batch16、预热40步、EMA0.97，共同初值；B仅把SORD类别权重改为全1，区域KL仍为0.2。具体配置、恢复和检查记录均在上述两份v1.5实验页。

第240步DINOv2的43张四向TTA诊断显示：预测为3级的像素中，真值为2／4级的分别占33.97%／33.36%，3级假阳性的99.06%集中在2025-08-24。实验页逐图目视核对记录指出，误报Top-5的有效水面真值均只有2级与4级；其中#284、#275、#287有细碎的2／4级交错，模型在较大连续范围预测3级。**Jarvis建议优先复核这些过渡区域应如何按范围判级，区分等级标准、日期外观变化和模型错误的影响；该建议尚未形成本人的新判级决定。** 偏置−0.40时得分为60.10%，该偏置会降低3级Recall、增大Macro-MAE，保留诊断用途。原图、冻结标签、混淆矩阵及五图入口见[400步记录](/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md)。

实际操作见[分割编辑器](/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md)、[区域判级参照](/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md)和[多人协作](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md)。水华、均匀绿水与RGB标签的适用范围见[标注口径研究](/semantic/concepts/computer-vision/bloom-definition-and-labeling.md)，五级评价定义见[有序分割指标](/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md)。

二值阶段的已试路线与过程回查[研究资料](/semantic/entities/projects/cyanobacteria/index.md)；所有独立实验由[实验总表](/semantic/entities/projects/cyanobacteria/experiments/catalog.md)导航。
