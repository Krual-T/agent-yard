---
type: Project
title: 蓝藻分割研究
description: v1.6开发折的43张原图上，DINOv2过曝模拟B组以严格五级mIoU 60.61%居单模型首位。异构专家路由在三场景混合图上有收益，加入正常原图训练路由后反而退步，日期五折尚缺完整结果。
tags:
- cyanobacteria
- segmentation
- ordinal-segmentation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/segmentation.md
  title: 蓝藻分割研究（重写前全文）
- resource: "/episodic/2026/12/02/experiments/cyanobacteria-heterogeneous-hard-fivefold.md"
  title: "异构三强Hard路由的v1.6全量日期五折交叉验证"
- resource: "/episodic/2026/12/02/experiments/cyanobacteria-hard-router-original-repair.md"
  title: "补齐原图OOF的四域均衡Hard异构质量路由"
- resource: "/episodic/2026/11/30/experiments/cyanobacteria-deeplab-pseudo-v2-upper-bound.md"
  title: "修正SORD阈值后的DeepLab六类MAE上限终审"
- resource: "/episodic/2026/11/30/experiments/cyanobacteria-deeplab-v2-upper-bound.md"
  title: "DeepLab V2域内预训练与离线伪标扩容上限终审"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md"
  title: "蓝藻二值分割 V1：三场景增强与专家互补"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md"
  title: "蓝藻二值分割 V1：路由目标与泛化结论"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md"
  title: "MBAUNet 的 V1 RGB 迁移实验"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md"
  title: "DeepLab水面五级有序分割与v1.2.1"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md"
  title: "DeepLab五级分割156张重训与v1.3覆盖"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md"
  title: "185张五级分割的三组损失与日期留出验证"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md"
  title: "185张五级分割的日期分组五折测试"
- resource: "/episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md"
  title: "重度区域Copy-Paste的日期五折对照"
- resource: "/episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md"
  title: "五级分割v1.4的216张可信人标合并与发布"
- resource: "/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md"
  title: "五级分割v1.5的260张人标与跨账号任务核查"
- resource: "/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md"
  title: "分割v1.6标注快照与固定双头权重重评分"
- resource: "/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md"
  title: "v1.4整图Fold0的SORD纯监督与在线半监督对照"
- resource: "/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md"
  title: "v1.4 Fold0快速纯监督：800步、增强、EMA与TTA"
- resource: "/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md"
  title: "v1.5 Fold0：3级误报诊断与两组400步对照"
- resource: "/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md"
  title: "v1.5 Fold0前景六分类与双头半监督对照"
- resource: "/episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md"
  title: "v1.6 Fold 0 双头纯监督与分层边界松弛"
- resource: "/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md"
  title: "六类 MAE：三个场景专家与混合基线的半监督训练"
- resource: "/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md"
  title: "六类 MAE 路由：逐图真值矩阵与分场景验证"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md"
  title: "蓝藻自动五类分割试点"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/cyanobacteria/mae-method.md"
  title: "蓝藻 MAE：样本构造、监督与课程演变"
- resource: "/semantic/entities/projects/cyanobacteria/mae-v16-six-class-handoff.md"
  title: "蓝藻分割的 MAE：从二值方案到六类整图训练"
- resource: "/episodic/2026/11/29/experiments/cyanobacteria-deeplab-mae-diagnostics.md"
  title: "六类 DeepLab MAE 失败归因与三折日期数据摸底"
- resource: "/episodic/2026/11/30/experiments/cyanobacteria-mae-ordinal-audit.md"
  title: "六类MAE冻结预测的Macro-MAE与QWK复算"
- resource: "/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md"
  title: "MAE 在 V2 原图测试集上的表现"
- resource: "/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md"
  title: "MAE 在 V2 原图上的分割效果与标注复核"
- resource: "/episodic/2026/11/30/experiments/cyanobacteria-v16-architecture-glint.md"
  title: "v1.6固定过曝配方的四架构纯监督对照"
- resource: "/episodic/2026/11/30/experiments/cyanobacteria-v16-convnext-swin-base.md"
  title: "v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照"
- resource: "/episodic/2026/12/01/experiments/cyanobacteria-four-model-complementarity.md"
  title: "四强异构分割模型的三场景互补体检"
- resource: "/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md"
  title: "类别不平衡的蓝藻有序分割评价指标"
- resource: "/episodic/2026/11/28/experiments/cyanobacteria-v16-dual-historical-matched.md"
  title: "v1.6 Fold 0 双头旧配方复跑：分开核对代码修复与标注更新"
- resource: "/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md"
  title: "双头分割的详细训练配置、Loss、源码与v1.6六类评测"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md"
  title: "156张五级分割的SORD与EMD加Dice损失对照"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/catalog.md"
  title: "蓝藻实验总表"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md"
  title: "蓝藻五级分割区域编辑器"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md"
  title: "蓝藻分割操作与判级参照设计"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/multiuser.md"
  title: "蓝藻标注工作台：多人协作"
- resource: "/semantic/concepts/computer-vision/bloom-definition-and-labeling.md"
  title: "蓝藻水华、均匀绿水与分割标注口径"
- resource: "conversation://codex/01a21fa3-019a-7442-9a2b-359b0bd86d24"
  title: "六类MAE沿用旧版三场景专家训练，另训混合三场景的baseline，结合近期半监督方法"
- resource: "conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888"
  title: "本人说明按范围整体赋等级而非细致按颜色逐像素描绘，询问区域连贯性、自回归、DINOv2及区域损失"
- resource: "https://www.epfl.ch/labs/ivrl/research/slic-superpixels/"
  title: "SLIC原作者说明颜色与空间联合聚类"
- resource: "https://github.com/facebookresearch/dinov2"
  title: "DINOv2官方骨干与语义分割头"
- resource: "https://arxiv.org/abs/2112.01527"
  title: "Mask2Former区域掩膜预测与masked attention"
- resource: "https://arxiv.org/abs/2105.15203"
  title: "SegFormer分层Transformer与多尺度特征"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/experiments/v16-deeplab-oof-repair-20261129/pipeline.json"
  title: "本轮进度"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/experiments/v16-deeplab-oof-repair-20261129/preflight.json"
  title: "划分与冻结配方"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/experiments/v16-deeplab-oof-repair-20261129/report.md"
  title: "完整五块报告、权重与复算数据入口"
---

# 蓝藻分割研究

## 先分清任务和分数

旧 V1／V2 只分背景与蓝藻。严重程度分割的 v1.6 冻结了260张人标，另有940张待标，Fold0 按日期分为217张训练、43张验证。水面为0—4级，背景5，忽略255。严格五级 mIoU 从整图混淆矩阵平均0—4级 IoU，水岸互判也扣分。六类再计入背景。只在真值水面内评价等级会跳过水岸判断。

少坤按局部范围整体赋级，圈内允许颜色和纹理变化。区域 KL 能约束各级占比，却分不出成片分布和棋盘式交错。旧权重的水面错分有85.09%落在距边界至少约8像素的内部，单靠放松边缘监督改善有限。3级误报曾集中在同一天，部分图的真值为细碎交错的2级和4级，模型却连续预测3级，判级尺度值得与模型错误一起复核。

## 原图和退化场景要分别选模型

v1.6 Fold0 的1024×768原图上，DINOv2双头过曝模拟B组用217张人标纯监督训练400步，第200步教师四向翻转推理取得严格五级60.61%、六类66.15%。三场景 DINOv2 自动路由在原图上达到61.98%／67.32%，但合并暗光、低对比、反光浪纹各129张变体的像素计数后，六类只有59.64%，低于混合基线64.01%。DeepLab 伪标v2的事后最优选人虽超过基线2.5点，同名专才只高0.66／0.75点，未过少坤要求的1.5点门槛，因而停止该轮路由训练。

DINOv2、修复版 Mask2Former 与 YOLO26m-sem 用日期折外预测训练选择器，混合集严格五级从单 DINO 的47.24%升到 Hard 49.40%、Soft 49.74%。Soft 在原图上只有59.60%，固定融合为62.96%。补入正常原图后 Hard 降至原图58.79%、混合48.73%。

五折复验沿用纯退化图 Hard。阶段结果到 Fold2，新增模型完成22／48。Fold1混合五级42.26%，领先 DINO 0.78点，暗光零选 YOLO，低对比、反光及两项有序指标均退步。Fold0曾反复用验证原图选模，其余四折改用训练侧24张图选模，跨日期收益仍待全折结果。

[Mask2Former区域掩膜预测与masked attention](https://arxiv.org/abs/2112.01527) · [对话《少坤说明按范围整体赋等级而非细致按颜色逐像素描绘，询问区域连贯性、自回归、DINOv2及区域损失》](conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888)

延伸阅读　[DINOv2-B与YOLO26m-sem的三场景异构互补推理](/episodic/2026/11/30/experiments/cyanobacteria-dino-yolo-complementarity.md) · [DINO／Mask2Former／YOLO三折日期OOF质量路由](/episodic/2026/12/01/experiments/cyanobacteria-heterogeneous-oof-routing.md) · [v1.5 Fold0冲分：DINOv2与区域KL合并训练](/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md) · [v1.6 Fold 0 水面太阳过曝模拟对照](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md)

[《蓝藻分割研究》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/segmentation.md)
