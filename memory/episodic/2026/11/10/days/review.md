---
type: Note
title: 2026-11-10 复盘准备：人的介入位置与方法的实际收益
description: 少坤用撰写、标注和服务图三个具体场景说明了什么时候需要看过程、作决定或纠正结果。蓝藻分类 MAE 首轮验证低于两条基线，ReID 强基线下首个蒸馏对照只提高了 0.25 个百分点。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/10/days/review.md
  title: 2026-11-10 复盘准备：人的介入位置与方法的实际收益（重写前全文）
- resource: "/episodic/2026/11/09/days/review.md"
  title: "2026-11-09 复盘准备：追查结果的依据与实际使用条件"
- resource: "/episodic/2026/11/08/days/review.md"
  title: "2026-11-08 复盘准备：让设想接受实验与使用反馈"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/weeks/2026/2026-W45/review.md"
  title: "2026-W45 周复盘：明确问题与验收依据"
- resource: "/semantic/entities/projects/datgs/writing-ui-design.md"
  title: "白山智能撰写 UI 设计参考"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md"
  title: "蓝藻旧形态分类 MAE 首轮与监督探索"
- resource: "/semantic/entities/projects/zhenyan-agent-evaluation.md"
  title: "箴研智能体评测培训"
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md"
  title: "AI4SS 对话、搜索与运行问题"
- resource: "/semantic/entities/infrastructure/fayu-langfuse-performance.md"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md"
  title: "LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki"
- resource: "/semantic/methods/review.md"
  title: "周期复盘体验与分析反馈"
- resource: "/semantic/entities/life/daily-moments.md"
  title: "日常生活片段"
- resource: "/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md"
  title: "蓝藻项目背景与阶段记录（2026年8—11月）"
- resource: "conversation://codex/01a1c614-ad5e-7ad3-ba0b-6bf1cde21a8a"
  title: "2026-11-10 复盘准备：人的介入位置与方法的实际收益 · preparation-conversation"
---

# 2026-11-10 复盘准备：人的介入位置与方法的实际收益

### 人在什么时候需要接手

白山撰写首条消息发出后，少坤希望同时看到“写作意图、研究方案、启动撰写”。中央工作区平时显示 Agent 处理过程，确认任务和方案时换成待审文本，内部阶段并入连接进度。他说“差不多是我想要的状态”，随后要求复用问答组件。我交付了离线动态原型和 API 映射，尚未接入真实业务。

蓝藻复核时，少坤发现历史图片难以重选，界面嵌套过多。我把按序号跳转、下一张未采纳、模型依据、同框分级选区和保存放到一起，22:27 更新 7860，保留旧修订及当时 681 条采纳。凌晨重审中，Agent 在 #284 自主把 A 转 T 并重聚类，其他样例仍有分级错误。每图操作、等待和返工总用时还缺可比数据。

Fayu Service Hub 按少坤定的名称和 7006 端口在开发机上线，已显示真实服务依赖。他仍觉得图乱、缺层次，要求先分析树状结构。我建议按入口、应用、后台与下游、基础设施分层，折叠同类节点，当时尚未实施。

### 增加复杂度换来了多少收益

蓝藻分类沿用固定清单，排除新增图片。seed 42 三场景并集验证 Macro-F1 为 MAE 75.59%、独立 pooled 75.82%、固定反光专家 77.33%。228 个错误中，117 个三专家全错，111 个有专家答对却选错，其中反光切片错选 48 个。两类问题分别要查专家覆盖与路由。含离线矩阵和完整 epoch，MAE 与 pooled 在各自硬件累计 11.284 和 5.983 单卡小时。最终测试封存，晚间 seed 43／44 仍在推进。

ReID 的 160 轮强基线套件截至 10:08 完成 2／7 组，无蒸馏 mAP 89.13%，纯视觉教师特征蒸馏 89.38%。此前 60 轮完整教师组合提高 2.86 个百分点，训练和比较对象均有变化。

陈泽追问不同角色怎么评测，我按输入、预期和规则重写培训材料，经少坤审核授权发送第二版。专报四体裁形成 Team 和提示词规则，缺少示例时暂缓引入体裁 Skill。蓝藻多级标注转换专利形成 V0.5 技术稿，待发明人核实，尚未申请。

延伸阅读　[Fayu Service Hub](/semantic/entities/projects/company-dashboard.md) · [蓝藻三类标注工作台与审核 Agent 历史（11月2—10日）](/episodic/2026/11/02/cyanobacteria-luna-workbench-20261102-10.md) · [person-reid 行人重识别项目](/semantic/entities/projects/person-reid.md) · [专报系列撰写智能体 Team](/semantic/entities/projects/zhuanbao-writing-agent-team.md)

[《2026-11-10 复盘准备：人的介入位置与方法的实际收益》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/10/days/review.md)
