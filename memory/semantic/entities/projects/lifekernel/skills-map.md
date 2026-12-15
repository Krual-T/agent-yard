---
type: Capability Map
title: LifeKernel 方法论与技能使用地图
description: LifeKernel 重构后的技能地图把 16 个项目入口按用途组织。`find-methodology` 提供 11 项可组合方法和两项专题流程，具体任务由相应技能接收方法产出并完成交付。
aliases:
- 方法论地图
- 方法盘点
- 方法库
- 思考工具箱
- 技能地图
tags:
- lifekernel
- methodology
- skills
- organization
keywords:
- 苏格拉底式提问
- 第一性原理
- 本体论
- 本体工程
- 反向拆解
- 跨领域借解
- 经典问题
- 横纵分析
- 横纵分析法
- 事实核查
- 专家会诊
- 双向钢人论证
- 最小实验
- 双层解释法
- 天赋探索
- 人生设计术
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/skills-map.md
  title: LifeKernel 方法论与技能使用地图（重写前全文）
- resource: "/semantic/entities/projects/darpa/learning-and-reflection.md"
  title: "DARPA 实践中的个人收获"
- resource: "/semantic/entities/projects/development.md"
  title: "通用开发协作原则"
- resource: "conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90"
  title: "按盘点、确定问题、重新定位、重构四步推进，当前只做第一步"
- resource: "conversation://codex/01a16171-2293-7a00-ac74-4a7d01a8b97e"
  title: "LifeKernel 方法论与技能使用地图 · methodology-consolidation-request-20261022"
---

# LifeKernel 方法论与技能使用地图

## 从要交付的结果选入口

少坤要求先盘点，再确定问题、重新定位，最后重构。补入项目级 PyTorch 后，这版 LifeKernel 有 16 个独立入口，14 个随 Git 管理，`research-starter-kit` 和 `langfuse` 需在新工作树另备本地安装。四个分组目录自身不设 `SKILL.md`，跨组组合使用。

- 根层的 `find-methodology` 帮我选择和维护思考方法。`research` 负责查证、交叉检验和交付有来源的答复或报告。
- 科研组用 `research-starter-kit` 定位论文与科研手册，用 `pytorch-patterns` 处理模型、数据、训练、实验配置和恢复。
- 表达与文档组优先用 `chinese-pos-expression-audit` 审查中文搭配。`ai-writing-rules` 管起草、审改和论证，`presentation-style` 选择文字、图解、交互或旁白视频，`document-to-markdown` 提取文档内容，这三项需点名调用。`markdown-to-pdf` 保留少坤的正式文稿排版。
- 工程组由 `product-management` 处理产品问题，`write-technical-design` 负责 HLD/LLD 与审阅，`orchestrate-subagents` 处理委派、跟进和验收，`develop-dsh-plugins` 负责 DSH/Cordis 插件，`langfuse` 负责追踪和评测。
- 当时记忆组由 `using-wiki` 整理旧 Wiki，`periodic-review` 组织日、周、月、年复盘。现行记忆由 Mneme 维护。

## 把方法用在具体卡点上

问题还说不清时，用苏格拉底式提问分开事实和假设，用本体工程厘清概念、关系和约束，再拿实例检验。要重新找解法，用第一性原理找不可变约束，问少坤常提的“我碰到的问题是什么经典问题的变体，并且有什么解法”。反向拆解从优秀成品提炼关键选择，跨领域借解还要说明机制在新环境下如何验证。

比较方案时，横纵分析兼看演变和同类差异，事实核查找证据与推理缺口，专家会诊找专业分歧，双向钢人论证比较双方最强理由及成立条件。仍有关键疑问时，用最小实验定动作、指标和停止条件。向不同背景的读者解释时，用双层解释对齐通俗说法与专业术语。天赋探索和人生设计各有完整流程，分别从经历提炼优势假设、把生活与职业方向做成可试的行动。

方法可以独立使用，也可以只把判断交回当前任务，篇幅和追问次数随问题调整。那次盘点核实了产品库 12 组共 77 项本地文件，科研入口列有科研 6 篇、论文写作 8 篇、杂项 3 篇。产品正文未逐项审读，17 篇外部手册也未逐篇访问。

[对话《补全已有任务Skill，并将PyTorch从用户级迁到LifeKernel项目级》](conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90)

延伸阅读　[LifeKernel 方法与工作流：问题分析与重构讨论](/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md) · [PyTorch 训练工程：社区实践与 Skill 选型](/semantic/concepts/ml/pytorch-engineering.md) · [LifeKernel 技能盘点与安装历史](/semantic/entities/projects/lifekernel/skills-history.md) · [解题 Prompt 学习记录](/semantic/entities/life/problem-solving-prompts.md)

[《LifeKernel 方法论与技能使用地图》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/skills-map.md)
