---
type: Weekly Fact Record
title: 2026-W31 周事实记录
description: 2026-07-27 至 2026-07-31 日报事实的周度聚合
tags: [report, weekly, work]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:25:38+08:00"
sources:
  - id: day-0727
    resource: /archive/records/episodic/2026/07/27/days/facts.md
    title: 2026-07-27 当日事实记录
  - id: day-0728
    resource: /archive/records/episodic/2026/07/28/days/facts.md
    title: 2026-07-28 当日事实记录
  - id: day-0729
    resource: /archive/records/episodic/2026/07/29/days/facts.md
    title: 2026-07-29 当日事实记录
  - id: day-0730
    resource: /archive/records/episodic/2026/07/30/days/facts.md
    title: 2026-07-30 当日事实记录
  - id: day-0731
    resource: /archive/records/episodic/2026/07/31/days/facts.md
    title: 2026-07-31 当日事实记录
x-lifekernel:
  period: week
  period_id: 2026-W31
  start: 2026-07-27
  end: 2026-08-01
  coverage: complete
---

# 2026-W31 周事实记录

> 时间范围: 2026-07-27 ~ 2026-08-01（不含结束日）
> 生成时间: 2026-08-01 10:00

## 主题: Agent Session、SSE 与对话链路

### 时间线

- **07-27 23:29** | DATGS开发组 | 汤少坤提交 frontend PR #1065 和 backend PR #641，将会话生命周期统一到 Agent Session Runtime，建立公开投影与 PostgreSQL-first 持久化链路，并说明两项 PR 需成对合并、随后执行 `backfill_public_projection`。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)
- **07-28 11:36** | DATGS开发组 | 冲突处理后形成 frontend PR #1066，将混合智研、项目会话与写作助手统一到 Public Cell 会话运行时；消息记录前端测试 708/708、配套后端测试 87/87 通过，并注明需要先部署后端。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)
- **07-28 12:03-14:49** | DATGS开发组 | 历史数据重建完成后先后出现管理员可见范围、附件会话和金色版权限问题；群内记录 backend #643、#644、#646 等修复或恢复陈述，但当日下午仍有前端中断反馈。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)
- **07-29 16:58-17:30** | DATGS开发组、与陈泽私聊 | 汤少坤说明澄清流程改用 `askuserquestion` 与 LangGraph 中断，SSE 由 FastAPI 支持心跳和断线重连，事件改存 Redis Stream，发起对话与消费事件拆为两个 API，对话详情改从 Cell 投影表分页读取；陈泽当天尚未测试体验。[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)
- **07-30 16:21** | DATGS开发组 | backend PR #651 增加等待意图澄清会话的删除能力并保留运行中会话保护，frontend PR #1076 覆盖回答文档下载、会话标题与若干布局修复。[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)
- **07-31 10:53** | DATGS开发组 | 潘孝权分享 datgs-backend 变更 #637，范围包括项目模块调整和流式返回失败重试；当日材料未记录其评审、合并或上线结果。[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)

### 当前状态

- 状态: 推进中；统一会话运行时已从成对 PR 进入合并、历史重建和回归修复阶段，SSE 与读取链路设计也已进一步明确，但周内没有完整的目标环境体验验收记录。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- 结果或产出: 形成统一 Public Cell/Agent Session 生命周期、公开投影、Redis Stream 事件持久化、写入与消费 API 分离、分页读取及失败重试等连续改造，并完成多项当日回归修复。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- 待跟进: 在目标环境成套验证历史投影、附件会话、权限、澄清重发、断线重连、刷新续传、事件游标、详情分页和失败重试，并补齐相关 PR 的最终合并与部署状态。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)

## 主题: 子智能体进度与执行口径

### 时间线

- **07-27 22:26-22:34** | 与陈泽私聊 | 汤少坤确认线上执行上限为 500、本地为 200；对于一次执行达到 800 次的情况，仅初步怀疑与子智能体有关，Release 快照同时保留了触顶提示和子智能体上界问题。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)
- **07-28 15:01-17:04** | 与潘孝权私聊、DATGS开发组 | 团队确认子 Cell 已写入数据库但未写入 Redis，并围绕任务摘要、活动时间线、运行中轮询及后续 `subagent_activity` 通知形成分阶段方案；汤少坤将具体样式选择转交团队继续讨论。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)
- **07-28 16:43** | DATGS开发组 | 群内反馈前端中断且子智能体进度不显示，潘孝权说明任务实际仍在运行，只是界面停留在并行子智能体状态直至结束。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)
- **07-29 09:51-17:30** | DATGS开发组、与陈泽私聊 | 群内出现任务视窗已展示子智能体进度的陈述；随后统计口径被对齐为合并 agent 与 subagent 数据、不展示 token，并考虑展示调用数量和执行时间。[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)

### 当前状态

- 状态: 推进中；进度展示已有实现陈述且统计口径已对齐，但最终界面、统计准确性、用户理解效果仍未在周内通过验收，执行次数异常的原因也尚未确认。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)
- 结果或产出: 形成任务摘要与活动时间线方案、轮询到 SSE 通知的演进路线，以及 agent/subagent 合并统计且不展示 token 的产品口径。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)
- 待跟进: 复现 800 次执行并核对上下限传播与计数口径，确认触顶提示；同时验证进度展示能否区分真实中断和“仍在运行但看似卡住”。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)

## 主题: RAG 索引重构与知识库隔离

### 时间线

- **07-27 14:44-17:18** | DATGS开发组 | ragservice PR #325 从三个测试知识库初测扩展到全量用户共享索引与知识库强隔离；继续写入前需要先合并，否则索引翻倍备份存在系统崩溃风险。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)
- **07-27 18:22** | DATGS开发组 | 群内同时出现线上问答突然卡死的反馈，当日没有可见定位结论。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)
- **07-29 14:39-15:24** | DATGS开发组 | 王岚鑫报告索引并构完成，ES 索引数量从 636 降至 126，并分享按用户分桶、按容量扩展且查询继续按 `kb_id` 隔离的 PR #327；重构期间曾有线上检索受影响的反馈，随后仅形成“当前使用应恢复正常”的判断。[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)
- **07-30 11:03** | DATGS开发组 | ragservice PR #328 进入评审流转，变更内容为按知识库定位 GraphRAG 重建索引。[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)
- **07-30 19:48-20:05** | DATGS开发组、云文档 | 王岚鑫安排实习工作交接并分享覆盖 AlgoRAG、MinerU、多格式解析、PDF 调度、DATGS 本地附件解析和原生 RAG 链路迁移的工程交接文档。[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)

### 当前状态

- 状态: 待确认；据报告，共享索引改造已完成，索引数量显著减少，后续用户分桶与 GraphRAG 定位改造已形成 PR，但隔离性、检索质量和重构期间任务恢复缺少独立验收。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)
- 结果或产出: 形成 PR #325、#327、#328 组成的索引改造链路，并产出一份覆盖知识库工程关键模块的交接文档。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)
- 待跟进: 核验三个 PR 的合并与部署状态，复测知识库隔离、线上检索、任务排队与恢复、GraphRAG 重建定位，并完成交接确认。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)

## 主题: 写作助手 V3 与专报质量闭环

### 时间线

- **07-27 19:01-23:29** | DATGS开发组 | frontend #1064、backend #638 形成三类写作工作台、独立存储与审校修订闭环；随后 #1065、#641 将写作助手 V3 接入统一 Agent Session Runtime。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)
- **07-28 10:13-23:21** | DATGS开发组 | backend #642 被报告已合并，用于加强专报标点约束；backend #647 进一步减少无材料依据的 AI 句式、控制摘要密度并限制文风返修范围，但当日未记录合并状态。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)
- **07-29 15:11-21:01** | DATGS开发组 | 团队提交专报三版本测评包，但仍缺七月金色版、普通版且黑色版需结合近期改动重跑；backend #648 与 frontend #1075 形成审校修订闭环和 V3 工作台变更，并分别报告 105 项、248 项测试通过。[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)
- **07-30 11:53** | DATGS开发组 | backend PR #650 将写作助手内部产物名、流程术语和诊断细节收敛为面向用户的业务化表述。[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)

### 当前状态

- 状态: 推进中；工作流、审校修订、恢复、界面和用户侧文案均已有连续 PR 与测试陈述，但合并部署状态和三版本业务测评仍不完整。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)
- 结果或产出: 形成三类写作任务的前后端闭环、专报质量约束、V3 工作台与业务化表述改造，并已有一份不完整的三版本测评包。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)
- 待跟进: 补齐相关 PR 的合并、流水线、部署与目标环境验收，完成七月金色版、普通版和黑色版重跑，并按同一口径比较三版本结果。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)

## 主题: 发布流程、环境与工程缺陷

### 时间线

- **07-28 11:42** | 与刘洋、潘孝权私聊 | 团队明确以 `develop` 分支打 tag 可自动触发部署；同日下午又提出拆分测试版、降低用户环境更新频率，但环境分层和发布节奏未形成确认结论。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)
- **07-28 17:57-18:20** | DATGS开发组 | 阿里云 Codeup 一度不可访问，后被确认恢复。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)
- **07-29 00:22-09:51** | DATGS开发组 | `agent_chat` 网址跳转被列为优先项并出现“已经修改”的陈述，但当天没有后续验证结论。[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)
- **07-30 10:19-12:01** | DATGS开发组 | `task_board_tools.py` 状态处理、`uploads` Celery 服务无法停止和另一个 `agent_chat` 异常进入排查；图片回复未提供可读的处理结论。[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)
- **07-30 20:25-23:57** | DATGS开发组 | DATGS 后端 services 被宣布已部署到测试环境，同时公布 `develop` 后续改名为 `main`；陈泽随后询问当前是否仍应合入 `develop`，当日未见答复。[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)

### 当前状态

- 状态: 待确认；测试环境完成一次部署且部署触发方式已被说明，但环境分层、更新频率、分支切换口径以及多项工程缺陷仍缺少闭环记录。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)
- 结果或产出: 明确了现有 tag 部署方式并完成一次后端测试环境部署，Codeup 服务已从临时故障中恢复，若干工程问题已有排查入口。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)
- 待跟进: 确认用户环境与开发/测试环境边界、发布频率、上线门槛和分支迁移时间；为网址跳转、任务状态和 Celery 停止问题补充负责人、修复记录与回归结果。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)

## 主题: 账号、平台与权限治理

### 时间线

- **07-27 10:32-20:11** | 与潘孝权私聊、DATGS开发组 | 团队厘清用户所属平台写入数据表、请求语言从前端 header 获取，并说明白山账号不能登录中东平台；backend PR #639 随后覆盖中东平台路径脱敏等变更。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)
- **07-28 12:03-14:49** | DATGS开发组 | 历史重建后出现管理员不可见其他用户、附件绑定和权限字段取值问题，群内记录 #643、#644、#646 修复或恢复陈述。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)
- **07-29 22:05** | DATGS开发组 | 陈泽发现有人使用超级管理员账号测试并要求切换账号，当日没有后续处理记录。[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)
- **07-31 12:08-12:26** | 与潘孝权私聊 | 汤少坤告知潘孝权已创建独立账户并请求迁移，潘孝权确认收到，但材料没有迁移完成记录。[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- **07-31 16:43-16:47** | DATGS开发组 | 团队报告 DATGS VIP 管理员缺少用户管理入口，并指出可见范围可能过大；因关键内容在图片中，影响范围和修复状态无法确认。[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)

### 当前状态

- 状态: 待确认；平台字段语义已厘清且周中权限问题出现修复陈述，但周末前仍出现测试账号混用、独立账户待迁移和管理员权限/可见范围异常。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- 结果或产出: 形成平台归属与请求来源的职责边界、多项权限修复 PR，以及独立账户迁移请求。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- 待跟进: 建立并验证角色权限矩阵、测试账号隔离和数据可见范围，完成独立账户迁移与旧账户处置，并确认 #639、#643、#644、#646 的最终状态。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)

## 主题: 协作交接与产品决策

### 时间线

- **07-28 15:26-17:18** | 与潘孝权、陈泽私聊 | 汤少坤说明将请假到下周五并把子智能体样式讨论交由团队推进；同日与陈泽的交流暴露出“先隐藏后迭代”决策未同步、持续迭代与一次做到位的完成标准不一致。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)
- **07-30 19:48-20:06** | DATGS开发组、云文档、与刘洋私聊 | 王岚鑫安排实习期总结与知识库工程交接；汤少坤告知刘洋请假期间 PR 应由陈泽、刘洋或潘孝权评审，但没有逐项确认具体 PR 的代理评审人。[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)
- **07-31 12:46-18:53** | DATGS开发组 | 团队流转九大核心模块产品设计稿、写作任务主题分析与统计，以及高价值用户使用行为分析讨论纪要，周内材料未记录后续产品决策。[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)

### 当前状态

- 状态: 推进中；请假期间的协作接力和实习工作交接已有方向与文档，产品研究材料也已流转，但具体负责人、反馈时限和决策结论尚未闭环。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- 结果或产出: 形成知识库工程交接文档、候选代理评审人范围及三项产品与用户研究资料入口。[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- 待跟进: 为待审 PR 和交接事项明确单一负责人、期限与验收标准，并将产品资料评审结果沉淀为可追踪决策。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)

## 主题: DATGS & RAG 同步会记录

### 时间线

- **07-27 10:00** | 日历 | 日历安排了 10:00 至 10:30 的“DATGS & RAG 同步会”，视频会议记录还关联《【Release/0731】》，但妙记为 0 条。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)
- **07-29 10:00** | 日历 | 日历再次安排同名同步会；当日妙记和视频会议记录均为 0 条，无法确认实际参会或会议结论。[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)
- **07-31 10:00-10:24** | 日历、DATGS开发组、视频会议 | 日历、群系统消息和视频会议记录共同表明同名同步会活动已发生，但各来源时间字段不一致且没有可读讨论结论。[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)

### 当前状态

- 状态: 待确认；周内有多次同步会日程或会议活动记录，但只有 07-31 能由多种来源确认活动发生，所有日期均缺少完整纪要和行动项。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- 结果或产出: 留存了同步会日程、会议启动和关联 Release 文档的入口信息。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- 待跟进: 补录会议议题、结论、行动项、负责人和期限，并统一日历、群系统消息与视频会议展示字段的时间含义。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)

## 零散事实

- 07-31 开发群分享了 OpenDataLoader PDF Parser 项目链接、周报知识库链接和一条未附说明的文章链接。[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- 07-27 至 07-31 的日报事实均未记录任何飞书任务；这一结果只描述日报输入，不用于推断飞书之外没有待办。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)

## 数据覆盖与缺口

- 本周汇总时完整读取并使用了运行上下文列出的 2026-07-27 至 2026-07-31 五份稳定日报事实，输入无缺失或无效项，因此使用 `status: stable` 和 `coverage: complete`。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- 本周聚合未读取日报分析、飞书或 raw 证据；所有事实均来自日报事实记录，日报中关于图片、富文本解析失败、会议时间未知及缺少代码仓库、流水线、监控或目标环境独立验证的限制继续有效。[day-0727](/archive/records/episodic/2026/07/27/days/facts.md)[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)
- 多项“已合并”“已修复”“恢复正常”和测试通过的说法均属于日报所记录的参与者陈述；除日报明确提供的范围外，本周事实不将其提升为独立验证结论。[day-0728](/archive/records/episodic/2026/07/28/days/facts.md)[day-0729](/archive/records/episodic/2026/07/29/days/facts.md)[day-0730](/archive/records/episodic/2026/07/30/days/facts.md)[day-0731](/archive/records/episodic/2026/07/31/days/facts.md)

- [day-0727](/archive/records/episodic/2026/07/27/days/facts.md): [2026-07-27 当日事实记录](/archive/records/episodic/2026/07/27/days/facts.md)。
- [day-0728](/archive/records/episodic/2026/07/28/days/facts.md): [2026-07-28 当日事实记录](/archive/records/episodic/2026/07/28/days/facts.md)。
- [day-0729](/archive/records/episodic/2026/07/29/days/facts.md): [2026-07-29 当日事实记录](/archive/records/episodic/2026/07/29/days/facts.md)。
- [day-0730](/archive/records/episodic/2026/07/30/days/facts.md): [2026-07-30 当日事实记录](/archive/records/episodic/2026/07/30/days/facts.md)。
- [day-0731](/archive/records/episodic/2026/07/31/days/facts.md): [2026-07-31 当日事实记录](/archive/records/episodic/2026/07/31/days/facts.md)。
