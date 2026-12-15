---
type: Weekly Analysis
title: 2026-W29 周分析（历史迁移）
description: 少坤主动承担 DATGS 后端评审，开始把协作经验写进团队规则和工具。会话配置回滚、撰写卡死和报告质量差异也暴露出三处缺口，分别是前后端契约测试、跨服务状态追踪和写作评测基线。
tags:
- report
- weekly
- work
- legacy
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W29
  start: 2026-07-13
  end: 2026-07-18
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W29/本周分析.md
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W29/analysis.md
  title: 2026-W29 周分析（历史迁移）（重写前全文）
---

# 2026-W29 周分析（历史迁移）

### 后端评审需要哪些配套

团队扩充后，少坤觉得 PR 提交随意，需要熟悉后端架构的人参与评审。陈泽加了评审软约束，少坤随后提交团队版 `AGENTS` 和 `generate-pr`。当时测试里有不少直接断言源码字符串的用例，公共夹具也不足。为减少对评审人个人经验的依赖，我建议先写清各层必测行为、公共 `conftest.py` 的放置方式和 PR 检查项。测试分层和配套技能当周还在计划中。

### 两次上线排查留下的教训

Agent Session #605 合入后，前端仍先建 thread 且不传 `config`，连普通对话也受影响，只好回滚。#609 统一配置后，少坤一度反馈线上正常，次日又发现项目智研可能无法对话。回归应分别覆盖普通和项目首轮、已有会话、旧建会话接口及 write-agent，并核对项目私有对话何时读取全局配置。

用户看到的“卡死”有两条不同路径。自动撰写中 Dify 已结束，DATGS 却没收到内容，需追踪 Redis 队列和前端消费。上传解析则有 MinerU 显存耗尽、PDF 分片失败。Jina 独立代理上线、关闭 TUN 后撰写测试正常，解析容量和失败提示仍待处理。

### 哪些工作适合交给子智能体

`web_reader` 已能保留网页原文，让轻量模型按目标摘要，减少主 Agent 上下文占用，也方便核对遗漏。动态 SubAgent 已支持运行时创建，临时定义如何进入数据库、任务树或转成团队技能仍待设计。陈泽发来的数智皮书平台方案偏宣传展示，少坤看好工作台和审校设计，认为前端形态虽会改变，后端仍可抽出 `agent_runtime` 复用。

### 写作改动先找可比较的样本

两版教育评估专报差异很大，少坤接下测试系统，又因 #621 测试出现不合理内容、线上有人使用，建议暂缓合并。我建议先固定 3 至 5 个任务，保存输入、执行轨迹、成稿及人工和模型评分，比较不同版本如何利用证据，再决定怎样改来源归因和文风规则。

延伸阅读　[2026-W29 周事实记录（历史迁移）](/episodic/weeks/2026/2026-W29/facts.md)

[《2026-W29 周分析（历史迁移）》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W29/analysis.md)
