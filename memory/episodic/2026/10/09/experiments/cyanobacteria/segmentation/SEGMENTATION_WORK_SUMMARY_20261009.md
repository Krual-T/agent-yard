---
type: Research Record
title: 蓝藻项目分割阶段工作整理
description: 蓝藻分割阶段完成了三类成像条件下的专家模型库和 MAE 单专家选择流程。在1,737张增强测试图上，最终路由的前景 IoU 为75.73078%，比混合模型高2.65585个百分点，验证集则低约0.38个百分点。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_WORK_SUMMARY_20261009.md
  title: 蓝藻项目分割阶段工作整理（重写前全文）
- resource: "/episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_EXPLORATION_PROCESS_20261009.md"
  title: "蓝藻分割与专家路由：尝试过程复盘"
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md"
  title: "V1 成像机制增强与专家训练"
- resource: "/semantic/entities/projects/cyanobacteria/segmentation/scene-routing.md"
  title: "蓝藻场景增强原型"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_SPLIT_TRAINING_20261007.md"
  title: "增强训练集上的性能路由"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_SCENE_PRETRAIN_RESULTS_20261007.md"
  title: "场景预训练及路由完整结果"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_UTILITY_20261007.md"
  title: "路由像素收益监督对照"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_FAILURE_ANALYSIS_20261007.md"
  title: "路由失败分析：监督目标、场景捷径与专家能力边界"
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/SEGMENTATION_WORK_SUMMARY_20261009.md"
  title: "蓝藻项目分割阶段工作整理 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mechanism-20261005/report.md?versionId=00dfd406-1b44-44a6-83c7-8399d1f61c49"
  title: "四模型结果"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mechanism-20261005/complementarity.md?versionId=730049eb-fc91-4f3b-a955-a06379b38038"
  title: "互补性分析"
---

# 蓝藻项目分割阶段工作整理

10月9日，少坤确认蓝藻分割部分基本完成。我把已经训练、评测和验证过的方案整理出来，供项目汇报和交付准备使用。

## 从一张图到一张掩膜

V1 的1,200张来源图按日期隔离，训练、验证、测试分别有821、186、193张，覆盖17、6、6个日期。每张图模拟低照度与噪声、弱藻水分离、镜面反光三种条件，各做弱中强三档，共10,800张。增强保持像素几何，不读取真值掩膜。同一来源的九个版本始终在同一集合。场景名指施加的扰动，真实采集环境未经人工分类。

三个专家和混合模型 pooled 都采用 DeepLabV3+ + MiT-B3，从 Gamma 组 E0 初始化。各专家用对应场景的2,463张增强图训练，pooled 用全部7,389张。弱分离专家在自身验证场景也没超过 pooled，因此 MAE（Model Adaptive Engine）直接学习三个专家逐图分割的优劣和差距，pooled 留作对照。

路由采用官方 SigLIP2 Base/16-384。先冻结编码器，在最好与最差专家前景 IoU 相差至少5个百分点的3,378张图上训练路由头5轮，再用全部训练图低学习率解冻编码器末端并联合训练12轮。两阶段都做差距加权成对排序，前景 IoU 精确相同才比较背景，两者都相同则等价。推理时输入 RGB，只执行选中的一个专家。

## 如何解释成绩

评测取896中心 ROI，先汇总全集像素混淆计数，再算前景和背景 IoU，两者平均得到 mIoU。最终路由在增强测试集上的三项成绩依次为75.73078%、84.78083%、80.25580%，较 pooled 的前景 IoU 和 mIoU 分别提高2.65585、2.43811个百分点。低照度、弱分离、反光的前景 IoU 分别从74.64%、71.28%、73.36%提高到77.66%、72.98%、76.72%。验证集上路由为77.53674%，低于 pooled 的77.91345%。测试图曾用于失败分析。

借助真值逐图选优可达78.22305%，直接优化全集前景 IoU 可达80.96183%。两种目标不同，后一段差距不能全算作路由选错。

数据、权重、性能矩阵、推理代码和失败样图已有留存。最终路由权重位于实验室项目 `cyanobacteria_mae` 下的 `experiments/router-ties-20261007/router/router.pt`。最终端到端耗时、独立部署包和合作方验收仍待落实。分类与经地理标定的水华面积测量另需验证。

延伸阅读　[SigLIP 2与领域MiT-B3部分解冻路由](/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_ADAPTED_BACKBONES_20261006.md) · [官方 SigLIP 初始化的课程与代价对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md) · [前景IoU并列时使用背景IoU的最小对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md) · [SigLIP路由解冻对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md)

[《蓝藻项目分割阶段工作整理》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_WORK_SUMMARY_20261009.md)
