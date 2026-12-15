---
type: Experiment
title: 四强异构分割模型的三场景互补体检
description: 四模型按验证真值逐图选优，混合严格五级mIoU可达59.00%，比DINOv2单模高11.76个百分点。实际固定融合最高48.34%，略低于此前DINO与YOLO双模型的48.42%。
tags:
- cyanobacteria
- segmentation
- ensemble
- oracle
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/01/experiments/cyanobacteria-four-model-complementarity.md
  title: 四强异构分割模型的三场景互补体检（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-four-model-complementarity-20261201/complete-results.json"
  title: "R740冻结推理的完整结果与运行清单"
---

# 四强异构分割模型的三场景互补体检

四个模型各自擅长哪些图，固定比例融合又能拿到多少收益，是这轮冻结推理要分开的两个问题。少坤授权重新推理，因为此前DINO和YOLO只保存了混淆矩阵，无法直接重做概率融合。

R740用445.52秒跑完43张原图和387张三场景变体。四个模型都只用v1.6 Fold0的217张人标训练，统一1024×768整图、四向翻转TTA。先以总水面概率0.5区分水岸，再选水面等级。四份原图矩阵均复现历史结果。

| 冻结模型 | 原图五级 | 混合五级 | 混合赢图数 |
|---|---:|---:|---:|
| DINOv2-B，第200步Teacher | 60.61% | 47.24% | 189 |
| Swin-Base，第240步Student | 57.44% | 43.08% | 49 |
| Mask2Former修复版，第360步Student | 55.68% | 45.07% | 87 |
| YOLO26m-sem，第180步Student | 55.11% | 35.39% | 62 |

修复版Mask2Former用了类别查询和独立像素投影。按单图真值出现的水面等级平均IoU选赢家，暗光129张中DINO赢90张、YOLO只赢2张，低对比则由YOLO赢45张、Mask2Former赢38张。即使一个模型的场景总分较低，仍可能在相当多的单图上占优。

Oracle借助真值逐图选模型，再合并像素矩阵。四模型混合／原图五级达到59.00%／69.70%，三模型中DINO＋Swin＋Mask2Former最高，为58.37%／69.35%。此前场景专训混合基线57.99%是实际推理成绩，Oracle还需要解决如何自动选图。

11档固定融合按混合集选权重。DINO＋Swin＋YOLO按0.5／0.25／0.25取得48.34%，原图62.66%。四模型融合为48.32%／62.39%。此前DINO＋YOLO为48.42%／62.13%，增加模型没提高混合成绩。执行助手当时建议先试DINO＋Swin＋Mask2Former质量路由，这轮尚未训练路由或微调场景模型。

[现场记录《R740冻结推理的完整结果与运行清单》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-four-model-complementarity-20261201/complete-results.json)

延伸阅读　[DINOv2-B与YOLO26m-sem的三场景异构互补推理](/episodic/2026/11/30/experiments/cyanobacteria-dino-yolo-complementarity.md) · [蓝藻分割研究](/semantic/entities/projects/cyanobacteria/segmentation.md)

[《四强异构分割模型的三场景互补体检》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/01/experiments/cyanobacteria-four-model-complementarity.md)
