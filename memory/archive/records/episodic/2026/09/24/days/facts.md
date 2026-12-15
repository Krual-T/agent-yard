---
type: Daily Fact Record
title: 2026-09-24 当日事实记录
description: 2026-09-24 固定窗口内飞书可见活动的可追溯事实
tags: [report, daily, personal]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:15+08:00"
sources:
  - id: manifest
    resource: s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/manifest.json?versionId=acab435f-6975-42ed-9c13-fcddf786cac8
  - id: doc-darpa-e-r
    resource: s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/doc_DARPA_%E9%A1%B9%E7%9B%AE_%E5%85%AC%E5%91%8A_%E9%A2%84%E7%AE%97%E4%B8%8E%E6%8E%88%E4%BA%88%E8%AE%B0%E5%BD%95_E-R_%E5%9B%BE.md
  - id: doc-darpa
    resource: s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/doc_DARPA_%E9%A1%B9%E7%9B%AE%E6%95%B0%E6%8D%AE%E5%85%A8%E6%99%AF_%E6%A0%B8%E5%BF%83%E5%AE%9E%E4%BD%93_%E5%8E%9F%E5%A7%8B%E6%95%B0%E6%8D%AE%E4%B8%8E%E5%85%B3%E8%81%94%E5%85%B3%E7%B3%BB.md
  - id: group-datgs
    resource: s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md
  - id: group-dev
    resource: s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md
  - id: p2p-liuyang
    resource: s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md
  - id: p2p-jierongyang
    resource: s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md
  - id: p2p-panxiaoq
    resource: s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md
  - id: p2p-chenze
    resource: s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md
  - id: period-baseline
    resource: /archive/records/episodic/2026/09/23/days/facts.md
x-lifekernel:
  period: day
  period_id: 2026-09-24
  start: "2026-09-24T08:05:00+08:00"
  end: "2026-09-25T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: "20260925T080738+0800"
---

# 2026-09-24 当日事实记录

> 时间范围: 2026-09-24 08:05 ~ 2026-09-25 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-25 08:09

## 主题: DARPA 检索设计从数据关系梳理进入待验证路径

### 时间线

- **09-24 08:08–10:14** | 与刘洋私聊 | 汤少坤发起对齐 DARPA BAA 组织形式的讨论，目标是设计能满足 Agent 查询需求的 RAG 检索工具；会议范围随后收敛为先由两人对齐，不额外拉陈泽。[私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-24 10:59–11:02** | 与刘洋私聊 | 刘洋称前一日被汤少坤判定“可以合”的变更已经合入，并为 IP 部署场景补了 UUID 相关修改；实际合并范围和运行结果来自刘洋陈述，本日报没有读取代码平台或 Git。[上期事实](/archive/records/episodic/2026/09/23/days/facts.md) [私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-24 11:08–11:23** | 与刘洋私聊、云文档 | 汤少坤先生成一版实体关系图并请刘洋核对，随后创建[“DARPA 项目、公告、预算与授予记录 E-R 图”](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/doc_DARPA_%E9%A1%B9%E7%9B%AE_%E5%85%AC%E5%91%8A_%E9%A2%84%E7%AE%97%E4%B8%8E%E6%8E%88%E4%BA%88%E8%AE%B0%E5%BD%95_E-R_%E5%9B%BE.md)，文档按总览、公告与资料、预算、授予记录拆分关系图。刘洋认为问题列表和模拟检索路径比单张总图更有价值，并继续整理说明文档。[私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-24 16:13–16:19** | 与刘洋私聊 | 两人接受“总览图加分块详图和文字”的表达方式。汤少坤提出以项目为入口，同时保留泛搜索以发现可能相关的项目；他明确认为只按项目检索是否会漏召回需要实验判断。[私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-24 15:59–16:01** | 云文档 | 刘洋维护的[“DARPA 项目数据全景：核心实体、原始数据与关联关系”](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/doc_DARPA_%E9%A1%B9%E7%9B%AE%E6%95%B0%E6%8D%AE%E5%85%A8%E6%99%AF_%E6%A0%B8%E5%BF%83%E5%AE%9E%E4%BD%93_%E5%8E%9F%E5%A7%8B%E6%95%B0%E6%8D%AE%E4%B8%8E%E5%85%B3%E8%81%94%E5%85%B3%E7%B3%BB.md)形成当前快照：公告、预算、合同与项目缺少单一稳定键，公告 PDF 章节结构存在解析缺口，合同筛选应看出资机构而非签约机构，预算与合同不宜直接对账。文档建议优先做可修复的规则清洗、章节归属和首页元数据抽取，不先用 LLM 改写成字段；刘洋评论询问这一环节是否应先做。当前快照没有上一版本，不能把全文逐句归为本窗口新增。

### 当前状态

- 状态: 上一窗口的前后端变更由刘洋报告已合入；检索问题已经从“选哪种向量数据库”进一步具体化为实体关系、解析缺口和入口策略，但“项目入口加泛搜索”的召回效果仍待实验。[上期事实](/archive/records/episodic/2026/09/23/days/facts.md) [私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md) [数据文档](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/doc_DARPA_%E9%A1%B9%E7%9B%AE%E6%95%B0%E6%8D%AE%E5%85%A8%E6%99%AF_%E6%A0%B8%E5%BF%83%E5%AE%9E%E4%BD%93_%E5%8E%9F%E5%A7%8B%E6%95%B0%E6%8D%AE%E4%B8%8E%E5%85%B3%E8%81%94%E5%85%B3%E7%B3%BB.md)
- 结果或产出: 一份按数据域拆分的 E-R 图文档、一份覆盖项目、公告、预算、合同和原始数据限制的关系说明，以及待比较的检索路径。[E-R 图](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/doc_DARPA_%E9%A1%B9%E7%9B%AE_%E5%85%AC%E5%91%8A_%E9%A2%84%E7%AE%97%E4%B8%8E%E6%8E%88%E4%BA%88%E8%AE%B0%E5%BD%95_E-R_%E5%9B%BE.md) [数据文档](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/doc_DARPA_%E9%A1%B9%E7%9B%AE%E6%95%B0%E6%8D%AE%E5%85%A8%E6%99%AF_%E6%A0%B8%E5%BF%83%E5%AE%9E%E4%BD%93_%E5%8E%9F%E5%A7%8B%E6%95%B0%E6%8D%AE%E4%B8%8E%E5%85%B3%E8%81%94%E5%85%B3%E7%B3%BB.md)
- 待跟进: 用同一组真实问题比较项目入口、泛搜索及组合路径的召回与引用结果，并核对前后端变更的实际部署状态；规则清洗是否先做仍待团队决定。[私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md) [数据文档](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/doc_DARPA_%E9%A1%B9%E7%9B%AE%E6%95%B0%E6%8D%AE%E5%85%A8%E6%99%AF_%E6%A0%B8%E5%BF%83%E5%AE%9E%E4%BD%93_%E5%8E%9F%E5%A7%8B%E6%95%B0%E6%8D%AE%E4%B8%8E%E5%85%B3%E8%81%94%E5%85%B3%E7%B3%BB.md)

## 主题: OCR 从无鉴权单任务服务扩展为异步、可恢复的解析链

### 时间线

- **09-24 12:45–14:01** | 与揭熔阳、潘孝权私聊 | 汤少坤发现 Paddle OCR 解析服务可从公网直接访问且没有服务端鉴权，并确认 DARPA、审验及 DATGS 衍生系统的知识库解析都在使用该服务；他提出当天下午增加 API Key 鉴权。讨论中明确区分 SSH 凭据和服务请求鉴权。[揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md) [潘孝权私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **09-24 15:14–15:32** | 私聊 | 汤少坤向潘孝权说明调用方应通过环境变量读取 `PADDLE_OCR_API_KEY`，并分别向团队成员同步了 OCR Key 管理入口；正式报告省略原始聊天中的账号、密码和动态密钥。[潘孝权私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md) [陈泽私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **09-24 18:50–18:52** | 与揭熔阳私聊 | 汤少坤判断 PaddleX 当前近似单任务运行，决定改用 HPS 与 vLLM，把服务拆成异步任务提交、状态轮询和结果获取，并将目标并发设为 4；揭熔阳补充可通过多端口部署多个实例。[私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **09-25 01:06–01:07** | 与陈泽私聊 | 汤少坤发布完整进展说明：RAGService 改为整份 PDF 异步提交，Redis 保存 OCR 任务标识和截止时间并支持 Worker 恢复；OCR 网关以 `X-API-Key` 鉴权，使用 SQLite 和文件系统保存任务与结果，支持去重、排队、重启恢复、有限重试、资源限额和到期清理；推理部署改为 HPS、Triton 与 vLLM，并将 DARPA 接入改为异步查询。该说明还记录多轮负载实验最终选择两个实例、每实例并发 6、批次等待 1 秒，并估算解析速度约 1.3–1.7 页/秒；这些实现、推送和部署状态均来自汤少坤本人陈述，本日报未读取对应仓库或运行环境。[私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

### 当前状态

- 状态: OCR 工作从补一层鉴权扩展为异步任务网关、可恢复 Worker 和新的推理部署；汤少坤称 RAGService 已推送并部署，其他组件也已完成相应改造，但缺少 Git 和运行环境证据独立核验。[陈泽私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 结果或产出: 一套带 API Key、任务归属、恢复、重试和资源约束的 OCR 服务设计与本人完成声明，以及根据压力实验形成的并发参数和进度估算口径。[陈泽私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 待跟进: 核对各调用方是否已配置鉴权、服务重启后任务恢复是否符合预期，并在真实文档负载下校准等待时间与进度估算；原始聊天已暴露多项动态凭据，需要按安全流程确认轮换和撤销，而不是仅依赖报告脱敏。[揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md) [潘孝权私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md) [陈泽私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

## 主题: 写作与审验从生成质量继续转向可恢复、可批注的使用体验

### 时间线

- **09-24 08:35–08:58** | 与陈泽、潘孝权私聊 | 汤少坤反馈新写作结果的评分高于此前，除来源项外其他维度为 8 分；他核实来源扣分所称的跳号问题并不存在，因此认为当前评分体系存在失真。陈泽表示计划在中秋期间系统优化审验评分体系。[陈泽私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md) [潘孝权私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **09-24 10:16–10:18** | DATGS 开发组 | 汤少坤宣布写作任务已经可以从写作阶段 fork，因而无需重复执行调研；他同时向陈泽说明 PR 已加入暂停、继续原 Turn 和放弃后发送新消息三种路径，并提出若采用该方案可以考虑取消原 `cancel` API，后续再加入中途插队。[开发组](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-24 16:04–17:44** | 与陈泽私聊 | 汤少坤集中反馈审验界面：正文区域过小且与问题面板割裂，内部编号不应直接展示，问题应作为与原文一起滚动的批注并按 chunk 聚合，风险等级宜替代“必须修改”等强制感更强的筛选词；他还建议告诉 Agent 输入是解析得到的 Markdown。陈泽同意放大正文，并认可后续改成批注形态。[私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **09-24 18:55–19:05** | DATGS 开发组 | 面对当晚合入 main 的候选变更，汤少坤明确关闭一份已被前一日 PR 覆盖的重复 PR；随后团队发布 PR #803 的汇总，包含汤少坤参与的写作链路、会话暂停恢复、写作阶段 fork、附件工作区等范围。该范围来自团队发布摘要，不能独立确认每项代码归属、合并或部署结果。[开发组](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-25 01:03–01:06** | 与陈泽私聊 | 汤少坤指出资料调研子智能体的等待约为 8 分钟，写作流程的大部分等待集中在这一阶段，因此建议给出进度条；陈泽认为该功能关键并确认此前遗漏。[私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

### 当前状态

- 状态: 写作质量继续得到正向反馈，但评分失真削弱了单次分数的可信度；产品改进的重心已从单纯提高输出质量扩展到 fork、暂停恢复、调研进度和文内批注体验。[陈泽私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md) [开发组](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 结果或产出: 一次重复 PR 的主动关闭、PR #803 的团队范围摘要，以及一组可以直接转成界面交互和审验合同的反馈。[开发组](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md) [陈泽私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 待跟进: 用修正后的评分口径复核同一写作案例，并把批注定位、同 chunk 聚合、风险分层和调研进度转成明确的产品验收条件；PR #803 的实际合入与发布状态仍待代码平台或运行证据确认。[陈泽私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md) [开发组](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

## 零散事实

- **09-24 10:08–10:09** | 开发群 | 刘洋和陈泽根据调用次数与费用对比，决定将 DATGS 后端也切换到 GPT-6 Sol；这是团队决定和参与者给出的成本数据，本日报没有读取账单或模型配置。[开发群](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)
- **09-24 17:04、09-25 01:10–07:26** | 私聊 | 汤少坤下午因前一晚睡得较晚且太困而补觉，凌晨 01:10 又表示近几天都忙到很晚并准备睡觉；早晨揭熔阳据此问他是否只睡了约五小时。这里只能确认本人明确表达的困倦、补觉和连续晚睡，具体睡眠时长没有独立记录。[刘洋私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md) [陈泽私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md) [揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **09-24 20:51–23:16** | 与揭熔阳私聊 | 两人约定次日晚 22:00 进行 one-on-one，并计划边聊边用飞书画板整理内容。[私聊](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)

## 数据覆盖与缺口

- 采集合同下的飞书来源成功封存；项目对话与 DATGS Git 发布状态的采集仍未启用，本日报的 `complete` 只表示当前启用来源采集完成，不代表代码差异、PR 合并、部署和全天生活均被完整观察。[manifest](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/manifest.json?versionId=acab435f-6975-42ed-9c13-fcddf786cac8)
- 云文档筛选精度按小时聚合，且数据关系文档没有上一份可比快照；文档正文只能证明采集时内容，不能逐句判定为本窗口新增。[manifest](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/manifest.json?versionId=acab435f-6975-42ed-9c13-fcddf786cac8) [数据文档](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/drafts/doc_DARPA_%E9%A1%B9%E7%9B%AE%E6%95%B0%E6%8D%AE%E5%85%A8%E6%99%AF_%E6%A0%B8%E5%BF%83%E5%AE%9E%E4%BD%93_%E5%8E%9F%E5%A7%8B%E6%95%B0%E6%8D%AE%E4%B8%8E%E5%85%B3%E8%81%94%E5%85%B3%E7%B3%BB.md)
- 部分聊天文本和图片无法解析；实现、推送、部署、压力实验及 PR 状态主要来自参与者陈述。原始聊天含账号、密码与动态密钥，正式报告已脱敏，但脱敏不等于凭据已经轮换或撤销。[manifest](s3://lifekernel/data/daily_log/2026/09/24/runs/20260925T080738%2B0800/manifest.json?versionId=acab435f-6975-42ed-9c13-fcddf786cac8)
