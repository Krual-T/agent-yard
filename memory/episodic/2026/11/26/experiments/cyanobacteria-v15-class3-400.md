---
type: Experiment Record
title: v1.5 Fold0：3级误报诊断与两组400步对照
description: v1.5 Fold0的3级误报主要来自2／4级，99.06%集中在2025年8月24日。两组400步对照中，A组220步Student原图以59.46%成为最高可用权重，同一权重四向TTA降至55.33%。
tags:
- cyanobacteria
- segmentation
- dinov2
- class3
- loss-ablation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md
  title: v1.5 Fold0：3级误报诊断与两组400步对照（重写前全文）
- resource: "conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888"
  title: "第240步诊断后串行执行A与B各400步，固定v1.5 Fold0、batch16、整图与四向TTA"
---

# v1.5 Fold0：3级误报诊断与两组400步对照

### 先看模型把哪些区域判成3级

助手重载DINOv2原800步实验的第240步Student，在v1.5冻结的43张验证图上做四向TTA。汇总29,321,309个有效水面像素后，mIoU为58.85%。所有预测3级的像素中，真2级占33.97%，真4级占33.36%，真3级只占32.37%。

3级假阳性的99.06%来自2025年8月24日。该日占33／43张，也集中了主要2—4级真值。当天真3级占水面13.27%，模型预测占25.58%。误报最多的#284、#275、#287、#265、#282都只标了2级和4级，预测3级覆盖各图31.03%至49.61%的水面。#265主要是4→3，#287主要是2→3。#284、#275、#287可见细碎的2／4级标签交错，模型却连续大片判成3级，值得结合少坤按范围判级的做法复核。

把每个视角的3级logit减0.40再平均概率，mIoU升至60.10%，但3级召回从61.92%降至44.39%，Macro-MAE从0.29升至0.31。这个探针未参与选模。

### 等权SORD有没有改善误报

少坤要求串行跑A、B各400步。两组共用官方DINOv2 reg4骨干和seed42解码头初值，217张训练、43张验证，整图batch16，预热40步，EMA上限0.97，每20步验证。A保留平滑类别权重，B只将SORD权重改为全1，均保留0.5 Batch Dice与0.2区域KL。两组各曝光6,416次，耗时29.89／30.18分钟。

统一四向TTA，A、B最佳分别为55.67%和55.27%，均低于原800步的58.85%。B的3级查准率从A的27.16%升至32.41%，召回却从69.14%降至53.45%。A的220步原图权重`A/best_student_raw_fold0.pth`重载复评为59.46%，同权重TTA为55.33%。与原800步最佳相比，4级IoU从52.30%升至61.57%，3级从27.00%降至23.39%。

### 后续逐图复核

4月16日全部0级真值都在#38，其中85.83%被判成1级。次日进一步汇总发现，#84、#86贡献4月20日2级漏报的98.98%，#293贡献8月24日1级误报的92.77%。各日期出现的等级不同，总分要先相加像素矩阵再计算。

少坤先要求把五张高误报图加入重标队列，次日又扩大到全部43张。工作台已保留原始预测和现有人标，实验成绩仍对应重标前的冻结标签。

[对话《第240步诊断后串行执行A与B各400步，固定v1.5 Fold0、batch16、整图与四向TTA》](conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888)

延伸阅读　[v1.5 Fold0冲分：DINOv2与区域KL合并训练](/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md) · [蓝藻标注工作台](/semantic/entities/projects/cyanobacteria/annotation/workspace.md)

[《v1.5 Fold0：3级误报诊断与两组400步对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md)
