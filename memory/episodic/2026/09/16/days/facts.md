---
type: Daily Fact Record
title: 2026-09-16 当日事实记录
description: 少坤接下 DARPA 的 RAG 评估，刘洋希望国庆前看到效果。当晚少坤发出后端异步改造和前端修复的 PR 说明，DATGS 的子智能体图片接口简化也有了具体方案。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-16
  start: '2026-09-16T08:05:00+08:00'
  end: '2026-09-17T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20260917T080827+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/16/days/facts.md
  title: 2026-09-16 当日事实记录（重写前全文）
---

# 2026-09-16 当日事实记录

### DARPA 的第一步是改造同步调用

刘洋请少坤评估 RAG 并给出方案，既可以复用已有实现，也可以自行选型，希望国庆前看到效果。两人讨论了以同步代码为主的现有后端。少坤判断调用关系较简单，把复用 DATGS 列为候选方向。

当晚少坤说已完成异步改造，自己试了页面点击和搜索，没发现异常，请刘洋接着测试。他发来的后端 PR #25 将数据库访问和业务调用链迁为原生异步，前端 PR #1 修复机构分析页的技术词云渲染与跳转。两份 PR 当天还没有评审或合入结果。测试时他还发现 ERI 似乎只有 X Office 正常，向刘洋询问了数据情况。

### 图片输入改由工具提供

前一天少坤和陈泽决定删掉 `spawn_agent.image_paths`。少坤在开发组发布的 PR #770 进一步移除了图片输入中间件，让多模态子智能体直接使用工具返回的图片。原生查看工具改名为 `view_image`，轻量视觉模型工具改名为 `image_reader`，相关 Prompt、Skill 和文档也纳入调整。

### 写作意图需要问清什么

少坤单独建了《写作意图确认说明》。审阅者提出，一篇文章可能同时承担多项任务，确认意图时还应考虑资料与论证覆盖的时间范围。只问交稿期限，模型仍可能把资料搜集范围放得过宽。当天没有留下这两项意见的处理结果。

延伸阅读　[当日事实记录](/episodic/2026/09/15/days/facts.md)

[《2026-09-16 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/16/days/facts.md)
