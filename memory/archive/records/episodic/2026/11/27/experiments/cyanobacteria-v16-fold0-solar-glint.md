---
type: Experiment Record
title: v1.6 Fold 0 水面太阳过曝模拟对照
description: 纯监督双头模型用217张图训练、43张图验证，两组各全量微调400步；A与过曝增强B的严格五级、逐类指标和五张强光图
status: stable
tags: [cyanobacteria, segmentation, fold0, sun-glint]
generated:
  by: agent:jarvis
  at: "2026-12-15T19:58:49+08:00"
sources:
  - resource: /episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md
  - resource: /episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-27-v16-fold0-solar-glint
    author: agent:jarvis
    title: 两组各400次成功更新、保存权重复评和指定五张原图对比
  - resource: command://ssh/hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/experiments/v16-dinov2-fold0-glint-20261130/complete-results.json
    author: agent:jarvis
    title: 11月30日末步实际学习率为零的独立复跑，含八份权重、三日和五张强光图的复评
  - resource: s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-27/old-vs-A-diagnosis.json?versionId=9a930dd7-d136-49d2-b740-10d2a4a5d7cd
    author: agent:jarvis
    title: 固定旧权重与A组的同图新旧标签交叉复评；复盘整理时按指定版本回读并经cmp核对
---

# v1.6 Fold 0：纯监督双头与水面过曝模拟

**11月30日复跑。** 仍用相同的217张训练、43张验证及种子42的新建共同初值，只跑DINOv2双头；本轮第400次更新实际使用的学习率为零。A和B均完成400次成功更新，未标图为0。按全体43张的严格端到端五级mIoU选模，A为第180步Teacher单次推理 **56.65%**，B为第200步Teacher四向翻转 **60.61%**；旧v1.5权重在相同验证集上为59.66%。8月24日33张的A/B为33.31%/36.07%，指定五张合并为56.28%/59.03%，其中4张改善，275号下降13.43个百分点。两组各四份权重复评后与训练时保存的验证混淆矩阵完全一致。[11月30日完整结果](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/cyanobacteria_mae/experiments/v16-dinov2-fold0-glint-20261130/complete-results.json)。

下列各节保留11月27日原实验的结果。

## 1. 三句结论

1. 组 A 没有重回 60%：在 v1.6 Fold 0 上，最高是第 180 步 Teacher 原图推理的 **56.92%**。
2. 只在训练时加水面过曝模拟后，组 B 的最佳严格五级 mIoU 达到 **60.52%**，比 A 高 **3.60 个百分点**，也超过旧权重的 59.66%（同用 Teacher 四向翻转比较，A 为 56.77%，B 为 60.52%）。
3. 指定五张强光图里 **4 张改善**，合并 mIoU 从 **56.45% 升到 59.13%**；284 号提高 12.76 点，275 号下降 12.65 点。

## 2. 总成绩

仅跑 Fold 0；217 张训练、43 张验证，两组各 400 步。六类包含背景，Macro-MAE 是按真实等级等权计算的平均判级误差，越低越好。末步列在同一推理方式下读第 400 步；旧权重只重评了第 200 步。

| 权重（推理方式） | 最佳步数 | 严格五级 % | 六类 % | Macro-MAE（级） | 8/24 严格五级 % | 末步严格五级 % |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| 旧 v1.5 Student 四向翻转 | 200 | 59.66 | 65.33 | 0.27 | 34.59 | 未重评 |
| A Student 原图 | 200 | 54.33 | 60.95 | 0.37 | 31.67 | 49.21 |
| A Teacher 原图 | 180 | 56.92 | 63.10 | 0.32 | 33.65 | 49.18 |
| B Student 四向翻转 | 320 | 58.44 | 64.37 | 0.33 | 34.08 | 56.26 |
| B Teacher 四向翻转 | 200 | 60.52 | 66.08 | 0.30 | 36.03 | 56.21 |

## 3. 各等级 IoU / 查准率 / 召回率（%）

| 等级 | 旧 Student 四向翻转 | A Teacher 原图 | B Teacher 四向翻转 |
| :--- | ---: | ---: | ---: |
| 0 | 56.18 / 62.04 / 85.60 | 62.03 / 86.93 / 68.41 | 63.04 / 91.80 / 66.80 |
| 1 | 74.32 / 94.36 / 77.77 | 62.88 / 85.28 / 70.53 | 70.86 / 85.85 / 80.23 |
| 2 | 69.08 / 80.57 / 82.89 | 58.26 / 72.77 / 74.51 | 61.48 / 76.54 / 75.75 |
| 3 | 47.87 / 60.48 / 69.66 | 44.65 / 56.86 / 67.52 | 46.42 / 59.22 / 68.23 |
| 4 | 50.85 / 74.27 / 61.72 | 56.78 / 75.20 / 69.86 | 60.78 / 77.75 / 73.58 |
| 5 背景 | 93.71 / 97.19 / 96.32 | 94.00 / 97.18 / 96.63 | 93.87 / 97.23 / 96.45 |

## 4. 产物路径

- [四张增强自检图](/home/Shaokun.Tang/Projects/LifeKernel/tmp/cyano-v16-glint/debug/glint_aug_check.png)
- [五张强光对比拼图](/home/Shaokun.Tang/Projects/LifeKernel/tmp/cyano-v16-glint/debug/noon_glint_compare/) · [五张总览](/home/Shaokun.Tang/Projects/LifeKernel/tmp/cyano-v16-glint/debug/noon_overview.jpg)
- R740 权重根目录：`/data1/tsk/cyanobacteria_mae/segmentation-v16-solar-glint-20261127/`
- A：`A/best_teacher_raw_fold0.pth`；B：`B/best_teacher_fold0.pth`；两组各自的最佳 Student 另存为 `A/best_student_raw_fold0.pth`、`B/best_student_fold0.pth`。
- [完整 JSON](/home/Shaokun.Tang/Projects/LifeKernel/tmp/cyano-v16-glint/complete-results.json)；R740 同一根目录下的 `complete-results.json` 为归档原件。

## 5. 旧双头与无过曝 A 组的差距核对（22:22记录，复盘时归并）

本节接续[分割入口](/semantic/entities/projects/cyanobacteria/segmentation.md)原有诊断，保留11月27日晚的结果。固定两份最佳权重、同用43张验证原图和严格端到端五级指标，再分别对照v1.5与v1.6标签；本次没有重训。

| 固定权重／推理 | v1.5严格五级 | v1.6严格五级 |
| --- | ---: | ---: |
| 旧Student第200步／原图 | 50.85% | 57.15% |
| 旧Student第200步／四向翻转 | 53.97% | 59.66% |
| A Teacher第180步／原图 | 50.44% | 56.92% |
| A Teacher第180步／四向翻转 | 50.47% | 56.77% |

原图推理时两份权重在v1.6上相差0.23个百分点；各取自身较高分的推理方式时，相差2.74个百分点（按未取整值相减）。旧权重受益于四向翻转，A组在原图与翻转之间接近持平。此前同口径错分诊断记录，按各自较高分的推理方式，A更常把真1判成2（12.57%→27.23%）、真2判成3（14.38%→20.33%）；这两项比例沿原分割入口的记录保留，交叉复评JSON保存的是总体／逐类IoU及训练上下文。

两组203份初始张量逐份相同。v1.5→v1.6实际修改了12张训练图与34张验证图；旧模型／A在第200步的头学习率分别为4.5772e-4／2.9556e-4，骨干分别为9.1544e-6／5.9112e-6，采样流程也不同。此时旧模型与A的未标损失权重均为0。Jarvis据此将差距解释为训练标签、调度、采样及推理方式共同变化下的结果，各因素贡献继续待单独对照。

[交叉复评原件](s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-27/old-vs-A-diagnosis.json?versionId=9a930dd7-d136-49d2-b740-10d2a4a5d7cd)共4,195字节，复盘整理时上传并按指定版本回读，`cmp`逐字节一致；本机原件继续保留，供原任务使用。
