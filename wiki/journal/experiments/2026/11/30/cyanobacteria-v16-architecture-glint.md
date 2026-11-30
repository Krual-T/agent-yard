---
type: Experiment
title: v1.6固定过曝配方的四架构纯监督对照
description: 四组各400步已完成；严格五级YOLO26为55.11、UNet51.35、SegFormer47.56、Mask2Former双头适配46.31%，均低于DINOv2的60.61%
status: stable
tags: [cyanobacteria, segmentation, architecture-comparison, fold0]
generated:
  by: agent:jarvis
sources:
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-architecture-glint-20261130/complete-results.json
    title: 四模型十六份重载权重的独立复评与DINOv2参考
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-architecture-glint-20261130/completion-audit.json
    title: 成功更新、零未标、冻结参数、全局矩阵及任务工作树回收验收
  - resource: ../27/cyanobacteria-v16-fold0-solar-glint.md
    title: 本轮固定沿用11月30日DINOv2过曝B组的训练配方
---

# v1.6固定过曝配方的四架构纯监督对照

2026年11月30日17:54至20:57，R740串行完成四组训练及十六份最佳权重重载复评，队列状态success，总用时约3小时5分钟。四组均完成400次成功更新、零跳步，每组曝光6,400张有标样本、未标0张、冻结参数0。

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

Mask2Former最佳权重在43张原图上的背景预测列全部为0，背景IoU为0，因此六类38.59%显著低于五级46.31%；末步五级回落至33.82%，该双头查询适配存在训练稳定性问题。本轮保留原生像素／查询解码器，使用双头查询读出及统一密集损失，关闭Hungarian匹配与辅助损失；这项成绩的适用范围就是本次适配及400步配方。复评重复得到相同矩阵，具体训练失败机制仍待单独排查，未额外修改或重训。

其余三组最佳背景IoU：UNet93.57%、SegFormer92.52%、YOLO26为92.23%。本表的Macro-MAE来自条件五级头，跳过水岸门控，与[冻结六类矩阵的背景最大惩罚复算](cyanobacteria-mae-ordinal-audit.md)分别保留定义。

## 固定训练条件

v1.6 Fold0的217张人标训练、43张未增强原图验证，日期20250416／20250420／20250824；全程纯监督，未跑Fold1—4、MAE、OOF或伪标。1024×768整图、实际batch16累积1、水平／垂直翻转及水面过曝概率0.5，Water BCE＋SORD(T1、仅217张重算温和权重)＋0.5 Batch Dice；骨干／头峰值LR1e-5／5e-4、AdamW权重衰减0.01，前40步warmup、400步末端实际LR归零，EMA上限0.97，梯度裁剪0。与DINOv2 B组配置逐项核对，模型结构、各架构预训练来源和输出路径按本轮模型分别登记。

DINOv2使用其官方自监督预训练；新模型骨干使用各自ImageNet预训练：ResNet50、MiT-B3、Swin-S、YOLO26m-cls。模型规模、查询式双头与YOLO语义头的适配记录在完整JSON。不同预训练来源是本对照的组成条件；结果用于评估固定DINO微调配方下的实际迁移表现。

## 产物与验收

R740运行根：`/data1/tsk/cyanobacteria_mae/segmentation-v16-architecture-glint-20261130/`。每组子目录保存`best_student_fold0.pth`、`best_teacher_fold0.pth`及对应raw版本；五张强光图284／275／287／265／282的原图、真值与四模型预测六联图在`debug/noon_compare/`。

16份权重均重新加载，在43张验证图上的像素混淆矩阵与训练选模时逐项完全相同，CPU独立重算五级／六类mIoU一致。全CPU回归342通过、2跳过、6个GPU用例排除，七个有序指标手算样例通过。所有源代码已集成R740本地main；主目录既有修改及未追踪文件保持原样。
