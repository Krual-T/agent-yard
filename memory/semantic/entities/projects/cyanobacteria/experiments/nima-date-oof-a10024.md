---
type: Note
title: 蓝藻单次日期折外路由对照：A100 与 batch 24
description: A100、batch 24 的单次日期折外实验跑完了末轮和折内最佳两套教师对照。固定正式专家后，允许改选的 G3 与场景直连几乎持平，重度召回均为93.83%，未达到启动五折的条件。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md
  title: 蓝藻单次日期折外路由对照：A100 与 batch 24（重写前全文）
- resource: "conversation://codex/01a2020e-6380-79f3-af83-96b01b965ac3"
  title: "本人确定本轮都用24，不在3090跑"
- resource: "ssh://hhu-lab-a100-zhoujunyu/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/teacher_convergence.json"
  title: "六位教师逐一复评的末轮混淆矩阵、按折内日志确定的Macro-F1峰值"
- resource: "ssh://hhu-lab-a100-zhoujunyu/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/best_macro_f1/status.json"
  title: "折内最佳教师独立对照调度状态"
- resource: "ssh://hhu-lab-a100-zhoujunyu/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/strict/matrix/performance_matrix.jsonl"
  title: "严格折外末轮教师逐图预测；outer_audit 子集与同运行根 reference 中的正式专家开发预测按图配对"
- resource: "ssh://hhu-lab-a100-zhoujunyu/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/seen/matrix/performance_matrix.jsonl"
  title: "样本内末轮教师逐图预测，outer_audit 子集与上述矩阵核对图片ID及真值"
- resource: "ssh://hhu-lab-a100-zhoujunyu/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/results.json"
  title: "末轮四组已训练路由、三种子逐图配对和按开发日期重抽的区间"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/nima-oof-a10024-summary/latest.md?versionId=620a08cc-7e85-45f0-9c90-57882c0030c2"
  title: "最终上限与路由汇总"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-single-date-oof-20261122-q82Zlc/design.json"
  title: "冻结的日期、来源、五级计数、教师与路由超参数及推进判据"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-single-date-oof-20261122-q82Zlc/status.json"
  title: "持久控制器逐阶段状态、PID、时间及命令"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/final-relay/tmp/nima-oof-20261122-q82Zlc/%E5%AE%9E%E9%AA%8C%E6%8A%A5%E5%91%8A.md?versionId=07448d22-ba78-4ebb-aafe-99df5428b948"
  title: "旧队列进度及对比表"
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

延伸阅读　[蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md) · [NIMA 折外监督的分组设计与五折启动条件](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md) · [NIMA 新旧路由公平性：固定同一组专家比较谁选得好](/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md)

[《蓝藻单次日期折外路由对照：A100 与 batch 24》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)

## 怎样排除教师提前见过验证图的影响

这次想知道，专家给自己见过的图打分，会不会让路由学到难以迁移的选择规则。六位教师都从公共权重起步，因为直接用全部训练日训过的 NIMA 初始化，会让折外教师间接接触留出的图。

在 v1.1.1 的37个训练日内，取8天460张原图为共同打分目标，再取另外8天460张作替换。两组0—4级数量均为65／58／168／148／21张。目标组21张重度中有18张来自同一天，换日期时仍可能换掉一批特别难或容易的图。

样本内教师用目标组加共同的15天704张，严格折外教师用替换组加同一批共同图。每组都是23天1,164张，严格组与目标组没有日期或原图重叠。另留3天180张做温度校准、3天190张监测教师。最终在 A100 上统一用 batch 24、种子42训练20轮，分别比较末轮和折内最佳 EMA。

### 四组路由分别回答什么

- G1、G2 都用自然抽样和类别加权 MSE，只换样本内或折外监督，直接检验去掉已见来源的效果。
- G3 在冻结场景探针得分上加初始输出为零的残差，用折外效用训练。高分差四分之一获得65%的期望抽样量，按抽样概率校正期望遗憾和残差惩罚。
- G4 在独立校准日为每位教师拟合正温度，再计算 EMD，采用折内表现较好的路由结构。

路由使用768维冻结特征，各训12轮。目标8天中先用6天拟合、2天选改选阈值和结构，再用全部4,140个变体重训。外层固定25天6,390个变体和三位正式专家。42／43／44是路由种子，日期划分只有一次。

扩展五折要求至少一个严格组在三个种子上 F1 都超过场景探针，平均重度召回不降，日期重抽95%增益区间下界为正。同时 G2 对 G1 也要三次都胜且区间下界为正。实际 G2 三次均下降，G3 与直连近乎持平，未进入五折。
