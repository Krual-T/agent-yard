---
type: Experiment Record
title: 六类 MAE：三个场景专家与混合基线的半监督训练
description: 六类MAE的三个场景专家与同一个混合基线各完成800次有效更新。对应场景上，暗光和低对比专家分别落后0.31和2.04个百分点，反光浪纹专家领先0.37点。
tags:
- cyanobacteria
- segmentation
- mae
- semi-supervised
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md
  title: 六类 MAE：三个场景专家与混合基线的半监督训练（重写前全文）
- resource: "conversation://codex/01a21fa3-019a-7442-9a2b-359b0bd86d24"
  title: "确认三位专家、混合基线与半监督，并明确逐场景对比对应专家和同一个基线"
- resource: "git://cyanobacteria_mae/966a6b3/scripts/run_six_class_scene_ssl.py"
  title: "六类 MAE：三个场景专家与混合基线的半监督训练"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-800-20261128/queue.json"
  title: "六类 MAE：三个场景专家与混合基线的半监督训练"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-800-20261128/dark_shadow/comparison.json"
  title: "六类 MAE：三个场景专家与混合基线的半监督训练"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-800-20261128/low_contrast/comparison.json"
  title: "六类 MAE：三个场景专家与混合基线的半监督训练"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-800-20261128/glare_wave/comparison.json"
  title: "六类 MAE：三个场景专家与混合基线的半监督训练"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-800-20261128/pooled/comparison.json"
  title: "六类 MAE：三个场景专家与混合基线的半监督训练"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-20261128/stopped-by-user.json"
  title: "六类 MAE：三个场景专家与混合基线的半监督训练"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-20261128/view-audit.json"
  title: "六类 MAE：三个场景专家与混合基线的半监督训练"
---

# 六类 MAE：三个场景专家与混合基线的半监督训练

少坤想知道，专门训练一个场景的模型，能否比混合三个场景训练分得更准。他指定每位专家只在自己的场景上与同一个混合基线比较。每场景用同一批43张验证原图生成弱、中、强三档共129张，单次推理，累计像素混淆矩阵后计算水面0—4级和背景的六类mIoU。

|场景|专家最佳Teacher步数|对应专家|混合基线|差值（百分点）|
|---|---:|---:|---:|---:|
|暗光|280|64.00%|64.31%|−0.31|
|低对比|240|61.23%|63.27%|−2.04|
|反光浪纹|360|64.75%|64.38%|+0.37|

基线在三个场景固定使用第360步Teacher。四组都按各自验证集的整图严格五级mIoU选模，换用该指标比较，三个差值方向相同。到800步，四组严格五级分别从58.05%、54.73%、58.84%、57.99%降至47.26%、47.27%、49.87%、54.61%。

### 怎样把训练条件对齐

v1.6 Fold 0用217张人标训练，940张未标中排除验证日期的21张，余919张。场景增强只改变RGB，沿用原掩膜。单专家有651张人标视图和2,757张未标视图，混合组分别有1,953和8,271张。四组共用官方DINOv2 ViT-B/14 reg4骨干与种子42新双头，1024×768整图全量微调。常规批次各取16张人标和未标，Teacher在固定水面内选低熵55%做软分布一致性训练。

最初误沿用二值版60轮和早停，单专家和基线上限分别达到2,460和7,320步。少坤重申800步后，已启动的暗光组停训，四组从共同初值重开。学习率预热60步，未标损失前200步为0，到400步升至0.20。四组各完成20次验证、零跳步，但人标视图分别约遍历19.5次和6.6次。

合并387张变体，按已知场景选专家得63.28%，混合基线64.01%。若看过人工标注再逐图挑严格五级最高的专家，六类可达67.15%。这给出了逐图互补的线索，实际路由还得靠RGB判断该选谁。

[对话《确认三位专家、混合基线与半监督，并明确逐场景对比对应专家和同一个基线》](conversation://codex/01a21fa3-019a-7442-9a2b-359b0bd86d24)

延伸阅读　[蓝藻二值分割 V1：三场景增强与专家互补](/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md) · [双头分割的详细训练配置、Loss、源码与v1.6六类评测](/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md)

[《六类 MAE：三个场景专家与混合基线的半监督训练》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md)
