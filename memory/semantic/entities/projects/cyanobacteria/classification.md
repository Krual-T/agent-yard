---
type: ExperimentReport
title: 蓝藻分类实验与数据版本
description: 蓝藻分类v1.1.1的有序损失比较和CORAL解码诊断使用同一批710张验证原图。跨实验比较要同时核对任务、冻结标签和验证范围。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/classification.md
  title: 蓝藻分类实验与数据版本（重写前全文）
---

# 蓝藻分类实验与数据版本

蓝藻分类给整张图判级，分割给像素判级，两者各有标签字典和冻结划分。即便版本号相近，训练数据和评分对象也可能不同。

分类v1.1.1在固定的710张原图上比较损失函数，CORAL解码诊断沿用这批验证图。复算时要找回该次冻结标签和选模规则。若换成后续复核标签给同一组预测评分，得到的是标签修订对分数的影响，应与原来的损失对照分开报告。

延伸阅读　[蓝藻分类研究](/semantic/entities/projects/cyanobacteria/classification/overview.md)

[《蓝藻分类实验与数据版本》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/classification.md)
