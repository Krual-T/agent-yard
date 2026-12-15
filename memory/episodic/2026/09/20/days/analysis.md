---
type: Daily Analysis
title: 2026-09-20 当日分析
description: 少坤把皮书的语言问题追到研究、综合和蓝图之间的交接。周日下午临时插入高优先级的 Dify 模型切换，打乱了 DARPA 的调试计划，直到凌晨他还在改写作 Prompt。
tags:
- report
- daily
- analysis
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-20
  start: '2026-09-20T08:05:00+08:00'
  end: '2026-09-21T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/20/days/analysis.md
  title: 2026-09-20 当日分析（重写前全文）
---

# 2026-09-20 当日分析

### 一句话为什么返修后还在

少坤回看皮书案例时发现，过多的否定表达、像工作步骤一样的标题和生硬中文，可能在研究阶段就已出现，经过证据综合和蓝图反复传递，到正文和返修时仍被沿用。诊断文档因此把改造重点放在第 5—8 步，同时规定第 2—4 步交给下游的材料应满足什么要求。晚间分享的 PR #784 又把模型选择、阶段产物和校验放到一起处理。

我会用原案例重跑来判断改造效果。逐阶段对照标题和正面陈述从哪里开始变化，证据能否支撑结论，审读点名的问题有没有在返修稿里消失。当天还没有这轮结果。

### 高优任务改变了周日的顺序

少坤原计划下午调试 DARPA。陈泽临时提出切换 Dify 模型，少坤先问清优先级，得到高优答复后分享了支持 DeepSeek V4.1 Flash 和 Qwen 3.8 的插件 PR。写作与 DARPA 都要用到新模型，工具调用异常虽有临时处理办法，语言漂移仍待验证。

少坤说 DARPA 对话前后端已通，Go 实现也已整体重写为 Python，RAG 却还没跑起来。我的判断是先用实际资料查清摄取、检索和引用能否贯通，再评估 pgvector 与 BM25 的组合。若效果不好，少坤和刘洋讨论过参考 DATGS 迁回既有 RAG service。对标报告 Skill 排在这轮验证之后。

少坤说“事情好多”，感到烦躁，19:03 还没吃饭，凌晨仍在改 Prompt。他希望先收住皮书，再腾手做 DARPA。深夜聊到团队人手时，他提过也许需要产品角色，当时还只是个想法。

延伸阅读　[当日事实记录](/episodic/2026/09/20/days/facts.md)

[《2026-09-20 当日分析》的完整记录与原始材料](/archive/records/episodic/2026/09/20/days/analysis.md)
