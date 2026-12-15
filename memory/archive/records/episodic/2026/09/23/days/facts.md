---
type: Daily Fact Record
title: 2026-09-23 当日事实记录
description: 2026-09-23 固定窗口内飞书可见活动的可追溯事实
tags: [report, daily, personal]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: manifest
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/manifest.json?versionId=af91c2a4-43d1-430a-bb62-ab53239f1242
  - id: calendar
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/calendar.md
  - id: doc-agentic-rag
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_Agentic_RAG_%E5%90%91%E9%87%8F%E6%A3%80%E7%B4%A2%E6%8A%80%E6%9C%AF%E9%80%89%E5%9E%8B%E8%B0%83%E7%A0%94.md
  - id: doc-release-0924
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc__Release_0924_.md
  - id: doc-llm-wiki
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_llm-wiki%E8%B0%83%E7%A0%94.md
  - id: doc-south-grid
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_%E5%8D%97%E7%BD%91_0917__.md
  - id: doc-writing-feedback
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_%E7%AE%B4%E7%A0%94%E6%92%B0%E5%86%99_2026%E5%B9%B49%E6%9C%8823%E6%97%A5.md
  - id: group-datgs
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md
  - id: group-dev
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md
  - id: minutes
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/minutes.md
  - id: p2p-liuyang
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md
  - id: p2p-jierongyang
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md
  - id: p2p-chenze
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md
  - id: tasks
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/tasks.md
  - id: vc
    resource: s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/vc.md
  - id: period-baseline
    resource: /archive/records/episodic/2026/09/22/days/facts.md
x-lifekernel:
  period: day
  period_id: 2026-09-23
  start: "2026-09-23T08:05:00+08:00"
  end: "2026-09-24T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: "20260924T080629+0800"
---

# 2026-09-23 当日事实记录

> 时间范围: 2026-09-23 08:05 ~ 2026-09-24 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-24 08:08

## 主题: 写作链从问题反馈进入正向样稿与恢复能力扩展

### 时间线

- **09-23 10:21** | 飞书任务 | “CI/CD 考虑审验、新撰写正在进行中”被记录为未完成任务，说明写作和审验的交付流程仍有待收口。[任务](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/tasks.md)
- **09-23 10:50** | DATGS 开发组 | 汤少坤发布[“重构写作合同、运行恢复与正式交付”](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)（PR #798），摘要包括收敛皮书阶段职责、统一写作意图合同、将独占工具冲突改为模型自纠，以及调整正式 DOCX 表格与脚注样式。该范围来自本人发布的 PR 摘要，日报没有读取代码平台或 Git，不能独立确认实现、合并或部署状态。
- **09-23 14:35–14:36** | 云文档 | 汤少坤创建[“箴研撰写 2026年9月23日”](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_%E7%AE%B4%E7%A0%94%E6%92%B0%E5%86%99_2026%E5%B9%B49%E6%9C%8823%E6%97%A5.md)，记录当前版本在语言流畅度和直观性上进步明显，快速阅读未发现明显的防御性撰写问题，但仍有表达可优化。文档是创建后的当前快照，不等同于逐轮案例对比。
- **09-23 15:32–18:54** | 开发群、与刘洋私聊 | 汤少坤基于自己的试用，建议团队采用 GPT-6 Sol 中档，理由是价格更低、相同任务输出更简洁且 token 消耗更少；这些是本人体验和价格判断，没有独立账单或基准评测。[开发群](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md) [私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-23 22:45–22:46** | DATGS 开发组 | 陈泽询问是否把箴研 Agent 切到百炼 DeepSeek Flash；汤少坤明确表示写作不切换，因为自己的测试效果不好，团队随后接受该决定。[开发组](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-24 00:51–02:15** | DATGS 开发组、与陈泽私聊 | 汤少坤发布[“Agent 会话暂停恢复、写作阶段 Fork 与皮书写作优化”](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)（PR #801），摘要包括 Agent Thread 暂停、继续、放弃后新发消息，已完成写作阶段的独立 Fork，以及只读稿件疑点扫描和按正文标题组织审读待办；随后他反馈“有待办事项”的审验形态方向正确。实现范围和运行结果仍仅有本人陈述，未由本日报独立验证。[私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

### 当前状态

- 状态: 相比上一窗口仍在处理“而非”表达和版式问题，本窗口出现了明确的正向样稿反馈，并进一步扩展了暂停恢复、阶段 Fork 和审读待办机制；写作主模型明确不切换到本人试用效果不佳的 DeepSeek Flash。[上期事实](/archive/records/episodic/2026/09/22/days/facts.md) [反馈文档](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_%E7%AE%B4%E7%A0%94%E6%92%B0%E5%86%99_2026%E5%B9%B49%E6%9C%8823%E6%97%A5.md) [开发组](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 结果或产出: 一份正向样稿反馈、两份新的 PR 范围说明，以及“审验输出应形成可执行待办”的方向判断。[反馈文档](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_%E7%AE%B4%E7%A0%94%E6%92%B0%E5%86%99_2026%E5%B9%B49%E6%9C%8823%E6%97%A5.md) [开发组](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md) [私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 待跟进: 用固定案例验证正向反馈能否稳定复现，并明确 PR #798、#801 的合并与交付状态；CI/CD 任务在采集时仍未完成。[反馈文档](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_%E7%AE%B4%E7%A0%94%E6%92%B0%E5%86%99_2026%E5%B9%B49%E6%9C%8823%E6%97%A5.md) [任务](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/tasks.md)

## 主题: DARPA/RAG 从 WIP 转为本人明确可合并

### 时间线

- **09-23 10:48** | 与刘洋私聊 | 汤少坤表示自己的 RAG 工作预计当天或次日可以跑通，手头剩余额度应当足够；这是当时预期，不是运行结果。[私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-23 12:54–15:02** | 与陈泽、揭熔阳私聊 | 汤少坤从 Elasticsearch Serverless 的 500 index 上限出发质疑当前知识库管理方式；与揭熔阳核对后确认团队已在 7 月处理“一知识库一 index”的问题，并形成“有限 index 桶、通过 `kb_id` 过滤”的理解，随后明确继续采用 Elasticsearch。[陈泽私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md) [揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **09-23 13:27–13:39** | 云文档 | 汤少坤创建[“Agentic RAG 向量检索技术选型调研”](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_Agentic_RAG_%E5%90%91%E9%87%8F%E6%A3%80%E7%B4%A2%E6%8A%80%E6%9C%AF%E9%80%89%E5%9E%8B%E8%B0%83%E7%A0%94.md)，将 BM25、向量检索、结构化预过滤和混合排序放在同一搜索系统中比较，推荐优先验证 Elasticsearch/OpenSearch；若现有 PostgreSQL 的 pgvector 与全文检索达标，则选择更简单方案，Qdrant 只有在同一标注集达到相同质量且运维更轻时再替换。
- **09-23 23:49** | 与刘洋私聊 | 汤少坤发布 DARPA 前端 PR #3 和后端 PR #27 的范围摘要，覆盖知识库配置、文档处理、会话知识库范围、FAQ 检索、重排、解析和后台处理，并明确回复“可以合了”。这使上一窗口“两个变更保持 WIP”的状态发生变化；日报仍未读取 PR 或 Git，不能确认实际合并、部署和端到端运行结果。[上期事实](/archive/records/episodic/2026/09/22/days/facts.md) [私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)

### 当前状态

- 状态: 两个 DARPA 变更已由汤少坤从 WIP 改判为可合并，RAG 的技术选型也从 index 数量疑虑收敛到沿用 Elasticsearch 并优化索引组织；实际合并和运行状态仍待代码平台或部署证据确认。[私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md) [调研文档](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_Agentic_RAG_%E5%90%91%E9%87%8F%E6%A3%80%E7%B4%A2%E6%8A%80%E6%9C%AF%E9%80%89%E5%9E%8B%E8%B0%83%E7%A0%94.md)
- 结果或产出: 一份向量检索技术选型调研，以及前后端 PR 可合并的明确交接信号。[调研文档](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_Agentic_RAG_%E5%90%91%E9%87%8F%E6%A3%80%E7%B4%A2%E6%8A%80%E6%9C%AF%E9%80%89%E5%9E%8B%E8%B0%83%E7%A0%94.md) [私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- 待跟进: 核对两个 PR 是否实际合并，并用真实文档链路验证索引组织、权限过滤、解析、召回和重排，而不是把“可以合”直接等同于端到端完成。[私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md) [调研文档](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_Agentic_RAG_%E5%90%91%E9%87%8F%E6%A3%80%E7%B4%A2%E6%8A%80%E6%9C%AF%E9%80%89%E5%9E%8B%E8%B0%83%E7%A0%94.md)

## 主题: 南网部署让产品形态和竞争压力变得具体

### 时间线

- **09-23 12:39** | DATGS 开发组 | 揭熔阳给出南网部署的环境核对清单，涉及 Docker、PostgreSQL、Redis、Elasticsearch ARM64 和对象存储；这是团队部署准备信息，不代表汤少坤负责或已完成这些事项。[开发组](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-23 18:48–19:58** | 与陈泽私聊 | 汤少坤询问南网项目是否相当于已经把系统卖出，此前以为 DATGS 会一直采用租户模式，并担心本地部署会暴露模型和技术。陈泽将其解释为战略部署：先占据位置，但产品必须好用，否则会被挑战；他还称同类别有港中文、清华等竞争者。汤少坤表示理解并感到事情来得突然。竞争情况来自参与者陈述，未作外部核验。[私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

### 当前状态

- 状态: 汤少坤对 DATGS 的理解从持续租户服务扩展到面向客户环境的战略部署，并开始把交付质量与市场占位、后续竞争联系起来；本窗口没有形成新的个人实施承诺。[私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 结果或产出: 一次关于产品交付方式、技术暴露与竞争压力的认知更新；团队同时已有明确的部署环境核对项。[私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md) [开发组](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 待跟进: 需要把“战略部署”的产品边界、代码与模型暴露范围、运维责任和验收条件落到部署方案中；当前材料只记录了讨论和团队清单。[私聊](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md) [南网文档](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_%E5%8D%97%E7%BD%91_0917__.md)

## 零散事实

- **09-23 17:30–18:08** | 日历、视频会议、妙记 | 日历安排了“llm-wiki 调研分享”，汤少坤接受日程并打开相关调研文档；会议记录显示分享约 37 分钟，妙记只提供知识库、检索、实体、正确性和成本等关键词，不能据此判断汤少坤是否发言或形成了何种决定。[日历](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/calendar.md) [会议](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/vc.md) [妙记](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/minutes.md) [调研文档](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc_llm-wiki%E8%B0%83%E7%A0%94.md)
- **09-23 12:07–12:30** | DATGS 开发组 | 团队报告箴研页面出现同一状态重复显示、读取后没有结果及加载状态消失等现象，并称线上环境也能看到相关问题；没有汤少坤参与排查或问题关闭的记录。[开发组](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-23 17:12** | 开发群 | 汤少坤看到 LangChain 接入 Jev 的材料后，判断其“压缩 AI 决策”的思路可能用于审验 Rubric；材料只记录了想法，没有形成采用决定。[开发群](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)

## 数据覆盖与缺口

- 采集合同下的飞书来源成功封存；项目对话与 DATGS Git 的发布状态仍未启用，本日报的 `complete` 只表示当前启用来源采集完成，不代表代码差异、PR 合并、部署和全天生活均被完整观察。[manifest](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/manifest.json?versionId=af91c2a4-43d1-430a-bb62-ab53239f1242)
- 云文档筛选精度按小时聚合，且多份文档没有上一快照；正文只能证明采集时内容，不能逐句归因为本窗口新增。[manifest](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/manifest.json?versionId=af91c2a4-43d1-430a-bb62-ab53239f1242) [Release 文档](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/drafts/doc__Release_0924_.md)
- 多条聊天图片未转写或无效，PR、模型效果、价格、竞争态势和团队改动主要来自参与者陈述；正式事实没有把常规测试通过或测试数量作为成果。[manifest](s3://lifekernel/data/daily_log/2026/09/23/runs/20260924T080629%2B0800/manifest.json?versionId=af91c2a4-43d1-430a-bb62-ab53239f1242)
