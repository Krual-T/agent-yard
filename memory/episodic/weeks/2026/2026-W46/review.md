---
type: Note
title: 2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前
description: 蓝藻分类的错例显示，三专家共同答错限制了路由收益，少坤进一步追查标签并决定改用五级严重程度分类。协作上，他要求我在动手前讲清准备改什么、怎么改，11月14日又明确了两条开题主线。
tags:
- weekly-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/weeks/2026/2026-W46/review.md
  title: 2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前（重写前全文）
- resource: "/episodic/weeks/2026/2026-W45/review.md"
  title: "2026-W45 周复盘：明确问题与验收依据"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md"
  title: "蓝藻分类 MAE v2 上限与低收益诊断"
- resource: "/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md"
  title: "蓝藻分类 E0 失败场景与过拟合分析"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/semantic/entities/projects/company-dashboard.md"
  title: "Fayu Service Hub"
- resource: "/semantic/entities/projects/zhuanbao-writing-agent-team.md"
  title: "专报系列撰写智能体 Team"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/you.md"
  title: "汤少坤"
- resource: "/semantic/entities/projects/datgs/writing-agent-prompts.md"
  title: "DATGS 写作 Assistant 统一 Agent Runtime 重构"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md"
  title: "DATGS Wiki 的生成链路、并发与冲突"
- resource: "/episodic/2026/11/11/days/review.md"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件"
- resource: "/episodic/2026/11/12/days/review.md"
  title: "2026-11-12 复盘准备：分类低收益的原因与运行优化的边界"
- resource: "/semantic/concepts/ideas/ar-spatial-workspace.md"
  title: "AR 空间工作台构想"
- resource: "/semantic/concepts/ideas/research-and-ai-development-ideas.md"
  title: "科研与 AI 开发灵感"
- resource: "/semantic/entities/projects/agent-yard.md"
  title: "Agent Yard"
- resource: "/semantic/entities/life/daily-moments.md"
  title: "日常生活片段"
- resource: "/semantic/concepts/ideas/ai-backend-design-explanation.md"
  title: "AI 如何讲清后端开发方案"
- resource: "conversation://codex/01a1d7c8-bfb8-7f70-b806-34943d4a8770"
  title: "2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前 · preparation-conversation"
- resource: "git://lifekernel/c15c22b6cce13dd483b85adbb871f868641cd851/wiki/projects/hhu-masters-research-planning.md"
  title: "2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前 · graduate-planning-at-week-end"
- resource: "https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm"
  title: "2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前 · controlled-comparison-reference"
---

# 2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前

### 路由还能挽回多少错误

旧 medium 版固定专家和特征、调整监督与课程后，验证 Macro-F1 从75.59%升到77.73%，暗光切片下降。v2 三场景并集测试为69.98%，验证选定的固定暗光专家为69.85%，按未舍入值相差约0.12个百分点。两轮数据与配方不同。

v2 的1,152个错误里，804个是三专家全错，348个有正确专家却选错。用两版完全相同的 medium 验证图比较，专家池离线选择上限从89.32%降到83.89%，约82%的降幅来自堆积类共同错误。三张堆积图在共同初始化模型 E0 就被判成片状，微调后仍错。初始化、学习率和增强同时变化，各自影响待分离。少坤决定先跑整套，有效果再消融。

回看原图时，少坤怀疑反光、绳索和颗粒被误标，也发现混合形态及相邻画面异标签。13日他决定分类改为0无水华、1无明显水华、2轻度、3中度、4重度。重标注网页可逐图纠正、保留历史并导出。旧形态分数和旧分割轮次已采纳的1,200张仍按旧标签理解，逐图总用时尚缺对照。

### 动手前先说清楚

我曾漏迁 DARPA 生成流程，清理 Write Skill 又误动 Chat 仍在使用的资源，后来分别修正。少坤要求入库前逐条展示真实值和来源，Prompt 在 VS Code 原目录保留差异，专报论文保留作者原文。12日他说“动手前我需要清楚你打算干什么 怎么干”。我应先说明改动对象、复用方式和影响范围，再沿完整任务解释结果。

### 帮 dcf 启动 ReID 研究

少坤说会跟进全过程。他要求按官方 CLIP-ReID 设置重跑并继续 Mamba 强基线。60轮学生套件中完整教师组合蒸馏提高2.86个百分点 mAP。160轮强学生截至10日的单种子结果为特征蒸馏89.38%、无蒸馏89.13%，两套协议分开看。

### 14日补记

上周约定的一页候选尚未见成稿。少坤把论文主线明确为覆盖分类与分割的 MAE、二值数据集再层次化，预计11月21日前写开题报告。总题目未定，开题先讲问题和研究内容，分级实践留到毕业论文展开。

延伸阅读　[蓝藻旧形态分类 MAE 首轮与监督探索](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md) · [蓝藻旧形态分类 MAE v2：协议与历史结果](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md) · [person-reid 行人重识别项目](/semantic/entities/projects/person-reid.md) · [Langfuse 部署、DARPA 轨迹观察与数据保留](/semantic/entities/infrastructure/fayu-langfuse-performance.md)

[《2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/weeks/2026/2026-W46/review.md)
