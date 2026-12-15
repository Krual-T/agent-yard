---
type: Note
title: 2026-11-08 复盘准备：让设想接受实验与使用反馈
description: 少坤提出用 CLIP 或 SigLIP 指导 Mamba，我搭建 ReID 工程并跑出首批对照，特征蒸馏的增益明显高于关系蒸馏。11 月 10 日他补充，这是 dcf 的项目，他希望帮她快速启动并持续跟进全过程。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/08/days/review.md
  title: 2026-11-08 复盘准备：让设想接受实验与使用反馈（重写前全文）
- resource: "/episodic/2026/11/07/days/review.md"
  title: "2026-11-07 复盘准备：把解释、实现与实际运行对齐"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/weeks/2026/2026-W45/review.md"
  title: "2026-W45 周复盘：明确问题与验收依据"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/semantic/concepts/ideas/research-and-ai-development-ideas.md"
  title: "科研与 AI 开发灵感"
- resource: "/semantic/concepts/ideas/ar-spatial-workspace.md"
  title: "AR 空间工作台构想"
- resource: "/semantic/entities/projects/agent-yard.md"
  title: "Agent Yard"
- resource: "/episodic/2026/11/02/fayu-weekly.md"
  title: "Fayu 周报：2026-11-02 当周"
- resource: "/semantic/entities/life/daily-moments.md"
  title: "日常生活片段"
- resource: "/semantic/methods/review.md"
  title: "周期复盘体验与分析反馈"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "conversation://codex/01a1bbc8-287a-7193-b635-68be1353986c"
  title: "2026-11-08 复盘准备：让设想接受实验与使用反馈 · preparation-conversation"
- resource: "https://itl.nist.gov/div898/handbook/pri/section3/pri333.htm"
  title: "2026-11-08 复盘准备：让设想接受实验与使用反馈 · NIST/SEMATECH e-Handbook，Full factorial designs"
---

# 2026-11-08 复盘准备：让设想接受实验与使用反馈

### ReID 首轮实验

少坤要求新建 `person-reid`，用 uv 管理环境，先查论文，再比较特征蒸馏、关系蒸馏、两者组合及 SigLIP 教师。我准备环境和数据，18:52 在 3090 启动正式套件。Market-1501 从训练身份中留出验证集，单种子、相同学生初始化和 60 轮预算，按验证 mAP 选择 checkpoint。

截至 23:08，CLIP 视觉教师测试 mAP 为 84.90%，Mamba-Reg 学生基线 78.05%，特征蒸馏 80.84%，关系蒸馏 78.22%，分别提高 2.79 和 0.17 个百分点。组合组刚到第 4 轮，SigLIP 尚未开始。我倾向等四种开关组合齐全后，再结合错误样本判断两种监督能否互补。

同卡 BF16 提取嵌入，CLIP 与 Mamba 单图分别约 8.99 和 39.82 ms，batch=32 时分别约 1,089 和 805 图／秒。两者沿用各自输入尺寸和输出维度，这版 Mamba 实测更慢，若要追求效率，还需检查算子和执行路径。

11 月 10 日续聊时，少坤说“帮 dcf 快速启动 这个是她的项目”，又补充“我会持续跟进整个过程”。他自己的蓝藻第二工作点另有目标，下一周形成一页候选，讲清问题、数据和独立贡献，当时尚未成稿。

### 目标也包括怎样开始、怎样体验

少坤想到，先确定研究问题，再广泛读点子、转换组合，用最终目标约束选择。讨论空间页面、三维物体、手势和同场共享时，他给出约 2,000 元预算及 Windows 条件。我建议买头显，他补充“我想从0 diy”，方案随之改从元件、光学台架和逐步集成起步，尚未采购。

少坤还提出 AI 交付后应介绍功能和体验方法，方便取得产品反馈。Yard 当天按他要求明确支持脱离 Codex App 使用，正式服务和插件已更新，本机 X11 截图、点击、中文输入通过验证。

陈泽触发的 DATGS 流水线 241、242 凌晨成功，242 测试后端部署通过，迁移恢复经过和业务运行尚未复验。我也按授权写入并核对了少坤的公司周报。他补充上周每天都有时间和蛋炒饭一起放松，最近一起看《魅影神捕》，觉得“还可以”。

延伸阅读　[person-reid 研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生](/semantic/entities/projects/person-reid/ideas.md) · [person-reid 行人重识别项目](/semantic/entities/projects/person-reid.md) · [DATGS 知识库 v2：11月6日交付与后续部署故障](/episodic/2026/11/06/datgs-delivery.md) · [DATGS 知识库 v2](/semantic/entities/projects/datgs/knowledge-base-v2.md)

[《2026-11-08 复盘准备：让设想接受实验与使用反馈》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/08/days/review.md)
