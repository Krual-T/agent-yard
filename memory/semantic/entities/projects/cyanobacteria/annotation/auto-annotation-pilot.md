---
type: Experiment Record
title: 蓝藻自动五类分割试点
description: 蓝藻五级分割试点中，GPT 6.1 Sol 在5张图上的水华 mIoU 为41.54%，冻结 DINOv2 的线性像素头跨日期验证为17.57%。同图模拟涂鸦配合随机森林达到54.31%，更值得优先验证真人辅助修订的效果和耗时。
tags:
- cyanobacteria
- segmentation
- annotation
- dinov2
- active-learning
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md
  title: 蓝藻自动五类分割试点（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md"
  title: "蓝藻五级分割区域编辑器"
- resource: "conversation://codex/01a1f82f-fd22-7842-93ae-cb3cb09ac251"
  title: "要求本地化验证附件、提供效果、优先qirz、新开v1.3，并指定GPT 6.1 Sol和追问DINOv2覆盖"
- resource: "https://github.com/facebookresearch/dinov2"
  title: "DINOv2官方模型"
- resource: "https://arxiv.org/abs/1708.00489"
  title: "主动学习的core-set选样"
- resource: "https://www.ilastik.org/documentation/pixelclassification/pixelclassification"
  title: "ilastik交互式像素分类"
---

# 蓝藻自动五类分割试点

## 五级预标能做到什么

少坤要求优先用 qirz 的标注，在独立 v1.3 上验证自动分割。试点时 v1.2 已保存70张，qirz 占23张。项目把0至4依次定义为无水华、无明显水华、轻度、中度、重度，5为背景，255为忽略。

qirz 在2025年4月17日拍摄的13张留作验证，其余10张制作色卡。参考图缺0级，临时借用另一账号的 #122，4级也只有一张。GPT 6.1 Sol 看原图、色卡和编号图，给 OV3 水域内约30个 SLIC 分区逐块定级。

在 #45、54、60、72、81 上汇总像素混淆矩阵，水华五级 mIoU 为41.54%，六类为49.89%，像素一致率61.40%。参考标签尚未经独立仲裁。149块中有60块与人工标签多数类不同，#54、60 大片1级被判成2级，#45、81 有水面被判成背景。用验证标签多数类回填，30块和160块分别达到69.57%和77.91%，说明细藻带跨块混合也会损失精度。

## 补标与交互的价值

冻结 DINOv2 ViT-B/14，用整图 CLS 特征把1200张分成25簇，qirz 缺14簇、涉及619张，全部70张仍缺7簇、涉及309张。簇受构图和反光影响，可优先看 #932、701、1143、660，补其他日期的0级、稀有4级及1／2级局部参照。

改用局部 patch 特征融合颜色纹理，按四个拍摄日期轮流留出，23张完整标注采样训练的线性头得17.57%，模拟涂鸦得16.04%。在上述5张图内，每个已有类别模拟3条笔画，仅监督0.062%—0.105%的像素，评估其余像素，线性头得48.86%，64棵树的随机森林得54.31%。笔画由真值引导，真人选点、返工和总耗时仍待实测。

临时 v1.3 上线时只交给 qirz 复核5张预标，其余1195张保留水域几何、内部置255。自动预标不计人工完成。该版本后来按少坤要求由 DeepLab 重训结果覆盖，试点五图留作校准，独立评测还需另留日期和标签。

[对话《要求本地化验证附件、提供效果、优先qirz、新开v1.3，并指定GPT 6.1 Sol和追问DINOv2覆盖》](conversation://codex/01a1f82f-fd22-7842-93ae-cb3cb09ac251) · [DINOv2官方模型](https://github.com/facebookresearch/dinov2)

延伸阅读　[DeepLab五级分割156张重训与v1.3覆盖](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md) · [DeepLab水面五级有序分割与v1.2.1](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md) · [提问前判断记录](/semantic/methods/independent-judgment.md) · [蓝藻分类原图聚类](/semantic/entities/projects/cyanobacteria/data/image-clustering.md)

[《蓝藻自动五类分割试点》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md)
