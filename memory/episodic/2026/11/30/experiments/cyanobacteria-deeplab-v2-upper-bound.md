---
type: Experiment
title: DeepLab V2域内预训练与离线伪标扩容上限终审
description: DeepLab用3,061张图做域内二值预训练和六类扩容后，混合五级mIoU从纯人标配方的48.70%降至41.60%。绝对置信度筛选几乎清空了跨日伪标的中间等级，专才与Oracle均未通过路由启动线。
tags:
- cyanobacteria
- segmentation
- deeplab
- pseudo-labels
- mae
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-deeplab-v2-upper-bound.md
  title: DeepLab V2域内预训练与离线伪标扩容上限终审（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v2-deeplab-upper-bound-20261130/complete-results.json"
  title: "六个固定末步训练、五份冻结预测、独立像素复算及完整协议"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/data_hub/annotations/sixclass_pseudo/v1/manifest.json"
  title: "两档伪标的教师、排除日期、过滤规则与类别覆盖"
---

# DeepLab V2域内预训练与离线伪标扩容上限终审

这轮扩容想检验，更多日期的真实二值标签和离线六类伪标能否让场景专才拉开优势。少坤设了两道启动条件，已知场景调用同名专才至少领先混合模型1.5个百分点，按真值逐图选专才的Oracle至少领先2.5点。两项都通过才投入折外路由训练。

V2原有3,200张图，剔除2025年4月16日、4月20日、8月24日三个验证日的139张后，剩78天的3,061张。按文件内容匹配出217张金标，其余843张与金标同日，2,001张来自另59天。DINOv2组B第200步Teacher用四向翻转生成伪标，它在43张原图上的五级／六类mIoU为60.61%／66.15%。

### 扩充的图像里还剩多少水面监督

背景和水面概率门槛分别为0.90、0.85，条件等级概率同日要求0.65、跨日0.80。再用真实二值掩码排除无藻区的3／4级、有藻区的0级或背景、全清水图的2—4级，统一标255忽略。

同日只留下36.89%的像素，跨日留下19.63%，其中89.660%是背景。跨日1级和3级全部消失，2级仅一张图保留6,932个像素。同日28张、跨日229张整图被忽略，按预定方案仍留在采样池。新增日期几乎没有补充中间等级。

### 同预算比较专才与混合模型

DeepLabV3+ MiT-B3从ImageNet起步，用全部3,061张真实二值标签训400步，继承编码器和解码器，重建水岸／等级双头。G0训480步，每批4金标、6同日、6跨日，权重1／0.6／0.3。四个分支共用G0末步和来源图顺序，各训200步。混合模型四种视图均分，专才70%主场、15%原图、其余各7.5%。全程关闭在线半监督，完成1,680次更新。

387张冻结变体单次推理，合并像素矩阵后，Pooled六类／严格五级为49.89%／41.60%，比纯人标低6.12／7.10点。三个专才在各自主场均输给Pooled，合计48.29%／39.69%。按指标A逐图选择的Oracle也只有50.80%／42.73%。两道门槛均未过，实验停在这里。下一轮优先修正伪标筛选，并在训练前检查各级覆盖。

延伸阅读　[蓝藻数据与实验产物位置](/semantic/entities/projects/cyanobacteria/data/artifacts.md) · [蓝藻分割研究](/semantic/entities/projects/cyanobacteria/segmentation.md)

[《DeepLab V2域内预训练与离线伪标扩容上限终审》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-deeplab-v2-upper-bound.md)
