---
type: Project Profile
title: 蓝藻项目背景与阶段记录（2026年8—11月）
description: 蓝藻水华项目是少坤与水利部方面合作的学校项目，交付范围涵盖分类、分割、模型选择和面积测算。早期实验暴露出数据版本、标注语义和专家选择三个问题，合作方新增分级需求后，分类与区域分割转向五级视觉严重程度。
aliases:
- 蓝藻项目
- 蓝藻水华项目
tags:
- project
- research
- computer-vision
- cyanobacteria
- mae
keywords:
- 蓝藻
- 水华
- 计算机视觉
- 分类模型库
- 分割模型库
- MAE
- Model Adaptive Engine
- 动态路由
- 面积算法
- 项目验收
- 毕业论文
- 创新点
- 两周计划
- 多级标签
- 发明专利
- 技术交底书
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md
  title: 蓝藻项目背景与阶段记录（2026年8—11月）（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md"
  title: "MBAUNet 的 V1 RGB 迁移实验"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果"
- resource: "/semantic/entities/projects/cyanobacteria/data/sample-inventory-20261109.md"
  title: "2026-11-09 蓝藻原图样本导入与盘点"
- resource: "/episodic/2026/10/20/days/reflection.md"
  title: "2026-10-20 本人复盘补充"
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/history/terra-reassessment-20261104.md"
  title: "蓝藻待重评：Terra 复核与反光两阶段试验"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/history/color-partition-20261030.md"
  title: "蓝藻颜色分区：8 张随机原图小试"
- resource: "/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md"
  title: "MAE 在 V2 原图测试集上的表现"
- resource: "/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md"
  title: "MAE 在 V2 原图上的分割效果与标注复核"
- resource: "/semantic/entities/projects/cyanobacteria/patent/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "蓝藻多级标注转换专利扩检与智能体技术定位"
- resource: "/semantic/entities/projects/cyanobacteria/patent/%E4%B8%93%E5%88%A9%E7%AD%9B%E6%9F%A5%E6%B8%85%E5%8D%95.md"
  title: "蓝藻多级标注与智能体闭环的28组专利筛查清单"
- resource: "/semantic/entities/projects/cyanobacteria/research-directions/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "蓝藻论文第二模块：从领域综述定位研究问题"
- resource: "/semantic/entities/you.md"
  title: "汤少坤"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md"
  title: "SAM 3 蓝藻重标注试验"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-recovery.md"
  title: "蓝藻分类源码恢复与数据盘点"
- resource: "/semantic/entities/projects/cyanobacteria/engineering.md"
  title: "蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）"
- resource: "/episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_WORK_SUMMARY_20261009.md"
  title: "蓝藻项目分割阶段工作整理"
- resource: "/episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md"
  title: "V1 成像机制增强与专家训练"
- resource: "/episodic/2026/10/02/experiments/cyanobacteria/segmentation/THREE_SCENES_V1.md"
  title: "三场景完整训练数据集与专家训练"
- resource: "/episodic/2026/10/03/experiments/cyanobacteria/segmentation/EPOCH_RETRAIN_V1.md"
  title: "V1 纯增强数据、完整轮次重训"
- resource: "/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ORIGINAL_TRAINING_REVIEW_20261006.md"
  title: "原MAE训练方案与ResNet-18试运行对照"
- resource: "/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_CURRICULUM_20261006.md"
  title: "V1两阶段课程学习与收益感知路由"
---

# 蓝藻项目背景与阶段记录（2026年8—11月）

## 合作交付与毕业论文

项目原计划于2026年12月验收，具体合作单位和合同主体尚未记明。少坤最初负责分类模型库、分割模型库和 MAE 动态选模，后来按自己统筹实施方案3.2—3.5安排工作，老师要求每两周的计划逐项对应方案章节。黄志文已完成分割结果解析、有效像素统计及面积定量计算，少坤接手复现、补充验证、接口集成和验收。10月所说的分割基本完成，指原二值任务。

合作项目确定继续，毕业论文另选两个有独立贡献的研究问题。少坤曾考虑用 MAE 研究异质场景共享参数时的学习干扰，也提出过先分水体再聚类颜色、统一分类与分割、自动处理分级中的反光特例等想法。

## 为什么旧成绩难以直接沿用

旧形态分类实有4161张，比方案少80张。颗粒状、带状、片状、片状堆积、无水华各1376、1234、393、92、1066张，1021张无法从文件名恢复日期。旧 ConvNeXtV2 在846张验证图上准确率76.48%、Macro-F1 75.54%，独立存在性判断准确率95.51%。少坤提供的 notebook 恢复了双头模型和全量推理，旧划分名单仍缺，全量复测可能包含训练图。

V1逐图随机划分下，RecepNet 迁移的验证 mIoU 为0.8803，低于直接从 ImageNet 初始化的0.8987，脚本也有差异，少坤停止了这条支线。V2排除全部V1日期后剩324张、14日，MAE与混合模型前景IoU分别为53.48%、54.76%。另有178张共享源图，固定预测只换标注，前景IoU就从88.27%降至59.11%。泛绿却无明显聚集轮廓的水面如何判，少坤也未得到明确解释。

## 从二值范围到视觉分级

合作方提出区分轻重后，逐图硬聚三组出现等级漂移，反光也会干扰判级。工作台改为保留原前景，人工可将干扰区域暂存为T，对剩余区域重聚类，再给全部组赋级。该方法形成多级转换专利交底书V0.6，尚未提交申请。11月中旬，R740的7860工作台已统一支持五级分类及独立的区域重标轮次，旧轮次1200张采纳记录另存。新训练需读取对应轮次的人工标注清单。

[对话《编写蓝藻标注转换专利交底书，并明确方案可拓展多个等级》](conversation://codex/01a1c438-5cfd-7ca3-b9ca-ff83d2836c4b)

延伸阅读　[整组转T、审核Agent工具及11月10日历史重改与扁平界面已上线7860](/semantic/entities/projects/cyanobacteria/annotation/history/luna-workbench-20261102-10.md) · [蓝藻标注转换专利V0.6交底要素与授权案例](/semantic/entities/projects/cyanobacteria/patent/20261112-%E4%BA%A4%E5%BA%95%E8%A6%81%E7%B4%A0%E4%B8%8E%E6%8E%88%E6%9D%83%E6%A1%88%E4%BE%8B.md) · [蓝藻多级标注转换专利V0.5真实性与技术交底复核](/semantic/entities/projects/cyanobacteria/patent/20261112-V0.5%E5%A4%8D%E6%A0%B8%E6%8A%A5%E5%91%8A.md) · [蓝藻标注工作台上线与分类复核历史（11月13—22日）](/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md)

[《蓝藻项目背景与阶段记录（2026年8—11月）》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md)
