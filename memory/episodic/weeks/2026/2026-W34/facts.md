---
type: Weekly Fact Record
title: 2026-W34 周事实记录
description: '8 月 17 日至 21 日，少坤完成写作助手方案评审并把《写作意图识别阶段》交给刘洋，提交 #696、#700，合并 #698。团队同时推进 Deep Research 更名与主分支发布，数据库同步、部署和业务验收仍有缺项。'
tags:
- report
- weekly
- work
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W34
  start: 2026-08-15 08:05:00+08:00
  end: 2026-08-22 08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W34/facts.md
  title: 2026-W34 周事实记录（重写前全文）
- resource: "/episodic/2026/08/15/days/facts.md"
  title: "2026-08-15 当日事实记录"
- resource: "/episodic/2026/08/16/days/facts.md"
  title: "2026-08-16 当日事实记录"
- resource: "/episodic/2026/08/18/days/facts.md"
  title: "2026-08-18 当日事实记录"
- resource: "/episodic/2026/08/19/days/facts.md"
  title: "2026-08-19 当日事实记录"
- resource: "/episodic/2026/08/20/days/facts.md"
  title: "2026-08-20 当日事实记录"
- resource: "/episodic/2026/08/21/days/facts.md"
  title: "2026-08-21 当日事实记录"
---

# 2026-W34 周事实记录

### 从方案评审到首版交接

为避免同时改代码，少坤和刘洋约定由少坤先评方案，刘洋做前后端初版，少坤再评代码。少坤先问引用校验、工具结果是否一次性注入、写前是否安排大纲、章节证据和基调。刘洋回答“没有大纲，只有计划”，希望用户能参与调整，又不必频繁作决定。

8 月 18 日讨论把主智能体的职责限定为编排，宏观分析与广度调研合成宏观调研，保留总规划，先做中短篇。21 日少坤写明意图阶段只生成 `representation.json`，包含 `task`、`purpose`、`audience`、`situation_genre`、`constraints`。高影响歧义集中澄清，G1、用户确认、版本、运行状态、标题、大纲、搜索词和证据计划都放在对象之外。

刘洋说代码跑过一版，UI 仍有问题。意图提交会自动进入调研，临时小会提出由服务端控制确认与退回。少坤暂缓中间件抽象，建议正文修订后续用 Git。刘洋打算边修边集成，另有 DARPA 急务，未约日期。

### 提示词、文件和发布

少坤的 #696 用稳定软链接加载版本化 Default Prompt，把仓库地图移到根目录 `repo_map/`。覃梦媛修改机构名称规则后，少坤要求用 `git mv` 和 `CHANGELOG.md` 保留变更原因与失败案例，测试后合并 #698。邓采方提交 Sandbox 链接修复 #699，少坤指出正则翻译会破坏 Markdown 引用和 Skill 名称，建议用 CommonMark 约束输出。#700 把知识库、表和附件改为隐藏的增量上下文。

陈泽认可少坤提出的 `evidence-research`、证据驱动调研、Evidence-Grounded Research。团队陆续提交 #689、#693、#694，涉及澄清、计价、更名和历史文件恢复。发版因演示推迟，随后 `main` 合并又被未跟踪文档挡住。本轮仍需手工同步数据库，少坤已把 Alembic 写入新版部署脚本。#701 脚注优化和潘孝权的整合 PR #702 尚缺上线结果。

### DSH 试用

少坤原想探索 `main/develop` 双版本进程。个人试用中 DSH 用量约为 Codex 的三倍，结合响应体验，他停止试用，把 Codex 从 `xhigh` 调到 `high`。团队是否增设账号还要看额度消耗。

延伸阅读　[当日事实记录](/episodic/2026/08/17/days/facts.md)

[《2026-W34 周事实记录》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W34/facts.md)
