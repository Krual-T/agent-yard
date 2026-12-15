---
type: Research Record
title: "Codex 子智能体交互与 DARPA 异步改造调研"
description: "研究记录：Codex 子智能体交互与 DARPA 异步改造调研；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-15-async-subagents-research.md"
    author: project:lifekernel
---

# Codex 子智能体交互与 DARPA 异步改造调研

调研与实施日期：2026-10-15。用户明确目标系统为 DARPA，并授权按五个工具、主子统一消息时机、按轮释放执行资源的方案实施。第 1—3 节保留调研依据，第 4—5 节说明目标行为；实施范围和实际验证结果见第 6 节。

后续关于 AgentState、checkpoint 与动态输入队列的讨论及真实框架实验，见 [LangGraph State 与存储机制](/semantic/concepts/agents/langgraph-state-storage.md)。该调研没有替换现有收件箱实现。

**Codex 的子智能体独立运行，主智能体可以继续工作，也可以等待结果。DARPA 的改造复用异步 I/O、后台执行和持久化基础，调整子任务与父 Turn 的生命周期、消息接收方式，以及前端的会话状态和事件订阅。**

证据分为当前会话可用工具、官方文档、Codex 本地源码和 DARPA 工作树。Codex 本地源码基线为 `966932124`，提交日期 2026-05-30；它用于解释可见实现，不代表当前桌面产品全部内部实现。调研开始时 DARPA 开发机后端 HEAD 为 `0f0ae10`，前端 HEAD 为 `8c97ee5`；实施分支随后纳入后端 `3358511` 的角色与 Skill 更新。开发机两份主 Prompt 的既有暂存修改保持原样。

## 1. Codex 的主、子智能体怎样交互

每个 Agent 有自己的上下文与执行循环。主智能体把任务和必要信息交给子智能体，运行时负责调度、投递消息和状态通知；双方通过消息交互。是否共享文件、工具或外部数据，由宿主提供的环境决定，不能从上下文独立推导出文件隔离。

当前会话提供以下协作动作，官方 Responses Multi-agent 文档也公开了同名动作；它们与旧版 CLI 的工具名称可能不同。

| 动作 | 主智能体获得什么 | 对执行的影响 |
| --- | --- | --- |
| `spawn_agent` | 子智能体标识 | 创建并启动子任务，返回时任务通常仍在进行 |
| `send_message` | 投递动作的回执 | 给现有 Agent 发送消息；不会为闲置 Agent 启动新 Turn |
| `followup_task` | 追加任务的回执 | 给子智能体追加工作；闲置时启动 Turn，运行时投递要求 |
| `wait_agent` | 有更新、被用户输入唤醒或超时的提示 | 调用者等待消息；子智能体继续运行 |
| `interrupt_agent` | 被中断者此前的状态 | 中断当前执行，保留其上下文 |
| `list_agents` | Agent 树和状态 | 只读查询 |

来源：[OpenAI Multi-agent](https://developers.openai.com/api/docs/guides/responses-multi-agent)，以及本次会话实际工具定义。模型发出协作动作，宿主执行动作；应用不应把 hosted `multi_agent_call` 当作自己需要执行的普通函数调用。

本地 Codex 源码进一步显示：

- `multi_agents_v2/spawn.rs:121` 创建子线程并提交初始输入，`:225` 返回任务标识；参数没有 `sync` 开关。
- `multi_agents_v2/message_tool.rs:15` 区分仅入队和触发 Turn。该版本追加工作使用 `assign_task` 名称，当前会话使用 `followup_task`。
- `multi_agents_v2/wait.rs:63` 订阅 mailbox，通过异步通知等待更新。
- `agent/control.rs:1009` 为子线程注册完成监听，终态经消息发给父线程；该路径设置 `trigger_turn=false`。

以上路径均位于本机 `/home/Shaokun.Tang/Projects/codex/codex-rs/core/src/`。完成通知进入父 Agent 的输入队列，不意味着任意已经结束的父会话都会自动开始下一轮。运行中的消息还要在宿主允许的边界被消费；当前会话说明为模型消息边界或待执行工具结束后。

### 生命周期与停机状态

Codex 的本轮完成、执行中断和运行实例关闭具有不同语义。当前官方用户文档同时说明可以停止运行中的子 Agent，以及关闭已完成的 Agent 线程；不同宿主暴露的工具并不相同。本会话提供 `interrupt_agent`，没有暴露 `close_agent` 或 `resume_agent`，不能把本会话六个工具当作所有 Codex 版本的完整生命周期接口。[Codex 子智能体管理](https://learn.chatgpt.com/docs/agent-configuration/subagents)

本地源码基线 `966932124` 的 `codex-rs/protocol/src/protocol.rs:1573` 定义了以下 `AgentStatus`；这是该源码版本的精确枚举，不保证与当前桌面产品内部实现完全一致：

| 状态 | 含义 |
| --- | --- |
| `pending_init` | 等待初始化 |
| `running` | 当前正在执行 |
| `interrupted` | 当前 Turn 被中断，仍可接收后续输入 |
| `completed` | 当前 Turn 完成，携带可选的最终回复；Agent 仍可被追加工作 |
| `errored` | 遇到错误，携带错误信息 |
| `shutdown` | 运行实例已关闭 |
| `not_found` | 未找到目标 Agent，是查询结果，不是正常业务阶段 |

`core/src/agent/status.rs:6` 从事件推导这些状态：`TurnComplete` 对应 `completed`，`ShutdownComplete` 对应 `shutdown`。该枚举没有单独的 `idle` 或等待人工回答状态，不能据此判断后台是否有模型请求或工具执行。当前会话实查也显示审阅子 Agent 在交付后为 `completed`，后续可用追加任务再次执行。

`core/src/agent/control.rs:731` 的中断只提交 `Op::Interrupt`；`:751` 的 `shutdown_live_agent` 会保存记录、等待实例终止并释放注册占用，但不标记持久委派关系为关闭；`:773` 的 `close_agent` 则将委派关系标记为 `Closed`，再关闭自身及活动后代。关闭运行实例不等于删除已有上下文或成果，也不能将一次 `shutdown` 直接解释为永远不可恢复。

### 能否选择同步方式

可以选择**等待结果的协作方式**。例如要求 Codex：“启动两个子智能体，等两者都完成后再分析和回答。”官方也把是否等待写入委派提示作为控制方式。[Codex Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)

| 编排方式 | 执行顺序 | 主智能体能否同时做其他事 |
| --- | --- | --- |
| 顺序等待 | 启动 A → 等 A 完成 → 启动 B → 等 B 完成 | 依赖链上的工作等待 |
| 并行后汇合 | 启动 A、B → 等所需结果齐全 → 汇总 | 可以先做独立工作 |
| 后台协作 | 启动 A、B → 继续对话 → 接收结果后处理 | 可以 |

`wait_agent` 被消息或超时唤醒后，主智能体仍要检查所需任务是否完成。等待通知不等于等待全部任务完成；需要“全部完成”时由编排逻辑维护条件。此次未发现当前协作接口提供把独立子 Agent 切换为嵌套同步函数的参数。

## 2. LangChain 和 LangGraph 提供哪些能力

需要分别判断四件事：Python I/O 是否异步、多个任务能否并行、父 Agent 是否等待结果、任务能否跨 HTTP 连接及进程重启继续执行。前两项成立，后两项仍可能不成立。

LangChain 的 Subagents 文档明确区分同步委派与后台委派：同步调用等待子任务完成；后台调用先返回标识，随后查询状态和结果。文档也明确说明这里的异步不等同于 Python `async/await`，完成后的用户通知需要应用处理。[LangChain Subagents](https://docs.langchain.com/oss/python/langchain/multi-agent/subagents)

| 能力 | 对应接口或机制 | DARPA 中的用途 |
| --- | --- | --- |
| 同步等待一个图 | `invoke`；或 `await ainvoke` | 实现“必须拿到结果才能继续”的依赖 |
| 图中的并行分支 | LangGraph 节点、子图与结果合并 | 预先明确的研究流程；并行不自动解除父流程的等待 |
| 保存与恢复执行状态 | checkpointer、独立 `thread_id` | 保留主子各自的上下文和恢复位置 |
| 服务端后台执行 | Agent Server `runs.create`，随后 `runs.join` / 查询 | 创建独立运行；需要部署 Agent Server，不能把 SDK 当作队列服务 |
| 后台子智能体工具 | Deep Agents `AsyncSubAgentMiddleware` | 参考其启动、查询、追加、取消与状态保存语义 |
| 跨多轮事件订阅 | Agent Server thread streaming | 参考会话级订阅；生命周期覆盖多个 Run |

来源：[Subgraphs](https://docs.langchain.com/oss/python/langgraph/use-subgraphs)、[Persistence](https://docs.langchain.com/oss/python/langgraph/persistence)、[Background runs](https://docs.langchain.com/langsmith/background-run)、[Streaming](https://docs.langchain.com/langsmith/streaming)。持久化 checkpoint 保存恢复所需状态；任务调度、重新领取及副作用处理仍需执行服务负责。

Deep Agents 的现成后台工具包括 `start_async_task`、`check_async_task`、`update_async_task`、`cancel_async_task`、`list_async_tasks`。任务使用独立线程，状态保存于专用 `async_tasks` 通道。其 `update_async_task` 通过中断旧 Run 并创建新 Run 处理新要求，与 Codex 的队列消息语义有区别。该文档不能作为“完成后一定自动唤醒父 Agent”的保证。[Async subagents](https://docs.langchain.com/oss/python/deepagents/async-subagents)

**DARPA 建议继续使用已有 LangChain/LangGraph 与 Sessions 运行能力，参考上述交互语义扩展。** 当前依赖声明为 LangGraph `>=1.2.6,<1.3`、LangChain `>=1.3.0,<2.0`，并使用 PostgreSQL checkpointer；没有声明 Deep Agents。引入 Agent Server 会涉及运行所有权、鉴权、存储和部署的重新分工，本次所需能力可以由现有模块承担。

## 3. DARPA 改造前的能力与限制

代码检查范围：开发机 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack`。下表路径相对该目录。

| 当前行为 | 代码证据 | 改造含义 |
| --- | --- | --- |
| `spawn_agent` 创建独立子线程、checkpoint，等待子图完成才返回 | `darpa_backend/app/modules/agent/harness/tools/spawn_agent.py:702`；等待位于 `:838` | 可以复用角色、上下文和存储；需要独立调度与立即回执 |
| 主 Agent 的执行已脱离 HTTP 请求，但仍由 API 进程内任务承担 | `darpa_backend/app/modules/agent/sessions/run_coordinator.py:241`、`:267` | 复用现有后台执行；页面断连不取消，进程退出后的自动恢复属于另一项能力 |
| 主、子 Thread、Turn、Cell 已有持久状态 | `sessions/models/agent_sessions_thread_model.py:43`；`sessions/repositories/agent_session_repository.py:291` | 继续扩展现有模型，避免再建一套平行的通用 Task 模型 |
| 子线程当前只有一个由线程 ID 推导的 Turn | `harness/presentation/ids.py:44` | 追加要求需要子线程支持多个 Turn，复用现有 Turn 序列 |
| 父执行结束、失败或取消时，会收敛活跃子任务的状态 | `sessions/run_coordinator.py:392`、`:503`、`:571` | 调整为依赖明确的子任务处理规则 |
| 活跃或等待回答的会话拒绝新 Turn | `sessions/service.py:1096` | 增加持久收件箱，明确排队、补充要求与取消的语义 |
| 完整 Cell 状态和 Turn 终态先写 PostgreSQL，再推 Redis；文本 delta 经 Redis 实时传输 | `sessions/events/dispatcher.py:32`、`:137` | 保留这条数据所有权规则，扩展会话级通知 |
| 事件订阅限定单个 Turn revision，遇该轮 `stream_end` 返回 | `sessions/events/dispatcher.py:85` | 父回复结束后，仍需独立通道接收子任务与后续运行变化 |
| 前端以单个 `activeAddress` 管理运行和发送 | `frontend/hooks/use-agent-chat.ts:69`、`:150`、`:375` | 将输入、当前回答和后台任务状态分别表示 |
| Composer 在 `isStreaming` 时拒绝发送 | `frontend/components/agent-chat/chat-composer.tsx:88` | 允许后台工作期间继续聊天，主回答执行中可提交排队消息 |
| 对标镜鉴主助手尚未配置子角色或委派工具 | `darpa_backend/app/modules/agent/applications/benchmarking/assistants/main/definition.py:20` | 需要同时接入应用角色与委派能力 |
| 子线程保存父助手 ID、展示类型，配置为空 | `sessions/repositories/agent_session_thread_repository.py:211` | 独立恢复所需的稳定子角色与输入配置必须持久保存 |
| Artifact 保存路径与 URL，子结果归档使用子线程级文件名 | `sessions/models/artifact_model.py`；`harness/tools/spawn_agent.py:171` | 增加按执行保留的内容引用，支持多轮子任务与版本审验 |

这里的“异步 I/O + 同步等待子任务”是当前代码事实；是否已有框架内部并行工具调用，不影响这个父子等待关系。

## 4. 建议采用的交互方式

以“比较若干 DARPA 项目并撰写报告”为例：主助手委派项目资料研究，收到任务标识后向用户说明任务已启动；用户可以继续补充比较维度。研究结果保存后，系统通知主助手。主助手检查当前要求和证据是否齐全，再组织写作与审验。资料研究可以并行，写作依赖证据，审验依赖具体报告版本。

```mermaid
sequenceDiagram
    participant U as 用户与前端
    participant M as 主助手
    participant S as Sessions 调度与持久化
    participant C as 子助手
    U->>M: 发起项目比较
    M->>S: 登记子任务与初始输入
    S-->>M: 返回 child_thread_id，状态 pending
    S->>C: 独立运行，写自己的 checkpoint
    M-->>U: 本轮回复结束，研究继续
    U->>S: 补充比较维度
    S->>M: 串行交付新输入
    M->>S: 向目标子助手发送补充要求
    S->>C: 在执行边界交付，或排入后续 Turn
    C->>S: 保存结果与完成通知
    S-->>U: 更新后台任务卡片
    S->>M: 消费完成通知并运行汇总
    M-->>U: 提交有来源的比较结果
```

图中为建议行为。主助手的本轮回复结束、子任务结束、整份报告交付完成，分别由对应对象表示。

### 4.1 执行与消息

**复用 `AgentSessionRunCoordinator` 管理独立的 `asyncio.Task`，LangGraph 负责每个 Agent 的执行。** 每位 Agent 对应持续存在的子 Thread，每轮工作对应一个 Turn。Harness 通过注入协议调用 Sessions，保持现有禁止反向导入 Sessions 的依赖方向。

按用户在 2026-10-15 提出的操作抽象，模型侧保留五个工具；DARPA 的 `send_message` 明确包含闲置时启动工作的行为，因此无需另设 `followup_task`。

用户随后明确主 Agent 也支持 `immediate` 和 `after_current`。两者统一走按目标 Thread 投递的消息路径：前端向主会话发送时携带相同 `delivery` 参数，主子 Agent 共用收件箱、执行所有权、模型边界注入与结束取信；消息来源和权限仍按真实发送方保存。

| 操作 | 建议接口 | 成功含义 |
| --- | --- | --- |
| 启用子智能体 | `spawn_agent(description, subagent_type, prompt)` | 子线程和初始输入已持久化、已提交运行；返回 Agent 和消息标识 |
| 发送消息 | `send_message(agent_id, message, delivery="immediate"\|"after_current")` | 输入已持久化，返回消息标识与投递状态；不代表已经处理 |
| 等待 | `wait_agent(agent_ids, until="all"\|"any", timeout=...)` | 返回指定执行的终态或因新输入、超时而提前结束等待的原因 |
| 取消 | `cancel_agent(agent_id)` | 请求停止该 Agent 当前执行及取消前已接收的待处理工作；返回取消状态，实际停止后再标记终态 |
| 列出子智能体 | `list_agents()` | 返回当前会话可访问的子树、各 Agent 当前 Turn、状态、进展和结果引用 |

两种发送模式只决定消息何时进入工作：

| 目标状态 | `immediate` | `after_current` |
| --- | --- | --- |
| 闲置 | 启动新 Turn | 启动新 Turn |
| 正在执行 | 下一次安全模型调用前注入当前 Turn；若该轮已结束，启动后续 Turn | 绑定接收时的当前 Turn，等该轮结束再启动后续 Turn |
| 正在等待其他 Agent | 让等待工具带完整回执提前返回，再交付消息 | 保持等待，消息留到本轮结束 |
| 等待人工回答 | 普通消息先排队；明确回答通过已有人工输入恢复入口处理 | 留到该轮结束 |

“立即”表示尽快参与当前工作，不修改已经发给模型的输入，也不强行取消在途工具。“完成后”指整轮 Agent 工作结束，不能在某个工具刚完成时提前交付。执行失败也会结束该轮，后续输入可开启新 Turn 并带上失败信息；显式取消会撤销取消前尚未处理的输入，避免刚停止又被旧排队消息启动。取消保留上下文，之后明确发送的新消息仍可启动该 Agent。父任务整体取消还需沿已有委派关系取消其活跃后代，见 4.4。

**新增一份 Sessions 所有的持久收件箱，统一保存输入与完成通知。** 保存消息 ID、目标 Thread、真实来源、内容或结果引用、投递模式、所等待的 Turn/revision、处理状态。用户请求沿用客户端请求 ID 去重；完成通知按来源子 Turn/revision 去重。消息确认只能在其内容或消息标识已进入 checkpoint 后推进，避免中途退出导致消息被误认为已处理。系统消息保留真实来源，不伪装成用户输入。

`send_message` 先写收件箱，再通知目标线程的协调器。运行中的 Agent 通过 LangChain 的 `abefore_model` 读取可投递的即时消息，返回 messages 状态更新，随后才发起模型调用；已有工具调用须先形成完整结果。`after_current` 由协调器在本轮终态保存后取出，作为下一轮输入。这个 hook 是官方提供的逐次模型调用边界，实际与 DARPA 现有 middleware 顺序、消息 reducer 的配合仍需原型验证。[LangChain 自定义 Middleware](https://docs.langchain.com/oss/python/langchain/middleware/custom)

同一 Thread 同时只允许一个运行者写 checkpoint。现有按 run_id 领取的所有权需扩展到线程边界，发送、启动、结束取信和取消共享该串行约束：写入消息后，若线程已闲置就登记新运行；执行结束时先保存终态，再检查收件箱并决定启动下一轮或释放线程。这样覆盖“发消息时恰好结束”的竞争，避免丢失唤醒或同时启动两轮。扩展现有 `run_coordinator.py:185` 与 `redis_store.py:451` 的 quiesce 和停止确认：新运行须在旧执行确认停止后启动；租约失效或停止状态不明时，消息保持待处理，不能仅凭租约过期将线程视为闲置。不为同一活跃线程并发调用 `ainvoke`。

等待使用事件通知挂起当前协程，不反复调用模型查询。调用时固定所等待的 Turn/revision，避免子 Agent 后续自动开新一轮后，原等待目标也跟着变化。等待期间不占模型调用额度，但保留轻量协程；本方案不引入释放 worker 后重建等待图的机制。所等待子任务的完成通知只更新等待条件，`all` 在全部指定执行进入终态后返回；普通即时补充消息可提前结束等待，并返回明确原因。取消走取消流程；超时只结束等待，不取消子任务。执行额度不能被等待中的父任务占满而阻塞其子任务。

完成通知包含子 Thread、Turn/revision、状态、摘要和产物引用。父 Agent 正在等待该执行时，按上一段的等待条件交付；其他运行中情况按即时消息规则消费，闲置且委派关系仍有效时启动结果处理 Turn。多个已到达结果可合并读取。接收端用持久通知标识避免同一结果既作为等待回执、又作为新消息触发重复汇总；已由等待回执交付的通知不再重复投递。

#### Agent 的存在与每轮执行

五个工具覆盖启动与工作调度，其中取消只结束工作。生命周期设计还要分别表达：Thread 是否允许继续接收工作、当前 Turn 是否运行或等待，以及上一轮是完成、失败还是取消。后两项从现有 Turn 和执行所有权读取，不另外复制一份 Agent 状态真相。

建议主子 Agent 都按需运行：一轮完成、失败或取消并确认执行停止后，协调器释放该轮 Task 和执行额度，保留 Thread、checkpoint、消息和产物。前端显示“空闲”，同时保留上一轮结果；下一条可处理消息到达后再启动。这里不需要给每位 Agent 常驻一个进程，也不应为了回收执行资源而删除上下文。等待人工输入仍属于未结束的 Turn，不能当作空闲而任意新开一轮。

用户确认按上述方式自动释放执行资源。Agent 身份由 Thread 保存，后续消息复用已有上下文启动新一轮；本次操作集合保持五个工具。

### 4.2 后台执行与恢复

**这组操作沿用现有进程内执行，不接入 Taskiq。** Taskiq 可以承载独立 worker 的排队和调度，但不会自动提供 Agent 的上下文、消息投递时机或父子关系；当前五个操作由 Sessions、收件箱和 LangGraph 即可实现。

每个子 Agent 使用独立 Thread/checkpoint，运行不依附创建它的 HTTP 请求或父工具协程。父工具在提交后返回标识，协调器维护后台 Task 的强引用、状态与取消。多个 API 进程之间复用现有 Redis 通知和线程所有权；接收进程先保存消息，再通知执行所在进程。协调器在模型边界和 Turn 结束时均读取持久收件箱，等待时通过通知唤醒并以有界重查补偿通知丢失。

复用现有 Bundle 解析流程，在子线程保存顶层应用 ID、稳定子角色 ID、模型选择、授权知识范围、附件与 sandbox 引用。当前子线程的父助手 ID、展示类型和空配置不足以支持后续多 Turn 独立调用；即使不使用 worker，这些输入也需要保存。实际模型、工具和上下文按配置解析，不持久化活的 `ToolRuntime` 或模型对象。

本方案保留现有进程退出行为：任务会被取消或按孤立状态收敛，页面重连可以读取已持久化结果，但不承诺服务重启后自动续跑。未处理输入应随中断状态展示，不能显示为已处理；取消后的旧输入不能自动启动新一轮。checkpoint 保存上下文和执行位置，本身不负责重新领取任务。

只有要求独立部署 Agent worker、跨进程调度或自动恢复运行时，才另行评估 Taskiq 或其他执行服务。自动接管、续跑和工具副作用恢复留待该需求；当前仍须完成 4.1 的停止确认，状态不明时保留待处理输入。不能将已有文档解析任务的 Taskiq 验证直接作为 Agent 恢复保证。

### 4.3 对业务模型的具体适配

| 对象 | 建议表达的事实 | 复用与变化 |
| --- | --- | --- |
| Thread | 一位 Agent 的持续上下文，或用户的主会话 | 复用父子关系；子线程可接收后续输入 |
| Turn / revision | 一轮输入引发的执行及其修订 | 复用状态和 Cell；增加用户输入、系统通知、Agent 消息的来源语义；允许子线程多个 Turn |
| 执行所有权 | 某 Thread 当前由谁运行哪个 Turn/revision | 扩展现有领取与取消，防止同线程并发执行；不新增自动恢复层 |
| 委派工具 Cell | 主助手已经成功发起委派 | 成功即结束本次工具调用；关联子线程，子任务进度单独展示 |
| 子任务卡片 | 子线程正在做什么、是否待回答、结果在哪里 | 从子线程当前 Turn 与已有产物读取，不复制另一份任务状态作为真相 |
| 持久收件箱 | 哪些输入和完成通知还没有被处理 | 新增，保存消息、两种投递时机和消费状态；由 Sessions 管理 |
| 产物 | 报告、分析结果及所依据的具体版本 | 复用 artifact/workspace 存储；新增按子 Turn/revision/执行尝试保留的内容与来源关联，正式交付由整合者提交 |

子任务需保存发起它的父 `turn_id + revision`，连同既有 `tool_call_id` 用于报告归属、重发和过期结果判定；父 `cell_id` 沿用 `derive_tool_cell_id` 推导，对外提供关联。权限继承父会话已授权的数据范围与角色能力上限，恢复和读取时再次校验访问权限。异步执行不扩大知识库或文件权限。

在 DARPA 业务上，项目、公告、附件和知识库文档关系继续使用现有模型；异步能力改变的是研究任务执行与交付过程。发起任务时固定本次已选定的研究对象、筛选条件和资料范围；若后续修改，记录新的任务输入。对“目标指标、最低要求、已取得成果”的区分继续由 benchmarking 上下文与 Skill 负责。

对子任务依赖，保存实际所需输入或产物版本即可：研究结束才开始依赖它的写作，审验绑定特定报告版本。现有 `SubagentDependencyMiddleware` 只防止同轮同时调用写作和审验；异步后要根据实际任务和产物状态判断。若某资料研究失败，主助手可以重试、缩小报告范围并说明缺口，不能将失败自动变成完整研究完成。

子结果通过具体 Turn/revision 关联归档文件，后续执行使用新的归档路径。主子 Agent 共用 Sandbox workspace；委派时需要明确各任务负责的文件，由整合者更新正式报告。通用文件工具继续使用现有 workspace 访问规则，自动归档不构成任意共享文件的并发写入保护。

对标镜鉴应用在主助手定义中接入委派及管理工具，并声明允许的子角色。沿用最新角色方案的 `benchmarking/researcher`、`builtin/synthesizer`、`benchmarking/writer`；研究角色具备 `search_knowledge`、`read_document`、`list_related`，继承已授权的数据范围并使用 benchmarking 的业务上下文。应用行为由对应角色和 Skill 表达，通用 Harness 负责执行机制。

### 4.4 输入、取消与前端展示

建议按以下用户可理解的规则实现：

- 输入框始终允许编辑；后台子任务进行时可以正常发送。主助手正在生成时，新消息也带 `delivery` 参数：立即补充在安全边界交付，本轮结束后发送则进入后续 Turn；主子 Agent 展示相同的接收与交付状态。
- 顶部或消息旁显示“正在回复”和“后台任务 2 项”等各自状态。`isStreaming` 只表示文本流，不再决定所有发送和任务控制权限。
- 每个后台任务展示名称、状态、最新进展、成果入口、补充要求与取消。发送入口用一个参数区分“立即补充／本轮结束后发送”，分别显示“已接收”“待本轮结束”“已交付”等状态。等待人工输入时把问题关联到具体子任务；其他独立任务继续运行。
- 默认“停止本次任务”停止该任务的主执行和仍有效的子任务；子任务卡片的“取消”只取消该子任务。主助手自然回复结束不等于停止子任务。
- 用户重发或修改发起委派的原始 Turn 时，停止旧 revision 的相关子任务，旧结果保留在原来源下。新的运行只能使用明确接纳的结果，不能被旧版本的迟到结果覆盖。
- 子任务完成后更新卡片；有效结果触发主助手的后续处理。主会话历史追加新结果消息，已经完成的原回复保持历史语义。

“本次任务”以发起工作的主 Turn/revision 为范围，委派关系保存该来源。停止入口需要能控制该来源的活跃后代，即使主 Turn 已完成；现有仅针对当前活跃 Turn 的取消入口须相应扩展。用户追加独立问题形成新范围，补充既有工作的要求关联原范围；目标不清楚时，主助手先明确对象。主会话删除时停止该会话的全部活跃后代，再执行现有清理流程。

前后端增加**会话级事件订阅**，覆盖主线程及其可访问子线程的生命周期。保留已有 Cell 事件和地址；通知带实际来源线程、Turn、revision 与传输游标。前端按来源更新对应任务或消息。单个 Turn 的 `stream_end` 只结束该轮状态，不关闭整条会话订阅。

Redis 事件游标可续传；超出保留范围时，获取 PostgreSQL 当前快照并从明确的事件边界重新订阅，处理快照与订阅之间的竞争。页面关闭只断开订阅，不隐式取消运行。子任务持久化与完成通知须可靠关联；实时推送失败时，后台扫描仍可交付完成通知，页面恢复时能读到最终状态。

## 5. 改造顺序与验收依据

这些步骤共同组成当前五操作与前端交互的完整功能；进程重启后的自动恢复不在本次交付承诺中。

1. 扩展 Sessions 的输入与来源模型、子线程多 Turn 和线程执行所有权；实现两种消息时机、闲置自动启动及取消排队工作。
2. 让子 Agent 使用协调器的独立后台 Task；实现上述五个工具、逐次模型调用前的消息注入及结束取信；扩展对标镜鉴主角色的委派能力和授权子角色，继续复用角色、Prompt、工具权限和知识范围解析。
3. 调整父子完成与取消传播、旧 revision 处理、产物版本依赖以及完成通知消费。
4. 扩展公开事件、会话快照与持续订阅；修改前端 `types.ts`、`protocol.ts`、`api.ts`、`use-agent-chat.ts`、Composer 和任务卡片。
5. 使用对标镜鉴的真实工作流验收，并回归共享 Harness 的 test、persona 消费者。

关键验收场景：两个研究任务启动后主助手能先回复，用户能继续补充；即时消息在下一安全模型调用前生效，延后消息只在整轮结束后生效；闲置 Agent 收信会启动，发信与本轮结束同时发生时不丢消息、不双启动；等待绑定调用时的执行，且可被新即时输入唤醒；取消后旧排队消息不重启 Agent，新发送仍可使用原上下文；一个子任务失败不使其他独立任务丢失；子任务等待人工回答可单独恢复；重复投递只产生一个逻辑委派；进程退出后呈现真实中断状态和未处理消息；父会话取消或重发后迟到结果不会覆盖新版本；前端在快照与订阅并发变化时重连仍能看到完整任务状态；并行写作不会覆盖同一报告；线程越权和越界知识库访问仍被拒绝。

历史子任务和 Cell 按已有来源读取。上线前结束旧执行中的 Turn，再切换运行与事件语义；保留历史读取能力。运行、消息投递和新前端作为同一套行为验证，实际验证范围单独记录。

独立审阅：2026-10-15，初版第 3—5 节及五工具、进程内执行修订已由 `technical_design_reviewer` 复审；实施阶段继续核对等待、取消、执行所有权和会话流的时序，具体结论以最终代码与验证记录为准。

## 6. 实施记录

2026-10-15 实施时，开发主机为 `fayu-dev-tsk`，后端工作区为 `/home/tsk/projects/darpa-async-merge.JRE7Xp/backend`，前端工作区为 `/home/tsk/projects/worktrees/darpa/async-agent-messaging/darpa_fullstack`，任务分支均为 `dev/async-agent-messaging`。当时本机 `/home/Shaokun.Tang/Projects/darpa-async-agents.Cpqeli` 保留此前查阅副本。后端首阶段提交 `48c096a`、首次整合提交 `0c5a5a3`；前端首阶段提交 `bb2fff9`。后端已纳入 `3358511` 的研究、综合与写作角色、业务 Skill 和上下文更新；本轮继续整合开发机的容量显示和整理事件功能。

2026-10-23 回收更新：开发机上的 `darpa-async-merge.JRE7Xp` 等五份旧临时仓库及其压缩归档已按用户要求删除，具体对象与保留范围见[清理记录](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md)。上述路径保留为历史实施信息。

最终已合入开发机前后端正式工作区的 `develop`：后端 `dc523b9476db698e0e452931b5a263b569cb48d9`，前端 `406ceda673267a4464f94e9e0ae8c7c2f809de0b`。

### 6.1 已实现的行为

| 范围 | 实现 |
| --- | --- |
| 工具与执行 | 五个工具；`spawn_agent` 提交独立执行后返回；Harness 通过 `RuntimeAgentControl` 注入协议调用 Sessions |
| 主子消息 | PostgreSQL 持久收件箱；共用 `immediate`／`after_current`；模型调用边界注入；闲置收信启动下一轮；消息标识去重 |
| 身份与权限 | 保存子角色、顶层应用、Sandbox 和运行配置；每条用户消息保留操作者身份；访问限于授权会话和知识范围 |
| 等待与回收 | 固定等待指定 Turn/revision；完成通知可见且旧执行所有权释放后返回；每轮结束释放 Task 和所有权，保留上下文和成果 |
| 取消与删除 | 取消当前工作和此前排队消息；取消目标及其后代；删除、重发与下一轮启动共用停止确认；保留身份以便再次发送 |
| 事件与成果 | 会话级持续 SSE；快照与增量共用 Redis 水位；子成果按 Turn/revision 保存；主结束后子任务继续推送 |
| 前端 | 主对话、人物对话和子任务均支持两种发送时机；运行中可发送；显示消息来源、子任务状态、成果、取消和人工问询 |

新增迁移为 `20261015_0051_agent_messages.py`，前序版本为开发机已有的 `20261015_0050_context_usage.py`。运行机制及 HTTP 入口见后端 `docs/experience/async-agent-messaging.md`。Agent 调度复用 API 进程内协调器，每位 Agent 按轮运行。

### 6.2 验证边界

确定性验证使用可丢弃 PostgreSQL、Redis、真实 HTTP 应用和真实 TCP SSE；测试与业务部署数据库独立。原开发机 Python 环境只读复用，可选依赖安装在隔离验证目录。前端完成类型检查、改动文件 ESLint、9 项纯协议测试及 62 页生产构建；最后的协议修订重新通过类型检查、Lint 和对应 4 项测试。没有进行浏览器视觉验收，也没有运行已有的 3 项使用 mock 的 Hook 测试。

合并后端 `3358511` 后，完整非 external 回归结果为 **1470 passed、9 failed、23 skipped、32 deselected**，耗时 1282.89 秒；治理 44 项通过。按具体失败处理后，结果如下：

| 原失败 | 原因与处理 | 复测 |
| --- | --- | --- |
| 2 项 SSE 接口 | 当前 FastAPI 原生 SSE 要求端点直接生成事件；权限和游标校验移至 Depends，端点使用 async generator | 3 项真实 HTTP 测试与既有路由测试共 4 passed，43.41 秒 |
| 6 项解析／转换 | 隔离验证环境缺少锁定的 `firecrawl-anydoc==0.1.9`；在独立解释器安装，原环境保持只读，业务解析代码未改 | 转换清理及 AnyDoc 解析 14 passed，56.79 秒；默认解析器选择 1 passed，1.35 秒 |
| 1 项 Redis 等待 | 50 毫秒测试连接预算在首次握手时耗尽；改为连接 1 秒、阻塞读取 2 秒、Agent 等待 3 秒，继续覆盖阻塞读取超时 | 1 passed，56.27 秒；生产等待代码未因此修改 |

最终治理重新执行 **44 passed，19.68 秒**。所有原失败项已通过对应复测；23 项跳过与32 项 external 排除没有计为通过。依据项目验证规则，已通过且前提未变的范围不重复执行。原全量日志保存在后端 `.test-impact/final-gate.log`，各次定向验证保存在 `.test-impact/`，不进入 Git。

真实模型脚本 `scripts/smoke_async_agents.py` 已观察到主助手实际调用 `spawn_agent`、`list_agents`、`wait_agent`，子任务启动后，`deepseek-v4-pro` 连续 120 秒没有返回内容块，子 Turn 标记为失败。通过正式模型工厂独立调用“只回复 OK”、限制 `max_tokens=16`，同样得到 `StreamChunkTimeoutError`、`chunks_received=0`。这将阻塞范围限定到模型传输与供应商响应路径，不能据此判断供应商整体状态。

完整真实模型协作流程未通过。消息处理完成、闲置唤醒及正常完成后的全部资源释放，不能由本次失败 smoke 证明；其确定性测试结果与模型验证分开记录。

实现验证阶段没有推送、重启服务或执行正式数据库迁移；后续开发机启用结果见 6.4。进程意外退出后自动续跑不在本次范围内，真实业务与模型流程仍需验收。

### 6.3 开发机 develop 整合验证

本轮保留 develop 新增的对话实际容量与自动整理记录，并使它们支持会话持续订阅和独立子线程。首次快照保留原有正文历史与 Redis 游标顺序，容量单独读取 PostgreSQL 当前值；容量事件交付时也读取当前持久值。前端从会话快照恢复容量，后台状态刷新不覆盖已收到的实时容量。

真实 PostgreSQL／Redis 回归覆盖首次打开、游标续订、已连接后接收事件，以及数值和明确清空的 `null`；六个场景在修复前全部复现旧值问题，修复后完整会话文件 **22 passed，82.84 秒**。独立复审通过。

后端源码提交 `1fb1649` 的最终提交门禁通过：**488 passed、5 external 排除，580.85 秒**；治理 **44 passed，19.15 秒**。范围包括 Agent HTTP、会话、容量、角色、人物对话、公开历史、工作区交付及受共享代码影响的知识库、资源和后台任务消费者。前端在开发机通过 TypeScript、改动文件 ESLint、11 项纯协议测试和生产构建。没有执行浏览器视觉验收或 mock Hook 测试。本轮没有重试此前超时的真实 Pro 协作验收。

验证日志保存在开发机后端 `.test-impact/final-merge-gate.log`、`.test-impact/context-capacity-red.log`、`.test-impact/context-capacity-green.log`，前端构建日志为对应工作区的 `service/.run/final-async-build.log`，均不进入 Git。

正式前端仓库 `/home/tsk/projects/darpa_fullstack` 已快进至 `406ceda6`；正式后端仓库 `/home/tsk/projects/darpa_fullstack/darpa_backend` 已快进至 `dc523b9`。后端最终源码与通过门禁的 `1fb1649` 逐字一致，额外纳入了最新开发机规则；该说明文档合并通过差异门禁。

合并前后使用完整 Git 差异逐字比较，确认 `benchmarking`、`test` 两份主 Prompt 的原有暂存修改，以及 `harness/skills/evidence-research/.gitignore` 的原有未暂存删除均完整保留，没有纳入本任务提交。前端正式工作区干净。

### 6.4 开发机启用与数据库迁移

2026-10-15 14:43（北京时间），按本人重启服务的要求，在开发机正式工作区的 `develop` 启用配套前后端；版本仍为前端 `406ceda6`、后端 `dc523b94`。重启前已有 Taskiq workers 和 scheduler，本次沿用该运行方式。

数据库原为 `20261015_0050`，执行 `alembic upgrade 20261015_0051` 成功，回读为 head，并通过 PostgreSQL 元数据确认以下结构存在：

| 新增结构 | 用途 |
| --- | --- |
| `agent_sessions_thread.runtime_config`，可空 JSONB | 保存角色、身份与 Sandbox 等独立执行配置，供后续轮次使用 |
| `agent_sessions_message` | 持久保存消息内容、来源、目标、`immediate`／`after_current`、交付状态和 Turn/revision；包含外键、状态约束与队列索引 |

迁移只增加结构，没有更新或删除已有会话、知识库资料，也不重建向量或重新解析文档。`0050` 的 `context_usage` 字段此前已迁移，本次没有重复执行。

通过 `./service/frontend-build.sh && ./service/run.sh` 完成正式前端构建和两端重启；类型检查与 62 页静态生成通过。前端监听 `7000`，`/login` 返回 200；后端监听 `7006`，`/docs` 返回 200，`/openapi.json` 可读取且包含消息、Agent 列表、取消和事件订阅接口。API、两组 Taskiq worker 与 scheduler 均已启动，后端 supervisor PID 为 `1507132`。

本次检查证明数据库结构、部署进程和 HTTP 入口可用，没有重试真实模型协作验收或执行新的知识库解析。正式虚拟环境仍未安装可选 `firecrawl-anydoc==0.1.9`；本次未调整依赖。后端两份 Prompt 修改及 `.gitignore` 删除在重启前后均保持暂存，前端工作区干净，没有推送代码。
