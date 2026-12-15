---
type: Method
title: 蓝藻实验该改专家还是路由
aliases: [专家路由值得继续做吗, 专家选择与共同误判]
description: 蓝藻实验里，怎样区分专家共同误判、路由选错和验证标签变化，决定下一轮该改哪里。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:34:01+08:00'
---

# 蓝藻实验该改专家还是路由

我会先拿到每张图上各位专家的预测。路由的任务是替这张图选一位专家。看见一次错误时，先找有没有谁答对了。

## 所有专家都错了

旧形态分类的 1,152 次错误里，804 次三位专家全错，另外 348 次才有正确答案可选。三张堆积原图从最初的模型起就被当成片状。碰到这样的图，我会先把原图和标注摆在一起看，再决定怎样训练专家。[旧形态分类逐图排查和测试结果](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md)

## 有人答对，路由却选错了

五级整图分类有一条很便宜的比较办法。暗光图直接交给暗光专家，其他场景也各自交给对应专家。固定这三位专家，看看让路由改选能多做对多少。那次开发集上，第一套教师给出的两种方案 Macro-F1 分别是 79.49% 和 79.50%，第二套都为 79.49%。重度召回也相同，所以我们停在了小试。[两套教师的对照结果](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)

我会把这次结论留在整图分类里。换到二值分割，藻体覆盖 1% 到 10% 的图上经常把专家的优劣排反。这时值得单看这一组图，找出路由漏掉了哪些差异。[二值分割的专家排序错误](/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md)

## 先确认两次打分用的是同一把尺子

五级分类的 710 张验证原图里，有 67 张改过标签。要估计改标签带来的变化，我会固定预测，分别按两版标签重算。要估计改路由的收益，就固定标签、输入和专家，只换选择方法。九个场景变体来自同一张原图，统计样本时保留它们的对应关系。[原图分类、标签修订与场景变体的比较](/semantic/entities/projects/cyanobacteria/classification/overview.md)
