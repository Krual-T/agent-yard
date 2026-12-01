---
type: Note
title: LifeKernel 周期复盘
description: RustFS 静默日摘要、Wiki 每周人工复盘及历史记录的入口
aliases: [每日Wiki整理, 日常Wiki整理, Wiki维护]
tags:
- lifekernel
- periodic-report
status: stable
generated:
  by: agent:jarvis
  at: '2026-11-06T23:09:00+08:00'
sources:
- id: before-organization-20261106
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/lifekernel-periodic-review-v2.md
  author: project:lifekernel
  title: 拆分前原文及完整来源
- id: owner-daily-wiki-maintenance-20261106
  resource: conversation://codex/01a1b155-7cc1-7981-bad7-efb5d08df86d
  author: human:tang-shaokun
  title: 要求每日复盘整理Wiki，并立即检查篇幅、过期内容与目录拆分
---

# LifeKernel 周期复盘

周期复盘围绕本人的经历与变化，将经历转化为可复用的判断力、行动改进和组织记忆。当前流程、来源与通知授权分别由[实例约定](../../.agents/skills/memory-pack/periodic-review/AGENTS.md)和[信源登记](../../.agents/skills/memory-pack/periodic-review/Registry.md)维护。

## 日摘要与每周复盘

- [静默日摘要](../../.agents/skills/memory-pack/periodic-review/references/instance-day-automation.md)自动采集登记来源，每天写一份 RustFS Markdown；有易逝飞书原件时额外写一个同日快照。日任务结束即收尾。
- [每周人工复盘](../../.agents/skills/memory-pack/periodic-review/references/instance-automation.md)汇总日摘要、标明缺失日期并邀请本人。收尾前用周简报和原对话接续，收尾后写入 `wiki/journal/weeks/YYYY/YYYY-Www/review.md`。
- 先形成有证据、可纠正的变化解释，再围绕会改变判断或行动的未知交流。本人择时参与，明确收尾后成稿。效果继续以真实体验与改进后续证据判断。
- 新调度配置待审阅上线：北京时间每日 23:31、每周日 23:55；月、年改为按需回顾。生产切换前保留 [Yard 的旧时间表](codex-yard/independent-scheduling.md)。
- 历史 Wiki 日报保留原文；需要原件时按[月包回查](lifekernel/evidence-storage.md#历史日证据回查)定位。旧采集与验收记录见[实施历史](lifekernel/periodic-review/implementation-history.md)。

## 分析质量与本人反馈

本人在10月21日认可跨期比较带来的理解；10月26日反馈逐项概括缺少回应空间；11月5日指出重复全量取材、消耗大和变化分析不足；11月6日对5日复盘明确反馈没有获得新增理解。这些反馈的原话、适用范围、六层收获要求和后续助手分析集中在[体验与分析反馈](lifekernel/periodic-review/experience-feedback.md)。

11月5日复盘已经本人明确收尾并成稿，见[当日记录](../journal/days/2026/11/05/review.md)。补充分析的效果继续保留其尚未经本人评价的状态。

## 每周整理 Wiki

周复盘收尾时，把已核实的结论、本人确认的长期偏好和项目状态合入相关常青页，按需要调整篇幅及结构，并更新引用和导航。原先随每日人工复盘进行的 Wiki 整理转到每周；日期较早的经历和历史证据照原入口回看。见[实例约定的 Wiki 整理](../../.agents/skills/memory-pack/periodic-review/AGENTS.md#wiki整理)。

## 继续回看

| 需要恢复什么 | 入口 |
| --- | --- |
| 准备、交流、成稿及通知的现行约定 | [周期复盘实例](../../.agents/skills/memory-pack/periodic-review/AGENTS.md) |
| 本人对复盘价值、分析及交互的具体反馈 | [体验与分析反馈](lifekernel/periodic-review/experience-feedback.md) |
| 旧采集事务、覆盖问题、验收和暂停决定 | [实施历史](lifekernel/periodic-review/implementation-history.md) |
| 周简报、已完成周复盘及历史日报 | [周复盘流程](../../.agents/skills/memory-pack/periodic-review/references/instance-automation.md#人工复盘和成稿)及[周期日志](../journal/index.md) |
| 提问前判断与回答后的变化 | [判断记录](lifekernel-pre-question-judgments.md) |
