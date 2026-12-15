---
type: Research Report
title: DeepSeek Super-agent 设计与开源实现：Yard 的下一步
description: 阅读DS设计与源码并完成六项回放；按本人纠正以DS协作闭环为首版基线，时间和飞书作为首批来源
tags: [codex-yard, superagent, deepseek, orchestration, research]
status: draft
sources:
  - id: request
    resource: conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b
    author: human:tang-shaokun
    title: 要求准备推进Yard最初设想的功能，先调研Super-agent、阅读DS文章和开源实现
  - id: target-correction
    resource: conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b
    author: human:tang-shaokun
    title: 本人明确要DS的Super-agent；此前延后Router与并行执行的建议已撤回
  - id: probe
    resource: conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b
    author: agent:jarvis
    title: 本会话工具记录含原始Engine与MemoryRepositories的隔离回放脚本及六项检查结果
  - id: event-schema
    resource: conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b
    author: agent:jarvis
    title: 本会话含lark-cli 1.0.98的任务事件与任务详情schema核验，未启动consume
  - id: design-article
    resource: https://x.com/DeepSeekHarness/status/2116857257245987236
    author: project:deepseek-harness
    title: Exploring Super-agent Design — 官方英文设计长文，2026-11-01发布
  - id: prototype
    resource: https://github.com/deepseek-ai/dsh-superagent-prototype/tree/8c32a9dc5d72c033816c6a8110b37f40cf94fba4
    author: project:deepseek-harness
    title: 2026-10-31发布的研究原型，0.1.0，MIT
  - id: yard-baseline
    resource: git://lifekernel/7968b9a4c1a7e570bb12ae642554f3892a934abe/projects/codex-yard
    author: project:codex-yard
    title: 本轮对照的Yard源码基线
generated:
  by: agent:jarvis
  at: "2026-12-15T20:25:39+08:00"
---

# DeepSeek Super-agent 设计与开源实现：Yard 的下一步

**Yard 首版目标已按本人纠正，对齐 DS 公开原型的协作闭环：模型 Router、并行 Worker、订阅直通、引用上下文、主动观察和持久恢复。** 复盘时间与飞书交办作为首批事件来源。此前建议先做规则调度、再引入Router，缩小了首版范围，已经撤回。宿主适配与验收方案见[架构设计](/semantic/entities/projects/codex-yard/superagent-architecture.md)。

这是截至 **2026-11-18** 的研究判断，供确定下一轮产品范围使用。汤少坤本轮要求先研究，下面的实施次序属于 Jarvis 的建议。Yard 原先确认的方向见[项目记忆](/archive/records/semantic/entities/projects/agent-task-workbench.md)。

## 阅读对象与证据范围

对应的“DS 论文”是 DeepSeek Harness 团队的设计长文 **Exploring Super-agent Design: Towards a More Autonomous Agent System**。官方英文版于 11 月 1 日发布，并注明由中文原文机器翻译。文章从工程架构出发，讨论持续交互、并行执行、事件驱动与长期在线，附初步实验及开放问题。[官方文章](https://x.com/DeepSeekHarness/status/2116857257245987236)

开源对应物是 **dsh-superagent-prototype**：10 月 31 日的提交 `8c32a9dc5d72c033816c6a8110b37f40cf94fba4`，包版本 `0.1.0`，MIT 许可。它面向一个 GitHub 仓库，可选接入飞书，以 DSH bundle 运行。README 明确将其定位为研究参考原型，并说明公开代码、内部实现与文章设计之间存在差异。11 月 18 日读取的 GitHub 页面显示约 2.37 万 stars，关注度与可用于生产的程度需分别评估。[README](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/README.md)

本轮读取了官方文章全文，按顺序阅读原型的 000—006 文档，再阅读 007 的核心架构、持久化、模型接口和开放问题，以及 008 的 Source 接入约定；沿代码核对 `core`、Runtime、Effects、Outbox、Sessions、DshExecutor、角色 preset 和相关测试。另对照 Yard 当前调度与通知源码。官方 X 正文通过代理直读官方 HTML 成功；微信中文原文返回验证页，因此正文理解以官方英文版为准。

## 用户会得到什么

用户把新任务、补充要求和结果确认交给同一个入口。系统保存每项工作的身份与进度，把补充信息送给负责相应工作的 Worker；用户需要时可以进入执行会话查看细节。结果和问题汇总回来，执行会话成为可以展开的工作细节。

这种交互对应 DS 的两个角色：Router 保持跨任务的连续性，Worker 保持单项工作的专注。Router 分派独立工作、传递关联信息；具体技术判断与复杂任务内部的分工由 Worker 承担。DS 允许 Worker 内部继续使用子智能体。[角色与提示词](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/004-prompts.md)

下面概括公开原型的消息路径。订阅传递上下文，是否获得新工作授权另有规则。

```mermaid
flowchart TD
  S[来源接收事件] --> I[记录 Trigger 与去重]
  I -->|命中订阅，投递上下文| W[负责该任务的 Worker]
  I -->|需要判断新工作| E[代码准入与 Router 研判]
  E -->|接单并记录授权| T[持久任务 Ticket]
  T -->|派工 Assignment| W
  W -->|结构化结果或问题| R[Router 组织回复]
  R -->|交付到原请求位置| H[用户]
  H -->|补充要求或回答| S
```

人的后续消息若已归属某个 Worker，会绕过再次研判；机器人和 CI 事件可同时作为订阅上下文与新工作候选，仍需经过对应准入规则。一个 Thread 可以有多个 Ticket，Ticket 也能订阅多个 Thread。[领域模型](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/001-domain.md)、[接收代码](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/intake.ts)

## 源码里值得采用的机制

| 机制 | 原型如何实现 | 对 Yard 的意义 |
| --- | --- | --- |
| 任务有独立身份 | Ticket 保存授权、来源、输入、执行分配；状态由任务规则决定 | 一个 turn 结束后，任务仍可等待评审、接收追问或继续工作 |
| 后续消息直达 | Thread 保存订阅；Worker 处理范围内的补充，范围外的请求交回 Router | 用户少做会话选择，Router 少做重复分派 |
| 先保存，再执行 | Engine 同步事务改变状态；Effects 在提交后启动会话、投递消息或回复 | 服务崩溃后仍能知道哪些工作等待执行 |
| 对外回复留回执 | Outbox 保存消息身份和投递状态，失败后退避重试；Source 负责远端幂等 | 恢复连接时控制重复回复，并保留失败去向 |
| 有界上下文 | 事件卡片携带摘要、关联对象 ID 和续读入口；读取结果继续提供下一跳引用 | Router 按需找回关联任务，控制上下文体积 |
| 人的追问优先 | WorkerSlots 为人的唤醒允许一个额外名额，唤醒优先于新任务启动 | 后台任务满载时仍能推进已有工作的人工交互 |

前两项见[任务生命周期代码](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/tickets.ts)；持久副作用与回执见 [Effects](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/app/effects.ts)、[Outbox](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/app/outbox.ts)；上下文与资源引用见[资源读取接口](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/app/resources.ts)；并发名额见[执行器](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/executor/dsh.ts#L171)。

这里可以复用经典的持久工作流思路：保存进度、持久记录待执行动作、执行后记录结果，并为重放提供稳定身份。Temporal 的官方说明也以事件历史恢复工作流状态。对 Yard 当前规模，DS 这种单机事务和待执行队列值得先验证；引入工作流平台需要有实际规模或运维收益。[Temporal Event History](https://docs.temporal.io/encyclopedia/event-history)

### 授权与停止需要保留完整语义

原型用代码检查来源、发送者、准入方式和授权范围，模型负责语义研判。主动发现的工作默认处于 `observe`：记录“本来会接单”的判断，待人工检查后再切到 `auto`。直接请求在这两个模式中都能处理。[授权说明](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/002-authorization.md)

人工停止撤回该任务授权，收到后续评论时原任务仍保持停止状态；正常结束的任务可以在授权仍成立时被人的消息唤醒。策略变化会通知受影响的运行任务；恢复已结束任务前再次检查授权。把这些行为迁入 Yard 时，应分别呈现“停止任务”“暂停接收新工作”和“执行器暂时空闲”。[Engine](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/engine.ts)、[Policy](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/policy.ts)

### 恢复、就绪和完成各自有依据

输入分别记录是否投递、是否进入会话历史，以及随后是否产生报告或结束 turn。重启会保留未消费输入并附恢复提示，提醒执行器先核对已有外部操作。`ready` 表示成果可评审；关联 PR 尚未满足结束条件时，Ticket 会继续保留。[Assignments](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/assignments.ts)、[执行说明](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/003-execution.md)

Yard 适配时还有一项具体约束：现有调度器在写入结果未知时保存 `uncertain` 状态，并通过原消息身份查找执行结果。新的编排必须继续处理这种不确定状态，不能因队列重试而重复发送启动请求。[现有调度恢复](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/scheduled-tasks.md)

## 设计文章与公开原型的差距

| 文章中的设计 | 本轮在公开原型中的核对结果 |
| --- | --- |
| Router 与隔离 Worker | 已实现，每个 Ticket 一个执行会话和工作目录 |
| 订阅直通、批量候选与引用式上下文读取 | 已有 Engine、Sessions 与资源接口支撑 |
| 长命令异步运行 | Router、Worker preset 将超 5 秒的前台命令转入后台；新输入在后续执行步骤处理 |
| 多来源连续交互 | 当前提供 GitHub 和可选飞书；部署以一个 GitHub 仓库为中心 |
| 云端计算、状态与 BYOM 执行环境分离 | 当前 DshExecutor 通过本 DSH 进程和目录执行，通用远端执行层仍需另做 |
| 独立 Watchdog 判断停滞与偏航 | 已有内部健康状态、重试和恢复；本轮检查的入口及源码未发现文章所述独立 Watchdog Session |
| 环境信号触发提前工作 | 已支持规则约束下的推断接单及观察模式；收益取决于规则和具体任务 |
| 跨月长期记忆 | 文章列为开放问题；代码当前也没有历史记录清理机制 |

设计愿景依据[官方文章第 2—8 节](https://x.com/DeepSeekHarness/status/2116857257245987236)；实现依据 [Runtime](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/app/runtime.ts)、[preset](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/cordis.patch.yml)、[架构与持久化说明](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/007-architecture.md)。

还有两处会影响复用方式。第一，文章允许 Router 不带 Bash，公开 preset 实际保留 Bash，仅关闭专用文件写入、编辑等部分工具；其角色分工包含提示词约束。第二，Router 和 Worker 均以操作系统用户权限执行，目录、CLI 包装和 blocked-command 设置用于确定默认行为。部署隔离需要相应的系统账号或运行环境。[preset](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/cordis.patch.yml)、[部署说明](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/006-deployment.md)

## 实验读到了什么

DS 的端到端实验每种配置运行 5 次；每轮约 300 条消息，约 20 个工作请求，编码用耗时工具模拟。图注还说明消息间隔和工作时长缩放为四分之一，模型调用耗时保持原值。以下数字用于理解该合成负载中的调度表现。

| 配置 | 完成耗时 p50 / p95 | 每轮缓存读取 token |
| --- | --- | --- |
| Super-agent | 12.4 / 15.7 分钟 | 23.2M |
| Super-agent，关闭直通 | 12.6 / 15.5 分钟 | 31.8M |
| 单会话，普通委派提示 | 20.4 / 29.5 分钟 | 6.1M |
| 单会话，优先委派提示 | 13.8 / 29.0 分钟 | 10.8M |

两级设计降低了该实验的长尾耗时，缓存读取量也更大。直通相对关闭直通节约约 **27%** 缓存读取 token；两者完成耗时接近。缓存读取量只是费用的一部分，仍需结合其他 token、模型价格和执行成本计算总费用。

Router 单层压测使用真实模型与模拟 Worker；候选到达率约从每分钟 1 个升到 40 个，平均批量从 1.0 升到 2.8，单项决策摊销推理耗时从 6.4 秒降到 1.6 秒。这为先使用单 Router 提供了初步依据，后续应以 Yard 实际负载检查瓶颈。[官方实验第 7 节](https://x.com/DeepSeekHarness/status/2116857257245987236)

本轮额外在 Node `24.16.0` 下直接加载原始 `Engine` 和 `MemoryRepositories`，用确定性的准入及执行端口回放，六项检查通过：

1. 同一 Trigger 重复接收只保存一次。
2. 同一请求重复 accept 只产生一个 Ticket。
3. 已订阅任务收到的人的后续消息直接进入原 Ticket，不新增研判。
4. 人工停止后原 Ticket 保持结束状态，并通知执行器停止。
5. 停止后的新请求返回研判，不直接恢复原 Ticket。
6. 测试准入规则拒绝未列入允许名单的人，模型研判不被调用。

验证范围为领域代码与替代端口，结果及回放脚本保留在[本会话工具记录](conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b)。真实模型判断、SQLite 崩溃恢复、DSH 后台工具及外部投递需要各自的集成验证。本轮没有安装 DSH、接入新信源或改变 Yard 服务。

## Yard 已有的基础与缺口

| 工作 | 当前基础 | 仍需补齐 |
| --- | --- | --- |
| 网页关闭后继续执行 | 独立 Yard 服务和 Codex 后端 | 为持续任务保存所有权与生命周期 |
| 创建工作会话 | `automations.ts` 已调用 `thread/start`、`turn/start` | 通用任务分派、工作目录准备、结构化报告 |
| 本机与远程项目 | `hosts.ts`、原传输与项目目录 | 按任务选择明确的 host、项目与执行边界 |
| 发送与重启恢复 | `clientUserMessageId`、按消息身份回查、`uncertain` | 持久输入队列、投递与消费确认、追问归属 |
| 通知与人工介入 | 完成、失败、等待回答的浏览器通知 | 集中列出待回答、待评审和失败任务，提供直接操作 |
| 定时运行 | 独立任务库、到期调度与恢复 | 监测任务是否推进的控制循环及其权限 |
| 跨任务连续性 | 可读取持久会话历史 | Router、任务关联、订阅及按引用找回上下文 |

依据为 [Yard README](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/README.md)、[调度源码](../../../projects/agent-yard/src/native/automations.ts)、[主机目录](../../../projects/agent-yard/src/native/hosts.ts)、[通知观察器](../../../projects/agent-yard/src/native/notifications.ts)。本轮未发现 Yard 项目自有源码已经实现上述通用 Ticket 与订阅编排。

**建议复用 DS 的领域核心及 Router/Worker 协作语义，再用 Yard 的现有 Codex 连接实现宿主适配。** 原型 `src/core/` 共 15 个 TypeScript 文件、2,088 行；内部导入和 Node 内置模块即可加载。本轮回放已验证这一层能在无 DSH 环境运行。角色提示词、研判/订阅/报告/回复工具与资源读取仍需一并适配，并以完整协作闭环验收。[核心入口](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/index.ts)、[端口定义](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/ports.ts)

执行适配仍要处理真实的协议差异：运行中的输入如何注入、何时确认消费、启动结果未知如何回查、审批如何呈现。这些问题决定实际复用成本。原型完整 Runtime 还绑定 DSH 的会话、工具、提示词和 Web 服务，并会调整进程环境；直接装入完整 bundle 是另一条需要单独评估的集成路线。[插件入口](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/index.ts)、[DSH 执行器](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/executor/dsh.ts)

## 首轮方向：先做事件驱动

本报告完成后，汤少坤进一步明确首轮优先事件驱动，举例复盘时间和飞书新增任务且“@Jarvis”。本人原意与尚未明确的交办方式保存在[项目记忆](/archive/records/semantic/entities/projects/agent-task-workbench.md)。以下为据此调整的研究建议。

本人随后要求架构面向Super-agent，并明确“我想要那个”。以下入口建议沿用；首版能力范围以修订后的[架构设计](/semantic/entities/projects/codex-yard/superagent-architecture.md)为准，保留模型Router和多个Worker。本报告保留文献、源码与API核验依据。

这里的订阅对应经典发布/订阅模型：事件描述已经发生的事，规则描述收到哪些事件、在什么条件下调用哪项处理流程。DS原型的Thread订阅还承担将后续消息送给已有Worker的职责。[发布/订阅模式](https://learn.microsoft.com/en-us/azure/architecture/patterns/publisher-subscriber)

| 入口 | 订阅条件 | 处理 |
| --- | --- | --- |
| 时间器发出约定复盘时点已到的事件 | 命中对应复盘计划 | 启动既有复盘准备与待聊流程，成稿沿用本人明确收尾的规则 |
| 飞书任务创建或交办关系变化 | 属于已授权范围，确认任务交给Jarvis | 创建对应执行；已有执行则更新输入，保持与原飞书任务的关联 |

建议共享一条路径：**事件接收与保存 → 代码准入 → Router研判或已有订阅直通 → 创建或续办任务 → 保存报告并回复**。模型Router首版即接入，时间与交办条件保留为可核验的来源规则。Yard现有定时任务、常驻执行与通知可作为接入基础。

2026-11-18以本机`lark-cli 1.0.98`的`event list --domain task`、`event schema`核对，合法事件为`task.task.update_user_access_v2`，包含`task_create`、`task_assignees_update`及标题、描述、完成状态等变更。事件载荷提供`task_guid`和`event_types`；需要调用任务详情接口读取内容和成员，再匹配交办条件。任务详情具有`members[].id/type/role`，CLI也提供注册任务智能体的能力，但本轮未执行注册。[任务详情规范](https://open.feishu.cn/document/task-v2/task/get.md)、[CLI核验记录](conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b)

正式负责人身份是Jarvis建议优先验证的交办条件；任务正文或评论的正式“@”提及，其身份载荷、可见性和对应通知事件仍需按实际入口核对。应用身份事件覆盖应用负责的任务，用户身份事件覆盖该用户可见任务；配置完成后还应以真实任务验证接收范围。飞书支持长连接与Webhook两种接收方式。[官方事件订阅说明](https://open.feishu.cn/document/server-docs/event-subscription-guide/overview.md)

持久化时至少保留事件身份及处理状态，并关联飞书任务与执行。飞书采用至少一次投递，同一事件可能重复到达，需按`event_id`去重；同一任务的不同更新也应进入原执行，避免每次修改都新建工作。定时事件则应以同一计划的同一触发时点识别重复。断线补查与已完成任务再次交办的语义进入后续验证。[事件投递与重试](https://open.feishu.cn/document/server-docs/event-subscription-guide/overview.md)

本轮只查询了文档和本地schema，未执行`event consume`、增加服务端订阅、注册智能体或发送外部消息。

交互上建议保留现有会话入口，增加按任务呈现的总览，把“需要我回答”“等待我评审”和“执行失败”放在前面。DS 的面板也以人工接手事项优先；任务状态和详细执行历史可以逐步展开。[面板原则](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/005-panel.md)

下一轮小试应同时观察任务成功率、追问送达正确率、人工干预次数、从请求到获得可评审结果的耗时 p50/p95、全部模型成本，以及重启后重复或遗漏工作。可在相同模型和任务集上，比较当前操作方式与两级编排；确认存在收益后，再比较开启和关闭直通。这样能分别看到产品收益与具体机制的作用。

## 近期社区方向

旁读两个独立项目的 README，确认这种编排正在被移植到其他执行器。这部分用于找实现线索，本轮未做源码或运行核验。

| 项目 | 作者公开描述 | 可继续参考的部分 |
| --- | --- | --- |
| [vicfei/dsh-super-agent](https://github.com/vicfei/dsh-super-agent) | 将准入、观察模式和工单用于通用 CLI Worker，列出 Codex、Claude Code 等 | 执行器适配及准入策略；需要核对其独立实现与官方语义的差异 |
| [yingpengma/cc-super-agent](https://github.com/yingpengma/cc-super-agent) | 用 Claude Code 会话、Markdown 任务记录和独立定时 Watchdog 实现持续协作 | 单入口下的多项目任务组织、可读任务记录和人工介入方式 |

DS 设计允许模型由宿主配置；上层任务编排、底层会话运行时与模型提供方可以分别选择。Yard 后续可继续使用已支持的模型与后端，复用本轮核实的任务组织机制。
