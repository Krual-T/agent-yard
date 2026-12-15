---
type: Research Record
title: V1 三专家性能监督路由：调研与推荐方案
description: V1 路由调研完成了1,674×4的逐图质量矩阵，发现45.9%的增强图由同名专家处理会错过更好的选择。我建议比较 IoU 软监督和按错选代价加权的排序，并将已有质量监督路由放在论文基线的位置。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md
  title: V1 三专家性能监督路由：调研与推荐方案（重写前全文）
- resource: "git://lifekernel/c7a80f9/research/cyanobacteria-scene-augmentation/ROUTING_REVIEW_20261005.md"
  title: "迁移前已保存的完整工作区文稿"
- resource: "conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485"
  title: "V1 三专家性能监督路由：调研与推荐方案"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mechanism-20261005/complementarity.md?versionId=730049eb-fc91-4f3b-a955-a06379b38038"
  title: "互补分析"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/build_router_matrix.py?versionId=13e75e7b-5c88-4f06-99dd-18d6a92186b5"
  title: "V1 三专家性能监督路由：调研与推荐方案 · build_router_matrix.py"
- resource: "https://www.mdpi.com/2079-9292/15/2/407"
  title: "原文"
- resource: "https://github.com/AmmarOkran/CrackRefineNet"
  title: "CrackRefineNet 仓库"
- resource: "https://drive.google.com/file/d/1p2KSbGwrH6LdBhFh92eUEbPgshkP-CXt/view"
  title: "RCFD 权重"
- resource: "https://drive.google.com/file/d/1gjXX9tE6y2I8udP8SKZmjd419NXPx9IK/view"
  title: "CFD 权重"
- resource: "https://drive.google.com/file/d/1hhGWZ-6jt9Drpjacs01ZAK9SqJyT3wFF/view"
  title: "Crack500 权重"
- resource: "https://www.researchgate.net/publication/399852306_Adaptive_Expert_Selection_for_Crack_Segmentation_Using_a_Top-K_Mixture-of-Experts_Framework_with_Out-of-Fold_Supervision"
  title: "作者上传的完整论文"
- resource: "https://openaccess.thecvf.com/content_iccv_2013/papers/Aodha_Revisiting_Example_Dependent_2013_ICCV_paper.pdf"
  title: "原文"
- resource: "https://arxiv.org/html/2406.18665v3"
  title: "原文"
- resource: "https://github.com/lm-sys/RouteLLM/blob/main/routellm/routers/matrix_factorization/train_matrix_factorization.py"
  title: "官方训练代码"
- resource: "https://proceedings.mlr.press/v267/mao25c.html"
  title: "原文"
---

# V1 三专家性能监督路由：调研与推荐方案

## 场景名称漏掉了多少信息

我用四个模型已有的逐图混淆计数构建质量矩阵。1,674张增强验证图来自6个拍摄日期、186张源图，每图九个变体。混合模型、按场景选同名专家、三专家全局前景最优 oracle 的前景 IoU 分别为77.91%、77.96%、80.77%。

按单图前景 IoU 排名，平局依暗光、弱分离、反光顺序处理，三者分别胜出765、504、405次。768张图上同名专家严格落后，259张落后超过5个百分点。另一方面，前两名相差不到1点的有526张，不到5点的有1,082张。只教路由器认赢家，会把相差1点和31点的错选看得一样重。

## 文献基线和拟议实验

《Adaptive Expert Selection for Crack Segmentation Using a Top-K Mixture-of-Experts Framework with Out-of-Fold Supervision》用四个异构专家做五折折外预测，将每图各专家 IoU 直接除以行和，用 KL 训练 ResNet-18＋MLP。推理时对前两名权重重新归一化，融合像素概率图。RCFD 上最强单专家、硬监督 Top-1、软监督 Top-2 的前景 IoU 为65.41%、65.48%、67.82%，后两项同时改变了监督和融合。找到的官方 CrackRefineNet 资源只覆盖单专家，完整 MoE 实现和折外初始化细节仍缺。

我建议冻结三位蓝藻专家，混合模型独立对照。RGB 按专家视野中心裁剪至896，再缩到224，用冻结的 ImageNet ResNet-18 接小型 MLP，输出三个分数，只执行最高分专家。比较赢家交叉熵、归一化 IoU 加 KL、普通两两排序和按 IoU 绝对差加权的排序。平局权重为零，每个增强版本用自身实测质量。

按六个日期轮流留一组，同源变体同折。验证集参与过专家选模，这里交叉验证的是路由器。方案固定后再评测1,737张测试图，汇总所选预测的混淆计数，另报单图损失和延迟。

少坤指出论文重合后，我建议把质量监督路由作为基线，固定路由器比较场景专化池、普通模型池与混合模型，检验专化是否真能带来可利用的互补。第二项实质贡献仍未确定，当天尚未训练路由器。

[《V1 三专家性能监督路由：调研与推荐方案》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md)
