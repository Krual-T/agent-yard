---
type: Experiment
title: DINOv2-B与YOLO26m-sem的三场景异构互补推理
description: 430张四向TTA约114秒完成；混合严格五级47.24%→指标A Oracle49.87%、0.7DINO软融合48.42%，YOLO暗光明显退化
status: stable
tags: [cyanobacteria, segmentation, heterogeneous-fusion, fold0]
generated:
  by: agent:jarvis
sources:
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-dino-yolo-complementarity-20261130/complete-results.json
    title: 两模型、两档软融合、指标A Oracle的430张像素混淆矩阵及全局指标
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-dino-yolo-complementarity-20261130/verification.json
    title: 原图精确复现、全表独立CPU重算与权重未改动核验
  - resource: /episodic/2026/11/30/experiments/cyanobacteria-v16-architecture-glint.md
    title: 两份权重沿用的训练配置和架构对比
---

# DINOv2-B与YOLO26m-sem的三场景异构互补推理

2026年11月30日，复用DINOv2-B第200步Teacher与YOLO26m-sem第180步Student，两者均只在v1.6 Fold0的217张人标上训练。训练清单逐项一致，与43张验证原图的20250416／20250420／20250824三个日期零重叠。仅运行冻结权重推理，无新增训练更新。

R740 RTX3090、batch1、1024×768整图、四向翻转TTA，FP16前向、FP32联合六类概率平均。43张原图先通过硬检查：DINO严格五级60.6059%、YOLO55.1054%，两份像素混淆矩阵与历史结果完全相同；随后直接读取冻结的387张场景变体。全部430张、两模型和两档融合用时114.24秒，PyTorch峰值分配约836MiB。保留已有GPU进程。

## 混合集与分场景结果

表中单元为六类／严格水面五级mIoU%；逐图赢家与Oracle均按指标A，即只对真值出现的水面类取端到端IoU平均。Oracle读取验证真值，作为事后互补分析。所有汇总先合并像素混淆矩阵再计分。

| 验证集 | DINOv2-B | YOLO26m-sem | YOLO赢图 | Oracle | Oracle减DINO | 0.7DINO＋0.3YOLO | 融合减DINO |
|---|---:|---:|---:|---:|---:|---:|---:|
| 混合387 | 54.95／47.24 | 35.44／35.39 | 97／387，25.1% | 57.07／49.87 | +2.13／+2.63 | 55.89／48.42 | +0.94／+1.18 |
| 暗光129 | 43.54／33.69 | 8.06／6.40 | 4／129，3.1% | 44.21／34.54 | +0.67／+0.85 | 43.33／33.65 | −0.21／−0.04 |
| 低对比129 | 54.26／46.32 | 51.33／43.14 | 62／129，48.1% | 57.73／50.62 | +3.47／+4.30 | 55.30／47.52 | +1.03／+1.20 |
| 反光129 | 65.34／59.66 | 58.83／52.20 | 31／129，24.0% | 67.90／62.79 | +2.56／+3.13 | 67.43／62.14 | +2.09／+2.48 |
| 原图43 | 66.15／60.61 | 61.29／55.11 | 11／43，25.6% | 69.89／65.15 | +3.74／+4.55 | 67.45／62.13 | +1.30／+1.52 |

YOLO三场景均低于DINO；低对比最接近，严格五级低3.18点，且相对自身原图只降11.96点，DINO同场景降14.29点。YOLO暗光严格五级从55.11%降至6.40%，该场景鲁棒性明显较差。

两档融合按混合387张的严格五级统一选权重，六类指标也选中同一档。0.5／0.5混合六类／五级仅42.08%／42.71%，暗光15.22%／14.62%；两档完整保留在JSON。固定选中的0.7／0.3同时用于所有子集，未逐场景挑权重。融合无新训练，但仍需运行两个模型；权重在本开发验证集择优，尚无独立测试确认。

## 有序指标

只统计真值水面0—4级，漏判背景的绝对等级误差统一为4、QWK二次代价为16；真值背景行忽略。定义沿用[11月30日CPU有序指标审计](/episodic/2026/11/30/experiments/cyanobacteria-mae-ordinal-audit.md)，与旧报告不含水岸门控的条件Macro-MAE分别解释。

| 验证集 | DINOv2-B | YOLO26m-sem | 指标A Oracle | 0.7DINO＋0.3YOLO |
|---|---:|---:|---:|---:|
| 混合387 | 0.4664／0.7593 | 1.3762／0.2084 | 0.4499／0.7595 | 0.4643／0.7569 |
| 暗光129 | 0.6357／0.6684 | 3.2095／0.0152 | 0.6279／0.6743 | 0.6541／0.6470 |
| 低对比129 | 0.4412／0.7606 | 0.5114／0.7150 | 0.4218／0.7582 | 0.4337／0.7645 |
| 反光129 | 0.3221／0.8313 | 0.4075／0.7662 | 0.3001／0.8271 | 0.3052／0.8385 |
| 原图43 | 0.3204／0.8364 | 0.3843／0.7932 | 0.2841／0.8507 | 0.3093／0.8418 |

混合mIoU可由融合直接改善，混合QWK则从0.7593略降至0.7569；低对比与反光的mIoU都有增益，暗光无增益。指标A Oracle按局部IoU选图，因此不保证每个子集的QWK同步提高，例如低对比与反光。

## 权重与产物

- DINO：`/home/tsk/projects/cyanobacteria_mae/experiments/v16-dinov2-fold0-glint-20261130/B/best_teacher_fold0.pth`。
- YOLO：`/data1/tsk/cyanobacteria_mae/segmentation-v16-architecture-glint-20261130/yolo26/best_student_fold0.pth`。
- 结果目录：`/data1/tsk/cyanobacteria_mae/segmentation-dino-yolo-complementarity-20261130/`，含完整JSON、逐图矩阵、原图复现与CPU核验。
- 正式脚本：R740主仓库`scripts/evaluate_dino_yolo_complementarity.py`。联合概率在显存中即时融合，保存逐图矩阵，不另建大体积概率缓存；源代码、运行环境与核验细节仅保存在JSON。
