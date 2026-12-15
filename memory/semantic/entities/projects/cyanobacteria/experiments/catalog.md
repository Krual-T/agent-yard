---
type: Experiment Catalog
title: 蓝藻实验总表
description: 蓝藻实验要分开比较原图分类、场景变体分类、二值分割和五级分割，并注明训练标签与评分标签。分类路由尚未稳定胜过场景直连，五级分割的异构软融合在混合场景上有收益，原图和跨日期表现仍有疑问。
tags:
- cyanobacteria
- experiments
- reproducibility
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/catalog.md
  title: 蓝藻实验总表（重写前全文）
- resource: "/episodic/2026/11/30/experiments/cyanobacteria-deeplab-pseudo-v2-upper-bound.md"
  title: "修正SORD阈值后的DeepLab六类MAE上限终审"
- resource: "/episodic/2026/11/30/experiments/cyanobacteria-deeplab-v2-upper-bound.md"
  title: "DeepLab V2域内预训练与离线伪标扩容上限终审"
- resource: "/semantic/entities/projects/cyanobacteria/classification/overview.md"
  title: "蓝藻分类研究"
- resource: "/semantic/entities/projects/cyanobacteria/segmentation.md"
  title: "蓝藻分割研究"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/cyanobacteria/data/artifacts.md"
  title: "蓝藻数据与实验产物位置"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md"
  title: "185张五级分割的三组损失与日期留出验证"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md"
  title: "185张五级分割的日期分组五折测试"
- resource: "/episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md"
  title: "忽略五张图后的NIMA分类与场景探针路由重评分"
- resource: "/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md"
  title: "v1.4整图Fold0的SORD纯监督与在线半监督对照"
- resource: "/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md"
  title: "v1.4 Fold0快速纯监督：800步、增强、EMA与TTA"
- resource: "/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md"
  title: "v1.5 Fold0冲分：DINOv2与区域KL合并训练"
- resource: "/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md"
  title: "v1.5 Fold0：3级误报诊断与两组400步对照"
- resource: "/semantic/entities/projects/cyanobacteria/mae-method.md"
  title: "蓝藻 MAE：样本构造、监督与课程演变"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md"
  title: "蓝藻五级分类v1.1：日期划分、专家与路由"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/classification-v111-e0.md"
  title: "蓝藻分类 v1.1.1：人工复核后的 E0 重训"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md"
  title: "蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md"
  title: "五级水华分类路由：专家监督、分差与最终验证"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md"
  title: "蓝藻分类 v1.1.2：NIMA 原图重训"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/router-relative-cost-v112.md"
  title: "v1.1.2标签下冻结特征路由的相对代价对照"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md"
  title: "NIMA水华路由：按退化场景直连专家"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/nima-router-probes.md"
  title: "NIMA水华路由：期望遗憾、采样和软融合的配对实验"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md"
  title: "NIMA水华路由：单次日期折外监督对照"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md"
  title: "蓝藻单次日期折外路由对照：A100 与 batch 24"
- resource: "/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md"
  title: "NIMA 新旧路由公平性：固定同一组专家比较谁选得好"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md"
  title: "蓝藻标注版本的弃用标识与来源说明"
- resource: "/episodic/2026/12/02/experiments/cyanobacteria-hard-router-original-repair.md"
  title: "补齐原图OOF的四域均衡Hard异构质量路由"
- resource: "/episodic/2026/12/01/experiments/cyanobacteria-heterogeneous-oof-routing.md"
  title: "DINO／Mask2Former／YOLO三折日期OOF质量路由"
- resource: "/episodic/2026/12/01/experiments/cyanobacteria-four-model-complementarity.md"
  title: "四强异构分割模型的三场景互补体检"
- resource: "/episodic/2026/11/30/experiments/cyanobacteria-v16-convnext-swin-base.md"
  title: "v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照"
- resource: "/episodic/2026/11/30/experiments/cyanobacteria-dino-yolo-complementarity.md"
  title: "DINOv2-B与YOLO26m-sem的三场景异构互补推理"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/early-baselines.md"
  title: "蓝藻与水葫芦 MAE 的早期基线"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md"
  title: "蓝藻二值分割 V1：三场景增强与专家互补"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md"
  title: "蓝藻二值分割 V1：路由目标与泛化结论"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md"
  title: "MBAUNet 的 V1 RGB 迁移实验"
- resource: "/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md"
  title: "MAE 在 V2 原图测试集上的表现"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md"
  title: "SAM 3 蓝藻重标注试验"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md"
  title: "DeepLab水面五级有序分割与v1.2.1"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md"
  title: "156张五级分割的SORD与EMD加Dice损失对照"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md"
  title: "蓝藻自动五类分割试点"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-recovery.md"
  title: "蓝藻分类源码恢复与数据盘点"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md"
  title: "蓝藻旧形态分类 MAE 首轮与监督探索"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果"
- resource: "/episodic/2026/10/30/cyanobacteria-color-partition-20261030.md"
  title: "蓝藻颜色分区：8 张随机原图小试"
- resource: "/episodic/2026/11/04/cyanobacteria-terra-reassessment-20261104.md"
  title: "蓝藻待重评：Terra 复核与反光两阶段试验"
- resource: "/episodic/2026/11/02/cyanobacteria-luna-workbench-20261102-10.md"
  title: "蓝藻三类标注工作台与审核 Agent 历史（11月2—10日）"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/history/luna-three-class-pipeline.md"
  title: "蓝藻三类标注：旧范围映射与双 Luna 流程历史"
---

# 蓝藻实验总表

## 五级分类怎样比较

同一批710张验证原图，v1.1.1 八种损失中 NIMA 的 F1 最高，为82.6054%，CORN 的 Macro-MAE 最低，为0.157393。v1.1.2 重训 NIMA 后，F1 最佳为第19轮的88.6787%，Macro-MAE 最佳为第13轮的0.102491。固定第19轮预测改用 v1.1.3 标签评分，F1 达92.2613%。排除的五张图都不在验证集，分数变化来自评分标签。

在 v1.1.1 的25个开发日、6,390张场景变体上，A100 日期折外实验的 G3 路由随教师选法得到79.50%或79.49% F1，场景直连79.49%，未达到启动五折的条件。重度162个变体只来自18张原图、2个日期。路由头换三个种子也无法增加独立日期。

## 分割的收益取决于评价范围

二值 V1 增强测试集1,737张已用于诊断，`low_lr` 路由前景 IoU 75.71949%，并列时选背景的对照75.73078%，两者持平。V2 掩码口径不同，与 V1 存在数据重合，另行评价。

五级分割在185张、16个日期上做整日期五折，CE、SORD、EMD² 的 MAP mIoU 折均值分别为29.66%、30.06%、28.39%。重度区域 Copy-Paste 把重度召回从40.03%提高到51.26%，整体 mIoU 降至28.92%，当时保留 SORD 基线。v1.4 Fold0 半监督 Teacher 达51.15%，但未标损失权重为零时 Student 已达52.81%，且两组更新次数相差约十倍，难以分离未标数据的贡献。

v1.6 Fold0 用217张训练、43张原图验证，DINOv2 原图五级 mIoU 达60.61%。在387张场景变体与43张原图组成的混合集上，DINO、修复后的 M2F 和 YOLO 三模型折外质量路由采用软融合后达49.74%，比 DINO 高2.50个百分点，原图降至59.60%。Hard 路由五折推进到 Fold2 时完成22/48个新模型，Fold1 比 DINO 高0.78个百分点，有序指标略退步，尚缺完整五折结果。DeepLab 修正伪标 v2 的 pooled 五级得分48.85%，专才高0.75个百分点，仍未通过全部启动条件，未开展折外训练。

延伸阅读　[重度区域Copy-Paste的日期五折对照](/episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md) · [DeepLab五级分割156张重训与v1.3覆盖](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md) · [蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md) · [异构三强Hard路由的v1.6全量日期五折交叉验证](/episodic/2026/12/02/experiments/cyanobacteria-heterogeneous-hard-fivefold.md)

[《蓝藻实验总表》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/catalog.md)
