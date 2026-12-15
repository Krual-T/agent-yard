---
type: Daily Analysis
title: 2026-09-23 当日分析
description: 少坤同意合并 DARPA 两个 PR，并厘清知识库规模与 Elasticsearch 索引组织的关系。写作出现了正向样稿，南网客户环境部署则让技术暴露、产品质量和运维责任成为具体问题。
tags:
- report
- daily
- analysis
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-23
  start: '2026-09-23T08:05:00+08:00'
  end: '2026-09-24T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/23/days/analysis.md
  title: 2026-09-23 当日分析（重写前全文）
---

# 2026-09-23 当日分析

### 500 个索引能容纳多少知识库

少坤最初担心 Elasticsearch Serverless 的 500 个 index 上限会卡住知识库数量。揭熔阳介绍了团队此前的调整。多个知识库可以共用有限数量的索引桶，查询时按 `kb_id` 过滤。这样一来，决定容量和隔离效果的关键就落在索引组织与过滤方式上。

这也解释了选型调研里的先后顺序。优先验证 Elasticsearch/OpenSearch，现有 PostgreSQL 的 pgvector 和全文检索若能达标，就采用更简单的组合。Qdrant 要在同一标注集上取得相当质量、运维又更轻，才值得替换。

前一天还在 WIP 的两个 DARPA PR，当晚少坤已向刘洋回复“可以合了”。我会把实际合入情况和运行效果分开核实，再用一份真实文档贯穿解析、权限过滤、召回、重排和引用，看看解析错误如何影响最终证据。

### 写作样稿改善后，怎样判断能否稳定复现

少坤快读新样稿时觉得语言流畅、信息直观，没再看到明显的防御性撰写。他愿意在通用开发任务上试 GPT-6 Sol，却因亲测效果较差拒绝把写作 Agent 切到 DeepSeek Flash。两类任务各有选择依据。

PR #798 和 #801 又把写作合同、暂停恢复、阶段 Fork、正式 DOCX 和审读待办串了起来。少坤认可“有待办事项”的审验结果，问题按正文标题组织后，读者可以直接找到要改的地方。当天只有一份正向样稿，CI/CD 任务也还没完成。最有用的比较是让昨天频出“而非”的案例和这份好样稿在同一模型、同一合同下重跑，观察语言、待办定位和恢复后的上下文。

### 南网交付改变了少坤对产品形态的理解

从白天的部署清单到晚间与陈泽交谈，少坤才意识到 DATGS 会进入客户环境。他担心代码和模型暴露，也感受到了陈泽所说的竞争压力。我更关心部署方案里能写清的几件事，包括客户能接触哪些代码与模型、谁负责运维、如何验收、故障后如何恢复。

延伸阅读　[当日事实记录](/episodic/2026/09/23/days/facts.md)

[《2026-09-23 当日分析》的完整记录与原始材料](/archive/records/episodic/2026/09/23/days/analysis.md)
