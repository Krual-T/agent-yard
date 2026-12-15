---
type: Note
title: 2026-11-05 复盘：问题导向选题与交付验收
description: 少坤在寻找蓝藻第二工作点后形成了从实际问题出发选题的认识。太湖方案审核、Moonguard 迁移和知识库设计也让我看到，交付时需要分别补足验收依据、落实已有规则和讲清完整流程。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/11/05/days/review.md
  title: 2026-11-05 复盘：问题导向选题与交付验收（重写前全文）
- resource: "/episodic/2026/10/21/investigations/codex-usage.md"
  title: "2026-10-21 Codex 使用变化：并发增加的表现与原因"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/semantic/entities/projects/cyanobacteria/research-directions/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "蓝藻论文第二模块：从领域综述定位研究问题"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2"
- resource: "/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md"
  title: "蓝藻项目背景与阶段记录（2026年8—11月）"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md"
  title: "DATGS 知识库 v2：11月设计讨论与判断依据"
- resource: "/semantic/entities/projects/lifekernel/periodic-review/experience-feedback.md"
  title: "周期复盘体验与分析反馈"
- resource: "/semantic/entities/projects/lifekernel-pre-question-judgments.md"
  title: "提问前判断记录"
---

# 2026-11-05 复盘：问题导向选题与交付验收

### 第二个研究问题从哪里来

11月3日，蓝藻第二工作点已扩展到20个跨领域候选，少坤关心数据能否取得、是否贴近水利，以及能否形成独立贡献。5日他改变了阅读顺序，要求先读分割和分类综述中的 challenges 与 discussion，找出尚未解决的困难，再联系已有轻重分级、反光处理和模型。我完成首轮文献及源码结构核查，当天没有改变模型或启动训练。

6日复盘时，少坤说这是找题之后形成的新认识，盲目为了找创新点而找创新点不可取，应从解决实际问题出发。下次讨论候选，我需要先讲清具体困难、已有办法的不足、可用数据和独立贡献之间的关系。第二工作点当时仍未选定。

### 三种不同的接手负担

少坤以前说过，任务分派后等完成提醒，再按重要性接手。10月21日的样本中，多条对话同时运行的时间占比，从此前30天的16.7%升至最近7天的54.2%。这次几项经历让我进一步区分了接手时还需要做的判断。

太湖总体服务方案交给助手撰写时，少坤尚不熟悉技术要求，审核时要重新读标准、对正文。他调整章节和业务流程后上传了最终七章 DOCX。原需求对照仍按八章建议稿定位。我建议同类交付随最终稿解释关键条款、标出对应位置和待核实项，这项建议尚未得到他的明确采纳。

Moonguard 六项能力迁入 LifeKit 后，少坤要求核对旧会话接续、恢复 Luna 原生指令加载、精简根 AGENTS，并批准 ISTJ 版 Luna 指令。他指出日常入口里反复出现的迁移话术多余。这里需要我主动筛掉过渡说明，保留有效规则和必要事实。真实宿主的旧 Wiki Hook 信任当时仍待处理。LifeKernel 同日固定使用 `Jarvis.md`，沿 Git 保存历史。

知识库则需要把用例接到 API、Service 和 Repository，提供整体总览、按需展开的接口细节和可转交的单文件。

### 复盘本身也需要分析

少坤要求复用当时已有的 Wiki，减少取材消耗，分析他自身的变化。我在6日交流中仍多次停在复述和承诺，他评价“没有 感觉没分析出来什么”。上面对接手负担的区分是我随后补做的分析，少坤没有进一步评价，实际验收耗时也缺少可比数据。现行长期记忆由 Mneme 维护。

延伸阅读　[Moonguard 与 LifeKit 的接入和更新](/semantic/entities/projects/moonguard-lifekit-migration.md) · [LifeKernel Jarvis 个人助手演进](/semantic/entities/projects/lifekernel/jarvis-assistant.md) · [LifeKernel 周期复盘](/semantic/entities/projects/lifekernel-periodic-review-v2.md) · [太湖蓝藻总体服务方案编写说明与最终版归档](/semantic/entities/projects/cyanobacteria/delivery/taihu/%E6%80%BB%E4%BD%93%E6%9C%8D%E5%8A%A1%E6%96%B9%E6%A1%88-%E7%BC%96%E5%86%99%E8%AF%B4%E6%98%8E.md)

[《2026-11-05 复盘：问题导向选题与交付验收》的完整记录与原始材料](/archive/records/episodic/2026/11/05/days/review.md)
