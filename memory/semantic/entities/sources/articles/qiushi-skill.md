---
type: Reading Note
title: 求是 Skill：总原则、九种方法与工作流
description: HughYau 的求是 Skill 把九种分析方法组织成可按问题选用的工作流程。对 LifeKernel 最有用的设计是让每一步接住上一步的具体发现，并在实验开始前约定何时停止。
tags:
- agents
- methodology
- skills
- verification
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/sources/articles/qiushi-skill.md
  title: 求是 Skill：总原则、九种方法与工作流（重写前全文）
- resource: "https://github.com/HughYau/qiushi-skill"
  title: "求是 Skill：总原则、九种方法与工作流 · repository"
- resource: "https://github.com/HughYau/qiushi-skill/blob/main/skills/arming-thought/SKILL.md"
  title: "求是 Skill：总原则、九种方法与工作流 · kernel"
- resource: "https://github.com/HughYau/qiushi-skill/blob/main/skills/workflows/SKILL.md"
  title: "求是 Skill：总原则、九种方法与工作流 · workflows"
- resource: "https://www.xiaohongshu.com/explore/6afdbdbf0000000018028bbc"
  title: "求是 Skill：总原则、九种方法与工作流 · discovery"
- resource: "s3://lifekernel/data/wiki/frontend-ui/2026-11-25/xhs-caption-excerpts.json?versionId=1a1e8f98-a2db-4be2-b851-e92058611a85"
  title: "求是 Skill：总原则、九种方法与工作流 · caption-excerpt"
- resource: "https://github.com/HughYau/qiushi-skill/blob/main/skills/investigation-first/SKILL.md"
  title: "调查研究"
- resource: "https://github.com/HughYau/qiushi-skill/blob/main/skills/contradiction-analysis/SKILL.md"
  title: "矛盾分析"
- resource: "https://github.com/HughYau/qiushi-skill/blob/main/skills/practice-cognition/SKILL.md"
  title: "实践认识论"
- resource: "https://github.com/HughYau/qiushi-skill/blob/main/skills/mass-line/SKILL.md"
  title: "群众路线"
- resource: "https://github.com/HughYau/qiushi-skill/blob/main/skills/criticism-self-criticism/SKILL.md"
  title: "批评与自我批评"
- resource: "https://github.com/HughYau/qiushi-skill/blob/main/skills/protracted-strategy/SKILL.md"
  title: "持久战略"
- resource: "https://github.com/HughYau/qiushi-skill/blob/main/skills/concentrate-forces/SKILL.md"
  title: "集中兵力"
- resource: "https://github.com/HughYau/qiushi-skill/blob/main/skills/spark-prairie-fire/SKILL.md"
  title: "星火燎原"
- resource: "https://github.com/HughYau/qiushi-skill/blob/main/skills/overall-planning/SKILL.md"
  title: "统筹兼顾"
---

# 求是 Skill：总原则、九种方法与工作流

HughYau 在 `qiushi-skill` 中把《实践论》《矛盾论》等著作中的方法转化为 Agent 的工作规程。总入口 `arming-thought` 要求判断有依据，区分事实、推断和未知，遇阻先诊断，宣告完成前先验证。任务和改法都已清楚时直接执行，需要分析时一次选一种主要方法。

## 按问题选方法

- **调查研究**用于补足事实。先限定调查目的和范围，再从第一手材料中梳理已知和未知。多方反馈冲突时用**群众路线**，至少比较两个独立来源，按证据处理分歧，再把综合判断带回真实使用者或系统检验。
- **矛盾分析**用于找出当前最牵制全局的问题和主导因素。已有原因假说时转入**实践认识论**，写出什么观察会推翻假说、怎样算完成、最多试几轮。验收或反复出错时用**批评与自我批评**，从具体成果追查原因和改法。
- **星火燎原**适合从零起步，先找到可验证、能复用的小切口，再分三步扩展。跨多轮且资源不足时用**持久战略**，划清现阶段能完成什么、何时转入下一阶段。
- 多项任务争抢同一份资源时用**集中兵力**，选定主攻目标、完成信号和暂缓事项。独立任务可以并行。优化一项目标会损害其他目标时用**统筹兼顾**，说明各项底线和失衡信号。

## 我会怎样借用

项目给出了新项目启动、复杂问题攻坚、方案迭代和阶段复盘四种组合。以攻坚为例，调查得到的触发条件要进入原因假说，实验再按相同条件做前后对照。缺事实就补调查，假说被推翻就重新分析。这样每轮都能说清新增了什么认识，也知道何时该停止重复尝试。

LifeKernel 已有因果分析、实测和复盘流程，我倾向于把交接要求和终止条件嵌入其中。宿主指令层级仍须遵守，跨会话跟进可用本地记忆，当时由 Wiki 承担，现由 Mneme 维护。项目阶段要结合资源和里程碑判断。

我读过 README、总入口、九篇方法和工作流，尚未逐项审查原著附录、配套清单、安装脚本和跨宿主 Hook，也未安装或实测行为变化。

延伸阅读　[Modern Web 与 UI 收藏的实现、动效和设计参考](/semantic/concepts/engineering/frontend-ui-guidance.md)

[《求是 Skill：总原则、九种方法与工作流》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/sources/articles/qiushi-skill.md)
