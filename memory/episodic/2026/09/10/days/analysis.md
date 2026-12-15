---
type: Daily Analysis
title: 2026-09-10 日分析
description: 少坤连续发布三个后端 PR，覆盖统一搜索账本、引用校验和皮书写作方法，并根据同类任务的内容覆盖、篇幅与速度继续选用 DeepSeek V4.1 Flash。任务状态显示和 Web Reader 仍需部署后复验。
tags:
- report
- daily
- analysis
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-10
  start: '2026-09-10T08:05:00+08:00'
  end: '2026-09-11T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/10/days/analysis.md
  title: 2026-09-10 日分析（重写前全文）
---

# 2026-09-10 日分析

### 三个 PR 要放在同一份皮书任务里验

从前一天的技术设计到 PR #752、#754、#756，少坤把搜索来源的存储、引用的生成与恢复、写作子智能体拿到的上下文，以及皮书撰写和审验方法连了起来。#752 发布后他还提到有问题要先修，三个 PR 的合并、部署和成稿效果当时都未确认。

我会用同一部署版本跑一份真实皮书任务。先看搜索结果能否写入账本并按索引找回，再检查正常引用标签、残缺标签和 alias 的处理，随后从写作 checkpoint 恢复，核对引用是否仍指向原来的材料。最后读成稿，判断结构是否清楚、数据能否支撑论点、文字是否更易读。

### 模型选择有了具体样本

这轮比较里，DeepSeek 和 GLM 都写到了主要主张、风险、政策建议、人物和日期。DeepSeek 平均约 4,359 字符，GLM 约 2,849 字符，前者展开得更细，速度也更快。少坤决定继续用 DeepSeek V4.1 Flash。前一晚偶发的英文输出仍待复验，比较时还要固定输入、Prompt、模型参数和工具权限，记下语言、事实覆盖、耗时与失败情形。

### 用户看到的状态和限制

测试环境里，任务已经结束，页签也已变绿，页面底部却一直显示运行中。develop 的 Web Reader 同日也出了问题。刘洋发了前端修复 PR，部署后还要逐项看停止、恢复、阶段状态和引用工具展示。

文件名校验则暴露了另一种体验问题。要求至少包含一个汉字，连用户主动指定的英文名也会被拦下。团队倾向把中文命名改为给模型的偏好提示，让用户保留选择权。

延伸阅读　[当日事实记录](/episodic/2026/09/10/days/facts.md)

[《2026-09-10 日分析》的完整记录与原始材料](/archive/records/episodic/2026/09/10/days/analysis.md)
