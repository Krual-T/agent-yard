---
type: Dataset Profile
title: 蓝藻数据、标签与版本
description: 蓝藻数据需同时指明任务、版本和冻结时点。分类评整图可见水华，分割评局部像素，在线复核、模型初稿与训练快照各自保存。
tags:
- cyanobacteria
- dataset
- annotation
- labels
- versioning
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md
  title: 蓝藻数据、标签与版本（重写前全文）
- resource: "/episodic/2026/11/13/cyanobacteria-workspace-20261113-22.md"
  title: "蓝藻标注工作台上线与分类复核历史（11月13—22日）"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/classification-v111-e0.md"
  title: "蓝藻分类 v1.1.1：人工复核后的 E0 重训"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md"
  title: "蓝藻分类 v1.1.2：NIMA 原图重训"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md"
  title: "蓝藻自动五类分割试点"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md"
  title: "蓝藻标注版本的弃用标识与来源说明"
- resource: "/episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md"
  title: "五级分割v1.4的216张可信人标合并与发布"
- resource: "/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md"
  title: "分割v1.6标注快照与固定双头权重重评分"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md"
  title: "NIMA专家的少数类数据与重度标签复核"
- resource: "/semantic/entities/projects/cyanobacteria/data/artifacts.md"
  title: "蓝藻数据与实验产物位置"
- resource: "/semantic/concepts/computer-vision/ordinal-label-ambiguity.md"
  title: "蓝藻严重程度分类的标签歧义与调整建议"
- resource: "/semantic/entities/projects/cyanobacteria/data/image-clustering.md"
  title: "蓝藻分类原图聚类"
- resource: "/semantic/concepts/computer-vision/bloom-definition-and-labeling.md"
  title: "蓝藻水华、均匀绿水与分割标注口径"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-recovery.md"
  title: "蓝藻分类源码恢复与数据盘点"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md"
  title: "蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md"
  title: "蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md"
  title: "五级水华分类路由：专家监督、分差与最终验证"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/catalog.md"
  title: "蓝藻实验总表"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md"
  title: "蓝藻单次日期折外路由对照：A100 与 batch 24"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/early-baselines.md"
  title: "蓝藻与水葫芦 MAE 的早期基线"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md"
  title: "185张五级分割的三组损失与日期留出验证"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/multiuser.md"
  title: "蓝藻标注工作台：多人协作"
- resource: "/semantic/entities/projects/cyanobacteria/segmentation.md"
  title: "蓝藻分割研究"
- resource: "/episodic/2026/11/09/cyanobacteria-sample-inventory-20261109.md"
  title: "2026-11-09 蓝藻原图样本导入与盘点"
---

# 蓝藻数据、标签与版本

## 五级怎样解释

分类字典`bloom-severity/v1`的0—4依次为无水华、无明显水华、轻度、中度、重度。工作台早期编号0／1／2／3／4迁为1／2／3／4／0，概率维度相应取旧4／0／1／2／3。旧形态五分类另用原协议。

少坤认为无、轻、重三档实践中容易分歧。五级参照中，#3058是无明显，#3386是轻度，出现聚集也可判轻度。轻中度的面积和浓集阈值尚未确定。大部分轻度、局部重度怎样汇总为整图等级，需求方意见也未明确。

## 分类冻结与评分

4,161张原图的有效标签取`coalesce(label, original_label)`。v1.1全量人标后，v1.1.1独立冻结380张复核结果，相对人工基线改271张，相对前次训练快照改281张。v1.1.2复核754张人机分歧，改400张。v1.1.3冻结时保存382张，相对v1.1.2改111张。v1.1.4接续在线修订，较该冻结版只多#3338从1改2，五级分布710／706／1,969／666／110。

6∶2∶2按日期划分，训练、开发、测试各2,128／710／709张，分属37／25／22日，另614张缺可信日期。每图九个场景变体继承来源。v1.1.2改过67张验证标签，跨版比较应分列原评分与固定预测重评分。全库辅助复核涉及测试来源，v1.1也已使用测试集。

## 分割版本怎样接续

二值数据V1、V2各1,200、3,200对，重合1,186个同名来源，掩膜口径不同。工作台五级分割另存背景5、忽略255。DeepLab v1.2.1训练把5映为255，清水0仍参与监督。

v1.2是五级人工基线。v1.2.1和v1.3分别用88、156张人标全量训练，余下1,112、1,044张生成初稿，均无独立验证测试。另一次185张对照分129训练、56验证。v1.4合并202＋14张，v1.5按实际保存者排除杜来源、保留少坤重标，汇成257＋3张。v1.6冻结这260张，47张新保存、46张改级，其中12张在原队列外。保留原尺寸分区和语义标签，另导出1024×768，线上仍在v1.5编辑。

延伸阅读　[DeepLab五级分割156张重训与v1.3覆盖](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md) · [DeepLab水面五级有序分割与v1.2.1](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md) · [五级分割v1.5的260张人标与跨账号任务核查](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md) · [蓝藻五级分类v1.1：日期划分、专家与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md)

[《蓝藻数据、标签与版本》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md)
