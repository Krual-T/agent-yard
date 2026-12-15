---
type: Research Literature Map
title: 蓝藻视觉识别论文库与研究脉络
description: 蓝藻视觉研究遇到瓶颈时，少坤希望我从相近工作中找出可借鉴的数据构造、监督和验证方法。专家路由优先对照 Okran 等的裂缝分割研究，第二工作点从领域综述提出的实际困难入手。
tags:
- research
- literature
- cyanobacteria
- classification
- segmentation
- augmentation
- domain-adaptation
- mixture-of-experts
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/computer-vision/bloom-vision-literature.md
  title: 蓝藻视觉识别论文库与研究脉络（重写前全文）
- resource: "/semantic/concepts/computer-vision/bloom-classification-literature.md"
  title: "蓝藻分类的专家路由、数据增强与架构论文调研"
- resource: "/episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md"
  title: "V1 三专家性能监督路由：调研与推荐方案"
- resource: "/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md"
  title: "NIMA 新旧路由公平性：固定同一组专家比较谁选得好"
- resource: "/episodic/2026/10/04/experiments/cyanobacteria/segmentation/EVIDENCE_REVIEW_20261004.md"
  title: "蓝藻场景增强：按论文证据重新选方法"
---

# 蓝藻视觉识别论文库与研究脉络

少坤提到“裂缝路由论文”，指 Okran 等发表于 *Electronics* 2026 年第 15 卷第 2 期的 *Adaptive Expert Selection for Crack Segmentation Using a Top-K Mixture-of-Experts Framework with Out-of-Fold Supervision*，DOI `10.3390/electronics15020407`。他看重这篇论文，也希望研究卡住时能回头看别人怎样把相近的设想做成实验。

### 专家之间有多少可利用的差异

裂缝论文用五折折外预测取得四个异构分割专家的逐图 IoU，直接归一化成软标签，以 KL 损失训练只看 RGB 的 ResNet-18＋MLP 路由器。蓝藻 MAE 用三个同架构、不同增强场景的专家，部署目标是每图只运行一个。可先比较软标签监督与按性能差值加权的排序，再用同一个门控比较 Top-1 和 Top-2，分清监督和融合各自的收益。作者公开的 CrackRefineNet 仓库提供 E4 单专家，调研时未找到完整路由代码和权重。

先算逐图选到最佳专家时相对强单模型的提升。若提升很小，优先解决共同误判和少数类覆盖，分类可读 MDCS、RIDE。若有足够空间，再看跨日期路由收益、错选代价和最坏日期表现。对固定专家的验证矩阵按日期交叉验证路由器，与重新训练专家生成折外预测是两种实验。

### 增强和第二工作点怎样取舍

Barrientos-Espillco 等把真实水华斑块以 0.80–0.90 的前景权重贴到湖面。真实斑块合成组加常规增强后，Blooms IoU 从 40.54% 升到 82.94%，但真实测试仅 18 张，多为近水面视角。暗光、灰化、程序亮纹能否让航拍专家互补仍待验证。合成要隔离拍摄日期，限定可贴水面，检查遮蔽后的标签。少坤可以复核反光、植被和误差位置，生态判断交给领域人员。

MAE 是项目交付。少坤要求毕业论文有两个实质模块，曾考虑视觉 MoE，尚未定题。第二工作点已从两篇 2025 年领域综述提取问题，可沿跨日期泛化、岸线误报和稀疏水华漏检寻找证据。Zotero 前两批收录 29 篇题录，保存附件和引用关系。旧 Wiki 承担的跨论文判断现由 Mneme 维护，具体实验留在项目交接材料中。

[对话《研究迷茫时回看相近工作如何推进；以Okran裂缝路由和CoTTA为具体讨论对象》](conversation://codex/01a2063d-e4cf-7690-a514-cbe4d6cccec5)

延伸阅读　[蓝藻 MAE：样本构造、监督与课程演变](/semantic/entities/projects/cyanobacteria/mae-method.md) · [蓝藻项目背景与阶段记录（2026年8—11月）](/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md) · [蓝藻论文第二模块：从领域综述定位研究问题](/semantic/entities/projects/cyanobacteria/research-directions/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [裂缝路由已有工作对蓝藻硕士论文的影响](/semantic/entities/projects/cyanobacteria/thesis/mae-position-20261005.md)

[《蓝藻视觉识别论文库与研究脉络》的完整记录和引用](/archive/records/semantic/concepts/computer-vision/bloom-vision-literature.md)
