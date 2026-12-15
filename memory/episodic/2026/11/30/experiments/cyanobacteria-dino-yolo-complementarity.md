---
type: Experiment
title: DINOv2-B与YOLO26m-sem的三场景异构互补推理
description: DINOv2-B与YOLO26m-sem按0.7／0.3融合，在387张场景变体上的严格五级mIoU从DINO单模的47.24%升至48.42%。收益来自低对比和反光，YOLO在暗光下跌至6.40%，等权融合也受到明显拖累。
tags:
- cyanobacteria
- segmentation
- heterogeneous-fusion
- fold0
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-dino-yolo-complementarity.md
  title: DINOv2-B与YOLO26m-sem的三场景异构互补推理（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-dino-yolo-complementarity-20261130/complete-results.json"
  title: "两模型、两档软融合、指标A Oracle的430张像素混淆矩阵及全局指标"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-dino-yolo-complementarity-20261130/verification.json"
  title: "原图精确复现、全表独立CPU重算与权重未改动核验"
---

# DINOv2-B与YOLO26m-sem的三场景异构互补推理

两份模型都只用v1.6 Fold0的217张人标训练。执行助手复用DINOv2-B第200步Teacher和YOLO26m-sem第180步Student，先在43张原图上复现历史像素矩阵，再推理387张冻结场景变体。RTX 3090以1024×768整图、四向翻转TTA运行，FP16前向、FP32平均六类联合概率，两模型和两档融合共用114.24秒，没有新增训练。

**YOLO总分落后，仍有一批图能胜过DINO。** 按单图真值出现的水面等级平均端到端IoU，即指标A，YOLO赢了97／387张。其中低对比62／129张、反光31／129张、暗光仅4／129张。YOLO严格五级从原图55.11%跌到暗光6.40%，DINO暗光仍有33.69%。用真值逐图选优再合并像素矩阵，混合五级Oracle为49.87%，比DINO高2.63点。

**融合比例决定暗光损失。** 等权融合混合五级只有42.71%，暗光14.62%。按混合集统一选中70% DINO、30% YOLO后，六类／五级由54.95%／47.24%升至55.89%／48.42%。低对比五级提高1.20点，反光提高2.48点，暗光下降0.04点。原图沿用同一比例，五级由60.61%升至62.13%。

混合Macro-MAE从0.4664降至0.4643，QWK从0.7593降至0.7569。这里水面漏判背景的绝对误差记4、二次代价记16。融合改善了区域重叠，等级一致性略有回落。实际使用还要运行两个模型，权重在本开发折选出，尚缺新日期测试。

[现场记录《两模型、两档软融合、指标A Oracle的430张像素混淆矩阵及全局指标》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-dino-yolo-complementarity-20261130/complete-results.json)

延伸阅读　[六类MAE冻结预测的Macro-MAE与QWK复算](/episodic/2026/11/30/experiments/cyanobacteria-mae-ordinal-audit.md) · [两份权重沿用的训练配置和架构对比](/episodic/2026/11/30/experiments/cyanobacteria-v16-architecture-glint.md)

[《DINOv2-B与YOLO26m-sem的三场景异构互补推理》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-dino-yolo-complementarity.md)
