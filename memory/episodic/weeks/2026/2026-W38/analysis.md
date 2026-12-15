---
type: Weekly Analysis
title: 2026-W38 周分析
description: 皮书的完整案例让主题、证据和措辞问题有了具体落点，DARPA/RAG 的测试机联调则暴露了部署和复现困难。我建议先让第二个人能重复部署并验证真实任务，再扩大开发范围。
tags:
- report
- weekly
- analysis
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
- resource: /archive/records/episodic/weeks/2026/2026-W38/analysis.md
  title: 2026-W38 周分析（重写前全文）
---

# 2026-W38 周分析

### 两条主线各缺哪一步

皮书已经有九阶段流程、意图说明和从调研到返修的完整样稿。审读者能指出主题在哪里变弱、结论在哪些地方超出证据、哪些绝对判断经返修仍然保留。这给比较 Prompt、体裁 Skill 和返修策略提供了共同材料。我建议由业务评审者先定题目、评价依据与高优先级意见，再在同一版本复测主题、证据、语言逻辑和中英文规则，逐项看返修是否有效。

DARPA/RAG 几天内就有了异步后端、Agent、工作区、知识库、FAQ 和会话页面，测试机也出现了可运行反馈。可线上启动失败、前端靠手工传包、配置靠私聊交接，连实际合入了哪些变更也说不清。WeKnora 做到一半暂停。我认为最实用的验收是让少坤和刘洋固定版本与部署说明，换一个人照着部署，用10–20个 BAA 从摄取、检索跑到回答和页面展示，分别留下测试机、正式环境结果。

### 发布流程里最容易漏掉的约定

团队已提出测试规则和质量门禁，网页读取成功值却改成了前端不认识的 `read`，测试与线上 `uv.lock` 也出现分叉。应先统一状态值和依赖来源，把前端构建、文档转换器安装纳入部署，再用真实 Office 文件和模型切换复验附件关联、视觉内容提示及子智能体图片工具。

这周没有 AI4SS 工作台定稿的消息，也不知道少坤上周的颈痛后来怎样了。

延伸阅读　[2026-W38 周事实记录](/episodic/weeks/2026/2026-W38/facts.md)

[《2026-W38 周分析》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W38/analysis.md)
