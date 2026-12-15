---
type: Weekly Fact Record
title: 2026-W38 周事实记录
description: 2026-W38 七份完整日报事实的周度聚合
tags: [report, weekly, work]
status: stable
generated:
  by: lifekernel-report/2
  at: 2026-09-19T10:03:32+08:00
sources:
  - id: day-0912
    resource: /archive/records/episodic/2026/09/12/days/facts.md
  - id: day-0913
    resource: /archive/records/episodic/2026/09/13/days/facts.md
  - id: day-0914
    resource: /archive/records/episodic/2026/09/14/days/facts.md
  - id: day-0915
    resource: /archive/records/episodic/2026/09/15/days/facts.md
  - id: day-0916
    resource: /archive/records/episodic/2026/09/16/days/facts.md
  - id: day-0917
    resource: /archive/records/episodic/2026/09/17/days/facts.md
  - id: day-0918
    resource: /archive/records/episodic/2026/09/18/days/facts.md
  - id: period-baseline
    resource: /archive/records/episodic/weeks/2026/2026-W37/facts.md
    title: 2026-W37 周事实记录
x-lifekernel:
  period: week
  period_id: 2026-W38
  start: "2026-09-12T08:05:00+08:00"
  end: "2026-09-19T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
---

# 2026-W38 周事实记录

> 时间范围: 2026-09-12 08:05 ~ 2026-09-19 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-19 10:03

## 主题: 写作助手从功能交付转入流程、质量和端到端案例验证

### 时间线

- **09-12 11:17** | DATGS 开发组 | 汤少坤发布[修复管理员可见写作任务无法访问](/archive/records/episodic/2026/09/12/days/facts.md)（PR #763）的说明，把直属下级任务访问、超级管理员范围、任务 owner 与操作 actor、继续任务准入纳入同一修复范围；本周证据没有独立核验代码、合入或环境效果。[09-12 日报](/archive/records/episodic/2026/09/12/days/facts.md)
- **09-14 14:10–21:18** | 写作协作 | 汤少坤与刘洋把下一阶段重点从新增功能转向团队实际使用、撰写结果复测和体验问题修复，并补充返回主页、子智能体展开和名称展示等具体问题；公文体裁是否真实需要、DARPA 问答复用 API 还是裁剪代码均未定。[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)
- **09-15 11:23–20:02** | 流程与界面 | 汤少坤创建《DATGS 智能撰写：写作流程、Prompt 与体裁 Skill》，采集时已形成九阶段流程及不同体裁的输入、产物和边界；他同时把 UI 关注点收敛为人机协同、多智能体协作、中间产物展示，以及兼顾 Agent 使用和人类阅读的产物结构。[09-15 日报](/archive/records/episodic/2026/09/15/days/facts.md)
- **09-15 22:38–23:00** | 质量复测 | 评测材料把问题细化为汉语逻辑、AI 化表达、防御性写作、中英文标注、立场视角和标题失真等类别。汤少坤提出删除 Prompt 中防御性写作反例后复测的假设；本周没有该对照实验结果。[09-15 日报](/archive/records/episodic/2026/09/15/days/facts.md)
- **09-16 14:39–16:39** | 意图合同 | 汤少坤创建《写作意图确认说明》，审阅者提出复合任务和资料、论证时间范围两项输入合同问题；当前证据没有最终处理结论。[09-16 日报](/archive/records/episodic/2026/09/16/days/facts.md)
- **09-17 11:16–20:11** | 入口与 Prompt 分层 | 汤少坤交接“写作意图”命名、决策卡片连续性、研究方案出现时机等入口体验意见，并提出“角色基础 Prompt + 共享规则 + genre Prompt + 已解析 Skill”的分层及回退加载设想；提问工具暂缓修改，Prompt 与 Skill 的最终职责仍未统一。[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)
- **09-17 17:58–21:42** | 皮书审阅 | 皮书方案出现本人编辑记录，写作总流程收到有关问题重要性、证据尺度、竞争解释、方法边界、研究报告声线和交付检查的成组审阅意见；精确修改差异及采纳结果未获核验。[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)
- **09-18 22:26–23:04** | 端到端案例 | 汤少坤创建大纲智能体、皮书 v2 及“全球 AI 治理与大国博弈”案例链，覆盖写作意图、宏观调研、研究方案、六路深调、证据综合、蓝图、初稿、审读和返修。审读已指出主题弱化、反向论证不足、绝对判断和范畴混用；返修关闭了部分意见，但“第一次”等表述仍未完全解决。[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)

### 当前状态

- 状态: 写作助手已从上周的搜索、引用和皮书能力交付，推进到流程文档、输入合同、真实问题分类及一套可检查的端到端案例；功能链更完整，但人工目标、固定样例和质量验收口径仍未闭环。[09-15 日报](/archive/records/episodic/2026/09/15/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W37/facts.md)
- 结果或产出: 跨角色访问 PR 说明、写作流程与意图确认文档、评测问题分类、入口体验 Note、Prompt／Skill 分层设想，以及从意图到返修的皮书案例链。[09-12 日报](/archive/records/episodic/2026/09/12/days/facts.md)[09-15 日报](/archive/records/episodic/2026/09/15/days/facts.md)[09-16 日报](/archive/records/episodic/2026/09/16/days/facts.md)[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)
- 待跟进: 用固定主题和同版本环境验证 Prompt 调整；明确复合任务、时间范围、体裁 Prompt 与 Skill 的合同；由业务评审者核对案例返修是否关闭主题、证据和措辞问题，而不是以文档链完整代替质量通过。[09-15 日报](/archive/records/episodic/2026/09/15/days/facts.md)[09-16 日报](/archive/records/episodic/2026/09/16/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)

## 主题: DARPA 与 RAG 从接手评估快速推进到 PR 和测试机联调

### 时间线

- **09-14 14:23–14:25** | 前期讨论 | 汤少坤与刘洋讨论 DARPA 问答所需的云端数据库读取和输出定制，尚未决定复用 DATGS API 还是裁剪代码。[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)
- **09-16 14:54–21:17** | 接手与首批交付 | 刘洋把 RAG 评估交给汤少坤，希望国庆前形成效果；汤少坤随后发送后端异步改造 PR #25 和机构分析页修复 PR #1 的说明，并请刘洋继续验证。ERI 数据范围仍只有初步答复。[09-16 日报](/archive/records/episodic/2026/09/16/days/facts.md)
- **09-17 10:01–10:37** | 合入陈述 | 汤少坤先说明迁移接近完成但尚未测试，随后按刘洋建议做简单页面检查并回复“merged”；消息未明确合入对象，也没有代码平台或完整验收记录。[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)
- **09-17 10:59–15:35** | 范围收敛 | 两人把业务范围优先收敛到 BAA，并同意删除效果一般且已弃用的旧 Agent 模块；业务背景附件完成交接，但删除结果和完整业务方案均未见证据。[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)
- **09-17 19:46–22:29** | 对话前端 | 汤少坤参考 DATGS 改造 DARPA 对话前端，在技术栈差异风险提示后给出“跑通”反馈；截图未解析，不能升级为 RAG 全链路或部署验收。[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)
- **09-18 11:14–11:35** | Agent 交付 | 汤少坤把近期目标收敛为先用 10–20 个 BAA 跑通数据组织，再讨论检索、Prompt 与 Skill，并发送前端 PR #2、后端 PR #26；他说明 WeKnora 只开发了一半并暂停，等待刘洋验证当前工程。[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)
- **09-18 14:58–18:51** | 环境交接与第二轮 PR | 汤少坤通过私聊移交运行配置，随后与刘洋处理异步后端页面报错、中文 schema 卡片适配和部署失败；17:40 有重启陈述，18:51 又发送前端 PR #3、后端 PR #27，覆盖工具执行展示、会话交互、RAG／FAQ、可恢复事件、权限和迁移。[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)
- **09-18 20:18 至 09-19 00:07** | 部署与展示 | `/agent` 因未自动部署而无法访问，当前流程仍依赖手工编译、传包和服务器操作；相关改动只确认在测试机生效，阶段产物展示范围仍在协调。[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)

### 当前状态

- 状态: DARPA/RAG 在三天内从任务接手推进到异步改造、Agent/工作区、RAG/FAQ、会话交互等多份 PR 和测试机展示；速度快，但线上曾启动失败，自动部署、完整联调、实际合入对象和正式环境状态均未闭环。[09-16 日报](/archive/records/episodic/2026/09/16/days/facts.md)[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)
- 结果或产出: 前后端 PR #1、#2、#3、#25、#26、#27 的发布记录，BAA 优先和 10–20 个样本的初始验证范围，旧 Agent 模块删除同意，以及测试机上的运行反馈。[09-16 日报](/archive/records/episodic/2026/09/16/days/facts.md)[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)
- 待跟进: 固定实际合入版本，验证重启后从 BAA 摄取、检索到 Agent 回答和页面展示的完整链路；完成可重复部署并确认各页面兼容性；对私聊移交的环境凭据核对有效性并在必要时轮换。[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)

## 主题: 附件与多模态能力开始按格式、工具和关联合同拆分

### 时间线

- **09-13 11:03** | 团队多模态交付 | 陈泽发布 PR #757 的说明，覆盖 1–4 张图片联合观察、路径与格式校验、视觉 token 估算及绘图“导出—检查—修复—复验”闭环；该项属于团队交付，不能归因给汤少坤。[09-13 日报](/archive/records/episodic/2026/09/13/days/facts.md)
- **09-14 16:05–18:04** | Office 格式分流 | 汤少坤否定把 PPT 统一转 PDF 的简单路径，并发布[支持 XLS 和 PowerPoint 附件解析](/archive/records/episodic/2026/09/14/days/facts.md)（PR #766）：旧 XLS 使用 xlrd，旧 PPT 先转临时 PPTX，再交给结构解析；视觉内容只给 warning。合入、部署及真实文件效果尚未独立核验。[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)
- **09-14 15:13–15:15** | 附件关联缺陷 | 潘孝权报告上传附件仍绑定 `thread_id`，切换模型后发生失配；汤少坤认可需要改代码。实际修复结果本周未出现。[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)
- **09-15 15:01–15:15** | 图片接口取舍 | 在陈泽发布多模态子智能体 PR 说明后，汤少坤追问 `spawn_agent.image_paths` 的必要性，双方决定倾向删除该参数并保留图片工具入口；当日仍只有明确决定。[09-15 日报](/archive/records/episodic/2026/09/15/days/facts.md)
- **09-16 14:15** | 接口简化 PR | 汤少坤发布[简化子智能体委派与图片工具合同](/archive/records/episodic/2026/09/16/days/facts.md)（PR #770）的说明，移除历史图片路径参数和图片输入中间件，改为子智能体消费工具返回图片，并区分 `view_image` 与 `image_reader`；评审和调用方适配尚待核验。[09-16 日报](/archive/records/episodic/2026/09/16/days/facts.md)
- **09-18 21:55** | 部署配套 | 汤少坤与潘孝权确认测试机执行了审验文档转换器安装脚本，并提醒 main 合入后也需执行；这只证明安装交流，不证明 Office 解析已完成端到端验收。[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)

### 当前状态

- 状态: 上周宽泛的“图片理解和 PPTX 支持”已经拆成多图片观察、Office 文本与结构解析、图片工具合同、附件线程关联和部署依赖等独立问题；接口边界更清楚，但真实文件、模型切换和调用方兼容仍缺统一验收。[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)[09-16 日报](/archive/records/episodic/2026/09/16/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W37/facts.md)
- 结果或产出: 团队多图片 PR 说明、汤少坤的 Office 解析 PR #766、图片工具合同 PR #770，以及附件关联缺陷的明确复现线索。[09-13 日报](/archive/records/episodic/2026/09/13/days/facts.md)[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)[09-16 日报](/archive/records/episodic/2026/09/16/days/facts.md)
- 待跟进: 用真实 XLS/XLSX/PPT/PPTX、含视觉内容文件、损坏输入和模型切换场景验证解析与附件关联；核对 PR #770 的调用方适配；把转换器安装纳入可重复部署而非人工提醒。[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)[09-16 日报](/archive/records/episodic/2026/09/16/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)

## 主题: 工程治理形成产出，但发布环境的一致性风险进一步显性化

### 时间线

- **09-14 17:48** | DATGS 开发组 | 汤少坤发布[建立测试治理与行为追溯体系](/archive/records/episodic/2026/09/14/days/facts.md)（PR #765）的说明，覆盖测试规则检查、变更影响分析、质量门禁、Git Hooks 及业务行为与测试证据关联；本周没有代码差异、合入或运行效果核验。[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)
- **09-17 08:59–11:02** | 写作域团队交付 | 刘洋发布前端 PR #1175 和后端 PR #773，分别处理写作版式、执行明细、批注、参考文献和任务名真源；汤少坤澄清“页签带智能体名”的实际实现与预期不一致，收到的 PR review 请求未见结果。[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)
- **09-17 20:58–23:05** | 状态合同与搜索服务 | 揭熔阳报告网页读取成功状态从 `success` 变为 `read`、前端仍只接受 `success` 或 `ok` 的合同错位，并发布独立网页搜索服务 PR #774；两项属于团队问题与交付，未形成汤少坤的个人完成项。[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)
- **09-18 17:30–20:53** | 部署暴露 | DARPA 本地正常而线上启动失败，重启后又因没有自动部署导致 `/agent` 不可访问；当前发布依赖手工编译、传包和服务器操作。[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)
- **09-18 18:58 至 09-19 04:17** | 团队集中交付与依赖分叉 | 团队发布 OCR、搜索服务、综合上线和旧助手清理等 PR 摘要；随后潘孝权报告线上与测试环境 `uv.lock` 不一致并造成部分 bug，团队尚未决定锁文件是否进入版本控制及如何统一部署来源。[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)

### 当前状态

- 状态: 测试治理已有 PR 设计，团队交付密集，但成功状态、自动部署和依赖锁文件均出现跨组件或跨环境不一致。上周“main 发版、数据库同步与环境一致性”遗留没有关闭，本周新增了实际故障和部署失败证据。[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W37/facts.md)
- 结果或产出: PR #765 的测试治理说明、写作前后端团队 PR 摘要、独立搜索服务说明，以及三个具体运行风险线索：状态值错位、手工部署、锁文件分叉。[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)
- 待跟进: 决定依赖锁文件的唯一真源和更新流程，统一成功状态合同，建立可重复部署与目标环境复验；再用 PR #765 的行为追溯机制证明关键改动实际生效。[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)

## 遗留事项状态

- **继续 | 写作助手方案、实现与质量验收**: 技术范围已推进为流程、输入合同和端到端案例，真实质量评审开始出现；固定样例、同版本复测和业务验收仍未闭环。[09-15 日报](/archive/records/episodic/2026/09/15/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W37/facts.md)
- **继续 | 图像理解、Office 附件与成果合同**: 多图片、Office 解析和子智能体图片工具已拆分推进，附件 `thread_id` 失配、真实文件效果和部署配套仍待验证。[09-13 日报](/archive/records/episodic/2026/09/13/days/facts.md)[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)[09-16 日报](/archive/records/episodic/2026/09/16/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W37/facts.md)
- **继续 | AI4SS、Wiki 与知识卡片边界**: 本周只有 OKF、WeKnora、知识卡片和研究空间材料的浏览与交流，未形成选型或工作台定稿；WeKnora 在 DARPA 侧仅完成一半后暂停，不能视为 AI4SS 遗留已经解决。[09-15 日报](/archive/records/episodic/2026/09/15/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W37/facts.md)
- **继续 | 写作测试协作机制**: 本周已有评测文档、成组审阅意见和端到端案例，说明真实测试开始推进；固定题目、评价依据、责任人和修复复验链仍需稳定下来。[09-15 日报](/archive/records/episodic/2026/09/15/days/facts.md)[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W37/facts.md)
- **待确认 | 颈部疼痛**: 本周日报没有新的健康状态证据，不能判断上周记录的疼痛已经恢复、持续或加重。[上周基线](/archive/records/episodic/weeks/2026/2026-W37/facts.md)

## 数据覆盖与缺口

- 七份日报均为 `stable/complete`，时间窗口连续；但项目证据来源仍未启用，本周事实主要来自飞书，没有 LifeKernel 对话、DATGS 对话或 DATGS Git。PR 差异、合入、部署和运行状态仍大量依赖参与者陈述。[09-12 日报](/archive/records/episodic/2026/09/12/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)
- 多场日历会议缺少逐字稿，聊天截图多未解析，云文档常缺少上一可比快照；本周可以确认流程产物和参与者陈述，但不能完整恢复会议决定、精确 UI 状态或文档逐段改动。[09-14 日报](/archive/records/episodic/2026/09/14/days/facts.md)[09-17 日报](/archive/records/episodic/2026/09/17/days/facts.md)[09-18 日报](/archive/records/episodic/2026/09/18/days/facts.md)
