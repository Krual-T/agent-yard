---
type: Experiment Record
title: 六类 DeepLab MAE 失败归因与三折日期数据摸底
description: 冻结DeepLab分割预测后，纯场景探针在387张混合验证图上取得55.30%的六类mIoU，超过混合基线1.02个百分点。低对比专家在训练集上的优势缩小到验证集，缺失等级的计分方式也显著改变了路由监督。
tags:
- cyanobacteria
- segmentation
- mae
- router
- diagnostics
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/29/experiments/cyanobacteria-deeplab-mae-diagnostics.md
  title: 六类 DeepLab MAE 失败归因与三折日期数据摸底（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/experiments/v16-deeplab-e0-mae-20261129/router/comparison.json"
  title: "六类 DeepLab MAE 失败归因与三折日期数据摸底"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/experiments/v16-deeplab-mae-diagnostics-20261129/scene-head5/protocol.json"
  title: "六类 DeepLab MAE 失败归因与三折日期数据摸底"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/experiments/v16-deeplab-mae-diagnostics-20261129/audit.json"
  title: "六类 DeepLab MAE 失败归因与三折日期数据摸底"
---

# 六类 DeepLab MAE 失败归因与三折日期数据摸底

少坤要求先查清质量路由为什么落后，暂时不重训分割模型。执行助手利用已有逐图混淆矩阵，把问题拆成专家在训练和验证时的表现、课程样本如何入选，以及简单的场景识别能取得什么成绩。

**低对比专家在训练图上更容易赢。** 1,953张训练变体中，它有864张排名第一，占44.24%，逐图六类mIoU均值49.70%。到387张验证变体，第一名占比降至31.52%，均值降至40.58%。尤其在暗光验证图上，暗光专家赢了92／129张，低对比只赢21张。三位专家入选步数依次为暗光120、低对比320、反光120，缺少同一专家在120和320步的配对成绩，尚难估计多训200步的影响。

**计分规则参与了课程筛选。** 1,512个课程样本中，有1,330个（87.96%）遇到专家误报真值中缺失的水面等级，该等级以零分进入平均。单独移除这些零分，323个样本换了赢家，297个（19.64%）达不到原来的0.05分差门槛。改用只平均真值出现水面等级IoU的指标A，赢家与原指标一致的占76.72%。改用按等级等权的 `1 − Macro-MAE/4`，一致率为62.63%，其中水面漏判为背景按误差4计。

**简单选择已能利用部分专家优势。** 冻结SigLIP2 B/16，用1,953张生成场景标签训练分类头5轮，种子42，单张3090用68秒完成特征提取、训练和验证。场景识别正确352／387张。合并像素计数后，已知场景选同名专家、场景探针、混合基线、质量路由的六类mIoU依次为55.53%、55.30%、54.29%、53.33%。探针在暗光和反光有收益，低对比仍落后基线。

准备按日期做三折时还发现，217张金标覆盖19天，2025年8月26日和9月15日合占4级像素的85.25%，宜分到不同折。919张未标图中611张与金标同日，若启用半监督，留出日期对应的未标图也要一起排除。

[《六类 DeepLab MAE 失败归因与三折日期数据摸底》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/29/experiments/cyanobacteria-deeplab-mae-diagnostics.md)
