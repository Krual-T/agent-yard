---
type: ExperimentReport
title: NIMA水华路由：单次日期折外监督对照
description: NIMA 单次日期折外实验用逐级等量的两组日期交换训练来源，让见过和没见过目标图的教师在同一批图上生成路由监督。设计把折外监督、场景先验和温度校准分开比较，完成后未达到扩展五折的预设条件。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md
  title: NIMA水华路由：单次日期折外监督对照（重写前全文）
---

# NIMA水华路由：单次日期折外监督对照

这次要判断的是，专家给自己见过的图打分，会不会让路由学到难以迁移的选择规则。直接拿全37日训练过的原图 NIMA 初始化折外教师，仍会间接接触留出的图。因此六位教师都从公共 SigLIP2 权重和类别文本原型起步，新建五视图 NIMA 头。

### 怎样让两套监督可比

在 v1.1.1 的37个训练日内，取8天460张原图为共同打分目标，再取另外8天460张作替换。两组0—4级数量均为65／58／168／148／21张。目标组21张重度中有18张来自同一天，换日期时仍可能换掉一批特别难或容易的图。

样本内教师用目标组加共同的15天704张，严格折外教师用替换组加同一批共同图。每组都是23天1,164张，严格组与目标组没有日期或原图重叠。另留3天180张做温度校准、3天190张监测教师。最终在 A100 上统一用 batch 24、种子42训练20轮，分别比较末轮和折内最佳 EMA。

### 四组路由分别回答什么

- G1、G2 都用自然抽样和类别加权 MSE，只换样本内或折外监督，直接检验去掉已见来源的效果。
- G3 在冻结场景探针得分上加初始输出为零的残差，用折外效用训练。高分差四分之一获得65%的期望抽样量，按抽样概率校正期望遗憾和残差惩罚。
- G4 在独立校准日为每位教师拟合正温度，再计算 EMD，采用折内表现较好的路由结构。

路由使用768维冻结特征，各训12轮。目标8天中先用6天拟合、2天选改选阈值和结构，再用全部4,140个变体重训。外层固定25天6,390个变体和三位正式专家。42／43／44是路由种子，日期划分只有一次。

扩展五折要求至少一个严格组在三个种子上 F1 都超过场景探针，平均重度召回不降，日期重抽95%增益区间下界为正。同时 G2 对 G1 也要三次都胜且区间下界为正。实际 G2 三次均下降，G3 与直连近乎持平，未进入五折。

延伸阅读　[晚A100与batch 24切换、旧队列停止及11月23日最终对照结果](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md) · [NIMA 新旧路由公平性：固定同一组专家比较谁选得好](/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md) · [同一部署专家及开发口径下的场景探针基线与384张可救图](/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md)

[《NIMA水华路由：单次日期折外监督对照》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md)
