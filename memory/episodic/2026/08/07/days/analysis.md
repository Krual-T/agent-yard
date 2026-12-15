---
type: Daily Analysis
title: 2026-08-07 日分析
description: '一例跨年份、跨统计口径的人才数据误加，促使陈泽和覃梦媛把 Deep Research 的信源追溯与数值可比性检查前移到调研综合阶段。#664 和 #665 给出了设计与实现，真实案例回归和分支协作仍有问题待解决。'
tags:
- report
- daily
- analysis
status: stable
x-lifekernel:
  period: day
  period_id: 2026-08-07
  start: 2026-08-07
  end: 2026-08-08
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/08/07/days/analysis.md
  title: 2026-08-07 日分析（重写前全文）
---

# 2026-08-07 日分析

### 错误的总量怎样进入成稿

陈泽举出的写作案例里，调研总结专家把不同年份、统计对象和口径的多产业人才数据相加，又把结论标成 `must_use`。主智能体照此交给撰写环节，错误就一路传到了成稿。这个案例说明，综合材料时一旦丢掉来源和统计条件，撰写专家就很难判断哪些数字可以合并。

陈泽先在 #664 中审查 Default Assistant 提示词，整理 Deep Research 的目录、模板及中英文规则。覃梦媛接手后提交 #665，用 `source_register.md`、`source_id` 和 `claim_id` 把信源、主张、反证、数值可比性与写作取舍连接起来，规定 T0–T3 信源等级和派生总量条件，禁止使用不可比数值推导总量。最终交付物统一交给撰写专家生成，重复模板和质量门禁随之移除。

当时还缺端到端回归。尤其值得测试的是同源转载能否被识别、预测值会不会与现状混用、缺 URL 的证据如何处理，以及 Quick、Standard、Deep 三种模式下中英文规则是否一致。

两人事后还澄清了分支问题。覃梦媛基于陈泽的 PR 做了修改，陈泽期望她直接更新原 PR。大范围改动前，需要把起始代码和提交到哪个分支分别说清。

### 同期工程工作

潘孝权提交 #666，涉及 YAML 元数据保护、摘要与缓存验证、日志格式化和 TODO 整理，尚待评审。AlgoRAG 看板已写出伪 PDF 触发孤儿任务的原因和三层修正，仍缺异常文件与正常 PDF 对照测试、存量消息清理数据和正式部署结果。

25 项遗留工作中，完成的是同步会日程与 Release 文档的核对，另有 6 项继续、18 项待确认。会议结论和团队周报正文仍缺失。少坤的名字出现在 step 上限问题旁，解决人一侧另列陈泽，未见少坤接手的消息。

延伸阅读　[当日事实记录](/episodic/2026/08/07/days/facts.md)

[《2026-08-07 日分析》的完整记录与原始材料](/archive/records/episodic/2026/08/07/days/analysis.md)
