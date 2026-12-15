---
type: Daily Fact Record
title: 2026-09-04 当日事实记录
description: '少坤接手 AI4SS 后要求回到改造前的代码核实项目、任务与对话的关系，发现 #733 的文件隔离方案偏离项目共享设计。同日他组织完成图像理解技术评审稿，并检查了 PDF 审阅、文件写入和开发者 Wiki 的现状。'
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-04
  start: '2026-09-04T08:05:00+08:00'
  end: '2026-09-05T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: project-sources-release-20260906-0904
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/04/days/facts.md
  title: 2026-09-04 当日事实记录（重写前全文）
---

# 2026-09-04 当日事实记录

## 用旧代码弄清项目共享什么

少坤向陈泽确认后续跟进 AI4SS，又找揭熔阳了解研究域、项目制和八类研究任务。背景方案用研究域积累长期方向下的材料，项目承载具体目标，用户可从任一研究任务或自由对话开始，由对话补足前置条件。

当时的代码已叠加两套模型，用特殊 Task 表示 ResearchProject、特殊 Thread 表示 ResearchTask。少坤要求我查 AI4SS 改造前的提交。按我当时对 `c815260b` 的核查，Project 分别拥有多个 Task 和 Thread，两者可选多对多关联。项目对话按 `project_id` 共享 Sandbox，独立对话用 `thread_id`，Task 不参与计算。项目共享统计和任务变更摘要，关联对话的隐藏上下文才有任务全文。创建带 `task_ids` 的执行对话就能让任务从 `not_started` 转为 `in_progress`，后端没有强制要求先点击启动。

少坤据此提出 `Research Field 1:N Project`，项目内沿用共享 Sandbox。陈泽赞同，并指出新方案中的 task 更像助手或能力。覃梦媛的 #733 当时只共享 `outputs`，`uploads` 和 `workspace` 按 Thread 隔离。晚间少坤又和揭熔阳通话约 28 分钟，最终修订方案和跨对话复用结果未明。

## 图像理解评审稿

少坤先要求讨论设计，再授权成文。首期 PNG/JPG/JPEG 上传后进入 `available + source_only`，跳过文本解析，沿用附件表和单文件 10 MiB 限制，暂不打包并发处理多图。`view_image(file_path, prompt)` 按 Sandbox 权限读取原件，视觉模型返回文字观察，主 Agent 综合判断。主、子智能体分别授权，公开事件隐藏内部路径、Base64、鉴权信息、完整视觉结果及内部异常，视觉调用单独计费和汇总监测。当天发布了评审稿，未改 DATGS 代码。

## 上午的开发检查

当时 develop 的 PDF 审阅靠纯文本、`paragraph_ids` 和 `quote` 定位，缺少原页坐标映射、扫描 OCR 和批注导出。我建议保留原 PDF、版面中间表示和独立批注文件。文件工具调研则发现整文件覆盖有截断风险，建议优先做版本检查和原子写入。远端 Codex 审阅了 9 个第一父提交，形成涉及 16 个路径的开发者 Wiki 候选改动，27 篇文档校验和 7 组检索回归通过，尚未应用或推进游标。LifeKernel 的现行记忆由 Mneme 维护。

延伸阅读　[当日事实记录](/episodic/2026/09/03/days/facts.md)

[《2026-09-04 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/04/days/facts.md)
