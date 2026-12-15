---
type: Note
title: 河海硕士学业与蓝藻项目规划
description: 少坤与导师敲定的毕设题目是《面向蓝藻水华表观严重程度监测的无人机图像分割方法研究》，已去掉整图分类。旧开题稿仍并列两类任务，后续改稿要围绕分割重新梳理研究问题、文献、路线图和实验设计。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/hhu-masters-research-planning.md
  title: 河海硕士学业与蓝藻项目规划（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "蓝藻开题报告的研究脉络与文献核验"
- resource: "/semantic/entities/projects/cyanobacteria/thesis/introduction-reading.md"
  title: "蓝藻论文Introduction精读与开题第一章重写"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/cyanobacteria/classification/overview.md"
  title: "蓝藻分类研究"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md"
  title: "蓝藻自动五类分割试点"
- resource: "/semantic/entities/projects/cyanobacteria/research-directions/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "蓝藻论文第二模块：从领域综述定位研究问题"
- resource: "/semantic/entities/projects/cyanobacteria/research-directions/20%E4%B8%AA%E8%BF%81%E7%A7%BB%E9%80%89%E9%A2%98.md"
  title: "蓝藻第二模块：20个跨领域迁移选题"
- resource: "/archive/records/semantic/entities/projects/hhu/thesis-direction-history.md"
  title: "硕士选题与毕业优先级的变化"
- resource: "/semantic/entities/you.md"
  title: "汤少坤"
- resource: "/semantic/entities/projects/cyanobacteria/delivery-and-report.md"
  title: "蓝藻项目交付与导师汇报"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/early-baselines.md"
  title: "蓝藻与水葫芦 MAE 的早期基线"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md"
  title: "蓝藻二值分割 V1：三场景增强与专家互补"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md"
  title: "蓝藻二值分割 V1：路由目标与泛化结论"
- resource: "/semantic/concepts/computer-vision/bloom-vision-literature.md"
  title: "蓝藻视觉识别论文库与研究脉络"
- resource: "/semantic/entities/infrastructure/devices-and-access.md"
  title: "设备与访问"
---

# 河海硕士学业与蓝藻项目规划

## 毕设要解决什么问题

少坤与导师敲定的题目是《面向蓝藻水华表观严重程度监测的无人机图像分割方法研究》。此前开题题目中的“图像识别”兼顾整图分类与分级分割，定题后毕设只做无人机图像分割。少坤当时提供的 Word 仍保留两类任务，他要求先盘点正文、文献和路线图需要改动的地方。

少坤转述，导师认可 MAE 可以作为第一创新点，要求两项工作都围绕蓝藻，各自解决独立问题。寻找第二点时，少坤逐渐把重点放到湖库监测的实际困难上。程度标注源于水利监测需求，标注工具归入数据准备，研究贡献要落在如何识别水华程度。蓝藻合作项目另有交付目标，论文调整时项目仍按原职责推进。

## 旧开题方案中值得保留的问题

一是常规成像和多种退化同时出现时，怎样兼顾识别表现与计算开销。旧稿拟训练场景专家，用各模型在未参与训练的样本上的表现教模型选专家，同时考虑有序误差和严重误判代价。

二是怎样利用水域局部覆盖程度的等级顺序。相邻等级难分，重度样本又少，跨级误判的代价可能因方向而异。图像增强可能改变表观程度，过强的空间有序约束也可能抹平厚重水华与清水之间的突变。参考标签本身有偏差时，F1 也会受影响。

旧 Word 的实验方案已包括按日期或航次划分、场景选模与有序方法对照、消融、四组组合验证和效率评价。少坤希望独立判断设计是否过简。我核对两台实验主机，整理了数据快照、权重版本、初始化与选模条件、统计单位及失败结果，供另一位 Agent 评审。尚缺独立评审结论和收窄到分割后的实验定稿。

## 开题表达与培养要求

答辩从太湖合作项目的监测需求讲起，参照《蓝藻水华图像智能识别监测技术导则（征求意见稿）》引出分级分割，按问题、方法、验证组织。面向水利、环境和遥感评委，开题讲清总体方法，分级实践和方案演变留给毕业论文。旧稿五章、33条文献，引用按 GB/T 7714—2025，拟议进度分六段覆盖2026年10月至2028年6月。

三年制专硕要求论文有两个大模块或主要创新点，另需一项发明专利获受理。少坤预计2026年12月开题，报告所填11月25日与这一说法有出入，正式日期、地点、评议小组、专利最晚受理时间及中期和盲审节点仍待核实。

[对话《少坤要求背景简要提及水利监测需求且该处无需引用，全文引用格式符合GB/T 7714—2025》](conversation://codex/01a1fde2-fe59-7e93-addf-7ba3a37452b7) · [对话《少坤确认原开题题名，要求按面向xxx的图像识别方法研究重拟，并回查导则对严重程度与局部覆盖程度的用词》](conversation://lifekernel/2026-12-02-cyanobacteria-thesis-title)

延伸阅读　[蓝藻论文实验上下文：2026年11月23日独立评审资料](/semantic/entities/projects/cyanobacteria/thesis/%E5%AE%9E%E9%AA%8C%E4%B8%8A%E4%B8%8B%E6%96%87-20261123.md) · [蓝藻水华严重程度的研究问题](/semantic/entities/projects/cyanobacteria/severity-research.md) · [少坤与导师的开题及项目交付沟通，含问题方法验证的汇报建议和签字安排，日期由少坤确认](/semantic/entities/projects/cyanobacteria/delivery/proposal-and-delivery-meeting.md) · [蓝藻水华视觉识别项目总览](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)

[《河海硕士学业与蓝藻项目规划》的完整记录和引用](/archive/records/semantic/entities/projects/hhu-masters-research-planning.md)

[为什么少坤把毕业放在首位](/semantic/entities/you/growth.md)
