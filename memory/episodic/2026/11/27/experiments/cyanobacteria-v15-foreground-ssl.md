---
type: Experiment Record
title: v1.5 Fold0前景六分类与双头半监督对照
description: v1.5 Fold 0 的六分类和双头模型各完成800次有效更新，双头在水面内的等级mIoU达到54.44%，比六分类高2.50个百分点。两组最佳Student都出现在未标损失开始升权之前，仍低于此前同口径的59.46%。
tags:
- cyanobacteria
- segmentation
- foreground
- ordinal-segmentation
- semi-supervised
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md
  title: v1.5 Fold0前景六分类与双头半监督对照（重写前全文）
---

# v1.5 Fold0前景六分类与双头半监督对照

少坤想比较两种同时识别水面和蓝藻等级的方法。他特别指出，背景与水面五级之间没有连续的等级关系。于是我把清水0级保留在水面前景中，背景单列为5，255忽略。两组都用水面二分类交叉熵监督前景，只在水面内计算五级SORD和0.5倍Batch Dice。

`flat`输出六个logit，用`logsumexp(z0…z4)−z5`计算水面logit，推理直接取六类最大概率。`dual`共享DINOv2骨干和多尺度解码器，分别预测水面概率与水面内的条件等级概率。两者相乘得到各等级的联合概率，水面概率不足0.5时判背景。

我最初把旧半监督配置里的40轮预算也带了回来。少坤提醒已指定800步后，我停止旧六分类任务，双头当时尚未启动。旧任务最后完整检查点在811步，日志走到860步。正式两组从共同初值重开，优化器和调度一并重置。

v1.5冻结划分为217张人标训练、43张验证，另有919张排除验证日期的未标图。两组全量微调DINOv2的12个Block，整图1024×768，每流batch 16。学习率预热60步后余弦退火，每40次有效更新验证一次。未标权重前200步为0，随后200步余弦升至0.2并保持。Teacher只在固定水面ROI内取熵最低的55%做软KL，背景由人标监督。AMP跳步不推进预算、调度或EMA。

按整图五级mIoU选出的最佳Student如下。整图五级计入水面与背景互判，六类再平均背景IoU，水面内五级则在真值水面上跳过前景判断。

|模型及推理|步数|整图五级|含背景六类|水面内五级|
|---|---:|---:|---:|---:|
|六分类原图|160|51.54%|58.39%|51.94%|
|双头四向翻转|200|53.97%|60.54%|54.44%|

双头最佳时3级召回率72.20%，查准率仅27.49%，IoU为24.86%。到800步，六分类和双头四向翻转的水面内成绩分别降至41.71%和40.00%。峰值与未标升权的时间关系值得追查，升权本身的影响还缺单独对照。

延伸阅读　[v1.5冻结217／43张划分、共同DINOv2初值与最高已完成候选](/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md) · [原40轮Mean Teacher半监督配置与日期隔离](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md) · [双头分割的详细训练配置、Loss、源码与v1.6六类评测](/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md)

[《v1.5 Fold0前景六分类与双头半监督对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md)
