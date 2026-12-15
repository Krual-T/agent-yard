---
type: Weekly Fact Record
title: 2026-W35 周事实记录
description: 8 月 22 日至 29 日清晨，少坤与刘洋从写作 V6 首版联调转向统一运行时改造，并约定先改运行时与接口，再改 Prompt。少坤还推进了国际化、文档治理、混合类型导入，并明确了 Jarvis 当时的记忆分层。
tags:
- report
- weekly
- work
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W35
  start: 2026-08-22 08:05:00+08:00
  end: 2026-08-29 08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W35/facts.md
  title: 2026-W35 周事实记录（重写前全文）
- resource: "/episodic/2026/08/23/days/facts.md"
  title: "2026-08-23 当日事实记录"
- resource: "/episodic/2026/08/27/days/facts.md"
  title: "2026-08-27 当日事实记录"
- resource: "/episodic/2026/08/28/days/facts.md"
  title: "2026-08-28 当日事实记录"
- resource: "/episodic/weeks/2026/2026-W34/facts.md"
  title: "2026-W34 周事实记录"
---

# 2026-W35 周事实记录

### 写作助手为何重构

少坤把宏观调研定义为快速划定范围、绘出议题与证据地图。证据前写 `research_plan.md`，证据后写 `writing_blueprint.md`。G2 只确认主导问题、角度、范围和证据要求。证据实质改变目的、角度、立场或范围时才再次询问用户。

刘洋解释，旧 workflow 会重复搜索、浪费 Token，分章上下文也不足。8 月 27 日他提交 #711、#1132，覆盖意图澄清、研究计划、深度调研、证据综合和全文写作，又用 #714、#1133 修正文稿不可见、详情 500、改稿、字数和导出等问题，将 27 张表接入部署流程。当时只改了 test 库，生产拟随 `main` 走 Alembic。

共享数据库下，旧后端疑似会取消其他后端的改稿任务。少坤关闭一台旧环境后短暂恢复，随后又失败。最新提交还在 `feat/write-v6-20260818`，此前看的是 `develop`。少坤遂提出统一阶段中断、中文 Workspace、正文 checkpoint/Blob，27 张表缩为三张，不兼容、不迁移旧任务。给刘洋的前端方案最多 24 个接口，移除旧写作专用流程和独立确认等接口。少坤负责后端，刘洋适配前端，首轮尚待联测。

### 平台改动

少坤确认已合入邓采方的 #710 和自己的 #712。`platform` 决定 `runtime_language`，取消 Assistant 输出正则改写，隔离双语 Skill 资源，统一 API、Celery、Flower 生命周期。#703、#705 提议撤掉 `repo_map/`，改用分层 `AGENTS.md`，设计目录只留未实施方案。

少坤修好并测试了 1200 条混合类型 Excel 样本。#708 约定上传成功返回 HTTP 201，多文件整体预检、事务保存，自动转换时才显示警告，待潘孝权适配。`industrial_chain` 连接清理后再度大量出现。DeepSeek 按 `0.3/9/27` 核价，担心 27 积分被收成 108，#706 尚缺生效结果。网络恢复后 `reader` 仍缺兜底。#715 提议轻量模型免费异步生成标题，经轮询同步。

### 我当时的记忆设计

对话承载临时记忆，`AGENTS.md` 缓存近期入口，continuity handoff 保存未完任务现场。淘汰缓存保留旧 Wiki 中的知识。现行记忆由 Mneme 维护。

延伸阅读　[2026-08-22 当日事实记录](/episodic/2026/08/22/days/facts.md) · [2026-08-24 当日事实记录](/episodic/2026/08/24/days/facts.md) · [2026-08-25 当日事实记录](/episodic/2026/08/25/days/facts.md) · [2026-08-26 当日事实记录](/episodic/2026/08/26/days/facts.md)

[《2026-W35 周事实记录》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W35/facts.md)
