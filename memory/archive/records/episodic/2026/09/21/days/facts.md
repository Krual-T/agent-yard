---
type: Daily Fact Record
title: 2026-09-21 当日事实记录
description: 2026-09-21 固定窗口内飞书可见活动的可追溯事实
tags: [report, daily, personal]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - id: manifest
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/manifest.json?versionId=0a572040-92ad-4bc7-b405-c5a79c683ea9
  - id: calendar
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/calendar.md
  - id: doc-datgs-prompt-skill
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/doc_DATGS_%E6%99%BA%E8%83%BD%E6%92%B0%E5%86%99_%E5%86%99%E4%BD%9C%E6%B5%81%E7%A8%8B_Prompt_%E4%B8%8E%E4%BD%93%E8%A3%81_Skill.md
  - id: doc-weknora
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/doc_WeKnora.md
  - id: doc-dp
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/doc__0918_0930_DP.md
  - id: doc-release
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/doc__Release_0924_.md
  - id: group-datgs
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md
  - id: group-dev
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md
  - id: p2p-jierongyang
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md
  - id: p2p-chenze
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md
  - id: tasks
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/tasks.md
  - id: vc
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/vc.md
  - id: minutes
    resource: s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/minutes.md
  - id: period-baseline
    resource: /archive/records/episodic/2026/09/20/days/facts.md
x-lifekernel:
  period: day
  period_id: 2026-09-21
  start: "2026-09-21T08:05:00+08:00"
  end: "2026-09-22T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: "20260922T080741+0800"
---

# 2026-09-21 当日事实记录

> 时间范围: 2026-09-21 08:05 ~ 2026-09-22 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-22 08:10

## 主题: DARPA/RAG 从待跑通进入服务接入梳理

### 时间线

- **09-21 10:00–10:30** | 飞书日历、视频会议 | 汤少坤参加了 DATGS & RAG 同步会；视频会议列表还显示 10:58 开始了一场关联【0918~0930】DP 文档的 DARPA 会议。[日历](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/calendar.md) [会议](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/vc.md)
- **09-21 13:55–14:42** | 与揭熔阳私聊 | 汤少坤为 DARPA 的 PDF 转 Markdown 需求询问 MinerU 与 RAG 的关系、接入接口和服务位置。揭熔阳说明文档解析服务独立运行，RAG 在分块前调用解析服务，并介绍同步、异步解析和结果查询接口；双方同时讨论了 MinerU 与 Paddle 的速度差异及端口协调。[私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **09-21 16:34 前后** | 飞书云文档 | 汤少坤编辑并打开了 [WeKnora](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/doc_WeKnora.md)。本次没有上一快照，草稿只能确认操作，不能恢复具体改动。
- **09-21 17:44–17:52** | 与揭熔阳私聊 | 汤少坤继续核对 RAG 配置中引用的解析服务与公网入口，双方在短通话后区分了不同服务与映射。正式事实不复写聊天中出现的主机、口令和访问地址。[私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)

### 当前状态

- 状态: 相比上一窗口“代码完成声明、RAG 尚待跑通”的状态，今天补齐了文档解析服务与 RAG 的职责关系、候选解析方案和调用接口信息；本次证据仍没有端到端运行结果，不能确认 DARPA 摄取与检索链路已经跑通。[上期事实](/archive/records/episodic/2026/09/20/days/facts.md) [私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- 结果或产出: 形成了可继续实现的服务拓扑与接入线索，并通过会议和私聊将问题从“用哪个解析器”推进到“如何独立调用、如何由 RAG 组合”。[日历](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/calendar.md) [私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- 待跟进: 用非敏感配置完成实际解析调用，再验证解析结果进入 RAG 后的分块、检索与引用链；当前材料没有记录完成验证。[私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)

## 主题: 写作链改造从诊断延续到重构范围汇总

### 时间线

- **09-21 10:23** | 飞书任务 | 汤少坤的任务列表出现“切 qwen，v4 pro”，采集时未完成；任务记录没有给出更完整的验收范围。[任务](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/tasks.md)
- **09-21 10:32** | 飞书私聊、视频会议 | 汤少坤与陈泽确认先开写作会议；会议列表显示“箴研撰写”的会议在 10:32 开始。[私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md) [会议](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/vc.md)
- **本窗口内** | 飞书云文档 | 汤少坤打开了 [DATGS 智能撰写：写作流程、Prompt 与体裁 Skill](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/doc_DATGS_%E6%99%BA%E8%83%BD%E6%92%B0%E5%86%99_%E5%86%99%E4%BD%9C%E6%B5%81%E7%A8%8B_Prompt_%E4%B8%8E%E4%BD%93%E8%A3%81_Skill.md)。该文档当前内容继续强调研究问题、证据边界、阶段产物和研究报告表达，但没有当日可比快照，不能把当前全文视为当天新增。
- **09-21 22:57** | DATGS 开发组 | 汤少坤再次分享[“重构写作研究链路并完善皮书分层路由”PR](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)（PR #784），本次说明覆盖研究、证据综合、蓝图、正文和审验职责，增加皮书分层路由、引用反馈、图表生成、可见字数检测及 DOCX 导出调整，并提到处理 rebase 后发现的问题。日报没有读取代码平台或 Git，不能独立确认实现、合并或运行效果。

### 当前状态

- 状态: 上一窗口已形成问题诊断并首次分享 PR；今天通过写作会议、文档回看和更完整的 PR 摘要，进一步明确了重构所覆盖的阶段与交付面，但模型切换任务仍显示未完成。[上期事实](/archive/records/episodic/2026/09/20/days/facts.md) [任务](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/tasks.md) [开发组](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 结果或产出: 一份更完整的重构范围说明，把写作链职责、皮书路由、图表与引用能力、文档导出格式放进同一变更边界。[开发组](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 待跟进: 用真实写作任务核对重构后的交接、路由与导出结果；本窗口仍只有会议、文档操作和 PR 陈述，没有可独立验证的运行产物。[开发组](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

## 主题: 开发资源问题开始影响接入与交付准备

### 时间线

- **09-21 20:52–21:15** | 与陈泽私聊 | 汤少坤根据解析服务所用 GPU 讨论自购与租用服务器的成本差异；陈泽解释云服务便利性，并称现有解析负载不需要 24GB 显存。这是方案讨论，没有形成采购决定。[私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **09-22 00:05–00:19** | 开发群 | 汤少坤询问南网交付准备是否最终需要清理 Git 历史，揭熔阳答复需要；随后群内分享了删除测试代码、内部文档和失效配置入口的后端整理 PR。清理范围和结果来自群内说明，不能独立确认。[开发群](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)
- **09-22 00:10–01:01** | 与陈泽私聊 | 汤少坤提出开发机磁盘占用率经常达到 97%，或磁盘已满，询问扩容约 30GB 的成本；陈泽称已增加 50GB，但显示占用率仍为 97%。汤少坤表示次日再检查，扩容是否实际生效尚未确认。[私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

### 当前状态

- 状态: GPU 形态仍在讨论，开发机磁盘则已成为可观察的容量风险；一次扩容操作有陈述记录，但监控读数未改善，原因待查。[私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 待跟进: 核对磁盘分区、挂载点和扩容结果，避免容量问题继续干扰开发与解析服务接入；采购与租赁问题尚无决策。[私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

## 主题: 访问凭据经私聊直接传递

### 时间线

- **09-21 14:27–17:52** | 与揭熔阳私聊 | 在解析服务接入讨论中，对方直接发送了远程主机登录凭据和多个服务入口。正式日报不复写任何凭据或敏感地址；本窗口没有看到撤回、轮换或改用受控交接渠道的记录。[私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)

### 当前状态

- 状态: 敏感访问材料已进入聊天记录和本机不可变证据层，凭据是否仍有效未知。[私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- 待跟进: 由服务负责人确认相关凭据有效性；仍有效时应轮换，并改用受控的密钥交接与配置方式。[私聊](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)

## 零散事实

- **本窗口内** | 飞书云文档 | 汤少坤打开了 [【0918~0930】DP](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/doc__0918_0930_DP.md) 和 [【Release/0924】](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/doc__Release_0924_.md)。两份草稿展示 DARPA、写作、审验与交付事项的当前列表，但没有上一快照，不能判断哪些条目在本窗口发生变化，也不能把团队列表自动归为汤少坤的承诺。
- **09-21 20:53–21:07** | DATGS 开发组 | 陈泽将一段关于新闻出版统计发布时间的生成内容标为疑似幻觉；揭熔阳随后核对发布时间并判断原表述没有问题。结论来自群内检索与图片说明，本次日报未独立读取原始发布材料。[开发组](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

## 数据覆盖与缺口

- 采集合同下的飞书来源成功封存；项目对话与 DATGS Git 的发布状态为 `pending-acceptance`，本日报的 `complete` 只表示已启用来源采集完成，不代表全天生活、代码变更、PR 状态或系统运行均被完整观察。[manifest](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/manifest.json?versionId=0a572040-92ad-4bc7-b405-c5a79c683ea9)
- 妙记为空；日历记录 1 项，视频会议列表记录 5 项，其中多项只有显示时间或未知时间，无法恢复会议内容。[日历](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/calendar.md) [会议](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/vc.md) [妙记](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/drafts/minutes.md)
- 云文档筛选按小时聚合，精确窗口边缘可能包含相邻活动；多份文档没有上一可比快照，只能确认打开或编辑动作，不能确定正文变化。聊天图片未统一转写，群内 PR、运行与扩容结论均属于参与者陈述。[manifest](s3://lifekernel/data/daily_log/2026/09/21/runs/20260922T080741%2B0800/manifest.json?versionId=0a572040-92ad-4bc7-b405-c5a79c683ea9)
