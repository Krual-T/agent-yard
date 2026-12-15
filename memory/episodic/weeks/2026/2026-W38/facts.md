---
type: Weekly Fact Record
title: 2026-W38 周事实记录
description: 少坤用“全球 AI 治理与大国博弈”跑完皮书从意图到返修的案例，同时接手 DARPA/RAG，推进到测试机联调。写作仍有高优先级审读意见未解决，DARPA 的正式部署和真实检索也尚待验证。
tags:
- report
- weekly
- work
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W38
  start: '2026-09-12T08:05:00+08:00'
  end: '2026-09-19T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W38/facts.md
  title: 2026-W38 周事实记录（重写前全文）
- resource: "/episodic/2026/09/13/days/facts.md"
  title: "2026-09-13 当日事实记录"
- resource: "/episodic/2026/09/17/days/facts.md"
  title: "2026-09-17 当日事实记录"
- resource: "/episodic/2026/09/18/days/facts.md"
  title: "2026-09-18 当日事实记录"
- resource: "/episodic/weeks/2026/2026-W37/facts.md"
  title: "2026-W37 周事实记录"
---

# 2026-W38 周事实记录

### 皮书返修后还留下什么

少坤和刘洋把写作重点转到团队试用、复测与体验修复。少坤整理了九阶段流程和意图确认说明，提出按角色基础 Prompt、共享规则、体裁 Prompt、已解析 Skill 分层加载。复合任务如何表达、资料时间和论证时间怎样分别限定、Prompt 与 Skill 各管什么，仍有分歧。

“全球 AI 治理与大国博弈”案例从意图、宏观调研、研究方案进入六路深调，再经证据综合、蓝图、初稿、审读和返修。审读发现主题弱化、反向论证不足、范畴混用和判断过于绝对，返修后仍有“第一次”等措辞。少坤提出删掉 Prompt 里的防御性写作反例再测，当周还没有对照结果。

### DARPA 先用一小批 BAA 验证

刘洋把 RAG 评估交给少坤，希望国庆前看到效果。两人决定优先做 BAA，同意删除已弃用的旧 Agent。少坤准备先用10–20个 BAA 验证数据组织，再讨论检索、Prompt 和 Skill，WeKnora 做到一半暂停。

少坤陆续发出前端 #1、#2、#3 和后端 #25、#26、#27，涉及机构分析页、异步后端、Agent 与工作区、RAG/FAQ、工具展示及事件恢复。他简单检查页面后曾回复“merged”，具体合入对象不明。联调又遇到中文 schema 卡片适配、线上启动失败和 `/agent` 无法访问。前端仍靠手工编译传包，相关改动当时只确认在测试机生效。

### 附件和部署各自出了什么问题

陈泽的 #757 支持1–4张图片联合观察。少坤的 #766 用 xlrd 读旧 XLS，旧 PPT 先转临时 PPTX 再做结构解析，视觉内容给出提示。#770 去掉 `spawn_agent.image_paths` 和图片输入中间件，让子智能体读取工具返回的图片，区分 `view_image` 与 `image_reader`。潘孝权发现附件绑定 `thread_id` 后切换模型会失配，修复待查。

少坤发布测试治理 #765 时，实际发布仍有几处脱节。网页读取成功值改成 `read`，前端只认 `success` 或 `ok`。线上与测试机 `uv.lock` 不同，已引发故障。文档转换器在测试机执行过安装脚本，main 合入后还需另行安装。

延伸阅读　[2026-09-12 当日事实记录](/episodic/2026/09/12/days/facts.md) · [2026-09-14 当日事实记录](/episodic/2026/09/14/days/facts.md) · [2026-09-15 当日事实记录](/episodic/2026/09/15/days/facts.md) · [2026-09-16 当日事实记录](/episodic/2026/09/16/days/facts.md)

[《2026-W38 周事实记录》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W38/facts.md)
