---
type: Weekly Fact Record
title: 2026-W30 周事实记录（历史迁移）
description: 从旧周报目录迁入的 2026-W30 最终事实记录
tags: [report, weekly, work, legacy]
status: stable
generated:
  by: lifekernel-legacy-import/1
  at: 2026-08-12T15:42:16+08:00
sources:
  - id: legacy-origin
    resource: legacy://weekly-report/2026-W30/facts
x-lifekernel:
  period: week
  period_id: 2026-W30
  start: 2026-07-20
  end: 2026-07-25
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W30/本周事实记录.md
---

# 本周事实记录

> 归档说明: 本文从旧周报目录迁入，正文内容沿用原文，证据路径随归档位置更新。[legacy-origin](legacy://weekly-report/2026-W30/facts)

- [legacy-origin](legacy://weekly-report/2026-W30/facts): 迁移前位置为 `周报/2026-W30/本周事实记录.md`；旧 raw/drafts 未纳入 Git。

> 时间范围: 2026-07-20 ~ 2026-07-25（不含结束日）
> 生成时间: 2026-07-24 17:23
> 说明: 本文只记录可从飞书消息、任务、文档、日历、会议、妙记中追溯的事实，不做主观评价。

## 主题 1: DATGS 后端配置边界、测试基础设施与 Sandbox/脱敏治理

### 时间线
- **07-20 11:14** | DATGS开发组 | 汤少坤: 发出 PR「【Refactor】重构应用配置边界与测试基础设施」，说明已统一环境配置加载边界、重构 FastAPI/Celery/启动入口资源生命周期、重建测试分层体系，并新增 Write Datgs Tests Skill。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-20 11:15** | DATGS开发组 | 汤少坤: 补充该 PR 已经 merged。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-20 16:43** | DATGS开发组 | 陈泽: 反馈有路径、文件路径和行数暴露给用户的问题，并要求去掉。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-20 16:46** | DATGS开发组 | 汤少坤: 讨论线上流水线缺少 docker 版本确认，并确认需要新增 pandoc。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-20 17:14** | DATGS开发组 | 汤少坤: 发出 PR「【Refactor&Feat】重整文档结构并升级 Sandbox 运行镜像」，包括统一 Sandbox 默认镜像为 agent-runtime/sandbox:latest，并在镜像中预装 Pandoc。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-20 17:55** | DATGS开发组 | 汤少坤: 发出 PR「【BugFix】加强 Skill 工具调用实时与历史输出脱敏」，说明已压缩 Skill 入参、统一实时事件与 checkpoint 历史公开投影，并补充中英文平台与文件调用回归测试。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-24 10:00** | 云文档【Release/0724】 | 文档记录「Sandbox 环境预装 pandoc」为已完成项，且记录「前端脱敏」为已完成项。
  - 证据: [doc__Release_0724_.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc__Release_0724_.md)

### 当前状态
- 状态: 已完成
- 结果或产出: 配置边界与测试基础设施重构 PR、Sandbox 镜像升级 PR、Skill 工具调用脱敏 PR；Release 文档中相关项标为已完成。
- 待跟进: Release 文档仍列有「梳理全部需要脱敏的信息统一处理」待办。

## 主题 2: Deep Research 子智能体、SSE 兼容与 synthesizer 方案调整

### 时间线
- **07-21 11:25** | DATGS开发组 | 覃梦媛: 提交 PR「enhance Deep Research subagent orchestration and runtime limits」，新增 Deep Research 专用子智能体、调整深度调研委派链路，并说明端测还没跑过。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 11:26** | DATGS开发组 | 汤少坤: 询问前端能否兼容；随后表示先看实现。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 11:38** | DATGS开发组 | 汤少坤: 测试后反馈后端看起来能跑，但指出前端应有渲染 bug。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 11:52** | DATGS开发组 | 汤少坤: 定位并发子智能体展示逻辑问题，指出应按 id group 处理重复 id 后缀，并认为第一个子智能体应取中文 name。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 12:06** | DATGS开发组 | 陈泽: 提出快速方案为主 Agent 调用多个调研子智能体后，再调用一个调研总结智能体 Summary。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 12:07** | DATGS开发组 | 汤少坤: 反馈此前讨论结果是加子智能体 summary，并指出三层委派会导致无法使用 ask。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 17:09** | DATGS开发组 | 覃梦媛: 提交 PR「新增 synthesizer 子智能体，负责对调研材料进行总结分析」，包含 synthesizer prompt、triangulation.md/synthesis.md 产物和补调研回环契约测试。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 18:46** | DATGS开发组 | 潘孝权: 反馈 prompt_path 指向的 `default/sub_agent/synthesizer.md` 文件不存在。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 19:14** | DATGS开发组 | 汤少坤: 发图并说明「测过了」。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 19:40** | DATGS开发组 | 潘孝权: 提交 PR「下架短篇撰写、更正深度调研国际化模板」给汤少坤 review。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 19:41** | DATGS开发组 | 汤少坤: 追问潘孝权是否与覃梦媛对齐改动，因为双方都改了 DeepResearch。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 19:46** | DATGS开发组 | 汤少坤: 指出中文功能已更新到 v2，而英文版本按 v1 写，应同步更新到 v2。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-24 10:00** | 云文档【Release/0724】 | 文档记录 deep-research 完善、汇总 SubAgent 汇总其他调研智能体结果为已完成项，同时仍有「主智能体只负责最后把关」「部分内容下放到 subagent」等待办。
  - 证据: [doc__Release_0724_.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc__Release_0724_.md)

### 当前状态
- 状态: 推进中
- 结果或产出: Deep Research 子智能体链路评审、synthesizer 子智能体 PR、国际化模板修正讨论与测试反馈。
- 待跟进: Release 文档仍列有主智能体把关、replan、内容下放 subagent 等待办。

## 主题 3: 金色版本 GPT-5.6 升级、演示冲突与部署前活跃任务保护

### 时间线
- **07-20 10:20** | 任务 | 任务「金色版本改成 gpt 5.6；」创建，状态为 done，并在 07-22 10:15 完成。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/tasks.md)
- **07-21 14:18** | DATGS开发组 | 刘洋: 提交 PR「将三个金色版统一升级至 GPT-5.6」，并说明部署时需要修改 `.env` key。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 14:37** | DATGS开发组 | 汤少坤: 表示「我上去弄一下」；陈泽随即提醒当时有演示。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 14:45** | 私聊陈泽 | 汤少坤与陈泽讨论服务重启后任务是否还能继续，汤少坤表示点了重跑。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-21 19:15** | 私聊陈泽 | 汤少坤: 说明准备写脚本检索自动撰写和会话，在部署前运行；如果有活跃任务就停止部署。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-21 20:48** | DATGS开发组 | 汤少坤: 发出 PR「【Feat】新增部署前活跃任务检查与会话删除保护」，说明新增部署前活跃任务检查，阻止 Agent 或自动撰写任务运行期间自动停服。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 20:57** | DATGS开发组 | 汤少坤: 给出会话和撰写两类预期失败的测试截图。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 21:05** | DATGS开发组 | 汤少坤: 让潘孝权 merge。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-21 23:56** | DATGS开发组 | 汤少坤: 汇报晚上合的 PR 已部署。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态
- 状态: 已完成
- 结果或产出: GPT-5.6 升级任务完成；新增部署前活跃任务检查与会话删除保护并部署。
- 待跟进: 无明确待跟进。

## 主题 4: Agent 会话 checkpoint 压缩、历史恢复与消息展示分离方案

### 时间线
- **07-22 10:04** | 云文档【Release/0724】 | 潘孝权评论记录「Message role 字段为 human 的数据消失了」，引用「这个 task 白屏了」。
  - 证据: [doc__Release_0724_.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc__Release_0724_.md)
- **07-22 10:09** | 私聊陈泽 | 汤少坤: 提醒开会；陈泽回复一早在修老大的 bug。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-22 10:19** | DATGS开发组 | 汤少坤: 判断实现使用的是 RemoveMessage，消息应只是被跳过，并建议看能否写脚本恢复。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-22 10:35** | 私聊潘孝权 | 汤少坤: 发出查询结论，说明数据库未物理删除旧消息，checkpoint 状态被压缩中间件覆盖，第二次压缩生成无信息 fallback；根因指向 `summarization_observed.py` 失败检测未识别 `Previous conversation was too long to summarize.`；并给出 A/B/C/D 四种恢复或修复方案，建议先只读导出再修中间件并恢复 checkpoint。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-22 10:36** | 私聊潘孝权 | 汤少坤: 建议临时调高阈值，并说明注意点已在前述查询结论中。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-22 11:11** | DATGS开发组 | 潘孝权: 提交 PR「新增恢复代理会话消息的脚本，支持从摘要图状态中导出或恢复消息」并 @汤少坤。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-22 12:39** | DATGS开发组 | 汤少坤: 反馈恢复测试中出现图片和前面消息未显示等情况，并追问是否需要运行脚本。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-22 14:11** | 私聊潘孝权 | 汤少坤: 表示先不合临时修复，陈泽说不用了。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-22 14:12** | 私聊潘孝权 | 汤少坤: 认为「消息分离」有必要，且和 SSE 是一起的问题。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-22 14:13** | 私聊潘孝权 | 汤少坤: 提出把子 agent 收起来，用单独接口访问详情，并表示这两天想清楚后给方案。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-24 10:00** | 云文档【Release/0724】 | 文档把「Checkpoint 瘦身」列入对话模块待办，并记录「支持手动压缩上下文」「step = 500 上限后如何告知用户」「如果子智能体触发上界怎么办」等相关待办。
  - 证据: [doc__Release_0724_.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc__Release_0724_.md)

### 当前状态
- 状态: 推进中
- 结果或产出: 明确 checkpoint 压缩导致 human 消息消失的技术原因；形成恢复方案与短期修复建议；后续方向转为消息展示与模型压缩上下文分离。
- 待跟进: Checkpoint 瘦身、手动压缩上下文、子智能体详情接口与上限提示策略仍需继续设计或实现。

## 主题 5: DATGS Project 模块 MVP 设计、评审与开发方案

### 时间线
- **07-20 10:00** | 日历 | 参加 DATGS & RAG 同步会。
  - 证据: [calendar.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/calendar.md)
- **07-22 14:05** | 私聊陈泽 | 汤少坤: 评价 Project MVP 文档「还挺清晰」，询问是否为 PRD，并表示下次想对照着写。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-22 14:49** | 云文档「DATGS 项目模块：MVP 产品与开发规格 v0.1」 | 汤少坤评论「工具实现更新」，引用 Project Brief 中「澄清或更新 Project Brief」。
  - 证据: [doc_DATGS_项目模块_MVP_产品与开发规格_v0_1.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_DATGS_%E9%A1%B9%E7%9B%AE%E6%A8%A1%E5%9D%97_MVP_%E4%BA%A7%E5%93%81%E4%B8%8E%E5%BC%80%E5%8F%91%E8%A7%84%E6%A0%BC_v0_1.md)
- **07-22 14:50** | 云文档「DATGS 项目模块：MVP 产品与开发规格 v0.1」 | 汤少坤评论「assistant_id config」，引用「研究模板」。
  - 证据: [doc_DATGS_项目模块_MVP_产品与开发规格_v0_1.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_DATGS_%E9%A1%B9%E7%9B%AE%E6%A8%A1%E5%9D%97_MVP_%E4%BA%A7%E5%93%81%E4%B8%8E%E5%BC%80%E5%8F%91%E8%A7%84%E6%A0%BC_v0_1.md)
- **07-22 15:06** | 云文档「DATGS 项目模块：MVP 产品与开发规格 v0.1」 | 潘孝权评论「研究计划如何确认完成」，引用高保真原型。
  - 证据: [doc_DATGS_项目模块_MVP_产品与开发规格_v0_1.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_DATGS_%E9%A1%B9%E7%9B%AE%E6%A8%A1%E5%9D%97_MVP_%E4%BA%A7%E5%93%81%E4%B8%8E%E5%BC%80%E5%8F%91%E8%A7%84%E6%A0%BC_v0_1.md)
- **07-22 15:22** | 云文档「DATGS 项目模块：MVP 产品与开发规格 v0.1」 | 潘孝权评论「项目对话还是计划目标只能有一个运行」，引用项目运行锁规则。
  - 证据: [doc_DATGS_项目模块_MVP_产品与开发规格_v0_1.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_DATGS_%E9%A1%B9%E7%9B%AE%E6%A8%A1%E5%9D%97_MVP_%E4%BA%A7%E5%93%81%E4%B8%8E%E5%BC%80%E5%8F%91%E8%A7%84%E6%A0%BC_v0_1.md)
- **07-22 19:43** | 云文档「DATGS 项目模块：MVP 产品与开发规格 v0.1」 | 陈泽编辑并评论本文档；正文摘录说明 MVP 是围绕持续目标组织多轮、多对话研究，统一管理项目目标、可用资源、项目任务、共享文件与成果的长期工作空间。
  - 证据: [doc_DATGS_项目模块_MVP_产品与开发规格_v0_1.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_DATGS_%E9%A1%B9%E7%9B%AE%E6%A8%A1%E5%9D%97_MVP_%E4%BA%A7%E5%93%81%E4%B8%8E%E5%BC%80%E5%8F%91%E8%A7%84%E6%A0%BC_v0_1.md)
- **07-24 08:52** | DATGS开发组 | 陈泽: 提交 PR「Project 模块 MVP 可执行开发方案」并 @汤少坤、潘孝权 review。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-24 10:00** | 日历 / 视频会议 | 当天存在 DATGS & RAG 同步会；视频会议记录关联云文档【Release/0724】。
  - 证据: [calendar.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/calendar.md); [vc.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/vc.md)
- **07-24 10:00** | 云文档【Release/0724】 | 文档记录「项目模式，共享 workspace」「对齐好 thread 创建的 config 等参数」为已完成项，并把项目模块的共享工作区、技能仓库、专家团、知识抽取智能体等列为后续项。
  - 证据: [doc__Release_0724_.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc__Release_0724_.md)

### 当前状态
- 状态: 推进中
- 结果或产出: Project MVP 产品与开发规格文档、文档内实现评论、Project MVP 可执行开发方案 PR。
- 待跟进: Release 文档中项目模块仍有共享工作区、技能仓库、专家团、知识抽取智能体等待办。

## 主题 6: 写作助手新版流程、左右布局调研与冲突处理

### 时间线
- **07-23 00:40** | DATGS开发组 | 揭熔阳: 分享「AI 写作与研究产品：对话框左右布局调研（DATGS）」云文档。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-23 00:44** | DATGS开发组 | 汤少坤: 表示「包右侧的，右边舒服很多」；随后在讨论中提出 version + 接口注入、git 等用户编辑后告知 AI 的方案方向。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-23 00:55** | DATGS开发组 | 汤少坤: 提出两种用户修改同步方案：接口注入用户变更信息，或 AI 与用户变更都走 git commit；并说明环境上下文中间件现有机制可支持通过 commit id 注入。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-23 00:59** | DATGS开发组 | 汤少坤: 进一步说明可在环境上下文中间件 state 中加属性，用户调用修改接口时链式修改 checkpoint state，运行时自动注入。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-23 00:47** | 云文档「AI 写作与研究产品：对话框左右布局调研（DATGS）」 | 文档被打开；正文摘录将对话框位置归纳为右侧助手、左侧任务入口、浮动上下文工具、中间研究工作台等模式，并提出 DATGS 写作助手在需求澄清、计划生成、正文修订、证据监督等阶段采用不同布局。
  - 证据: [doc_AI_写作与研究产品_对话框左右布局调研_DATGS_.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_AI_%E5%86%99%E4%BD%9C%E4%B8%8E%E7%A0%94%E7%A9%B6%E4%BA%A7%E5%93%81_%E5%AF%B9%E8%AF%9D%E6%A1%86%E5%B7%A6%E5%8F%B3%E5%B8%83%E5%B1%80%E8%B0%83%E7%A0%94_DATGS_.md)
- **07-23 00:24** | 云文档「AI 写作与研究产品：对话框左右布局调研（DATGS）」 | 揭熔阳评论建议第一阶段计划放右边、对话框在左边，确认后进入正式写作阶段可写作在左、对话在右，并提示后续 sources 布局也要考虑。
  - 证据: [doc_AI_写作与研究产品_对话框左右布局调研_DATGS_.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_AI_%E5%86%99%E4%BD%9C%E4%B8%8E%E7%A0%94%E7%A9%B6%E4%BA%A7%E5%93%81_%E5%AF%B9%E8%AF%9D%E6%A1%86%E5%B7%A6%E5%8F%B3%E5%B8%83%E5%B1%80%E8%B0%83%E7%A0%94_DATGS_.md)
- **07-23 20:26** | 私聊刘洋 | 汤少坤: 提醒刘洋 PR 有两个冲突；刘洋 20:59 回复「好了」。
  - 证据: [p2p_刘洋.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **07-23 20:27** | DATGS开发组 | 刘洋: 提交前端 PR「重构写作助手任务入口和写作工作区」和后端 PR「搭建新版写作流程基础流程」，包含三类任务、双栏模式、历史任务入口、任务状态与异常中断恢复等内容。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-24 09:03** | 云文档【Release/0724】 | 揭熔阳在写作助手部分评论：需要找社科同学看 benchmark、生成计划前先读取资料/网络搜索、明确展现给用户的过程语义、确定三类文章用专家团还是 skill。
  - 证据: [doc__Release_0724_.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc__Release_0724_.md)
- **07-24 09:55** | 云文档【Release/0724】 | 陈泽评论质疑三个不同 skill 是否合理，指出当前是通用研究范式，还不涉及研究假设等内容。
  - 证据: [doc__Release_0724_.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc__Release_0724_.md)

### 当前状态
- 状态: 推进中
- 结果或产出: 写作助手左右布局调研文档、新版写作流程前后端 PR、PR 冲突处理、Release 文档中的写作助手后续问题清单。
- 待跟进: benchmark、计划生成前资料读取/搜索、用户可见过程语义、专家团与 skill 方案选择仍待确认。

## 主题 7: RAG / MinerU / 知识图谱与索引容量治理

### 时间线
- **07-20 21:01** | DATGS开发组 | 王岚鑫: 提交 ragservice PR「调整清理策略至 Executor 脚本」，说明自动清理时间调整为一周清理一次并不清理当天提交内容。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-20 21:11** | DATGS开发组 | 汤少坤: 追问为什么要集中在一天清理上周，并指出七天是动态时间窗口。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-22 10:48** | DATGS开发组 | 王岚鑫: 反馈陆一琼老师的解析问题应是文件本身受损，不是解析侧 bug。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-22 10:49** | DATGS开发组 | 陈泽: 让王岚鑫看 MinerU 问题，并让揭熔阳切换 MinerU 服务。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-22 11:48** | DATGS开发组 | 王岚鑫: 提交 ragservice PR「补充 MinerU 本地模型配置模板」，说明从 48596 迁移 mineru 本地 json 配置文件至 22482。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-22 12:26** | DATGS开发组 | 陈泽: 提出 RAG 构建索引最大 Index quota 为 500，alias quota 也只有 500，需要下午讨论优化策略，例如长久不使用的知识库去掉索引。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-22 19:10** | 开发群 | 王岚鑫: 汇报杨老师知识图谱构建完成；陈泽随后指出有些仓库未解析出图谱、有些文档解析失败 chunk=0，需要核对和修复。
  - 证据: [group_开发群.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)
- **07-23 11:12** | DATGS开发组 | 王岚鑫: 分享 index 调研方案，说明目前决定采用「共享索引 + 冷热标定」方式更新构建。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-23 11:13** | DATGS开发组 | 王岚鑫: 汇报杨成玉老师所有知识库图谱构建完成、异常显示已解决、相应知识库 kg 权限已关闭。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-24 09:26** | DATGS开发组 | 王岚鑫: 分享「索引 FIFO 架构」文档。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-24 12:23** | DATGS开发组 | 揭熔阳: 反馈某知识库 7 月 17 日刚被引用过，询问删除是否已执行；陈泽 12:40 表示当时逻辑不对，辛苦重建。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-24 17:13** | DATGS开发组 | 揭熔阳: 汇报重建 done。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态
- 状态: 推进中
- 结果或产出: MinerU 配置迁移 PR、index 共享索引 + 冷热标定方案、索引 FIFO 架构文档、误删知识库重建完成。
- 待跟进: 索引容量治理策略、删除规则和图谱/chunk 失败核对仍需继续验证。

## 主题 8: 苏格拉底式需求澄清、产品文档与系统提示词/Skill 解耦

### 时间线
- **07-22 00:11** | DATGS开发组 | 陈泽: 说明苏格拉底式提问可用于把模糊任务细化，并认为可以作为项目技能。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-22 15:53** | 私聊陈泽 | 陈泽: 分享产品需求报告文档链接和起始 prompt，说明 Project 文档是苏格拉底式写出来的；汤少坤回复「好用就变成 team skill」。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-22 15:57** | 私聊陈泽 | 汤少坤: 评价一小时对话能想清楚很多事情，认为很省事且划算。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-22 16:29** | 私聊揭熔阳 | 汤少坤: 说明准备改系统提示词，因为当前和 skill 耦合程度太高，改完可能想测试 benchmark。
  - 证据: [p2p_揭熔阳.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **07-22 16:30** | 私聊揭熔阳 | 汤少坤: 询问 benchmark 题目集是否在 skill 里，并提出放到 team skill。
  - 证据: [p2p_揭熔阳.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **07-22 20:31** | 云文档「智能社会科学研究平台-产品需求分析报告-框架稿」 | 文档被打开；陈泽在 20:29、20:35、20:37 对项目模板、智能体集群、仓库合并等问题留下评论。
  - 证据: [doc_智能社会科学研究平台-产品需求分析报告-框架稿.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_%E6%99%BA%E8%83%BD%E7%A4%BE%E4%BC%9A%E7%A7%91%E5%AD%A6%E7%A0%94%E7%A9%B6%E5%B9%B3%E5%8F%B0-%E4%BA%A7%E5%93%81%E9%9C%80%E6%B1%82%E5%88%86%E6%9E%90%E6%8A%A5%E5%91%8A-%E6%A1%86%E6%9E%B6%E7%A8%BF.md)
- **07-22 23:06** | 私聊陈泽 | 汤少坤: 表示正在做 skill 和 system_prompt 的解耦。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-23 01:05** | 私聊陈泽 | 汤少坤: 表示翻了 Codex CLI 源码，决定将 agent_runtime 改名 agent_core，为写作、问答、项目制等模块服务。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E9%99%88%E6%B3%BD.md)

### 当前状态
- 状态: 推进中
- 结果或产出: 苏格拉底式需求澄清方法被提出为 team skill 候选；系统提示词与 skill 解耦方向形成；agent_runtime 改名 agent_core 的架构命名方向被提出。
- 待跟进: benchmark、team skill 化、system_prompt/skill 解耦实现仍需后续证据确认。

## 零散事实

- **07-20 12:10** | 私聊潘孝权 | 汤少坤: 约潘孝权下午一起看 UI 布局。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-20 15:53** | 私聊潘孝权 | 汤少坤: 梳理云盘、产出、工作区三类文件能力边界：云盘支持上传/下载/删除/重命名，产出支持下载/删除/重命名且不要文件树，工作区有文件树但不能编辑、只能下载。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-20 17:11** | 私聊陈泽 | 汤少坤: 反馈出现「相当轻松的 prompt 越狱」。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-20 18:00** | 私聊陈泽 | 汤少坤: 讨论步数限制和长步骤展示问题，指出 177 步会话点击非常卡，并认为展示上下文应是懒加载概念。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-21 15:20** | 任务 | 任务「叫网页提炼信息」被采集，未在草稿中显示完成状态。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/tasks.md)
- **07-21 15:32** | 任务 | 任务「SSE 瘦身」被采集，未在草稿中显示完成状态。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/tasks.md)
- **07-22 09:14** | 任务 | 任务「这个 task 白屏了」被采集，未在草稿中显示完成状态。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/tasks.md)
- **07-20 10:30** | 日历 | 有日程「darpa」。
  - 证据: [calendar.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/calendar.md)
- **07-23 20:02** | 私聊蛋炒饭 | 汤少坤: 发送一段 ark key 字符串；上下文不足，未归入主题。
  - 证据: [p2p_蛋炒饭.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E8%9B%8B%E7%82%92%E9%A5%AD.md)
- **07-20 11:26** | 云文档「Fayu工作簿」 | 汤少坤打开文档；草稿显示与 W29 快照相比未发现可读文本行差异。
  - 证据: [doc_Fayu工作簿.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_Fayu%E5%B7%A5%E4%BD%9C%E7%B0%BF.md)
- **07-21 13:33** | 云文档「经营分析」 | 李天天打开多维表格；未采集到正文快照或评论。
  - 证据: [doc_经营分析.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_%E7%BB%8F%E8%90%A5%E5%88%86%E6%9E%90.md)
- **07-20 16:04** | 云文档「领取你的高效协作指南」 | 多维表格助手打开多维表格；未采集到正文快照或评论。
  - 证据: [doc___领取你的高效协作指南.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc___%E9%A2%86%E5%8F%96%E4%BD%A0%E7%9A%84%E9%AB%98%E6%95%88%E5%8D%8F%E4%BD%9C%E6%8C%87%E5%8D%97.md)

## 数据覆盖与缺口

- 已使用数据源: [_meta.json](s3://lifekernel/data/legacy/weekly_log/2026-W30/raw/_meta.json); [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md); [group_开发群.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md); [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md); [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E9%99%88%E6%B3%BD.md); [p2p_揭熔阳.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md); [p2p_刘洋.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E5%88%98%E6%B4%8B.md); [p2p_蛋炒饭.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/p2p_%E8%9B%8B%E7%82%92%E9%A5%AD.md); [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/tasks.md); [calendar.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/calendar.md); [vc.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/vc.md); [minutes.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/minutes.md); [doc_DATGS_项目模块_MVP_产品与开发规格_v0_1.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_DATGS_%E9%A1%B9%E7%9B%AE%E6%A8%A1%E5%9D%97_MVP_%E4%BA%A7%E5%93%81%E4%B8%8E%E5%BC%80%E5%8F%91%E8%A7%84%E6%A0%BC_v0_1.md); [doc_AI_写作与研究产品_对话框左右布局调研_DATGS_.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_AI_%E5%86%99%E4%BD%9C%E4%B8%8E%E7%A0%94%E7%A9%B6%E4%BA%A7%E5%93%81_%E5%AF%B9%E8%AF%9D%E6%A1%86%E5%B7%A6%E5%8F%B3%E5%B8%83%E5%B1%80%E8%B0%83%E7%A0%94_DATGS_.md); [doc__Release_0724_.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc__Release_0724_.md); [doc_智能社会科学研究平台-产品需求分析报告-框架稿.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_%E6%99%BA%E8%83%BD%E7%A4%BE%E4%BC%9A%E7%A7%91%E5%AD%A6%E7%A0%94%E7%A9%B6%E5%B9%B3%E5%8F%B0-%E4%BA%A7%E5%93%81%E9%9C%80%E6%B1%82%E5%88%86%E6%9E%90%E6%8A%A5%E5%91%8A-%E6%A1%86%E6%9E%B6%E7%A8%BF.md); [doc_0713___0717__.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_0713___0717__.md); [doc_Fayu工作簿.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_Fayu%E5%B7%A5%E4%BD%9C%E7%B0%BF.md); [doc_经营分析.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc_%E7%BB%8F%E8%90%A5%E5%88%86%E6%9E%90.md); [doc___领取你的高效协作指南.md](s3://lifekernel/data/legacy/weekly_log/2026-W30/drafts/doc___%E9%A2%86%E5%8F%96%E4%BD%A0%E7%9A%84%E9%AB%98%E6%95%88%E5%8D%8F%E4%BD%9C%E6%8C%87%E5%8D%97.md)
- 未采集或不可用数据源: `minutes.md` 显示本周妙记总数为 0；部分视频会议记录在草稿中只有 display_info，时间字段为未知时间；`经营分析` 与 `领取你的高效协作指南` 未采集到正文快照。
- 低置信度记录: 多处聊天事实仅有图片或 `[Invalid text JSON]`、`[Invalid image JSON]`，未猜测图片/无效消息含义；文档正文变化在多份草稿中标明「未找到上一份可比对快照」，因此只按采集时当前摘录记录，不当作完整编辑历史。
