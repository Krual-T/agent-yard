---
type: Weekly Fact Record
title: 2026-W37 周事实记录
description: 2026-W37 七份完整日报事实的周度聚合
tags: [report, weekly, work]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:20:18+08:00"
sources:
  - id: day-0905
    resource: /archive/records/episodic/2026/09/05/days/facts.md
  - id: day-0906
    resource: /archive/records/episodic/2026/09/06/days/facts.md
  - id: day-0907
    resource: /archive/records/episodic/2026/09/07/days/facts.md
  - id: day-0908
    resource: /archive/records/episodic/2026/09/08/days/facts.md
  - id: day-0909
    resource: /archive/records/episodic/2026/09/09/days/facts.md
  - id: day-0910
    resource: /archive/records/episodic/2026/09/10/days/facts.md
  - id: day-0911
    resource: /archive/records/episodic/2026/09/11/days/facts.md
  - id: period-baseline
    resource: /archive/records/episodic/weeks/2026/2026-W36/facts.md
    title: 2026-W36 周事实记录
x-lifekernel:
  period: week
  period_id: 2026-W37
  start: "2026-09-05T08:05:00+08:00"
  end: "2026-09-12T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
---

# 2026-W37 周事实记录

> 时间范围: 2026-09-05 08:05 ~ 2026-09-12 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-14 15:30

## 主题: 写作助手从质量问题定位推进到搜索、引用和皮书能力交付

### 时间线

- **09-06 13:44–14:04** | 写作审验 | 团队确认专报经 AI 润色后仍保留过度澄清和“叠甲”表达。汤少坤将现象收敛为 Prompt 可能驱动模型频繁自我限定的假设，提出定点检查提示词；当天尚无修改和对照结果。[09-06 日报](/archive/records/episodic/2026/09/06/days/facts.md)
- **09-08 11:14–11:23** | 与陈泽私聊 | 团队决定暂缓接入 Dify Qwen3.8，把资源转向现有写作能力 1.0。汤少坤确认审验材料中的写作问题也会出现在 DeepSeek 产出，并指出赶周期形成的皮书 Skill 需要改造。[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)
- **09-08 21:44–21:46** | 与陈泽私聊 | 汤少坤明确自己正在处理写作助手的学术工具检索，并接受产品不主动暴露内部信源的约束；陈泽同步推进皮书 Skill 设计。[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)
- **09-09 11:49–22:42** | 技术设计与私聊 | 汤少坤创建《皮书学术检索与统一搜索账本技术设计》，覆盖 SQLite 搜索账本、论文身份合并、统一结果合同、citation 补全、写作 checkpoint、权限与迁移。他同时反对用无差别正则隐藏“知网、万方”等名称，要求区分内部来源暴露与用户主动表达。[09-09 日报](/archive/records/episodic/2026/09/09/days/facts.md)
- **09-09 20:54–09-10 02:13** | 皮书上线讨论与模型测试 | 陈泽询问皮书能否次日上线，汤少坤说明 Skill 尚待修改、效果需要验证。测试随后暴露 DeepSeek V4.1 Flash 偶发英文输出和 GLM 图像工具配置问题，模型稳定性进入上线验收范围。[09-09 日报](/archive/records/episodic/2026/09/09/days/facts.md)
- **09-10 16:46–22:05** | DATGS 开发组 | 汤少坤先后发布 PR #752、#754、#756，分别覆盖统一搜索与写作运行时合同、Web Reader 与引用校验、皮书写作和审验质量。发布记录没有独立 Git 证据确认差异、合并与部署。[09-10 日报](/archive/records/episodic/2026/09/10/days/facts.md)
- **09-10 17:00–19:30** | 模型比较 | 汤少坤按内容覆盖、长度和速度比较 DeepSeek 与 GLM 的同类输出，随后确认继续使用 DeepSeek V4.1 Flash；此前偶发英文输出的问题仍因样本不足而无法关闭。[09-10 日报](/archive/records/episodic/2026/09/10/days/facts.md)
- **09-10 11:00–09-11 00:00** | 写作链路联调 | 汤少坤复现任务实际结束但页面持续显示运行中的问题，并指出 develop 环境 Web Reader 异常。刘洋随后发布前端 PR #1167，说明修正停止与恢复状态、子任务展示和搜索工具中文名称；目标环境复验尚未记录。[09-10 日报](/archive/records/episodic/2026/09/10/days/facts.md)
- **09-11 11:00–23:45** | 出差期间反馈与修复 | 汤少坤在无锡出差当天继续查看皮书材料，指出转发参考项目缺少具体反馈；刘洋转述王震宇可能希望增加公文写作体裁。汤少坤同日响应线上文件名问题并发布 PR #761，实际改动和环境状态缺少 Git 信源核验。[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)

### 当前状态

- 状态: 写作助手已从上周的统一 Runtime 和前端骨架，推进到搜索账本、学术来源、citation、皮书方法和状态展示等成套改动。技术输出增长很快，质量验收仍分散在截图、口头反馈和单次测试中，缺少固定样本、版本与完整结果记录。[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)[09-09 日报](/archive/records/episodic/2026/09/09/days/facts.md)[09-10 日报](/archive/records/episodic/2026/09/10/days/facts.md)[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W36/facts.md)
- 结果或产出: 一份统一搜索账本技术设计，PR #752、#754、#756、#761 的发布记录，一组模型比较观察，以及对“内部信源隐藏”和“用户原始表达保留”的边界判断。[09-09 日报](/archive/records/episodic/2026/09/09/days/facts.md)[09-10 日报](/archive/records/episodic/2026/09/10/days/facts.md)[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)
- 待跟进: 固定前后端版本、测试入口和代表性皮书题目；由业务人员提供样例与评价依据，开发侧记录输出、问题、修复和复验；完成搜索账本、citation、任务状态、Web Reader 和新增体裁的端到端验收。[09-10 日报](/archive/records/episodic/2026/09/10/days/facts.md)[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)

## 主题: 图像理解从评审设计进入 PR，附件与成果路径暴露新的合同问题

### 时间线

- **09-07 10:43–16:34** | 需求与技术评审 | 汤少坤起初担心 PPTX 上传会制造编辑能力预期，确认真实需求后与陈泽决定将 PPTX 和图片支持拆成两个 PR。评审同时明确 GLM 主调用、DeepSeek 单级回退、非法输入失败闭合、路径脱敏、附件能力感知和授权测试等发布边界；模型计费口径仍待统一。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)
- **09-07 21:37** | DATGS 开发组 | 汤少坤发布 PR #741《新增 Agent 图片理解与多模态回退能力》，并向前端提出图片粘贴与上传入口需求。当前周报没有项目 Git 证据独立确认实现与测试完成度。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)
- **09-08 10:16–15:00** | 附件联调 | 潘孝权提醒下载附件 PR 存在冲突，汤少坤随后声明已经处理；他继续检查空沙箱和 PDF 在任务视窗中的展示，尚未形成正式缺陷结论。[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)
- **09-08 22:32–09-09 01:18** | DATGS 开发组 | 团队把“成果路径”问题澄清为用户产物应进入顶层成果域，现有记录没有修复结果。陈泽同时报告 `view_image` 容易在 60 秒超时，并接手排查 GLM 推理配置。[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)

### 当前状态

- 状态: 图像理解已有设计边界和后端 PR；后续风险集中在计费配置、模型超时、工具失败投影、授权提示、前端图片入口及成果目录合同。PPTX 已被明确拆为独立范围。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)
- 结果或产出: PR #741 的发布记录、一轮技术设计更正，以及对图片、PPTX、附件展示和成果路径的范围划分。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)
- 待跟进: 统一模型与价格配置；在授权、非法格式、损坏图片、超时回退和路径脱敏场景复验 `view_image`；确认图片入口和顶层成果路径；保持 PPTX 转换与图片理解的独立验收。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)

## 主题: AI4SS 产品理解从入口争议推进到场景和路径模型

### 时间线

- **09-05 11:21–13:23** | 与陈泽私聊、云文档 | 汤少坤质疑工作台左侧八个对话入口的呈现，随后创建并分享《AI4SS 研究工作台 UI 简化方案》。文档只有章节标题可读，尚无评审结论。[09-05 日报](/archive/records/episodic/2026/09/05/days/facts.md)
- **09-07 09:00** | DATGS 开发组 | 揭熔阳发布 PR #738 的说明，称 AI4SS 统一为研究领域、研究项目、研究任务三层，并按研究项目共享 Sandbox；该项属于团队发布记录。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)
- **09-07 14:44–22:55** | 产品讨论、会议与个人笔记 | 汤少坤将入口问题拆成冷启动、正常推进和补充材料三个场景，并提出用项目 goal 或意图识别组织路径。会后他确认八项入口用于进入专门功能，要求今后继续参与相关会议，并记录主要矛盾、最短操作步长、功能边界和性价比等产品判断原则。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)
- **09-08 11:22–18:10** | 与陈泽私聊、AI4SS 会议 | 汤少坤上午说明自己暂时插不上 AI4SS 的手，随后参加“引领 AI4SS”会议并编辑研究任务字段文档；现有妙记只有关键词，无法恢复他的具体贡献或会议决定。[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)

### 当前状态

- 状态: 上周识别出的研究域、项目、任务和 Sandbox 语义冲突已有团队 PR 说明；汤少坤进一步把 UI 争议改写为用户场景和引导路径问题。产品理解明显加深，具体工作台方案、入口呈现和个人开发责任仍未定稿。[09-05 日报](/archive/records/episodic/2026/09/05/days/facts.md)[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W36/facts.md)
- 结果或产出: 一份 UI 简化方案、三类使用场景、一组产品判断原则，以及继续参与 AI4SS 讨论的明确意愿。[09-05 日报](/archive/records/episodic/2026/09/05/days/facts.md)[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)
- 待跟进: 用冷启动、正常推进和补充材料三个场景评审工作台；明确项目 goal、阶段识别、能力入口、材料回流和用户确认点；再确定汤少坤承担的开发边界。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)

## 主题: 工程方法开始强调轻量设计与兼容边界

### 时间线

- **09-05 10:38–10:50** | 与陈泽私聊 | 汤少坤决定在新模块开发前编写轻量技术设计，记录接口、状态、伪代码和必要图示，目标是把已有思考显式化，同时避免照搬过重的传统详细设计流程。[09-05 日报](/archive/records/episodic/2026/09/05/days/facts.md)
- **09-06 16:48–22:34** | 云文档与分享 | 汤少坤创建 Codex 上下文管理笔记和新模型 Skills／提示词资料译文，并把后者分享给陈泽；本周没有证据显示这些材料已经形成系统改造决定。[09-06 日报](/archive/records/episodic/2026/09/06/days/facts.md)
- **09-07 17:33–22:04** | DATGS 开发组 | 团队决定文件夹版本名去掉日期，版本历史交给 Git 或 CHANGELOG；剩余 Sandbox 目录中文化继续按旧会话、Skill 和 Prompt 兼容风险分步处理，不扩大为当日强制改造。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)

### 当前状态

- 状态: 轻量技术设计已成为汤少坤的明确工作方法；稳定命名和兼容优先的判断也进入实际工程讨论。统一模板和跨项目效果尚未经过多次真实开发验证。[09-05 日报](/archive/records/episodic/2026/09/05/days/facts.md)[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)
- 结果或产出: 一项轻量设计流程决定、两份 Agent 研究资料，以及文件夹稳定命名和目录中文化分步推进的工程取舍。[09-05 日报](/archive/records/episodic/2026/09/05/days/facts.md)[09-06 日报](/archive/records/episodic/2026/09/06/days/facts.md)[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)
- 待跟进: 在后续真实模块中保留能改变实现判断的接口、状态与失败边界，观察文档是否减少返工；仅在具备用户价值和完整迁移范围时继续目录中文化。[09-05 日报](/archive/records/episodic/2026/09/05/days/facts.md)[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)

## 主题: 测试协作在周末前完成责任澄清，个人节奏出现健康约束

### 时间线

- **09-09 10:10–10:36** | 与陈泽私聊 | 汤少坤确认周五将随老师前往无锡出差。[09-09 日报](/archive/records/episodic/2026/09/09/days/facts.md)
- **09-11 23:30–09-12 00:10** | 与陈泽私聊 | 汤少坤发现写作子智能体实际使用 Codex，并指出自己没有看到完整测试记录。他强调持续要求测试，却只看到少量结果；陈泽确认撰写由刘洋负责，计划下周接手组织推进，并给出中午前更新、下午测试、16:00 汇总、晚上修复的节奏。[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)
- **09-12 00:20–00:30** | 与陈泽私聊 | 汤少坤希望业务人员提供题目和评价，自己直接测试并在群内接收反馈，减少追催。他提出由社科人员维护 rubric、多个开发者产出和修复的分布式协作设想，同时接受业务反馈与工程修复节奏不完全对称的限制。[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)
- **09-12 00:34–00:36** | 与陈泽私聊 | 汤少坤记录颈部已疼痛三天，右侧延伸到后脑勺；聊天中的他人判断不构成医学诊断。[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)

### 当前状态

- 状态: 写作测试的组织责任和候选日内节奏已经明确，执行效果仍待观察。出差和持续到午夜后的沟通与开发同时出现，身体状态已成为下一阶段安排需要考虑的现实边界。[09-09 日报](/archive/records/episodic/2026/09/09/days/facts.md)[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)
- 结果或产出: 一套可讨论的测试协作机制，以及一条明确的健康状态记录。[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)
- 待跟进: 由陈泽和刘洋落实测试组织入口，业务人员提供题目与评价依据，汤少坤负责复现和修复范围内的技术闭环；颈部疼痛若持续、加重或伴随其他不适，应及时就医。[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)

## 遗留事项状态

- **继续 | 写作助手方案与实现**: 上周的统一 Runtime 已延伸到搜索账本、引用、皮书方法和前端状态修复，技术范围基本成形；完整长会话、同版本部署和业务质量验收仍未闭环。[09-09 日报](/archive/records/episodic/2026/09/09/days/facts.md)[09-10 日报](/archive/records/episodic/2026/09/10/days/facts.md)[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W36/facts.md)
- **继续 | 图像理解**: 上周评审稿已推进到 PR #741，并新增前端图片入口、计费、超时、失败投影和成果路径等待验收项。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W36/facts.md)
- **继续 | AI4SS 对象关系与工作台**: 团队发布三层模型和项目级 Sandbox 的 PR 说明，汤少坤完成场景化理解；工作台交互和个人责任仍待定稿。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W36/facts.md)
- **待确认 | main 发版、数据库同步与环境一致性**: 本周多个 PR、前端修复和参与者完成声明均缺同版本部署与环境复验；现有日报未提供足够证据确认上周部署断点已关闭。[09-10 日报](/archive/records/episodic/2026/09/10/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W36/facts.md)

## 数据覆盖与缺口

- 七份日报均为 `stable/complete`，但来源配置尚未正式启用项目证据，本周各日的事实主要来自飞书，没有 LifeKernel 对话、DATGS 对话或 DATGS Git。PR 差异、合并、部署和测试状态大量依赖参与者陈述。[09-05 日报](/archive/records/episodic/2026/09/05/days/facts.md)[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)
- 多场日历会议缺少可读妙记或结论，云文档也常缺少前后版本，因此周报只保留能够从日报事实确认的决定、产出和状态变化。[09-07 日报](/archive/records/episodic/2026/09/07/days/facts.md)[09-08 日报](/archive/records/episodic/2026/09/08/days/facts.md)[09-09 日报](/archive/records/episodic/2026/09/09/days/facts.md)[09-11 日报](/archive/records/episodic/2026/09/11/days/facts.md)
