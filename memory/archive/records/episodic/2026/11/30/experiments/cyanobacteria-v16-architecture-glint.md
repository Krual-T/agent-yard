---
type: Experiment
title: v1.6固定过曝配方的四架构纯监督对照
description: 四组各400步已完成；严格五级YOLO26为55.11、UNet51.35、SegFormer47.56、Mask2Former双头适配46.31%，均低于DINOv2的60.61%
status: stable
tags: [cyanobacteria, segmentation, architecture-comparison, fold0]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:08:32+08:00"
sources:
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-architecture-glint-20261130/complete-results.json
    title: 四模型十六份重载权重的独立复评与DINOv2参考
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-architecture-glint-20261130/completion-audit.json
    title: 成功更新、零未标、冻结参数、全局矩阵及任务工作树回收验收
  - resource: /episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md
    title: 本轮固定沿用11月30日DINOv2过曝B组的训练配方
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-mask2former-diagnostics-20261130/summary.json
    title: CPU冻结权重探针、全图单类核对及查询梯度退化实验
---

# v1.6固定过曝配方的四架构纯监督对照

2026年11月30日17:54至20:57，R740串行完成四组训练及十六份最佳权重重载复评，队列状态success，总用时约3小时5分钟。四组均完成400次成功更新、零跳步，每组累计使用有标样本6,400张次、未标0张、冻结参数0。

217张人标训练，43张冻结原图验证；所有新模型全量微调400次成功更新。输入1024×768，实际batch16、累积1，过曝概率0.5；损失、学习率、EMA与11月30日DINOv2 B组一致。

| 模型 | 最佳版本／步数 | 严格水面五级mIoU | 六类mIoU | 水面内Macro-MAE | 8月24日五级mIoU | 末步五级mIoU |
|---|---|---:|---:|---:|---:|---:|
| DINOv2 B（已有参考） | Teacher / TTA / 200 | 60.61% | 66.15% | 0.295 | 36.07% | 57.49% |
| U-Net / ResNet-50 | student / 240 | 51.35% | 58.39% | 0.380 | 33.24% | 50.21% |
| SegFormer / MiT-B3 / decoder256 | student / 100 | 47.56% | 55.05% | 0.447 | 29.14% | 45.57% |
| Mask2Former / Swin-S / dual query | student / 260 | 46.31% | 38.59% | 0.387 | 19.12% | 33.82% |
| YOLO26m-sem / dual | student / 180 | 55.11% | 61.29% | 0.357 | 30.37% | 51.56% |

这是固定微调配方与400步预算的对照。Mask2Former保留查询式结构并接双头读出，统一使用本轮损失；YOLO26使用语义分割结构，骨干来自ImageNet分类权重，SPPF及分割部分新初始化。各模型规模和预训练来源见完整JSON。

Student／Teacher与Raw／四向翻转的全部独立选模成绩、逐类IoU/Precision/Recall、日期成绩及混淆矩阵见`complete-results.json`；16份权重均重新加载并逐项核对像素计数。五张强光图的六联图在`debug/noon_compare/`。

## 结果解释与边界

DINOv2 B仍是本折当前最高的单模型，严格五级60.61%、六类66.15%；四种新架构中YOLO26m-sem最接近，严格五级低5.50个百分点。UNet、SegFormer、Mask2Former该次双头适配版分别低9.25、13.04、14.29点。四组最终入选均为Student四向翻转，步数依次240、100、260、180；各模型均完整训练到400步，入选步数来自每20步验证的严格五级最优值。

Mask2Former最佳权重在43张原图上的背景预测列全部为0，背景IoU为0，因此六类38.59%显著低于五级46.31%；末步五级回落至33.82%。同日晚间CPU排查确认，本次双头查询适配已经退化为整图分类：四份最佳权重各自43／43张图均只输出一个类别。该成绩标为适配失败，保留历史数值与权重，避免将其解读为原生Mask2Former的架构上限。

### Mask2Former双头适配的故障机制

本次保留原生像素／查询解码器，以100个查询各自的五级／水岸logit按sigmoid区域掩码加权，再除以全部掩码之和；为沿用DINO配方，关闭了Hungarian匹配、查询掩码监督与辅助损失。冻结最佳权重的CPU整图探针表明，查询几乎成为同一个向量，区域掩码接近全图覆盖；相同的查询分数经归一化加权后，掩码的空间变化相互抵消，得到图像级常数。

| 探针图ID | 查询间平均余弦相似度 | 掩码平均激活 | 水岸logit空间标准差 | 整图预测 |
|---|---:|---:|---:|---|
| 260 | 0.99999983 | 0.999574 | 6.55×10⁻⁸ | 全图2级；真背景占42.14% |
| 275 | 0.99999985 | 0.999940 | 5.80×10⁻⁷ | 全图3级 |
| 38 | 0.99999991 | 0.998011 | 4.22×10⁻⁷ | 全图1级 |

像素特征仍有空间变化，直接把所有查询掩码替换为1，对输出log概率的最大影响仅约3.34×10⁻⁶。初始化权重在#260上的查询相似度已达0.999868，训练进一步同质化并使掩码饱和。合成双像素反向探针中，相同查询经该读出后，Water BCE对掩码的梯度恰为0；为查询指定不同区域真值时，掩码梯度恢复至约0.25。这个退化状态缺少维持查询分工的监督，是处理空间信息失败的具体机制。

另外发现读出使用原始末层查询，缺少原生分类头采用的最终LayerNorm；对上述三张冻结预测单独补齐归一化后，仍全部为整图单类，故该项需修正但不足以恢复分割。若继续保持统一密集双头损失，建议改为类别专属语义查询、直接监督空间输出；恢复原生匹配／区域掩码及辅助监督则单列配方。该修复方向尚未正式训练验证。本次仅CPU前向与合成梯度实验，无新增分割训练、无GPU占用、无历史权重或默认读出修改。机制对照见[HF实现](https://github.com/huggingface/transformers/blob/v4.51.3/src/transformers/models/mask2former/modeling_mask2former.py)及[原生语义推理与监督](https://github.com/facebookresearch/Mask2Former/blob/main/mask2former/maskformer_model.py)。

其余三组最佳背景IoU：UNet93.57%、SegFormer92.52%、YOLO26为92.23%。本表的Macro-MAE来自条件五级头，跳过水岸门控，与[冻结六类矩阵的背景最大惩罚复算](/episodic/2026/11/30/experiments/cyanobacteria-mae-ordinal-audit.md)分别保留定义。

## 固定训练条件

v1.6 Fold0的217张人标训练、43张未增强原图验证，日期20250416／20250420／20250824；全程纯监督，未跑Fold1—4、MAE、OOF或伪标。1024×768整图、实际batch16累积1、水平／垂直翻转及水面过曝概率0.5，Water BCE＋SORD(T1、仅217张重算温和权重)＋0.5 Batch Dice；骨干／头峰值LR1e-5／5e-4、AdamW权重衰减0.01，前40步warmup、400步末端实际LR归零，EMA上限0.97，梯度裁剪0。与DINOv2 B组配置逐项核对，模型结构、各架构预训练来源和输出路径按本轮模型分别登记。

DINOv2使用其官方自监督预训练；新模型骨干使用各自ImageNet预训练：ResNet50、MiT-B3、Swin-S、YOLO26m-cls。模型规模、查询式双头与YOLO语义头的适配记录在完整JSON。不同预训练来源是本对照的组成条件；结果用于评估固定DINO微调配方下的实际迁移表现。

## 产物与验收

R740运行根：`/data1/tsk/cyanobacteria_mae/segmentation-v16-architecture-glint-20261130/`。每组子目录保存`best_student_fold0.pth`、`best_teacher_fold0.pth`及对应raw版本；五张强光图284／275／287／265／282的原图、真值与四模型预测六联图在`debug/noon_compare/`。

16份权重均重新加载，在43张验证图上的像素混淆矩阵与训练选模时逐项完全相同，CPU独立重算五级／六类mIoU一致。全CPU回归342通过、2跳过、6个GPU用例排除，七个有序指标手算样例通过。所有源代码已集成R740本地main；主目录既有修改及未追踪文件保持原样。
