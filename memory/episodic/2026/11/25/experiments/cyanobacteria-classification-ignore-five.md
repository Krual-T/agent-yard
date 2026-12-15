---
type: ExperimentReport
title: 忽略五张图后的NIMA分类与场景探针路由重评分
description: 少坤指定忽略的五张蓝藻图均被NIMA高估两级，排除后全库Macro-F1从92.1104%升至92.3562%，验证成绩不变。同一组退化图和三位专家下，G3改选与场景探针直连几乎打平。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md
  title: 忽略五张图后的NIMA分类与场景探针路由重评分（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-v113-nima-review-20261122/analyses/ignore-five-20261125T200045/metrics.json"
  title: "当前v1.1.3快照、五张图的固定划分、完整混淆矩阵、逐类指标及原报告复现"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-v113-nima-review-20261122/analyses/ignore-five-20261125T200045/report.md"
  title: "同目录保存analyze.py、score_g3.py、SQLite时间快照、探针逐图预测与A100原G3选择"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-v113-nima-review-20261122/analyses/ignore-five-20261125T200045/large-errors-after-five.json"
  title: "随后补查剩余32张跨两级错判；同名CSV保存编号、标签、预测、置信度、划分及文件名"
- resource: "ssh://hhu-lab-a100-zhoujunyu/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/results.json"
  title: "G3末轮教师、原内层阈值0.8、种子42与43与44的原结果；最佳轮教师单列"
---

# 忽略五张图后的NIMA分类与场景探针路由重评分

11月25日，少坤想知道忽略五张图后，原图分类和多专家路由的成绩怎样变化。助手固定v1.1.2训练的NIMA第19轮EMA及已有预测，按当晚20:00:45的v1.1.3人工标签重新计分，没有重训或改标签。

#1334、#2205、#2275从人工1级判到3级，#1284、#1349从2级判到4级。#2275属于训练来源，另四张在固定日期划分之外，五张都没进入710张验证原图及其6,390张退化变体。

全库从4,161张减到4,156张，判对的仍为3,845张，准确率从92.4057%升至92.5168%，Macro-F1从92.1104%升至92.3562%。剩余32张跨级错误全部恰差两级，16张0→2、14张2→0、2张1→3，其中验证8张、既有测试3张、日期划分外21张。全库含训练样本，适合用来找待复核图片。

## 两条路由该怎样比

710张原图上，第19轮NIMA的Macro-F1为92.2613%，19张重度全部找回。路由实验把同一批原图各做成三场景、三强度的变体。探针用SigLIP2特征判断暗光、低对比或反光浪纹，直接交给同名专家。G3再用小网络修正分数，其他专家领先默认专家超过0.8才改选，每图最终只跑一位专家。

三位专家均从v1.1.1第13轮NIMA微调。固定专家和退化输入后，直连Macro-F1为82.9320%，G3末轮教师取种子42、43、44均值为82.9422%，折内最佳轮教师为82.9320%。若要比较单模型与专家系统，还得让第19轮单模型也跑同一批退化图。

[现场记录《G3末轮教师、原内层阈值0.8、种子42与43与44的原结果；最佳轮教师单列》](ssh://hhu-lab-a100-zhoujunyu/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/results.json) · [现场记录《当前v1.1.3快照、五张图的固定划分、完整混淆矩阵、逐类指标及原报告复现》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-v113-nima-review-20261122/analyses/ignore-five-20261125T200045/metrics.json)

延伸阅读　[固定的v1.1.2原图NIMA第19轮EMA与原710张验证报告](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md) · [场景探针到同名专家的原实验与三位正式专家](/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md) · [蓝藻单次日期折外路由对照：A100 与 batch 24](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md) · [蓝藻 MAE：样本构造、监督与课程演变](/semantic/entities/projects/cyanobacteria/mae-method.md)

[《忽略五张图后的NIMA分类与场景探针路由重评分》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md)
