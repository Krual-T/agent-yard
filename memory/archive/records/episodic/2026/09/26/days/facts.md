---
type: Daily Fact Record
title: 2026-09-26 当日事实记录
description: 2026-09-26 固定窗口内飞书可见活动的可追溯事实
tags: [report, daily, personal]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:03+08:00"
sources:
  - id: manifest
    resource: s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/manifest.json?versionId=e8ca045c-e9ef-44c8-8b26-7dd5ccb9d936
  - id: doc-fayu
    resource: s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_Fayu_%E4%B8%9A%E5%8A%A1%E4%B8%8E%E7%B3%BB%E7%BB%9F%E6%9E%B6%E6%9E%84.md
  - id: doc-release
    resource: s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_0920______0924___%E4%B8%AD%E7%A7%8B%E5%BF%AB%E4%B9%90%E7%89%88_.md
  - id: doc-one-on-one
    resource: s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_0925_%E4%B8%AD%E7%A7%8B.md
  - id: group-datgs
    resource: s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md
  - id: calendar
    resource: s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/calendar.md
  - id: minutes
    resource: s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/minutes.md
  - id: tasks
    resource: s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/tasks.md
  - id: vc
    resource: s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/vc.md
  - id: period-baseline
    resource: /archive/records/episodic/2026/09/25/days/facts.md
x-lifekernel:
  period: day
  period_id: 2026-09-26
  start: "2026-09-26T08:05:00+08:00"
  end: "2026-09-27T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: "20260927T080714+0800"
---

# 2026-09-26 当日事实记录

> 时间范围: 2026-09-26 08:05 ~ 2026-09-27 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-27 08:08

## 主题: 建立 Fayu 业务与系统架构全景

### 时间线

- **09-26 21:01** | 云文档 | 汤少坤创建“Fayu 业务与系统架构”，并在当晚持续编辑；采集时文档最近更新时间为 23:49。[架构文档](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_Fayu_%E4%B8%9A%E5%8A%A1%E4%B8%8E%E7%B3%BB%E7%BB%9F%E6%9E%B6%E6%9E%84.md)
- **截至 09-26 23:49** | 云文档 | 文档当前快照把 DATGS、DARPA、RAGService、解析后端与 Agent Harness 放进同一张全景图，区分了各系统业务模块、知识与解析边界、Agent 运行关系，并明确标注生产启用状态、部署拓扑和跨系统实例共享范围仍待核实。[架构文档](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_Fayu_%E4%B8%9A%E5%8A%A1%E4%B8%8E%E7%B3%BB%E7%BB%9F%E6%9E%B6%E6%9E%84.md)
- **截至 09-26 23:49** | 云文档 | 文档记录本次源码核查以 2026-09-26 为基线，并列出下一步补充顺序：补齐知识库、QT、会话附件和审验原文解析的数据处理链，再核实 AlgoFlow 服务端、实际解析实例、数据库与索引、后台 Worker 及前后端部署关系。[架构文档](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_Fayu_%E4%B8%9A%E5%8A%A1%E4%B8%8E%E7%B3%BB%E7%BB%9F%E6%9E%B6%E6%9E%84.md)

### 当前状态

- 状态: 已形成一份跨 DATGS、DARPA、RAGService、解析后端和 Agent Harness 的架构底图；当前快照同时保留了已核实关系与待核实部署事实之间的边界。[架构文档](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_Fayu_%E4%B8%9A%E5%8A%A1%E4%B8%8E%E7%B3%BB%E7%BB%9F%E6%9E%B6%E6%9E%84.md)
- 结果或产出: “Fayu 业务与系统架构”文档及一条明确的后续补图、核实顺序。[架构文档](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_Fayu_%E4%B8%9A%E5%8A%A1%E4%B8%8E%E7%B3%BB%E7%BB%9F%E6%9E%B6%E6%9E%84.md)
- 待跟进: 资料处理链、AlgoFlow 服务端、运行实例、存储与索引、Worker 和部署对应关系仍待补齐或确认；文档已明确这些缺口，没有把源码存在直接写成生产已启用。[架构文档](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_Fayu_%E4%B8%9A%E5%8A%A1%E4%B8%8E%E7%B3%BB%E7%BB%9F%E6%9E%B6%E6%9E%84.md)

## 主题: 汇总阶段进展并衔接前一晚交流

### 时间线

- **本窗口内（小时级筛选）** | 云文档 | 汤少坤编辑并打开“0920 ◖▙▟◗ 0924 🥮【中秋快乐版】”。当前快照汇总了 DATGS 写作链路、DARPA 知识库、共享 OCR 服务、项目数据与界面等多条阶段进展；因为没有上一份可比快照，无法确定哪些条目由汤少坤在本窗口新增或改写。[阶段总结](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_0920______0924___%E4%B8%AD%E7%A7%8B%E5%BF%AB%E4%B9%90%E7%89%88_.md)
- **本窗口内（搜索命中）** | 云文档 | 汤少坤再次打开前一晚 one-on-one 使用的“0925 中秋”；文档当前仍以技术与综合、产品、团队提升、产品分类、客户接待宣传和客户类型为骨架，但本窗口没有可比快照证明正文发生了哪些变化。[会面文档](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_0925_%E4%B8%AD%E7%A7%8B.md) [上期事实](/archive/records/episodic/2026/09/25/days/facts.md)

### 当前状态

- 状态: 团队阶段材料得到继续整理，前一晚交流文档也被再次访问；现有证据支持文档活动，不支持将当前正文逐项认定为本日新增。[阶段总结](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_0920______0924___%E4%B8%AD%E7%A7%8B%E5%BF%AB%E4%B9%90%E7%89%88_.md) [会面文档](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_0925_%E4%B8%AD%E7%A7%8B.md)
- 结果或产出: 一份继续维护的阶段总结，以及一份保持可访问的 one-on-one 议题骨架。[阶段总结](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_0920______0924___%E4%B8%AD%E7%A7%8B%E5%BF%AB%E4%B9%90%E7%89%88_.md) [会面文档](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_0925_%E4%B8%AD%E7%A7%8B.md)
- 待跟进: 若要把阶段总结用于正式汇报，需要通过版本差异或责任人记录确认本窗口的具体增量与归属。

## 主题: 南网联调继续推进，团队仍在验证问答链路

### 时间线

- **09-26 16:36** | DATGS 开发组 | 揭熔阳发布 RAGservice PR 摘要，称已接入现有 PaddleOCR-VL 异步解析 API 并跑通 RAG 流程，同时适配南网提供的 Qwen3-VL embedding 与 rerank 模型；具体模型规模尚未确认。[开发组](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-26 16:42** | DATGS 开发组 | 揭熔阳称 datgstest 服务器上的 Codex 已修复；本日报没有独立读取服务器状态。[开发组](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-26 20:17** | DATGS 开发组 | 揭熔阳发布南网后端 PR 摘要，称修复 DATGS 与 RAGservice 账号同步、达梦环境会话文件权限检查和已选知识库检索范围，并完善 ARM64 离线交付；他同时表示三台服务器网络搜索模拟已经跑通，问答测试仍在进行。[开发组](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态

- 状态: 团队陈述显示南网账号、检索和 ARM64 交付问题继续收敛，网络搜索进入问答验证阶段；代码、服务器和部署结果均未由本日报独立核验。[开发组](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 结果或产出: 两份 PR/联调摘要及一个仍在进行的问答测试状态。[开发组](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 待跟进: Qwen3-VL 模型规格和问答测试结果仍待团队后续确认。[开发组](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

## 数据覆盖与缺口

- 采集合同下的飞书来源成功封存；项目对话与 DATGS Git 当前未进入本次正式来源，`complete` 只表示启用来源采集完成，不代表代码、PR、部署或全天生活得到完整观察。[manifest](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/manifest.json?versionId=e8ca045c-e9ef-44c8-8b26-7dd5ccb9d936)
- 本窗口没有任务、日历、视频会议或妙记记录；DATGS 开发组 08:47 的一条消息只有图片，当前 draft 没有可解释文本，因此没有从图片推断事实。[任务](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/tasks.md) [日历](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/calendar.md) [会议](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/vc.md) [妙记](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/minutes.md) [开发组](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 云文档活动中的编辑筛选按小时聚合，“0920 ◖▙▟◗ 0924 🥮【中秋快乐版】”和“0925 中秋”都没有上一份可比快照；不能逐句认定当前正文为本窗口新增。[阶段总结](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_0920______0924___%E4%B8%AD%E7%A7%8B%E5%BF%AB%E4%B9%90%E7%89%88_.md) [会面文档](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/drafts/doc_0925_%E4%B8%AD%E7%A7%8B.md) [manifest](s3://lifekernel/data/daily_log/2026/09/26/runs/20260927T080714%2B0800/manifest.json?versionId=e8ca045c-e9ef-44c8-8b26-7dd5ccb9d936)
