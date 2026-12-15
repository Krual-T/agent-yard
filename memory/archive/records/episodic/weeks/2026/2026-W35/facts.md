---
type: Weekly Fact Record
title: 2026-W35 周事实记录
description: 2026-W35 七份完整日报事实的周度聚合
tags: [report, weekly, work]
status: stable
generated:
  by: lifekernel-report/2
  at: 2026-08-29T10:04:26+08:00
sources:
  - id: day-0822
    resource: /archive/records/episodic/2026/08/22/days/facts.md
  - id: day-0823
    resource: /archive/records/episodic/2026/08/23/days/facts.md
  - id: day-0824
    resource: /archive/records/episodic/2026/08/24/days/facts.md
  - id: day-0825
    resource: /archive/records/episodic/2026/08/25/days/facts.md
  - id: day-0826
    resource: /archive/records/episodic/2026/08/26/days/facts.md
  - id: day-0827
    resource: /archive/records/episodic/2026/08/27/days/facts.md
  - id: day-0828
    resource: /archive/records/episodic/2026/08/28/days/facts.md
  - id: period-baseline
    resource: /archive/records/episodic/weeks/2026/2026-W34/facts.md
    title: 2026-W34 周事实记录
x-lifekernel:
  period: week
  period_id: 2026-W35
  start: 2026-08-22T08:05:00+08:00
  end: 2026-08-29T08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
---

# 2026-W35 周事实记录

> 时间范围: 2026-08-22 08:05 ~ 2026-08-29 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-08-29 10:04

## 主题: 写作助手从阶段合同和首版集成转向统一 Agent Runtime 重构

### 时间线

- **08-22 10:38–12:30** | 写作 V6 文档、与刘洋私聊 | 汤少坤先把宏观调研定义为总规划前的快速范围界定，产出议题与证据地图；随后把原单一规划职责拆为证据前 `research_plan.md` 与证据后 `writing_blueprint.md` 两个独立阶段，明确 G2 只确认主导问题、角度、范围和证据要求，证据导致目的、角度、立场或范围实质变化时才重新请求用户确认。两份阶段合同均已发给刘洋，但当天没有真实任务验证或代码集成结果。[08-22 日报](/archive/records/episodic/2026/08/22/days/facts.md)
- **08-24 17:03–17:13** | DATGS 开发组 | 汤少坤说明周末已经把写作助手内容同步给刘洋，陈泽如需跟进可再开会；这形成了可见交接，但没有证明首版 bug、UI、Prompt 或整体流程已经验收完成。[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)
- **08-25 15:31–15:58** | DATGS 开发组 | 刘洋明确报告：已按汤少坤的 Prompt 和反馈修改一轮，仍在修计划过程 bug，数据库正迁移到 `public`，整体尚未跑通；当时给出的目标是 2026-08-26 晚，原首版范围为通用报告和专报，陈泽随后提出增加皮书报告但未获得可见确认。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)
- **08-25 20:58–21:04** | 与刘洋私聊、视频会议 | 汤少坤重新追问为何放弃严格 workflow、改由 main agent 调度；刘洋以旧 workflow 写作质量、重复搜索、Token 浪费和章节上下文不足解释，两人随即通话，但会议没有正文，最终架构结论不可恢复。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)
- **08-26 14:19–14:20** | Release/0828 快照、飞书任务 | 约定的当晚验收点没有获得完成证据；Release 当前快照仍把写作 MVP、通用/专报/皮书、配置权限、首版 bug、整体流程、UI 和 Prompt 修改列为未完成，汤少坤另有一项未完成的“Research，证据驱动调研”任务。该文档没有可比快照，不能确定每项何时形成或变化。[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)
- **08-27 12:20** | DATGS 开发组 | 刘洋发布写作后端 PR #711 和前端 PR #1132，作者陈述覆盖意图澄清、研究计划、深度调研、证据综合、全文写作五阶段，以及前端看板、计划审阅、确认卡和执行历史；PR 消息只证明产出形成，不证明合入或验收。[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)
- **08-27 15:05–15:24** | 与刘洋私聊 | 汤少坤在集成对话中表示后端已经合入、测试环境无需着急；前端仍需从周分支进入 `develop`。双方同时确认数据库只改了 test，生产应由 `main` 部署时通过 Alembic 迁移，这只是流程说明，不是生产迁移已经执行。[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)
- **08-27 16:03–16:33** | 与刘洋私聊 | 一份参与者诊断材料指出，共享数据库下关闭写作功能的后端可能扫描并取消其他后端的改稿任务；刘洋判断是自己一侧的 bug，计划下次 PR 处理，但当天没有独立复现、修复编号或验证结果。[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)
- **08-27 20:19** | DATGS 开发组 | 刘洋继续发布后端 PR #714 和前端 PR #1133，作者陈述修复成稿正文不可见、任务详情 500、对话改稿、字数、导出和执行时序，并把 27 张写作表接入部署流水线；本周窗口没有汤少坤确认这两项 PR 已合入或验收。[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)
- **08-28 10:06–16:20** | 与刘洋私聊 | 测试机旧代码门禁被指会误杀其他新任务。汤少坤关闭一台旧环境后当次任务恢复，但下午再次失败；随后确认最新前后端提交仍在 `feat/write-v6-20260818`，此前只查看 `develop`，说明多台环境、分支和版本没有同步闭环。[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)
- **08-28 16:43–17:03** | DATGS 开发组、与刘洋私聊 | 刘洋公开给出“少坤修改后端、我适配前端”的分工及“下周二左右”的估期；汤少坤通过通话继续核对 `resume/cancel/events` 等现有接口。这是刘洋公开陈述并获陈泽接受的分工，不等于双方分别完成承诺。[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)
- **08-28 22:55–08-29 01:11** | 重构计划、与刘洋私聊 | 汤少坤创建《DATGS 写作 Assistant 统一 Agent Runtime 重构计划》，提出统一阶段中间件与中断、中文 Workspace、正文 checkpoint/Blob、27 张业务表收敛为三张表、两阶段迁移与测试验收，并明确不兼容、不迁移旧写作任务；随后给刘洋一版最多 24 个接口的前端合同，要求移除旧写作专用 workflow、resume、events、execution、retry 和独立确认接口。双方约定次日上午对齐，第一波先改运行时与接口，第二波再改 Prompt；实际代码仍待检查和测试。[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)

### 当前状态

- 状态: 推进中；相较上周的五字段意图合同和 V6 机制问题，本周补齐了宏观调研、研究计划和写作蓝图合同，出现了可运行首版及两轮修复 PR，但集成故障暴露出专用流程、共享数据库任务归属、分支和测试环境不同步等结构性问题，期末已转向统一 Agent Runtime 重构，尚未完成代码、迁移与端到端验收。[08-22 日报](/archive/records/episodic/2026/08/22/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W34/facts.md)
- 结果或产出: 汤少坤形成宏观调研合同、双智能体规划链路、统一 Runtime 重构计划和前端 API 合同；刘洋形成写作前后端首版与成稿态修复 PR。团队获得了更清晰的阶段、数据、API 和前后端协作边界，但“PR 已形成”“后端在集成对话中称已合入”“目标环境已迁移”和“业务验收通过”仍是不同状态。[08-22 日报](/archive/records/episodic/2026/08/22/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)
- 待跟进: 在同一确认版本的测试环境完成第一波改造核对；验证统一中断/恢复、Workspace 公共投影、正文 checkpoint、批注并发、三表数据策略、旧任务不迁移影响和跨后端任务隔离；再确认前端合同、部署迁移与真实写作样例验收，之后才进入第二波 Prompt 改造。[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)

## 主题: Prompt 国际化和 Agent Runtime 生命周期完成核心合入，但范围与运行验证仍待收口

### 时间线

- **08-25 15:24–16:49** | 与邓采方私聊 | 汤少坤明确反对用正则改写 Assistant 自然语言输出，因为会破坏 Markdown 链接、引用和 Skill 名称；方向收敛为 `runtime_language`、双版本 Prompt/Skill、只投影工具输入输出，并把 Sandbox 路径与历史会话迁移延后。邓采方随后给出相关提交和改造面清单。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)
- **08-25 22:44–22:50** | DATGS 开发组 | 团队进一步确定由 `platform` 决定 `runtime_language`，Prompt、Skill、动态上下文和新建业务文件命名依赖该值；Prompt/Skill 维护中英文版本，Skill 目录合同仍在讨论，Sandbox 路径推迟到下一轮。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)
- **08-26 23:40–08-27 02:05** | DATGS 开发组 | 邓采方发布 PR #710，覆盖统一语言解析、Prompt 与内置 Skill 双版本、移除 Assistant 输出投影和 Workspace API 合同；汤少坤发布 PR #712，覆盖 API/Celery/Flower 生命周期、唯一 PID、项目容器清理、Skill 语言目录隔离和资源自包含。汤少坤分别回复两项 PR 为 `merged`。[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)
- **08-27 10:20–15:22** | DATGS 开发组 | 面对“动态发现全部 AGENTS.md”和中文平台被无差别扩展英文资源的问题，汤少坤决定收缩维护范围：Wiki 规则应忽略，当前开发周期只处理少数相关模块，只服务中文的平台模块可排除双语维护。当前没有配置落地或回归结果。[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)
- **08-27 13:57** | DATGS 开发组 | 覃梦媛发布 PR #713，将数据分析专家限制为统计结果、图表、事实描述和数据限制，同步中英文 Prompt；汤少坤被通知，但本周没有合入或验收确认。[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)
- **08-28 当前快照** | Release/0828 | 当前快照把 modal 文件路径节点、中英文显示和 Markdown 路径链接三项标为完成，但缺少精确变更时间和独立验收，不能据此推导所有模块、历史会话或目标环境均已通过。[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)

### 当前状态

- 状态: 核心代码合入完成；上周仍停留在 Prompt 版本治理、动态上下文下沉和输出正则风险的方向，本周已有 PR #710/#712 的明确合入记录。剩余风险已从“是否采用该架构”转为“哪些模块需要双语、实际运行是否稳定、用户可见展示是否通过”。[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W34/facts.md)
- 结果或产出: 统一语言路由、双版本 Prompt/Skill、取消 Assistant 输出投影、统一后端进程生命周期和 Skill 资源隔离已经形成合入闭环；同时明确了 Wiki 与中文限定模块不应被全量双语规则覆盖。[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)
- 待跟进: 用真实启动、停止、重启、文件引用、Skill 构建、中文/英文会话和 modal 展示回归验证 PR #710/#712；把 Wiki 排除和中文限定模块清单落为可审计配置；核对 PR #713 及 Sandbox 历史会话、前端文件链接兼容状态。[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)

## 主题: 仓库文档治理连续形成两项 PR，但主分支生效状态不可见

### 时间线

- **08-22 23:41–23:45** | DATGS 开发组 | 汤少坤重新转交一份 ProverbsHarness 运行时架构文档，并主动提醒内容可能过时；这为后续治理保留了明确的时效边界，没有把旧文档当作当前实现事实。[08-22 日报](/archive/records/episodic/2026/08/22/days/facts.md)
- **08-23 17:39** | DATGS 开发组 | 汤少坤发布 PR #703，建立文档生命周期与目录级 CHANGELOG，清理失效归档正文并把历史追溯交给 Git；删除 `repo_map/`，改用 Agent Runtime、Session、数据库和测试模块的分层 `AGENTS.md`，并统一 Prompt 发布、异步数据库开发和测试 Skill 入口。群内点赞不构成评审或验收。[08-23 日报](/archive/records/episodic/2026/08/23/days/facts.md)
- **08-24 14:51** | DATGS 开发组 | 汤少坤发布 PR #705，继续把当前事实按 Agent Runtime、Session、Project、Write、Sandbox 和模型路由重组，限制 `docs/design` 只保留未实施设计，并迁移事故结论、待回归事项和公开投影 UML。[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)

### 当前状态

- 状态: 汤少坤已把“旧说明可能过时”的局部风险推进为仓库级文档生命周期、模块协作和设计文档退出机制，但本周没有 PR #703/#705 的合并、回归或主分支生效记录。[08-22 日报](/archive/records/episodic/2026/08/22/days/facts.md)[08-23 日报](/archive/records/episodic/2026/08/23/days/facts.md)[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)
- 结果或产出: 两项治理 PR 分别覆盖仓库文档与模块协作规则、设计文档当前事实与生命周期合同。[08-23 日报](/archive/records/episodic/2026/08/23/days/facts.md)[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)
- 待跟进: 核对 #703/#705 的评审和合入状态，并确认实际目录、链接、CHANGELOG、测试入口与局部 AGENTS.md 已在主分支按合同工作。[08-23 日报](/archive/records/episodic/2026/08/23/days/facts.md)[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)

## 主题: 数据导入形成可执行修复，数据库连接治理仍缺根因闭环

### 时间线

- **08-23 12:04–12:19** | 开发群 | 团队报告数据库连接已满，陈泽称产业链存在大量未主动释放的连接；当时采取删除连接的临时处理并提出连接池方向，但没有后续验证。[08-23 日报](/archive/records/episodic/2026/08/23/days/facts.md)
- **08-25 12:13–12:29** | 与陈泽私聊 | 汤少坤先修复一份 1200 条混合类型 Excel 样本并确认已测试，为代码层修复提供了可复现输入。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)
- **08-25 15:40–15:42** | DATGS 开发组 | 汤少坤发布 PR #708，支持日期、数字和字符串混合列归一化、行列级中文错误、转换历史和迁移一致性；同时把上传成功改为 HTTP 201、多文件改为整体预检和事务保存，并要求潘孝权完成前端响应、错误和警告展示适配后再合入。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)
- **08-25 19:43–23:16** | 私聊与 DATGS 开发组 | 汤少坤说明 PR 尚未合入、只能在测试数据库验证；潘孝权继续用同名样本测试，双方把前端最小展示收敛为仅在发生自动转换时显示警告标签并可查看明细。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)
- **08-25 14:53–20:29** | 与陈泽私聊 | 双方同意短期不保留 `cei-qa` 数据库、未来需要时重新爬取，但备份和删除执行状态不明；同日晚 `industrial_chain` 再次出现大量连接，汤少坤确认现象但不清楚来源。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)
- **08-26 12:44–14:20** | DATGS 开发组、Release/0828 | 团队另确认智能对话当前不支持 Excel/CSV 上传解析，并把能力缺口列入 Release 待办；汤少坤未参与可见讨论，也没有负责人、实现或验收记录。[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)

### 当前状态

- 状态: 量化表格混合类型问题已从样本修复推进到后端 PR、接口合同和前端最小展示方案，但本周没有前端联合验证、合入或部署记录。数据库连接问题在临时清理后复现，PR #712 虽包含生命周期统一和事故记录，仍没有连接来源、释放路径或生产验证证据。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)
- 结果或产出: 一份已修复样本、PR #708、三项接口变更说明、转换元数据合同和前端警告交互；另形成 `cei-qa` 暂停保留的口头取舍。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)
- 待跟进: 完成 #708 前端适配与真实环境验证；核实 `cei-qa` 的备份/删除状态；定位 `industrial_chain` 连接复现的来源、释放和连接池行为；为智能对话 Excel/CSV 需求明确负责人、范围与验收。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)

## 主题: 三项用户可见平台缺口分别形成修复方向或 PR，均未完成上线验收

### 时间线

- **08-24 21:38–22:14** | DATGS 开发组 | 团队发现 DeepSeek 计价配置可能把积分支出从目标 27 放大到 108，并明确担忧用户信任。汤少坤参与确认 `0.3/9/27` 的价格口径，潘孝权发布 PR #706 调整缓存输入和输出价格；本周没有合并、生效、影响统计或用户补救记录。[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)
- **08-27 11:12–12:02** | DATGS 开发组 | 汤少坤排查网页抓取失败后报告网络已经恢复，并确认 `search` 有兜底而 `reader` 没有；当次网络故障关闭，但 Reader/`algorag` 自动切换仍无 PR 或验证。[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)
- **08-27 17:25–19:05** | DATGS 开发组、与潘孝权私聊 | 团队把新会话标题生成收敛为轻量模型、不计费、低优先级；汤少坤另确认任务轮询仍存在但间隔 60 秒，双方没有调整决定。[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)
- **08-28 21:13** | DATGS 开发组 | 邓采方发布标题生成后端 PR #715，改为异步生成且不通过 SSE，并要求前端在状态轮询中同步 `name`、状态、Turn 和 revision；本周没有合入和前端验收记录。[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)

### 当前状态

- 状态: 计价风险已有修正 PR，网页抓取已区分网络故障与 Reader 能力缺口，标题生成已从产品权衡推进到后端 PR；三项均缺少完整的合入、部署和用户侧验收证据。[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)
- 结果或产出: PR #706、Reader 兜底边界、标题计费原则与 PR #715 前端合同。[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)
- 待跟进: 核对 #706/#715 合入及目标环境表现；统计计价异常影响；为 Reader/`algorag` 增加可复现兜底验收；验证普通列表、文件夹列表和当前会话的异步标题一致性。[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)

## 主题: LifeKernel/Jarvis 从运行边界说明推进到记忆分层原则

### 时间线

- **08-24 22:27–23:12** | 与“蛋炒饭”私聊 | 汤少坤写明 Jarvis 的事实判断、长期后果、表达、过程更新、记忆、可视化、协作、Git 和破坏性操作边界；同时批准以隐私和权限边界验收 `read-local-documents` 与 Kimi WebBridge，并交接 Luna 模型配置材料。飞书记录只证明请求和材料已发出，不证明安装或验收完成。[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)
- **08-25 10:25–14:40** | 飞书任务 | Jarvis Wiki 图谱检索、Jarvis Prompt 冗余、DATGS Default Prompt、`TODOS.md` 和 commit/push 前检查进入未完成任务队列；没有截止时间或全部次日执行承诺。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)
- **08-27 02:25–02:28** | 与揭熔阳私聊 | 汤少坤明确表示已开始建设“人生管理器”，计划后续向揭熔阳取经并展示此前 DSH 界面；双方没有约定具体时间，微信视频内容也不在飞书证据中。[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)
- **08-28 10:56、21:28–21:34** | 与“蛋炒饭”私聊 | 汤少坤再次发送 INTJ 智能体管家说明，并把记忆结构明确为当前对话的临时工作记忆、`AGENTS.md` 的近期入口缓存和 Wiki 的唯一持久记忆；continuity handoff 只保存未结束任务恢复现场，缓存淘汰不能删除 Wiki 知识。[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)

### 当前状态

- 状态: LifeKernel/Jarvis 的人格、行动权限与记忆职责边界已被连续明确，记忆问题进一步收敛为“缓存不等于持久存储”；本周飞书证据没有证明相关代码、Skill 安装、索引同步或回归测试已经完成。[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)
- 结果或产出: 一份运行合同、两项能力建设授权、一组治理任务、人生管理器同伴交流意向和三层记忆模型。[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)
- 待跟进: 只有在任务优先级允许时，再以代码与验收结果核对 Wiki 检索、Prompt 冗余治理和已授权能力；同伴交流仍需另约时间，当前不构成带期限承诺。[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)

## 遗留事项状态

- **继续 | 写作助手方案与实现**: 上周的五字段意图合同和 V6 阶段控制已扩展为宏观调研、双规划阶段、首版 PR 和统一 Agent Runtime 重构；代码、迁移、单一测试环境和端到端验收仍未闭环。[08-22 日报](/archive/records/episodic/2026/08/22/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W34/facts.md)
- **完成 | Prompt 国际化核心代码改造**: 上周仍缺合入和回归结果，本周 PR #710/#712 已由汤少坤分别确认合入；部署验证、双语范围和用户可见展示作为新的后续事项继续保留。[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W34/facts.md)
- **继续 | main 发版、数据库同步与环境一致性**: 写作后端在集成对话中被称为已合入，生产迁移流程得到说明，但 test/main、功能分支和多台测试机仍不同步，写作表迁移和正式部署没有闭环；上周更广的主分支 Release 遗留也未被逐项关闭。[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W34/facts.md)
- **待确认 | Deep Research 其他遗留**: 本周出现“证据驱动调研”任务和转述的短篇使用反馈，但没有 README、Quick/标准版区分、异常关闭、完整测试或上周相关 PR 的合入验收新证据。[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W34/facts.md)
- **待确认 | DSH main/develop 双版本进程探索**: 上周基线记录为放弃；本周没有重新启用、继续执行或再次确认放弃决定的直接证据，不能把旧状态自动外推为当前行动。[上周基线](/archive/records/episodic/weeks/2026/2026-W34/facts.md)
- **待确认 | Codex 额度约束**: 08-28 只有刘洋发送“codex额度重置”，缺少账号、额度值和对汤少坤的影响范围，不能确认上周额度约束已经解除。[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W34/facts.md)
- **待确认 | PR #703/#705/#706/#708 及相关验收**: 本周分别形成仓库文档治理、设计文档治理、DeepSeek 计价和混合类型导入 PR，但没有后续合入、部署或目标环境验收记录。[08-23 日报](/archive/records/episodic/2026/08/23/days/facts.md)[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)

## 零散事实

- **08-27 20:06–21:36** | DATGS 开发组 | 陈泽转述王洪波老师持续使用“深度智研”的短篇，并认为在同一 Prompt 下优于问答短篇；汤少坤确认这是实际使用反馈后接受继续观察。当前没有对照样本或重新评测结果，不能提升为产品结论。[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)
- **08-28 22:08–22:50** | 与陈泽私聊、视频会议 | 汤少坤与陈泽围绕“AI 不能替代思考”、聊天保密和连续出差写方案的疲惫交流，并参加一场晚间通话；这反映一次有信任边界的同伴支持，不代表团队整体压力或形成新的工作承诺。[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)
- **08-28 11:27** | 飞书任务 | 出现“Word 下载下来的加粗没有了”未完成任务，但没有负责人、复现、修复或完成记录。[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)

## 数据覆盖与缺口

- 本周精确覆盖 `[2026-08-22T08:05:00+08:00, 2026-08-29T08:05:00+08:00)`，由七份状态为 `stable`、覆盖为 `complete` 的连续日报 facts 无缝组成；只读取日报事实和上一周稳定 facts，没有读取日报 analysis、飞书或 raw 证据。[08-22 日报](/archive/records/episodic/2026/08/22/days/facts.md)[08-23 日报](/archive/records/episodic/2026/08/23/days/facts.md)[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)[上周基线](/archive/records/episodic/weeks/2026/2026-W34/facts.md)
- 多场会议没有妙记或正文，部分文档没有可比快照，多张图片没有转成可独立核验文本；因此报告保留会议发生、参与者陈述、当前快照和 PR 作者声明的边界，不把它们提升为最终决定、独立测试或验收结论。[08-24 日报](/archive/records/episodic/2026/08/24/days/facts.md)[08-25 日报](/archive/records/episodic/2026/08/25/days/facts.md)[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)[08-27 日报](/archive/records/episodic/2026/08/27/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)
- 固定团队周报入口只有标题，Release 文档缺少可比快照；PR 发布、群聊中的 `merged`、测试环境恢复、Release 勾选、生产部署和业务验收分别是不同证据层级。[08-26 日报](/archive/records/episodic/2026/08/26/days/facts.md)[08-28 日报](/archive/records/episodic/2026/08/28/days/facts.md)
- `coverage: complete` 只表示声明的七份日报事实成功读取，不代表完整生活、实际工时、精力或飞书之外的活动；团队事项只按日报中的明确人物、动作和状态归因。
