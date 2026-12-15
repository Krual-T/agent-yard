---
type: Note
title: 蓝藻单次日期折外路由对照：A100 与 batch 24
description: A100、batch 24 的单次日期折外实验跑完了末轮和折内最佳两套教师对照。固定正式专家后，允许改选的 G3 与场景直连几乎持平，重度召回均为93.83%，未达到启动五折的条件。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md
  title: 蓝藻单次日期折外路由对照：A100 与 batch 24（重写前全文）
---

# 蓝藻单次日期折外路由对照：A100 与 batch 24

少坤指定这轮 NIMA v1.1.1 实验统一用 A100、物理 batch 24。暗光、低对比、反光各训练一位样本内教师和一位严格折外教师，均从公共 SigLIP2 起点跑20轮，每轮3,492张、146次更新。六位教师分别保留第20轮 EMA 和折内 Macro-F1 最佳 EMA，两套权重各自生成监督并训练路由。

### 固定正式专家后，改选能多答对多少

开发集有25天、710张原图、6,390个变体。三组配对种子为42／43／44。少坤把后续比较收窄到场景直连和允许改选的 G3。

| 教师权重 | 场景直连 Macro-F1 | G3 Macro-F1 | 两者重度召回 |
|---|---:|---:|---:|
| 第20轮 | 79.49% | 79.50% | 152/162 |
| 折内最佳 | 79.49% | 79.49% | 152/162 |

末轮 G3 的改选阈值为0.8，平均只改选9次，两个种子各净多答对一张，另一个持平。温度校准后的 G4 一次也没改选。直接用 MSE 时，严格折外 G2 比样本内 G1 平均低0.87个百分点，三个种子都下降，日期配对重抽95%区间为[−2.41，+0.30]个百分点。补做同样8天训练、组内固定临时专家的比较，也没见稳定收益。五折未启动，测试集未打开。

### 教师和正式专家差在哪里

正式专家先在37天、2,128张原图上训练 NIMA，再从第13轮 EMA 微调场景。临时教师直接训练场景，各用23天、1,164张原图，重度来源从59张减到23张。若允许借助真值逐图任选一位，正式三专家最多答对155/162个重度变体，末轮样本内、折外教师分别只有67和50个。这162个变体来自两天的18张原图。

借助真值让折外教师按最低 EMD 选编号，再调用同名正式专家，F1 可达82.43%，救回305个变体，也改错114个。选择信息有一部分可以迁移，实际路由还没学到同样的收益。训练量、原图预训练和选模方式同时有差异，单次日期置换也保留了日期难度差异。

[现场记录《六位教师逐一复评的末轮混淆矩阵、按折内日志确定的Macro-F1峰值》](ssh://hhu-lab-a100-zhoujunyu/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/teacher_convergence.json) · [现场记录《严格折外末轮教师逐图预测；outer_audit 子集与同运行根 reference 中的正式专家开发预测按图配对》](ssh://hhu-lab-a100-zhoujunyu/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/strict/matrix/performance_matrix.jsonl)

延伸阅读　[蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md) · [NIMA水华路由：单次日期折外监督对照](/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md) · [NIMA 新旧路由公平性：固定同一组专家比较谁选得好](/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md)

[《蓝藻单次日期折外路由对照：A100 与 batch 24》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)
