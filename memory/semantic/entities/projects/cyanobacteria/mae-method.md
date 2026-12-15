---
type: Method Record
title: 蓝藻 MAE：样本构造、监督与课程演变
description: MAE用同一张图上三位冻结专家的实测表现教路由器选人。分割学习专家两两排序，NIMA分类拟合等级分布效用，日期折外小试则检验专家见过训练来源是否影响选人。
aliases:
- MAE方法细节
- MAE样本构造
- MAE课程学习
- MAE真值矩阵
tags:
- cyanobacteria
- mae
- routing
- curriculum-learning
- supervision
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/mae-method.md
  title: 蓝藻 MAE：样本构造、监督与课程演变（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/segmentation.md"
  title: "蓝藻分割研究"
- resource: "/episodic/2026/11/29/experiments/cyanobacteria-deeplab-mae-diagnostics.md"
  title: "六类 DeepLab MAE 失败归因与三折日期数据摸底"
- resource: "/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md"
  title: "六类 MAE：三个场景专家与混合基线的半监督训练"
- resource: "/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md"
  title: "六类 MAE 路由：逐图真值矩阵与分场景验证"
- resource: "/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md"
  title: "NIMA 新旧路由公平性：固定同一组专家比较谁选得好"
- resource: "/episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md"
  title: "V1 成像机制增强与专家训练"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md"
  title: "五级水华分类路由：专家监督、分差与最终验证"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md"
  title: "官方 SigLIP 初始化的课程与代价对照"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md"
  title: "蓝藻单次日期折外路由对照：A100 与 batch 24"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/catalog.md"
  title: "蓝藻实验总表"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/episodic/2026/10/02/experiments/cyanobacteria/segmentation/THREE_SCENES_V1.md"
  title: "三场景完整训练数据集与专家训练"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_ANALYSIS_20261007.md"
  title: "路由错选代价与课程学习核对"
- resource: "/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md"
  title: "类别不平衡的蓝藻有序分割评价指标"
- resource: "/semantic/concepts/computer-vision/bloom-vision-literature.md"
  title: "蓝藻视觉识别论文库与研究脉络"
- resource: "/episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md"
  title: "V1 三专家性能监督路由：调研与推荐方案"
- resource: "https://www.mdpi.com/2079-9292/15/2/407"
  title: "Okran等：折外逐图IoU软监督与Top-K专家融合"
- resource: "https://arxiv.org/html/2203.13591v1"
  title: "CoTTA原论文的持续测试时更新、平均教师预测与随机恢复机制"
- resource: "https://github.com/qinenergy/cotta/blob/main/cifar/cotta.py"
  title: "CoTTA作者实现中的教师EMA、条件增强平均和随机参数恢复"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-severity-v111-nima-experts-router-20261121/router_nima_emd/history.json"
  title: "11月23日只读核对的正式路由逐轮样本数与选模记录"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-severity-v111-nima-experts-router-20261121/router_nima_emd/matrix_manifest.json"
  title: "矩阵覆盖、专家权重、训练来源复用和实际源码版本"
- resource: "git://cyanobacteria_mae/652a8bbf622db13d26850f4407456fe8f06a34cd/src/cyanobacteria_mae/classification_mae.py"
  title: "正式NIMA路由的效用公式、热身筛选、加权MSE与两阶段训练"
- resource: "git://cyanobacteria_mae/594110218912af57708e67691a3e0c2020a2cd49/scripts/fit_nima_date_pilot.py"
  title: "日期折外小试固定特征、65%抽样、重要性校正和残差训练"
- resource: "git://cyanobacteria_mae/594110218912af57708e67691a3e0c2020a2cd49/scripts/report_nima_date_pilot.py"
  title: "场景默认专家与阈值改选的实际规则"
- resource: "git://cyanobacteria_mae/594110218912af57708e67691a3e0c2020a2cd49/src/cyanobacteria_mae/models/components/classification_router.py"
  title: "分类路由整图预处理、768维特征及末两块解冻"
- resource: "conversation://codex/01a2063d-e4cf-7690-a514-cbe4d6cccec5"
  title: "11月23日讨论MAE方法细节、CoTTA候选及研究卡点时回看相近文献的用法"
---

# 蓝藻 MAE：样本构造、监督与课程演变

## 一张图怎样成为路由样本

MAE（Model Adaptive Engine）先按采集日期隔离原图，再为每张图生成暗光噪声、藻水低对比、反光浪纹各三档变体。九张图共享来源与人工答案，分别占九行。每行保留场景、强度、生成参数和三位冻结专家对同一张图的表现。部署时路由只看RGB或其特征，只调用一位专家。全场景混合模型 pooled 独立参评，不参与候选或回退。

## 监督取决于选错的代价

二值分割用逐图前景IoU给三位专家排序，精确并列时补看背景IoU。三对排序损失各乘绝对分差，再除以本阶段固定的平均权重和。若得分为90、89、80，三对权重为1、10、9。六类v1.6改用含背景mIoU，并列对权重为零。真值缺失的等级一旦被误报，就会多出一个零分，可能改变赢家和课程入选结果。

五级分类v1.1用 `1−|预测等级−真值|/4` 表示效用。NIMA v1.1.1改用完整五级概率，将预测与真值独热分布的累积分布之差取均方根，效用为1减该距离。路由用类别加权MSE拟合三项效用，类别频次按唯一训练来源计算。

## 课程和折外实验各在检验什么

早期按前两名分差选容易样本，漏掉313张前两名接近、最差专家却落后至少5点的图。改按最高与最低分差≥0.05筛选后，二值版先用3378／7389张训头5轮，再用全量微调末两块12轮。正式NIMA按float32效用不全相等筛选，前5轮已用18646／19152张，后12轮主要变化是解冻编码器。

正式矩阵复用了专家训练来源。日期折外小试另从公共预训练起步，让临时教师避开目标日期。G3在4140张变体上固定特征，以场景预测为默认选择，学习残差和错选代价，分差前25%的图占65%期望抽样量，按实际概率校正。候选领先默认专家超过内部日期选出的阈值才改选。这次未稳定胜过场景直连。正式NIMA训练、验证分别有68.07%、59.89%的图效用差小于0.01，翻转等变换下排名是否稳定仍待测。

[仓库记录《正式NIMA路由的效用公式、热身筛选、加权MSE与两阶段训练》](git://cyanobacteria_mae/652a8bbf622db13d26850f4407456fe8f06a34cd/src/cyanobacteria_mae/classification_mae.py) · [仓库记录《日期折外小试固定特征、65%抽样、重要性校正和残差训练》](git://cyanobacteria_mae/594110218912af57708e67691a3e0c2020a2cd49/scripts/fit_nima_date_pilot.py)

延伸阅读　[蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md) · [蓝藻五级分类v1.1：日期划分、专家与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md) · [前景IoU并列时使用背景IoU的最小对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md) · [NIMA水华路由：单次日期折外监督对照](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)

[《蓝藻 MAE：样本构造、监督与课程演变》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/mae-method.md)
