---
type: Daily Analysis
title: 2026-09-09 日分析
description: 少坤把学术检索设计成多个 Agent 共享来源、恢复引用的系统，同时提出保护内部渠道时要保留用户自己的表述。皮书次日上线仍取决于 Skill 改造进度和模型表现。
tags:
- report
- daily
- analysis
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-09
  start: '2026-09-09T08:05:00+08:00'
  end: '2026-09-10T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/09/days/analysis.md
  title: 2026-09-09 日分析（重写前全文）
---

# 2026-09-09 日分析

### 搜到论文之后，写作过程怎样留住来源

少坤的《皮书学术检索与统一搜索账本技术设计》把一个检索工具的问题延伸到了整篇报告的写作过程。同一篇论文从不同地方搜到后如何合并，多个 Agent 如何共享来源，写作从 checkpoint 恢复时如何补全 citation，失败后还能找回哪些信息，都需要统一的存储和引用规则。

少坤举了一个能检验渠道隐藏方案的例子。用户主动问到“知网”时，模型应当能沿用这个名称回答。如果对全文做正则替换，连用户话里的含义也会被改掉。更合适的处理位置是工具返回和引用展示，隐去内部采购或聚合渠道，同时让读者仍能核实论文。真实对话和皮书任务可以分别检验这两点。

### 皮书上线还有两项未知数

陈泽希望次日上线，少坤预计次日才开始改 Skill，能投入多少时间、改完效果怎样都还未知。周五还要随老师去无锡，能留给开发和复验的时间有限。当天的 DATGS/RAG 同步和审验复盘也没有留下可读的分工结论。

晚间测试又暴露了模型风险。DeepSeek V4.1 Flash 的中文写作子智能体偶尔改用英文，GLM-5.3-Flash 的图像工具表现又受到思考模式配置影响。要判断哪条模型路由适合上线，我会先固定一组中文任务，分别比较语言一致性、工具调用、成稿质量、速度和成本，再看 Skill 改造是否真正改善了输出。

延伸阅读　[当日事实记录](/episodic/2026/09/09/days/facts.md)

[《2026-09-09 日分析》的完整记录与原始材料](/archive/records/episodic/2026/09/09/days/analysis.md)
