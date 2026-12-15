---
type: Experiment
title: DINO／Mask2Former／YOLO三折日期OOF质量路由
description: 少坤指定DINOv2-B、修复版Mask2Former和YOLO26m-sem做按日期三折的质量路由。动态软融合在混合变体上达到严格五级49.74%，超过DINO 2.50个百分点，原图却降到59.60%，落后静态融合3.36点。
tags:
- cyanobacteria
- segmentation
- routing
- oof
- ensemble
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/01/experiments/cyanobacteria-heterogeneous-oof-routing.md
  title: DINO／Mask2Former／YOLO三折日期OOF质量路由（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/stage0.json"
  title: "全局Oracle复核与静态融合补算"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/preflight.json"
  title: "日期隔离、九模型配置与盲选模约束"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/training-audit.json"
  title: "九模型更新步数、全量微调及零未标暴露复核"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/oof-audit.json"
  title: "1953行覆盖、日期隔离与5859项指标A独立复算"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/complete-results.json"
  title: "六种系统的逐图矩阵与全局六类、五级和有序指标"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/cpu-verification.json"
  title: "30个全局系统成绩与430张硬选、Oracle、探针选择复核"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/temperature-audit.json"
  title: "七档OOF温度的全局矩阵独立复算"
---

# DINO／Mask2Former／YOLO三折日期OOF质量路由

### 先确认逐图选择有多少空间

少坤要求先复算三模型Oracle，混合严格五级至少超过DINO 2个百分点才开训。助手按指标A逐图选真值实际出现水面等级平均IoU最高的模型，再合并6×6像素矩阵。387张变体上Oracle为56.77%，比DINO的47.24%高9.53点，达到启动条件。

最终专家沿用217张人标训练的DINO第200步Teacher、修复版Mask2Former第360步Student和YOLO第180步Student。新训九个模型专门用来生成折外质量监督。

### 让专家给没见过的日期打分

217张训练原图按日期分三折，训练／留出分别为142／75、145／72、147／70。每折从训练来源取24张监控图选模，留出标签等模型冻结后才用于评分。九个模型各全量微调400步，共3,600次更新，未使用未标图。留出图各生成三场景三档，低对比参考图只取折内训练日期。

1,953张变体中，DINO、Mask2Former、YOLO分别赢836、823、294张。SigLIP2 B/16先冻结编码器，在最高与最低分差至少0.05的1,815张图上训头5轮，再用全部样本解冻末两块及归一化、池化层训练12轮。Hard选最高分模型，Soft用 `softmax(s/τ)` 加权六类联合概率。七档温度在路由自身的折外监督训练行上选出0.05，未另做嵌套交叉验证。训练行赢家命中率为67.38%。

### 混合变体改善，原图退步

| 系统 | 混合387张五级 | 原图43张五级 |
|---|---:|---:|
| DINO | 47.24% | 60.61% |
| 静态融合0.5／0.25／0.25 | 48.71% | 62.96% |
| Hard | 49.40% | 59.46% |
| Soft | 49.74% | 59.60% |
| 纯场景探针 | 44.07% | 52.56% |
| 指标A Oracle | 56.77% | 68.96% |

暗光129张中Hard选了96次DINO、33次Mask2Former，完全避开YOLO。Soft暗光和低对比分别达到37.92%、48.82%，反光62.24%仍低于静态融合63.35%。原图有25／43张被Hard交给Mask2Former。Soft混合Macro-MAE从DINO的0.4664降至0.4395，QWK从0.7593略降至0.7577。动态选择在变体上有收益，距离混合Oracle还差7.03点，原图表现也仍需单独解决。

[现场记录《全局Oracle复核与静态融合补算》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/stage0.json) · [现场记录《30个全局系统成绩与430张硬选、Oracle、探针选择复核》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/cpu-verification.json)

延伸阅读　[四强异构分割模型的三场景互补体检](/episodic/2026/12/01/experiments/cyanobacteria-four-model-complementarity.md) · [蓝藻分割研究](/semantic/entities/projects/cyanobacteria/segmentation.md)

[《DINO／Mask2Former／YOLO三折日期OOF质量路由》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/01/experiments/cyanobacteria-heterogeneous-oof-routing.md)
