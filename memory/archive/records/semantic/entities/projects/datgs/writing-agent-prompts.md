---
type: Note
title: DATGS 写作 Assistant 统一 Agent Runtime 重构
description: 恢复写作 Assistant 统一会话架构、阶段中间件、中文 Workspace、正文 checkpoint 与当前验证状态
tags: [work, datgs, writing-agent, agent-runtime]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:37:30+08:00"
sources:
  - id: backend-write-cleanup-pr-20261112
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1078
    author: project:datgs-backend
    title: 写作意图、体裁资源与修订流程完整改动PR
  - id: frontend-write-cleanup-pr-20261112
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1423
    author: project:datgs-frontend
    title: 前端移除旧专报体裁并统一六体裁PR
  - id: current-changes-commit-20261112
    resource: conversation://codex/01a1cea3-cab1-7d33-a91a-0ec1e87dc55b
    author: human:tang-shaokun
    title: 本人要求提交现有前后端改动，承接此前保留供检查的原目录修改
  - id: backend-current-changes-20261112
    resource: git://datgs-backend/7bfbeacdd9423a59b5d0b84a91177b1c5cacb71e
    author: project:datgs-backend
    title: 原目录develop上的76文件现有改动本地提交
  - id: frontend-current-changes-20261112
    resource: git://datgs-frontend/86436ab7e
    author: project:datgs-frontend
    title: 保存六体裁前端入口与测试的本地提交，环境文件留在工作区
  - id: revision-input-sources-20261112
    resource: conversation://codex/01a1cedb-a43f-7c63-bf7e-d59a14e8dc17
    author: human:tang-shaokun
    title: 修订直接依据审读记录或用户反馈，在开发机原目录修改
  - id: special-report-intent-trim-20261112
    resource: conversation://codex/01a1cab0-1892-7bf2-a3af-b6d617450411
    author: human:tang-shaokun
    title: 删除专报三个意图字段和旧neican_brief，数据库不动，当前无人使用写作模块
  - id: special-report-intent-validation-20261112
    resource: conversation://codex/01a1cab0-1892-7bf2-a3af-b6d617450411
    author: process:codex
    title: 专报Schema精简、六体裁注册及前后端相关验证
  - id: writing-skill-cleanup-20261111
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/datgs-backend?ref=14745ee4567ea2eece39e59150994faa248ab1dc
    author: process:codex
    title: 原项目develop上的通用Schema与写作Skill清理提交及89项回归
  - id: general-writing-intent-pr-20261111
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1056
    author: project:datgs-backend
  - id: datgs-write-unified-runtime
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=user/tangshaokun/20260829_refactor_write_agent_runtime
    author: project:datgs-backend
  - id: writing-agent-unified-runtime-conversation
    resource: conversation://lifekernel/2026-08-28-writing-agent-unified-runtime
    author: human:tang-shaokun
  - id: datgs-test-deployment-incident
    resource: command://ssh/datgs-backend-test/2026-09-03
    author: system:remote
  - id: pishu-v2-prompts
    resource: https://lawftech.feishu.cn/docx/Gd0ed1yrfoHfH9xAIFwc8ld9nNf
    author: system:jarvis
  - id: pishu-v2-case-1
    resource: https://lawftech.feishu.cn/docx/CMtrdZMWCo1scBx6kOFcGRBlnAg
    author: system:jarvis
  - id: general-writing-intent-discussion-20261111
    resource: conversation://codex/01a1c8ce-2c6d-7690-8eed-beb79507d937
    author: human:tang-shaokun
---

# DATGS 写作 Assistant 统一 Agent Runtime 重构

## 现有前后端改动的 PR 状态（2026-11-12）

本人要求提交现有前后端改动，随后要求生成 PR。此前保留供检查的 Schema、Skill、Prompt、审验修订流程和配套测试已推送到两份以 `develop` 为目标的独立 PR；当前交付状态以本节为准。

- 后端：[PR #1078](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1078)，分支 `user/tangshaokun/write-workspace-cleanup`，来源 `0c2874b16d0fef5dca9387a1f1b998d2d1e37dd5`，目标基线 `develop@5bc7ecc16a53a8aeb2d8ec98b5625f97f0fcdf17`。原目录快照提交 `7bfbeacd` 保留，通过普通 merge 同步目标分支，解决经验日志与 DOCX 测试冲突；DOCX 修复已被目标吸收，最终 PR 为75个变更文件。
- 前端：[PR #1423](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1423)，分支 `user/tangshaokun/write-genre-cleanup-pr`，来源 `7176b275adca056f430d059111cc5bb9560fff1f`，目标基线 `develop@3710f170ef216b91c9d14e4b60de2e7752c4ddde`。原提交 `86436ab7e` 保留，普通 merge 无冲突，包含2个源码及4个测试文件。
- 本次 PR 补验：在隔离工作树和独立虚拟环境运行12项兼容回归，覆盖新 Agent 依赖下的写作中间件、角色装配、修订交接、Skill 注册及追踪与事件流，全部通过；最终再同步的审验目录修复未改变这些消费者、测试及依赖，沿用结果。前端写作消费者、测试及依赖与此前95项通过的来源一致，复用结果。提交门禁与差异检查通过；原快照后端8项及更早191、101、117项和5个受控模型场景保留原验证边界，本次未重跑这些整组或真实模型回归。
- 平台实读两份 PR 均为 `UNDER_REVIEW`、`NO_CONFLICT`，未合并或部署。原目录保持后端 `develop@7bfbeacd`、前端 `user/tangshaokun/write-genre-cleanup-20261112@86436ab7e`；前端 `.env.local`、`.env.production` 的本地修改保留，后端原目录干净。
- 两个临时 PR 工作树已回收，远端来源分支与本地提交保留。此前 #1056 的通用意图调整已包含在本次后端 PR 中，该旧 PR 状态未修改；#1073 的四条体裁展示文案仍独立审阅。

## 正文修订的两个来源（2026-11-12）

- 本人要求修订智能体直接依据 `审读记录.md` 或用户反馈修订。审读后返修由修订角色直接读取记录、按意见顺序逐项处理；用户反馈修订以本次委派转述的用户要求和系统提供的开放批注为修改目标。
- 修改已落到开发机原目录 `/home/tsk/projects/datgs/datgs-backend`，分支 `develop@6f77d7c2`。皮书与通用修订 Prompt、主控交接及审读阶段提示已对齐：主控读取记录，有待办就派发修订，无待办直接提交；修订角色只修改 `草稿/文章.md`。保留一次审验、至多一次返修及用户反馈候选逐项决定机制。皮书修订 Skill 与当前开发文档同步；代码未暂存、提交或推送，服务未重启，原有修改与暂存内容保留。
- 117项相关测试通过，最终交接措辞调整后定向1项通过。当前配置模型 `deepseek-v4-pro-0813` 的5个受控场景均通过：直接处理记录中的两条意见、自然语言反馈、开放批注、主控有待办派发、无待办直接提交。回放中主控曾额外要求勾选审读记录，阶段交接据此明确唯一可改正文文件。模型验证使用合成材料与隔离文件工具，本轮没有执行完整业务任务或数据库正文版本链路。

## 专报意图精简与旧体裁移除（2026-11-12）

- 本人要求从专报写作意图中删除“成果类型”“核心决策问题”“期望决策动作”，随后明确移除旧体裁 `neican_brief`。当前四个专报体裁共用 `SpecialReportWritingIntentArtifact`，保留研究对象与问题、报送对象、研究任务、时间关系和补充要求五项。研究任务及时间关系的嵌套合同保持原样。
- 旧体裁已从后端注册、Skill 映射、意图映射以及前端类型、默认值白名单移除；当前六体裁为通用长文、皮书文章、对策建议、比较分析、形势研判、产业研究。原 `NeicanBrief*` 共享类型改为 `SpecialReport*`，没有增加研究任务类别。
- 本人在11月12日明确当前无人使用写作模块，数据库没有必要改动。本轮仅只读核查数据库，保留原数据；历史任务兼容扩展未实施。该使用状态以本次说明日期为准。
- 修改仍在开发机原目录供检查：后端 `/home/tsk/projects/datgs/datgs-backend` 的 `develop@6f77d7c2`，前端 `/home/tsk/projects/datgs/datgs-frontend` 的部署快照 `60a8d1b7`（detached HEAD）。未暂存、提交、推送、构建或重启服务，已有暂存及环境文件保留。
- 后端10个相关测试文件共191个不同用例通过：首轮187通过、4项因本轮误改HTTP 422常量触发弃用警告而失败，恢复原常量后定向5项通过，其中4项为原失败用例。前端4组相关测试95项通过；`typecheck:write` 当前有42条诊断，没有命中本轮修改文件，未逐条对照基线。没有运行真实模型成文回归。临时备份与测试日志已按本人要求删除。
- 关于两个研究字段，助手的分析是：研究对象与问题保存具体对象、范围及待回答的问题，研究任务把这些问题归纳为主要和辅助研究类别。建议后者由系统从前者提炼，减少用户重复填写；这项建议尚未落实为字段或交互修改。

## 通用写作意图迁移讨论（2026-11-11）

- 汤少坤要求从此前重点优化的皮书 `写作意图.json` Schema 出发，逐项判断可迁移到通用写作的设计，再讨论 planner 等子智能体的 Prompt。
- 本人明确通用写作均独立成篇，通用 Schema 不引入“篇章角色”；皮书的篇章分工按其专属场景处理。
- 本人同意修改通用 Schema：成果用途保留必填，“成果类型”收窄并更名为“文章体裁”，未指定时允许 `null` 或省略。交付情境沿用皮书的定义，一并记录发布主体、主要读者及发布或使用场景；完整合同共七项，另外四项为研究对象与问题、研究任务、时间关系和补充要求。
- 业务代码实际开发位置为 `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend`，分支 `develop`。修改最初形成 Schema 提交 `a4f0fca5`、附件样例提交 `29812111` 和 Skill 清理提交 `14745ee4`。随后本人要求“取消提交，我要检查”；已在开发机原目录撤销这三项提交，`develop` 的 HEAD 回到原基线 `6f77d7c2`，全部修改和删除以未暂存工作区差异保留，新增资源和配套测试保持未跟踪，原目录四份已有 Prompt 改动保持原样。待本人检查完成再提交，不自动推送或重启服务。此前的[后端 PR1056](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1056) 未在本次操作中修改。Schema 位于 `app/modules/agent/applications/write/schemas.py:115`，类名为 `GeneralLongFormWritingIntentArtifact`；`写作意图.json` 是运行产物，没有同名独立 Schema 文件。本机 LifeKernel 保存协作规则、项目记录和审阅报告；原地修改约定见[开发流程](/semantic/entities/projects/datgs/development-workflow.md#prompt-原地修改)。
- 本轮相关单元测试 51 项与意图阶段集成用例 5 项通过，正常 pre-commit 门禁通过。另以独立提交 `29812111` 修正基线 DOCX 测试样例的四处私有成员访问，原嵌套内容控件用例 1 项通过；解析实现与断言保持原样。未运行真实模型生成回归。
- 11月11日讨论时，对策建议、比较分析、形势研判、产业研究仍复用旧专报意图合同。本人指出四类已经是具体体裁；助手据此撤回直接照搬通用七字段的建议，建议四类不重复收集“文章体裁”，围绕具体任务逐项敲定其余字段、描述和必填性。11月12日已按上节所述精简为五字段；原讨论的事前判断及修正见[讨论记录](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-11--datgs-新增四体裁的写作意图边界)。

### 写作 Skill 清理与审阅入口

本人最初要求 Write 体裁 Skill 只保留皮书；查看 GZ 改动后，进一步要求恢复仍被使用的 Skill 并迁至 Chat。最终范围为：删除未挂载使用的 `general-content-blueprint`、`general-writing`、`general-writing-review`、`special-report-judgement`、`special-report-review`；将仍被 Chat 消费的 `special-report-writing` 原样迁至 `app/modules/agent/applications/chat/skills/special-report-writing/`。Write 的体裁映射与角色候选仍只保留 `pishu-report-writing`，不重新挂载专报包。

`gz_survey` 属于 Chat，主控位于 `chat/assistants/main/gz_survey/`，子角色位于 `chat/assistants/subagent/gz_survey/`。Chat 专业版、政研、调查及 GZ 等现用消费者的 21 份定义和 Prompt 已恢复原文；迁移包 11 文件、Skill ID、中文公开名、双语资源和两个固定脚本均沿用原版本。公共 `check_markdown_length` 恢复通过原 Skill ID 使用包内计数脚本，报送版继续调用原固定转换脚本；此前临时编写脚本的改动已撤回。16 个相关测试入口共 101 项通过，四份已有通用 Prompt 改动经原 diff 比对保持原样；本轮未提交、未推送、未重启服务，未运行真实模型写作质量回归。

Git 历史核对：六个简版均由 `LeonLiu2020` 于 2026-07-24 登记引入，提交 `e2782e6e`；专报完整规则于 07-31 由陈泽在 `5637ec14` 引入旧 `neican-report-writing`，09-08 经 `66a4aad3` 合入现包。保留的皮书包于 09-01 由 `Shaokun.Tang` 在 `3d976ece` 引入。人员为 Git 登记作者；双语化和目录迁移日期另计。逐包历史及可核对的提交证据保存在 [Skill 历史报告](../../../tmp/writing-prompt-diff-20261111/skill-history-review.md)及相邻 JSON 中。

基线 `6f77d7c2` 至当前未提交工作区的 [HTML Diff](../../../tmp/writing-prompt-diff-20261111/current-changes.html) 包含迁至 Chat 的新资源、原行号、现行号、源码快照及原始 diff；其中不包含上述四份已有改动。可直接在开发机 VS Code 的源代码管理中审阅。该 HTML、原始 diff 和历史报告也放在开发机工作区的 `.dev/writing-skill-cleanup-20261111/`，本次迁移的事前用例和实际日志分别为同目录 `chat-migration-validation.md`、`chat-migration-tests.log`。

已按清理要求回收 6 个无用工作树：开发机后端 `general-writing-intent`、`zhuanbao-writing-teams`，前端 `zhuanbao-writing-genres`；本机 LifeKernel 的 `cyanobacteria-sample-inventory`、`wiki-maintenance`、`writing-schema-discussion`。分支和提交保留，原 Schema 工作树日志已转存；其余 12 个因未交付改动、运行占用或资料归属待核对而保留，详见[盘点与回收记录](../../../tmp/writing-prompt-diff-20261111/worktree-inventory.md)。

## 当前合入状态（2026-09-26 核对）

本次通过云效 `yx pr view` 实读 PR 元数据，确认 [#795「【Refactor】完善写作研究链路与皮书分阶段运行机制」](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/795)、[#798「【Refactor】重构写作合同、运行恢复与正式交付」](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/798) 和 [#801「【Feat】支持 Agent 暂停与写作任务 Fork，优化皮书写作」](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/801) 均为 `MERGED`；[#784](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/784) 为 `CLOSED`。#801 的当前标题与历史群消息不同，后续引用使用当前标题。

PR 描述覆盖三种体裁的独立意图合同、阶段知识路由与产物检查、工具冲突自纠、DOCX 交付，以及暂停恢复、已完成阶段 Fork 和按正文标题组织审读待办。此次确认了合入状态，未检查目标环境部署或独立复测生成质量。下文 9 月 20 日及此前的未提交状态属于历史记录，不能继续作为这些 PR 的当前状态。

## 已确认目标

- `/chat/write` 的后端会话逻辑与普通 Assistant 一致，统一经过 `AgentSessionService → AgentSessionRunCoordinator → AgentRuntimeOrchestrator → Public Cell/SSE`。
- 写作差异只由 `WriteWorkflowMiddleware → WriteStagePolicyResolver → WriteStagePolicy` 装配；通用 Runtime 不判断写作阶段。
- 一条用户消息对应一个 Agent Turn。自动阶段在同一 Turn 连续推进；等待确认时任意输入都恢复当前中断，只有显式取消后才能创建新 Turn。
- 主智能体持有 `write_complete_stage`，服务端决定下一阶段；子智能体只写约定 Workspace 文件并自然返回。
- `AssistantDefinition` 只表达静态能力上限，不增加 `runtime_extension_ids`；编排点直接按顶层 `assistant_id == "write"` 装配写作中间件，当前阶段由中间件每次从数据库权威状态重新解析，再从既有 Bundle 投影 Prompt、工具和子智能体视图。
- 写作主智能体和子智能体的工具上限按语义组组成稳定有序元组；阶段策略必须同时受 Definition ceiling、角色 ceiling 和当前阶段 grant 约束。
- Prompt、固定 Workspace 文件名和正式产物只维护中文版本；写作主智能体与其他子智能体不装配 Bash，数据分析子智能体按 2026-09-20 的调整获得 Bash。
- 本次只改后端，不改前端。

## 当前架构

阶段链为：

```text
写作意图整理
→ 等待用户确认该次写作意图提交
→ 宏观调研
→ 研究方案编制
→ 等待用户确认该次研究方案提交
→ 深度调研
→ 证据评估
→ 写作蓝图
→ 正文写作
→ 正文审验
→ 完成
```

确认不再是可运行的独立阶段，也没有独立确认工具。`write_complete_stage` 在写作意图和研究方案阶段提交产物后，根据来源阶段条件中断；`current_stage` 和 generation 在确认前保持来源值，`workflow_state=waiting_for_input`，`stage_state.pending_confirmation` 保存与产物 hash 绑定的 receipt。普通阶段仍由同一工具直接推进。

通用 `InterruptAdapterRegistry` 统一负责中断值、公开投影、恢复校验、取消消息和恢复前副作用。确认副作用在恢复 ToolNode 前以 receipt/hash/CAS 应用；随后 LangGraph 重放原 `write_complete_stage` 时，Runtime 只对 checkpoint 已验证的原 `tool_name/tool_call_id` 精确放行，并按 `source_stage/source_generation` 标记旧 ToolMessage，不能误算成下一阶段的提交结果。同答案重试幂等，不同答案、过期 generation 或产物 hash 变化均冲突。

写作中间件位于 `server/agent_runtime/middleware/write_workflow.py`。阶段策略在每次模型和工具调用前重新读取 `write_task.current_stage/generation`，用 Jinja2 `StrictUndefined` 渲染动态阶段 Prompt，并从一次解析出的 Bundle 投影当前阶段可见的工具和子智能体；工具执行前再按最新状态硬校验工具、子智能体、Workspace 路径、并发和阶段提交。深度调研由主智能体派发协调智能体，协调智能体再并发派发资料智能体；资料智能体分别写独立分片和校验结果，协调智能体写完成清单后返回主智能体。

## Workspace 与正文

公开文件：

```text
workspace/
├── 写作意图.json
├── 方向预研报告.md
├── 研究方案.md
├── 证据综合报告.md
├── 写作蓝图.md
├── 审读记录.md
└── 报告正文.md
```

永久隐藏：

```text
workspace/内部/
├── 调研分片/
├── 校验/
├── 暂存/
└── 清单/
```

公开 Workspace Tree 只返回逻辑 ID、中文标题和内容类型，不返回真实路径、宿主机路径或内部目录。Agent 只能写隐藏正文候选；公开 `报告正文.md` 始终由数据库当前 Head checkpoint 投影。

正文领域收敛为三张表：

- `write_task`：任务、Thread 绑定、阶段、任务级 `state_version`、确认哈希和当前 Head；
- `write_article_checkpoint`：正文身份、血缘、来源、幂等键，以及当前 checkpoint 的批注和批注改稿状态；
- `write_article_blob`：按 SHA-256 内容寻址的 Markdown Blob。

只有正式正文产生 checkpoint。Agent 初稿、Agent 修订、用户整体编辑、批注合成和历史恢复共用正文提交语义；相同正文为 no-op，过期 `state_version` 或 Head 返回冲突，恢复旧版复用 Blob。

## 已实施状态

- 开发机仓库：`fayu-dev-tsk:/home/tsk/projects/datgs-backend`。
- 后续 DATGS 实施和验证直接在该远程开发机工作，不再通过本地 `/tmp` 镜像中转；LifeKernel 本地只维护 continuity 记录。
- 当前分支：`user/tangshaokun/20260829_refactor_write_agent_runtime`；以 `ac8ad724a705287b75f4ff1bfa8d1087ec921a3c` 为实施基线，2026-08-30 21:05 的 HEAD 为 `c3c962de64af7b67255054334caa1235782573ea`，工作树干净且 `origin/user/tangshaokun/20260829_refactor_write_agent_runtime` 已包含该提交。
- 2026-08-29 至 08-30 已形成四个正式提交：`5a2319a9` 统一写作 Agent Runtime 与正文版本域，`67afa280` 修复 Turn 恢复与阶段工具标记，`864ab6cb` 统一终态反馈与正文修订候选，`c3c962de` 进一步收口 Runtime、能力边界、状态版本与修订流程。
- 2026-08-29 已完成 Definition/Runtime 解耦与确认链收口：删除 `runtime_extension_ids`、`runtime_extensions.py`、`AssistantRuntimeStrategy`、`runtime_adapter.py`、Turn Admission 和 Write Service Registry 等过渡封装；旧确认工具/确认阶段也已删除。写作 Main/Subagent 只在各自编排点按顶层 `assistant_id == "write"` 装配 `server/agent_runtime/middleware/write_workflow.py`。
- 阶段策略不再接受 `runtime_policy.write_stage_policy_provider` 或静态 `write_stage_policy` 覆盖；生产路径在每次模型调用和工具调用时直接读取三表中的任务阶段。单元测试通过直接注入 fake resolver 隔离数据库，不再伪造运行时合同。
- `write_complete_stage` 自身负责阶段提交、按阶段决定是否中断，以及确认恢复前的 receipt/hash/CAS 副作用；批注改稿工具也直接调用写作领域函数，不经过应用级 Service Registry。
- 原 `domain_models.py`、`domain_contracts.py`、`domain_service.py` 已分别收敛为 `server/db/models/write_model.py`、`server/write/schemas.py`、`server/write/article_service.py`；三张写作表已进入主 `Base.metadata`，由主 Alembic 和统一测试清理链直接管理。
- 阶段能力采用具名语义元组和有序并集；主智能体、协调智能体、资料智能体及其他写作子智能体各自有静态 ceiling，当前策略再按阶段收窄。主模型与协调子智能体只看到当前阶段可派发的子智能体视图，不再看到完整目录。
- `write_complete_stage` 统一提交阶段并在写作意图、研究方案提交后条件中断。Cancel 后保留 pending receipt；下一 Turn 只能读取待确认产物并重新呈现同一 receipt，不能改写文件或派发子智能体。
- 已修复真实恢复缺口：确认副作用推进数据库后，旧 `write_complete_stage` 的 ToolNode 重放会绕过新阶段预校验，先按原 tool call 查回 completion receipt；相同确认重试也不再依赖确认后可能变化的 Workspace 文件。
- 首轮正文审验后进入长期 `feedback_revision`；自然语言改稿与结构化批注统一为“不可变 Head → 可反复编辑 Draft → 服务端 Markdown diff → 候选逐项决定 → 至多一个新 checkpoint”。模型不再维护完整候选副本和 JSON 决定清单，候选生成由 `spawn_agent` 修订角色结束时自动完成。
- 写作任务统一使用任务级 `state_version` 保护阶段、正文、批注和候选操作；写作专用能力映射、累计派发额度、阶段模型步数额度和二次候选提交工具已经删除，数量与运行步数保护回归通用 Middleware。

验证结果与边界：

- 2026-08-29 当前收敛后的核心组合回归：`70 passed`，覆盖 Main/Subagent 编排装配、阶段中间件、阶段工具、批注改稿、Turn 状态、三表领域、迁移 drift 和数据库清理；
- 写作统一领域真实 PostgreSQL 回归单独运行：`20 passed`；
- Definition、阶段策略、中间件与能力上限相关单元组合：`36 passed`；
- 主 Alembic 迁移、schema drift 和 downgrade 回归：`9 passed`；
- 所有本轮核心 Python 文件通过 `compileall`、Ruff `E9/F/I` 和 `git diff --check`；全仓过渡抽象搜索只剩测试对 `bundle` 不含 `runtime_strategy` 的反向断言。
- 更大范围单元回归为 `608 passed, 9 failed`；失败来自既有缺失内参脚本 4 项、DeepSeek 价格基线 3 项、`publish_artifact` 测试缺 `runtime_language` 1 项，以及 Starlette 版本没有 `HTTP_422_UNPROCESSABLE_CONTENT` 1 项，本轮未修改这些无关基线。
- 2026-08-30 在 `c3c962de` 上复核：写作相关单元测试 `61 passed`；正文域、反馈域和 Turn 准入集成测试 `30/30 passed`；迁移组合 `6/8 passed`，两个失败来自既有专报审验表 schema drift，不能据此宣称全库迁移校验通过。
- 当前 HEAD 通过 `compileall` 和 `git diff --check`；Ruff `E9/F/I` 仍有 49 项导入排序或重导出问题需要收口。尚未完成真实 `/chat/write` 长会话、部署迁移和前端联调验收。

## 2026-09-03 测试环境部署阻断

- 2026-09-02 22:45 的部署不是因为存在活跃任务而停止。`scripts/ensure_deployable.sh` 请求测试机 `127.0.0.1:6007/internal/deployment` 时得到 curl 连接失败；截至 2026-09-03 14:26，6007 仍无监听，DATGS App PID 文件也已失效。
- 直接原因来自 2026-09-02 15:05 的上一轮部署：部署检查通过后，`auto_deploy.sh` 先停止了 PID `1198266`，再执行主 Alembic 迁移；迁移 `20260901_0001_expand_unified_write_domain.py` 因 PostgreSQL relation `pk_write_task_v2` 已存在而失败，`set -e` 使脚本退出，服务没有重启。15:28、21:23、21:32、22:45 的后续部署都被“服务不可达时禁止部署”的前置检查挡住。
- 测试库存在明确的 schema/version drift：`alembic_version` 仍为 `20260831_0001`，但 `write_task` 已是统一写作新结构，且已有 36 条任务、41 条正文 Blob、37 条 checkpoint。失败迁移仅按表名判断旧表，先把现有新表改名为 `legacy_write_task`，随后创建新表时与改名表保留的 `pk_write_task_v2` 冲突；事务回滚后数据库仍保持原状。
- 2026-09-03 已逐项核验 `20260901_0001` 至 `0005` 目标的三张表、列、约束、索引、外键和旧表清理状态：必要目标结构均已存在。`write_task` 还保留早期代码生成的 `export_metadata` 列，其中 2 条记录非空，因此本次恢复没有删列或改业务数据，只把可逆的 Alembic 版本记录从 `20260831_0001` 校准到 `20260901_0005`。
- 2026-09-03 14:38 已在测试机手动启动 DATGS；6007 恢复监听，主进程、Gunicorn 和 Celery 正常存在，`/internal/deployment` 连续返回 HTTP 200 与 `true`。启动时 Sandbox Squid 镜像因 Docker Hub 请求超时未拉取成功，沙箱代理暂未启动；该告警不阻断 API 和普通 Celery 服务，但 Sandbox 外网安装能力仍待单独恢复。
- 开发机已从最新 `origin/develop@8f0f99ef` 创建 `codex/recover-deploy-precheck`，提交 `b28afe90`：`auto_deploy.sh` 先用 `lsof` 判断应用端口是否监听，无监听时明确警告并跳过活跃任务 HTTP 检查；有监听时仍严格执行 `ensure_deployable.sh`。相关 system tests 为 `13 passed`，`bash -n` 和 `git diff --check` 通过；分支尚未推送或合并。

## 迁移边界与下一步

代码侧 Expand/Cutover 与 Contract 已进入主 Alembic 链：旧独立写作业务表及其迁移版本记录已经从新链路删除，新任务只写统一三表；这不等于目标环境已经执行迁移或完成部署验收。

下一步：

1. 下周优先逐阶段审计写作业务合同：明确目标与非目标、进入与结束条件，以及成功、信息不足、用户要求修改和工具失败时的状态迁移与推进权限；
2. 核对用户消息、既有产物、任务配置、体裁和附件的权威边界，并逐阶段明确主智能体与子智能体的判断、委派、生产、验收、停止和禁止越权职责；
3. 核对服务端自动注入的阶段、`state_version`、体裁、任务项、限制和返修意见，以及主子智能体工具权限与 Workspace 精确读写范围；
4. 明确正式产物的机器/人类用途、格式、字段、版本与唯一真相源，区分确定性校验和模型判断，定义错误返回与返修路径；
5. 将开发机 `codex/recover-deploy-precheck` 的 `b28afe90` 经审阅后合入实际部署分支；后续补正式迁移清理仍有业务数据的 `write_task.export_metadata`，不得直接删列；
6. 单独恢复测试机 Sandbox Squid 镜像拉取或提供受控镜像源，并验证 Sandbox 外网安装能力；
7. 核对用户可见说明、确认和结果，禁止暴露内部状态及实现字段；形成逐阶段审查矩阵和整改清单后，再开展真实长会话回归、PR 审阅、迁移收口和前端联调。

## 社科人员 Prompt 同步与皮书案例（2026-09-18）

- 汤少坤本次明确只同步皮书：面向社科人员说明步骤、负责智能体、Prompt 原文和预期产出，不讲详细实现；以测试任务的原始产物作为独立案例，并在主文档各步骤引用对应产出。
- 按用户指定名称创建了[《皮书 v2》](https://lawftech.feishu.cn/docx/Gd0ed1yrfoHfH9xAIFwc8ld9nNf)和[《皮书 v2 case 1》](https://lawftech.feishu.cn/docx/CMtrdZMWCo1scBx6kOFcGRBlnAg)。主文档包含 9 步流程、皮书角色完整 Prompt、预期产出和案例直达链接；共同指令、六角色体裁补充、皮书 Skill 及其参考规范、资料专家精读规范分别作为附录。
- 本次只读审计测试机 `/root/datgs-backend@e705a7c43b33b440bb63abec9417e248bb518571`。皮书的 9 个专属角色 Prompt 位于 `server/agent_runtime/prompts/write/zh/sub_agent/pishu_report/`，实际按 genre 优先加载专属文件，不以通用角色加 Skill 冒充专属 Prompt。
- 当前仍有 9 个阶段；写作意图由主编排执行，深度调研由协调智能体和资料专家共同执行，正文修订角色用于第 8 步审读返修与第 9 步用户反馈。写作意图和研究方案各有一次用户确认，不算额外智能体步骤。
- `pishu-report-writing` 提供给宏观调研、总规划、写作蓝图、正文写作、审验和正文修订六类角色；资料调研专家另挂载 `document-reading-contract`。深度调研协调与证据综合不挂载皮书 Skill。
- 案例任务为 `3ff1b540-14c5-4d87-b982-a9e6b6719a25`，主题“全球人工智能治理与大国博弈”，体裁 `pishu_report`；绑定 thread/sandbox 为 `19d35a11-9d44-46fb-a840-5feaa84c0927`。任务于 2026-09-18 20:43—21:20（北京时间）执行，第 1—8 步已有产出，第 9 步用户反馈修订未触发。
- 案例入口引用 15 份独立产出文档，复制了 49 份原始文件或已提交正文版本，包括六方向材料、数据索引及 CSV、全部子智能体交付说明。完整原文使用分块展示，不润色、不替其核实事实；缓存、锁文件和下载网页来源快照未复制。
- 初稿取自正文版本 1（21:11:31 提交），返修稿取自版本 2（21:20:21 提交）；sandbox 的 `草稿/文章.md` 已被返修覆盖，不能当作初稿。第 8 步第二次审验调用只修正审读记录的引用示例格式，没有再次内容审验；D1—D6 已是研究方案中的方向名称，不能仅凭目录编号认定协调 Prompt 违规。
- 已回读核对主文档全部 9 阶段及附录的 Prompt 原文，并逐份比对 15 份案例文档的原文内容，全部匹配。当前模板与每次调用时的完整上下文尚未逐字还原，文档明确区分当前 Prompt 与案例可观察行为，不直接归因产出偏差。
- 下一步等待汤少坤及社科人员审阅文档、沿各步骤案例分析 Prompt 问题；本次未修改 DATGS 代码、服务器状态、飞书分享权限，也未向社科人员发送消息。
- 9 月 15 日创建的[通用旧版说明文档](https://lawftech.feishu.cn/docx/FaFndHC3koaRsfxD2KdcKcs1nFd)保留不改，不作为本次皮书 v2 的当前 Prompt 来源。

## 第二个皮书测试案例：开发机只读复核（2026-09-20）

- 用户提供开发环境写作任务 `f02f5a8c-528f-4593-ba79-4123379b32be`，题目《全球AI治理与大国博弈》，体裁 `pishu_report`，绑定 thread/sandbox `2eb5ae51-4e43-4da0-88ff-37bc42cca9bc`。权威原始产物位于 `fayu-dev-tsk:/home/tsk/projects/datgs-backend/data/agent_runtime/sandboxes/<thread-id>/workspace/`；写作意图、宏观调研、研究方案、六份深调材料、证据综合、写作蓝图和审读记录均在其中。写作意图与研究方案均有用户确认记录。
- 正文以数据库 `write_article_checkpoint → write_article_blob` 为准：版本 1 为 2026-09-20 12:02（北京时间）的 `agent_initial`，版本 2 为 12:07 的 `agent_revision`，当前 Head 指向版本 2。sandbox `草稿/文章.md` 是覆盖后的工作副本，不能用来还原初稿。本案例已进入 `feedback_revision`，尚未观察到用户反馈产生的新正文版本。
- 与第一个案例对照，旧标题“引言：研究问题与全球治理的时间窗”消失，总标题为《全球AI治理与大国博弈》。蓝图仍向十个章节提供较长的标题；正文保留了例如“一、观察期与问题：从‘安全共识’到制度路径竞争”的章节标题。审读记录判定这些标题合格，返修没有调整。
- 粗数各阶段文本的“而非”：宏观调研 10、研究方案 7、证据综合 31、写作蓝图 15、正文初稿 31、返修稿 31。必要的法律状态和机制范围辨析不能按词频一概删除；较明显的生硬语句如“制度化运行大于实质规则供给”“增量准备大于实质出清”“以空间换执行”，分别在证据综合、蓝图阶段生成或强化，并在正文沿用。审读已识别否定与对照密集，但总体认为应保留；返修主要压缩摘要、统一表格编号并增补日期口径说明。
- 开发机 `server/agent_runtime/prompts/write/zh/sub_agent/pishu_report/` 有尚未提交的 Prompt 改动；宏观调研与写作蓝图文件修改时间在任务执行中，晚于任务创建、早于各自产物生成。当前文件及产出之间的对应仍须以实际运行上下文核对，不能仅凭工作树状态断言每次调用收到的完整 Prompt。此次只读审计未修改 DATGS 代码、远程数据、飞书文档或分享权限；后续可围绕本案例检验第 5 步研究发现的正面陈述、第 6 步章节标题与正文语言、第 8 步审读意见的具体性。

## 皮书角色定义修订（2026-09-20）

- 用户要求借鉴 `Da1sypetals/AGENTS.md` 中适合皮书写作的表达原则，删除九个皮书子角色的“在智能撰写系统中作为……运行”和重复交代阶段位置的开头，分别写成专业身份、职责和交付对象。宏观调研采用用户给出的国家级智库首席情报官与战略研究助理定位，按 T0、T1、T2 信源形成可追溯的范围调研材料，T3 仅作线索。共享主 Prompt 只调整体裁通用的角色开头；工具、阶段权限和正式产物保持原样。
- 开发机 `/home/tsk/projects/datgs-backend` 已在既有未提交改动上定向修改九份皮书 Prompt、共享主 Prompt 和对应经验文档，并将几处空泛否定对照改成直接陈述。测试 `uv run pytest -q tests/unit/write/test_genre_prompt.py` 为 `37 passed`，`git diff --check` 通过；现有测试断言要求“章节思路”，写作蓝图已统一该措辞。工作树原先已有与本主题相关的未提交修改，本次没有整理提交、推送或部署。
- 《皮书 v2》仍记录此前同步的 Prompt 原文，未随着本次开发机编辑更新；《皮书 v2 case 1》仍是原始历史案例。真实生成质量、章节标题和否定式表达需用后续皮书任务观察，不能以 Prompt 加载测试代替成文效果验证。
- 汤少坤确认先按其原文试验强制性语言规则。2026-09-20 已将强制声明及否定对照句式规则加入 `write/zh/sub_agent/shared.md` 的“信息输出规则”，并按用户要求将原范围句替换为“以下语言规则包括：思考、回答、文档等所有自然语言内容。”；该共享文件由皮书、内参及通用长文的所有 Writing 子角色加载，主智能体不加载。开发机加载相关单元测试 `48 passed`，提交前仓库检查 `67 passed`、快速测试 `1330 passed`，`git diff --check` 通过；共享文件已单独提交为 `f0f33e78`，尚未推送或部署。实际文本质量与表达副作用等待用户测试。DATGS 工作树仍混有此前未提交的皮书 Prompt 与经验文档改动；飞书《皮书 v2》亦未同步。
- 后续设计讨论中，汤少坤明确目前整篇正文由单个智能体一次撰写，另一系统的逐章交接要求不适用；质疑写作蓝图的重复字段与强制一条“核心判断”。汤少坤还提出在证据综合阶段配数据分析智能体产出实际图表。2026-09-20 只读核对：`server/write/stage_policy/evidence_assessment.py` 当前只派证据综合角色，该角色只获 `证据综合报告.md` 写权限且不能派发数据分析角色；现有通用数据分析角色具备绘图工具，但尚未接入 Writing 权限与图表产物路径。蓝图精简和数据分析协作仍在讨论，本次未修改这些模块。
- 2026-09-20 汤少坤要求仅从 Assistant 定义中卸下皮书 Skill，保留 Skill 内容与皮书专属 Prompt。开发机已移除 `pishu_report` 的 `skill_ids` 和六个相关子角色的 `pishu-report-writing` 静态候选，专报 Skill 不变；装配测试验证皮书主子角色均无该 Skill、旧标识被显式传入也无法挂载，目标单元测试 `18 passed`，`git diff --check` 通过。文档已同步当前挂载状态；尚未部署或推送。开发机同一文件夹已有他人的未提交及部分暂存改动，此次修改保持未提交，后续整理提交须区分归属。

## 蓝图、调研报告与数据出图接入（2026-09-20）

- 汤少坤确定：写作蓝图为一次性成文主笔规划整篇文章，逐章说明研究发现、论证路径、具体引用与已完成图表的解读；根据篇幅和内容安排独立引言或开篇。开发机皮书专属蓝图 Prompt 已按此重写，未直接照搬另一系统的单章规划模板。
- Writing 的证据综合角色改为交付 `调研报告.md`；有真实、口径清楚且能帮助解释发现的现有数据时，可嵌套派发 `write/data_analyst`。汤少坤随后明确数据分析角色只需产出图表，取消独立 `数据分析报告.md`：数据分析角色在 `图表/` 生成 PNG，向证据综合角色返回来源、口径、筛选情况、图片 URL 和图中事实；证据综合角色核对后用 Markdown 图片语法把图表引用进调研报告。蓝图与写作、审读、修订角色读取调研报告。专用工具从已有 CSV/XLSX 绘制折线、柱形或散点图；复杂绘图可由该角色使用 Bash 执行绘图代码。公开 Workspace 不增加数据分析报告。
- 当前通用数据分析 Prompt `/server/agent_runtime/prompts/default/zh/sub_agent/data_analyst.md` 要求另写独立分析报告；`data-viz` Skill 本身没有该要求。Writing 数据分析角色已挂载 `data-viz`，沿用图型选择、数据口径、缺失值与可读性核对方法；仅交付 `图表/` 下 PNG 与来源、口径、事实交接。专用绘图工具直接生成 PNG 并核对结果；自定义绘图脚本留在 `内部/暂存/数据分析/`，用 Bash 执行并通过 Skill 的 `validate_figure.py --image-dir 图表` 检查。Skill 的 zh/en 指令、检查脚本与版本同步调整；未对外新增数据分析报告或脚本产物。
- 开发机 `/home/tsk/projects/datgs-backend` 已定向写入上述 Prompt、阶段策略、工具、装配、下游引用及测试；目标单元与 Workspace/API 测试共 `92 passed`，Ruff `E9/F/I` 与 `git diff --check` 通过。尚未执行真实皮书长会话或部署到测试机，生成质量及按需委派行为待实测。开发机工作树混有他人并行改动与既有未提交修改，本轮没有提交、推送或部署；后续归属区分后再形成提交。
- 旧写作任务的 sandbox 仍保留旧名 `证据综合报告.md`；新 Prompt 期待 `调研报告.md`。续写旧任务前须核对迁移范围和具体数据，不直接覆盖或删除既有文件。飞书《皮书 v2》仍是 2026-09-18 的 Prompt 快照，需要另行同步新版。
- 2026-09-20 汤少坤要求为数据分析子智能体开放 Bash，并明确接受以 Prompt 约束资料只读；进一步确认该角色只产出可视化内容，证据综合智能体在《调研报告》中直接引用，不单列数据分析报告。开发机已将 Bash、内部暂存绘图脚本所需的 `write`/`edit` 和 `data-viz` Skill 定向授予此角色；图表发布仍限 PNG。定向测试 `72 passed`、Ruff `E9/F/I` 通过；当前工作树存在一处其他文件的尾随空格，仓库级 `git diff --check` 尚未通过。Bash 可执行任意沙箱命令，因此资料只读属于 Prompt 行为要求，尚无工具级保障。改动未提交、推送或部署；工作树既有并行改动仍保持原样。

## 写作子角色原生读图（2026-09-20）

- 汤少坤确定 Writing 子智能体应采用 `view_image`，使当前百炼 `deepseek-v4.1-flash` 模型直接观察 Sandbox 图片。宏观调研、资料调研专家、证据综合、正文写作、审读和正文修订六个角色已从 `image_reader` 切换至 `view_image`；数据分析角色沿用已有的 `view_image` 核对图表。总规划、深调协调和写作蓝图仍以文字材料为工作输入，没有增加读图工具；写作主智能体未在本次调整。
- 本轮定向测试 `103 passed`，Ruff `E9/F/I` 与相关文件 `git diff --check` 通过。另以一张合成红蓝柱状图调用开发机配置的真实百炼 V4.1 Flash，使用与 `view_image` 相同的多模态 `ToolMessage`，模型正确回答左侧柱子为红色。该调用验证供应商模型接口接受图片工具结果，尚未覆盖 Sandbox 图片加载及完整皮书任务的图表引用与成文效果。
- 开发机的六份角色能力定义、能力矩阵测试与 `docs/experience/` 已按上述分工更新；DATGS 工作树仍混有其他未提交改动，本轮未提交、推送或部署。后续以真实皮书任务验证读图调用及图表在调研报告、蓝图和正文中的衔接。

## 图表发布链接在跨角色交接中的丢失（2026-09-20）

- 开发机现有图表案例 sandbox `f18cbb84-7b9d-410f-aded-8ca1cc08e6f9`：数据分析子任务归档对三张图逐项返回了 `图表/` 原文件路径与 `publish_artifact` 的 OSS URL；`调研报告.md` 三张图均按 OSS URL 嵌入；`写作蓝图.md` 三处只传原文件路径；`草稿/文章.md` 第 55 行将图 1 写为 `![…](图表/图1_峰会序列签署方数量与议题重心.png)`。原文件路径供沙箱内读取与读图，公开 Markdown 的图像目标应沿用发布工具返回的 URL。抽取该报告首张图的 URL 作 HEAD 请求，返回 HTTP 200 且 content-type 为 image/png。
- 工具 `publish_artifact` 在 `results[]` 中按 `source_path` 绑定 `url`；数据分析角色 Prompt 已要求交付两者。2026-09-20 汤少坤选择仅用 Prompt 约束跨角色交接，不增加图片链接校验。开发机已定向调整皮书证据综合、写作蓝图、正文写作和正文修订四份 Prompt：调研报告按发布 URL 嵌图并保留原文件路径；蓝图逐图传递两者；正文与返修使用发布 URL，原路径用于 Sandbox 内查看。未新增图表索引、查询工具、校验逻辑或审读项。`tests/unit/write/test_genre_prompt.py` 为 `39 passed`，目标文件 `git diff --check` 通过；Prompt 效果等待新任务观察。DATGS 工作树仍有其他未提交改动，本次未提交、推送或部署。
