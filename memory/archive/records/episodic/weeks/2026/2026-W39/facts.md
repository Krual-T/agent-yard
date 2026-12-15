---
type: Weekly Fact Record
title: 2026-W39 周事实记录
description: 2026-W39 七份完整日报事实的周度聚合
tags: [report, weekly, work]
status: stable
generated:
  by: lifekernel-report/2
  at: 2026-09-26T10:04:28+08:00
sources:
  - id: day-0919
    resource: /archive/records/episodic/2026/09/19/days/facts.md
  - id: day-0920
    resource: /archive/records/episodic/2026/09/20/days/facts.md
  - id: day-0921
    resource: /archive/records/episodic/2026/09/21/days/facts.md
  - id: day-0922
    resource: /archive/records/episodic/2026/09/22/days/facts.md
  - id: day-0923
    resource: /archive/records/episodic/2026/09/23/days/facts.md
  - id: day-0924
    resource: /archive/records/episodic/2026/09/24/days/facts.md
  - id: day-0925
    resource: /archive/records/episodic/2026/09/25/days/facts.md
  - id: period-baseline
    resource: /archive/records/episodic/weeks/2026/2026-W38/facts.md
    title: 2026-W38 周事实记录
x-lifekernel:
  period: week
  period_id: 2026-W39
  start: "2026-09-19T08:05:00+08:00"
  end: "2026-09-26T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
---

# 2026-W39 周事实记录

> 时间范围: 2026-09-19 08:05 ~ 2026-09-26 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-26 10:04

## 主题: 写作研究链从问题诊断推进到正向样稿和可恢复交互

### 时间线

- **09-20 10:10–23:06** | 皮书案例与 DATGS 开发组 | 汤少坤把否定表达过多、标题不凝练和中文生硬从正文问题追溯到研究、证据综合、蓝图、正文及审读返修的传播链，形成《皮书 v2 写作问题诊断与 Prompt 优化建议》，随后发布“收敛皮书研究写作链与阶段产物交付”PR #784 的说明，覆盖模型统一、阶段交接、数据分析、图表与阶段校验；代码、合入和运行效果未独立核验。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md)
- **09-21 10:32–22:57** | 写作会议与开发组 | 汤少坤参加箴研撰写会议、回看流程文档，并再次发布 PR #784 的扩展摘要，将研究、证据综合、蓝图、正文、审验、皮书分层路由、引用反馈、图表、字数检测和 DOCX 导出纳入同一重构范围；“切 qwen，v4 pro”任务当时仍未完成。[09-21 日报](/archive/records/episodic/2026/09/21/days/facts.md)
- **09-22 20:17–21:18** | 真实案例反馈 | 内参体裁改称专报；两个案例中仍有一个重复出现“而非”，两端对齐版式也被认为效果不佳。汤少坤随后发布 PR #795 的范围说明，涵盖模型分工、流式 usage、限额重试、引用与图表反馈、阶段校验和意图合同；模型配置、左对齐调整、合并与部署均未见可观察结果。[09-22 日报](/archive/records/episodic/2026/09/22/days/facts.md)
- **09-23 10:50–14:36** | 正向样稿与交付合同 | 汤少坤发布 PR #798 的说明，收敛写作合同、运行恢复与正式 DOCX 交付，并创建“箴研撰写 2026年9月23日”，记录当前版本在流畅度和直观性上明显改善，快速阅读未见明显防御性写作问题，但仍有表达可优化；该文档不是逐轮基准对比。[09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md)
- **09-24 00:51–10:18** | 会话恢复与阶段复用 | 汤少坤发布 PR #801 的说明，加入 Agent Thread 暂停、继续、放弃后新发消息、已完成写作阶段独立 Fork，以及按正文标题组织审读待办；次日又说明写作任务可从写作阶段 Fork，因而无需重复调研。[09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- **09-24 08:35–19:05** | 评分与审验体验 | 汤少坤发现来源维度对不存在的跳号扣分，认为当前评分失真；他又提出扩大正文区域、把问题改为随原文滚动的批注、按 chunk 聚合并以风险等级替代强制措辞。团队随后发布 PR #803 汇总，汤少坤关闭一份已被前序改动覆盖的重复 PR；实际合入和发布未独立核验。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- **09-25 01:03–01:06** | 调研进度 | 汤少坤指出资料调研子智能体等待约 8 分钟，写作流程的大部分等待集中在该阶段，建议提供进度条；陈泽确认该功能重要且此前遗漏。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)

### 当前状态

- 状态: 上周的端到端案例已经转化为问题诊断、连续 PR 范围说明、正向样稿反馈及暂停恢复、阶段 Fork、审读待办等交互设计；写作结果出现改善信号，但评分口径失真，代码合入、发布及固定案例复现仍未闭环。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md) [上周基线](/archive/records/episodic/weeks/2026/2026-W38/facts.md)
- 结果或产出: 问题传播链诊断文档、PR #784、#795、#798、#801 和团队汇总 PR #803 的范围说明、一份正向样稿反馈，以及批注、风险分层和调研进度的产品验收线索。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md) [09-22 日报](/archive/records/episodic/2026/09/22/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- 待跟进: 固定同一案例、模型和环境复核语言、引用、排版及阶段交接；修正评分口径后重做验收，并核对相关 PR 的真实合入和发布状态，再把批注定位、风险分层和调研进度转成明确验收条件。[09-22 日报](/archive/records/episodic/2026/09/22/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)

## 主题: 模型问题从整体替换收敛为按阶段分工

### 时间线

- **09-19 17:19–17:50** | DATGS 开发组 | 揭熔阳报告 DS 4.1 在通用、学术和专报任务的重复比较中得分最高；陈泽同时指出专报审验尚未打磨、学术审验更成熟。原始分数、耗时和审验标准未由日报复算，该团队比较不能直接当作模型选择结论。[09-19 日报](/archive/records/episodic/2026/09/19/days/facts.md)
- **09-20 14:38–18:30** | Dify 插件 | Dify 模型切换被插入为高优任务。汤少坤发布 PR #7 的说明，称通义插件已支持 DeepSeek V4.1 Flash 和 Qwen 3.8 系列；调用中又先后出现异常工具调用和语言漂移，前者有调整消息角色后的恢复陈述，后者未闭环。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md)
- **09-22 19:33–20:40** | 百炼配置排查 | 汤少坤确认 DeepSeek V4 Pro 与 V4.1 Flash 使用不同模型标识和细分配额，并报告关闭思考后仍偶发不完整思考块；问题被收敛到模型标识、配额和参数类型，但没有根因或复验结果。[09-22 日报](/archive/records/episodic/2026/09/22/days/facts.md)
- **09-23 15:32–22:46** | 个人试用与写作选择 | 汤少坤基于个人试用建议采用 GPT-6 Sol 中档，同时明确写作 Agent 不切换到 DeepSeek Flash，因为自己的测试效果不好；该决定被团队接受，但价格和效果没有独立账单或统一基准支持。[09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md)
- **09-24 10:08–10:09** | 团队后端 | 刘洋和陈泽根据调用次数与费用对比，决定 DATGS 后端也切换到 GPT-6 Sol；这是团队决定和参与者口径，模型配置及账单未由日报核验。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- **09-25 10:40–11:24** | 与刘洋私聊 | 汤少坤认为 GPT-6 Sol 在复杂任务上偏迟钝，最终选择由更强模型承担意图识别和方案规划、Sol 负责执行，不再让一个模型覆盖完整复杂任务。[09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)

### 当前状态

- 状态: 模型策略从“统一替换”转为按认知阶段分工；这回应了 DeepSeek 的语言和工具稳定性问题，也回应了 Sol 在复杂规划上的能力限制，但分工收益尚无固定任务对比结果。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)
- 结果或产出: Dify 模型插件 PR #7 的说明、写作不切 DeepSeek Flash 的决定，以及“强模型规划、Sol 执行”的模型编排原则。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)
- 待跟进: 选取复杂任务记录各阶段质量、失败类型和成本，验证分工是否优于单模型全程执行；同时固定模型标识、思考参数与配额检查，避免把配置差异误判为模型能力差异。[09-22 日报](/archive/records/episodic/2026/09/22/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)

## 主题: DARPA/RAG 从 WIP 走到可合并陈述，检索验证仍未完成

### 时间线

- **09-20 10:34–19:03** | 与刘洋私聊 | 汤少坤先说明 DARPA 对话前后端已连通，随后澄清 RAG 尚未跑通、只是代码写完；原 Go 实现据其陈述已整体重写为 Python，检索架构仍在 PostgreSQL、pgvector、BM25 或迁回既有服务之间评估。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md)
- **09-21 10:00–17:52** | 同步会与服务接入 | 汤少坤通过会议和私聊厘清文档解析服务独立运行、RAG 在分块前调用解析服务，并核对同步、异步和结果查询接口；服务拓扑得到补充，但没有端到端运行结果。[09-21 日报](/archive/records/episodic/2026/09/21/days/facts.md)
- **09-22 10:32–10:33** | 合并判断 | 刘洋询问 DARPA 后端 PR #27 和全栈 PR #3 是否合并，汤少坤明确答复仍属 WIP、暂不合并。[09-22 日报](/archive/records/episodic/2026/09/22/days/facts.md)
- **09-23 12:54–15:02** | 检索选型 | 汤少坤确认团队已经处理“一知识库一 index”的上限风险，形成有限 index 桶加 `kb_id` 过滤的理解，并在《Agentic RAG 向量检索技术选型调研》中建议优先验证 Elasticsearch/OpenSearch，只有现有 PostgreSQL 方案达到质量要求时才选择更简单实现。[09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md)
- **09-23 23:49 至 09-24 11:02** | 状态转换 | 汤少坤发布前端 PR #3 和后端 PR #27 的范围摘要并明确“可以合了”；次日刘洋称两项变更已经合入，并为 IP 部署补充 UUID 修改。实际合入范围、部署和运行效果未由代码平台或 Git 独立核验。[09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- **09-24 08:08–16:19** | 数据关系与检索路径 | 汤少坤与刘洋梳理 BAA 数据组织，形成 DARPA 项目、公告、预算与授予记录 E-R 图及数据关系说明；材料暴露稳定键、PDF 章节归属、合同筛选和预算对账限制，并把下一步收敛为比较项目入口、泛搜索及组合路径的召回与引用结果。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)

### 当前状态

- 状态: DARPA/RAG 从上周的测试机联调和本周初的“代码完成、尚未跑通”，经过服务接入梳理与 WIP 判断，转为本人可合并及刘洋已合入的陈述；检索设计更具体，但真实文档摄取、解析、权限过滤、召回、重排、引用和部署仍未形成完整验收链。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md) [上周基线](/archive/records/episodic/weeks/2026/2026-W38/facts.md)
- 结果或产出: 前后端 PR #3、#27 的可合并与已合入陈述、一份向量检索技术选型调研、一份 E-R 图和一份数据关系说明。[09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- 待跟进: 固定实际合入和部署版本，用同一组真实问题比较项目入口、泛搜索和组合路径，并验证从 PDF 解析、分块、索引、权限过滤到重排与引用的完整链路；规则清洗是否先做仍待决定。[09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)

## 主题: OCR 从无鉴权单任务服务扩展为异步、可恢复解析链

### 时间线

- **09-24 12:45–14:01** | OCR 服务核对 | 汤少坤发现 Paddle OCR 服务可从公网直接访问且没有服务端鉴权，并确认 DARPA、审验及 DATGS 衍生系统均在使用；他提出当天增加 API Key 鉴权，并明确区分 SSH 登录和服务请求鉴权。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- **09-24 15:14–15:32** | 调用方配置 | 汤少坤要求调用方通过环境变量读取 `PADDLE_OCR_API_KEY`，并向相关成员同步 Key 管理入口；原始聊天中的账号、密码和动态密钥未在正式事实中复写。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- **09-24 18:50 至 09-25 01:07** | 架构与完成声明 | 汤少坤把近似单任务运行的 PaddleX 方案扩展为异步提交、状态轮询和结果获取；其进展说明称 RAGService 使用 Redis 保存任务标识和截止时间并支持 Worker 恢复，OCR 网关使用 API Key、SQLite 与文件系统实现去重、排队、恢复、重试、限额和清理，推理层改为 HPS、Triton 与 vLLM，并根据负载实验选择两个实例、每实例并发 6。实现、推送、部署和性能数字均来自本人陈述。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)

### 当前状态

- 状态: OCR 已从一个无鉴权、近似单任务的共享服务，转向有鉴权、异步、可恢复和受资源约束的解析链；设计和完成声明具体，但调用方配置、重启恢复和真实负载表现缺少独立核验。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- 结果或产出: API Key 鉴权约定、异步 OCR 网关、可恢复 RAG Worker、新推理部署与并发参数的本人完成说明。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- 待跟进: 核对所有调用方已配置鉴权，验证服务重启后的任务恢复、过期清理和失败重试，并用真实文档负载校准排队时间、吞吐和进度估算。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)

## 主题: 南网交付推进让部署边界和产品压力显性化

### 时间线

- **09-21 20:52 至 09-22 01:01** | 开发资源与交付准备 | 团队讨论解析负载的 GPU 形态和南网交付前 Git 历史清理；汤少坤同时报告开发机磁盘长期接近满载，陈泽称已扩容 50GB，但占用率仍显示 97%，原因未确认。[09-21 日报](/archive/records/episodic/2026/09/21/days/facts.md)
- **09-23 12:39–19:58** | 南网部署认知 | 团队给出 Docker、PostgreSQL、Redis、Elasticsearch ARM64 和对象存储等部署核对项；汤少坤从“持续租户服务”的原理解转向客户环境战略部署，并开始关注技术暴露、产品可用性和竞争压力，但没有形成新的个人实施承诺。[09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md)
- **09-25 08:49–11:41** | 团队适配 | 揭熔阳发布 RAGservice 管理员初始化、达梦 DM8、登录修复及 DATGS 后端达梦适配的 PR 摘要，陈泽发布研究助手资料核验与需求澄清顺序的 PR 摘要并称已加急合入 main；均属于团队交付陈述，未独立核验。[09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)
- **09-25 21:56–22:06** | 登录恢复 | 揭熔阳称南网前端已可登录，并把此前问题归因于 YAML 中 `#` 引发的语法错误；汤少坤随后发现复制配置时遗漏了 `deepagent` 注释。恢复与根因仍是参与者陈述。[09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)

### 当前状态

- 状态: 南网交付已从环境清单推进到数据库适配和登录恢复陈述，同时暴露本地部署边界、配置复制和基础资源容量风险；产品、代码与模型暴露范围、运维责任及验收条件尚未形成可见闭环。[09-21 日报](/archive/records/episodic/2026/09/21/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)
- 结果或产出: 南网部署环境清单、达梦与登录相关 PR 摘要、一次登录恢复和配置根因陈述，以及汤少坤对客户环境部署与竞争压力的认知更新。[09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)
- 待跟进: 明确交付物、技术暴露、运维责任和验收条件；核对开发机扩容、配置真源及目标环境部署，避免手工复制和环境分叉继续制造故障。[09-21 日报](/archive/records/episodic/2026/09/21/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)

## 主题: 凭据通过聊天反复扩散，安全处置没有可见闭环

### 时间线

- **09-19 17:19** | DATGS 开发组 | 测试系统登录地址和账号口令被发送到群聊；本周证据没有撤回或轮换记录。[09-19 日报](/archive/records/episodic/2026/09/19/days/facts.md)
- **09-21 14:27–17:52** | 私聊 | DARPA 解析服务接入期间，远程主机登录凭据和多个服务入口被直接发送；正式事实未复写敏感值，凭据是否仍有效未知。[09-21 日报](/archive/records/episodic/2026/09/21/days/facts.md)
- **09-22 19:35–19:37** | 私聊 | 两项完整 DashScope API Key 被直接发送，其中一项还被对方复述；窗口内没有撤回、禁用或轮换记录。[09-22 日报](/archive/records/episodic/2026/09/22/days/facts.md)
- **09-24 12:45–15:32** | OCR 鉴权改造 | 汤少坤为原本无服务鉴权的 OCR 增加 API Key 方案，但相关管理入口及动态材料仍通过聊天交接；报告脱敏不能证明原始凭据已处置。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- **09-25 19:50** | DATGS 开发组 | 五组南网评测账号的用户名和明文密码连同登录地址被直接发到群内，形成新的凭据暴露。[09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)

### 当前状态

- 状态: 本周至少五次出现凭据、Key 或访问材料经聊天直接分发，覆盖测试系统、远程主机、DashScope、OCR 和南网评测环境；正式报告均已脱敏，但没有任何一组处置获得可见闭环。[09-19 日报](/archive/records/episodic/2026/09/19/days/facts.md) [09-21 日报](/archive/records/episodic/2026/09/21/days/facts.md) [09-22 日报](/archive/records/episodic/2026/09/22/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)
- 待跟进: 由各系统负责人确认并轮换或撤销仍有效的凭据，检查近期使用记录，并把后续交接改为受控密钥渠道；只删除报告中的秘密值不足以处理原消息风险。[09-22 日报](/archive/records/episodic/2026/09/22/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)

## 主题: 多线并行延续到深夜，one-on-one 留下框架但缺少决定记录

### 时间线

- **09-20 16:10 至 09-21 01:36** | 私聊 | 汤少坤在写作、Dify 插件和 DARPA 间频繁切换，明确表达事情多和烦躁，19:03 尚未吃饭，工作讨论延续到凌晨；他把熬夜解释为“强迫症+爱好”，并提出也许需要产品角色，但没有形成招聘决定。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md)
- **09-24 17:04 至 09-25 07:26** | 私聊 | 汤少坤因前一晚睡得较晚和困倦而补觉，凌晨又表示近几天都忙到很晚；材料只能确认连续晚睡和困倦，不能精确计算睡眠时长。[09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md)
- **09-25 11:03 至 09-26 02:51** | 与揭熔阳 one-on-one | 会前议题覆盖 API Key、对话 Fork、团队 Skill、巡检、产品 sense、新技术引入和写作协同；会面留下日历、会议和“0925 中秋”文档编辑记录，但没有妙记或逐字稿，无法恢复实际结论、负责人和期限。[09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)

### 当前状态

- 状态: 多线任务切换与深夜工作在本周重复出现，并伴随烦躁、延迟进食、困倦和补觉；one-on-one 为技术、产品、团队和客户问题留下了整理框架，但不足以证明形成决定。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)
- 待跟进: 先减少同时推进的主线，并为深夜前的停止条件留出明确边界；one-on-one 若需转成行动，应由参与者补充确认结论、负责人和期限。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)

## 遗留事项状态

- **继续 | 写作助手方案、实现与质量验收**: 本周已从流程、输入合同和案例链推进到问题诊断、正向样稿与恢复交互，但固定案例、修正后的评分口径、实际合入和业务验收仍未闭环。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md) [上周基线](/archive/records/episodic/weeks/2026/2026-W38/facts.md)
- **继续 | DARPA/RAG 完整联调与可重复部署**: 相关 PR 从 WIP 转为可合并及已合入陈述，检索设计也形成文档；真实文档端到端验收和目标环境部署仍未完成。[09-22 日报](/archive/records/episodic/2026/09/22/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md) [上周基线](/archive/records/episodic/weeks/2026/2026-W38/facts.md)
- **继续 | 图像理解、Office 附件与成果合同**: 本周只有汤少坤关于 DOC 2003 已支持的陈述，以及 PR #803 摘要中的附件工作区范围；真实 XLS、PPT、DOC、视觉内容、模型切换附件关联及调用方兼容仍无统一验收。[09-20 日报](/archive/records/episodic/2026/09/20/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md) [上周基线](/archive/records/episodic/weeks/2026/2026-W38/facts.md)
- **继续 | AI4SS、Wiki 与知识卡片边界**: 本周有 WeKnora 文档操作和 llm-wiki 调研分享记录，但没有可恢复的决定或工作台定稿；不能据此关闭上周遗留。[09-21 日报](/archive/records/episodic/2026/09/21/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [上周基线](/archive/records/episodic/weeks/2026/2026-W38/facts.md)
- **继续 | 写作测试协作机制**: 真实案例已给出负向和正向反馈，但评分体系又出现失真，固定题目、评价依据、责任人和修复复验链仍需稳定。[09-22 日报](/archive/records/episodic/2026/09/22/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-24 日报](/archive/records/episodic/2026/09/24/days/facts.md) [上周基线](/archive/records/episodic/weeks/2026/2026-W38/facts.md)
- **继续 | 发版与环境一致性**: 上周的手工部署和依赖分叉未见关闭，本周又出现磁盘扩容未反映、配置复制遗漏和目标环境登录故障；环境真源与可重复部署仍需处理。[09-21 日报](/archive/records/episodic/2026/09/21/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md) [上周基线](/archive/records/episodic/weeks/2026/2026-W38/facts.md)
- **待确认 | 颈部疼痛**: 本周日报没有新的颈部健康状态证据，不能判断此前疼痛已经恢复、持续或加重。[上周基线](/archive/records/episodic/weeks/2026/2026-W38/facts.md)

## 数据覆盖与缺口

- 七份日报均为 `stable/complete`，窗口从 2026-09-19 08:05 连续覆盖至 2026-09-26 08:05；但项目对话和 DATGS Git 在各日报中仍为未发布或 `pending-acceptance`，本周大量 PR、合入、部署、性能和故障恢复状态只来自参与者陈述。[09-19 日报](/archive/records/episodic/2026/09/19/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)
- 多场会议没有妙记或逐字稿，聊天图片未统一解析，云文档又常缺少上一份可比快照；可以确认会议、操作和采集时文档内容，不能完整恢复会议决定或逐段改动。[09-21 日报](/archive/records/episodic/2026/09/21/days/facts.md) [09-23 日报](/archive/records/episodic/2026/09/23/days/facts.md) [09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)
- 固定团队周报入口只有标题、无可用正文；因此本周没有用团队周报补充目标、负责人或验收状态。[09-25 日报](/archive/records/episodic/2026/09/25/days/facts.md)
