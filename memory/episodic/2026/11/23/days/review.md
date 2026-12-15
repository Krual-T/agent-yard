---
type: Note
title: 2026-11-23 复盘准备：固定实验比较条件，让评审能独立判断
description: 少坤要求固定专家比较路由选法，也要求开题资料让缺少历史上下文的评审者能独立判断。当天折外路由未达到扩大实验的条件，Yard修复了回复丢段和文档网络漏算，会话轮盘仍在原型阶段。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/23/days/review.md
  title: 2026-11-23 复盘准备：固定实验比较条件，让评审能独立判断（重写前全文）
- resource: "/episodic/2026/11/22/days/review.md"
  title: "2026-11-22 复盘准备：追查专家退化机制，明确开题表达层次"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/2026/11/11/days/review.md"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md"
  title: "LifeKernel Jarvis 个人助手演进"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md"
  title: "NIMA水华路由：单次日期折外监督对照"
- resource: "/semantic/entities/projects/cyanobacteria/mae-method.md"
  title: "蓝藻 MAE：样本构造、监督与课程演变"
- resource: "/semantic/concepts/computer-vision/bloom-vision-literature.md"
  title: "蓝藻视觉识别论文库与研究脉络"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/semantic/entities/projects/codex-yard/ui-parity-items.md"
  title: "Yard 原生对齐修复 Items"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "/episodic/2026/11/16/fayu-weekly.md"
  title: "Fayu 周报：2026-11-16 当周"
- resource: "conversation://codex/01a20907-6379-7ec0-94b9-c5674f5b212e"
  title: "2026-11-23 复盘准备：固定实验比较条件，让评审能独立判断 · preparation-conversation"
- resource: "git://lifekernel/dc35e94bfaf1b1feaf598c40743c4c04afdb8719/wiki/"
  title: "2026-11-23 复盘准备：固定实验比较条件，让评审能独立判断 · notes-snapshot"
---

# 2026-11-23 复盘准备：固定实验比较条件，让评审能独立判断

### 折外路由没有拉开差距

六位临时教师训练结束后，样本内暗光教师的折内F1从第10轮66.46%跌到末轮55.56%，重度命中从8/9降到0/9。少坤决定保留预定末轮，再用每位教师各自的折内最佳轮完整跑一套。固定正式三专家后，场景直连F1为79.49%，允许改选的G3两套分别为79.50%、79.49%，重度召回都没变。末轮方案平均只改选9个变体。两套都没达到启动五折的条件，测试集仍封存。

少坤随后要求每次固定同一组三位专家，只比场景直连和允许改选。他也指出总览渐渐漏掉了课程和样本构造。我补回方法后发现，正式NIMA前阶段已覆盖97.36%的训练变体，阶段间主要变化是解冻编码器。少坤提醒研究卡住时回看相近工作，并提出试试CoTTA。持续伪标签更新与现有固定专家、人工真值监督的差异还需实验检验。

### 开题正文与独立评审

少坤要求图4-1分清训练和推理，图4-2讲清水域局部覆盖程度及等级判定的不确定性。交来自己修改的Word后，他希望我独立判断实验设计是否过简。我另整理了供无历史上下文的Agent评审的草稿，写清数据和权重版本、实验条件、失败结果，以及五级分割、标签不确定性和完整组合实验还缺什么。独立评审意见和导师反馈当时尚未收到。

### Yard的真实使用反馈

真实CLI复现了回复丢段。同一轮有两段正文，稀疏摘要只带最后一段，旧合并逻辑清掉了前一段。调整完成通知和摘要合并后，已在本机8765上线复验。文档网络原先截在前240篇，还漏算目录导航，随后改为后台解析和布局完整图谱，统计可点进具体页面。

平板会话导航仍是原型。少坤保留中央独立对话窗口和外围轮盘，去掉重复提示、计数和底部旋钮，改为直接拖卡片旋转。实体平板上的持续使用体验还缺反馈。

少坤当天也确认了11月16日当周的公司周报，我已写入并回读核对。当天复盘停在准备阶段，尚未聊到他的个人感受。

延伸阅读　[NIMA 新旧路由公平性：固定同一组专家比较谁选得好](/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md) · [蓝藻论文实验上下文：2026年11月23日独立评审资料](/semantic/entities/projects/cyanobacteria/thesis/%E5%AE%9E%E9%AA%8C%E4%B8%8A%E4%B8%8B%E6%96%87-20261123.md) · [Yard 文档网络的布局、性能与统计改进调研](/semantic/entities/projects/codex-yard/document-network-20261123/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [蓝藻单次日期折外路由对照：A100 与 batch 24](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)

[《2026-11-23 复盘准备：固定实验比较条件，让评审能独立判断》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/23/days/review.md)
