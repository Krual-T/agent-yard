# Codex 子智能体交互与 DARPA 异步改造调研

调研日期：2026-10-15。用户明确本次目标系统为 DARPA；范围是机制调研与改造建议。本报告中的目标行为属于设计建议，尚未修改、部署或运行验证。

**Codex 的子智能体独立运行，主智能体可以继续工作，也可以等待结果。DARPA 已有异步 I/O、后台执行和持久化基础，当前主要需要调整子任务与父 Turn 的生命周期、消息接收方式，以及前端的会话状态和事件订阅。**

证据分为当前会话可用工具、官方文档、Codex 本地源码和 DARPA 当前工作树。Codex 本地源码基线为 `966932124`，提交日期 2026-05-30；它用于解释可见实现，不代表当前桌面产品全部内部实现。DARPA 开发机后端 HEAD 为 `0f0ae10`，前端 HEAD 为 `8c97ee5`。后端有两份主 Prompt 的既有暂存修改，本次读取未修改它们。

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

## 3. DARPA 当前哪些部分已经具备，哪些部分受限制

代码检查范围：开发机 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack`。下表路径相对该目录。

| 当前行为 | 代码证据 | 改造含义 |
| --- | --- | --- |
| `spawn_agent` 创建独立子线程、checkpoint，等待子图完成才返回 | `darpa_backend/app/modules/agent/harness/tools/spawn_agent.py:702`；等待位于 `:838` | 可以复用角色、上下文和存储；需要独立调度与立即回执 |
| 主 Agent 的执行已脱离 HTTP 请求，但仍由 API 进程内任务承担 | `darpa_backend/app/modules/agent/sessions/run_coordinator.py:241`、`:267` | 页面断连与进程退出是两种边界；持久后台运行需要 worker 领取和恢复 |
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

**复用 `AgentSessionRunCoordinator` 作为运行生命周期的协调者，LangGraph 负责单个 Agent 的执行。** 子任务通过与主任务一致的独立调度路径运行，拥有独立租约、取消信号、checkpoint 和公开事件。Harness 通过注入协议提交委派请求，保持现有禁止反向导入 Sessions 的依赖方向。

模型侧继续提供 `spawn_agent`，其完成含义改为“子任务与初始输入已持久化并可被领取”，回执包含 `child_thread_id`、当前状态和任务说明。调用结果不能提前写“子任务已完成”。查询工具返回子任务状态、结果摘要和产物引用；消息工具支持补充要求；等待工具按指定子任务及 `any/all` 条件等待；取消工具作用于指定子任务。名称在实现中按已有注册规范确定。

父 Agent 需要结果时显式等待；没有依赖时继续处理。等待超时表示本次等待结束，子任务状态不变。等待期间挂起执行、释放模型与 worker 并发额度；子结果到达后再调度父流程。执行调度需要识别可恢复的依赖等待，与现有 `waiting_for_input` 的人工回答区分。

挂起等待和外部输入的处理也由同一线程调度器串行执行：有新用户要求时恢复等待节点，返回“等待结束、目标仍在运行”以及待处理输入，使本次工具调用先形成完整回执，再让模型处理补充要求；取消信号直接进入取消流程。子结果、等待超时和用户输入同时发生时，以事务中的当前等待记录判定一次恢复，其他消息留在收件箱，避免重复恢复同一 checkpoint。具体 LangGraph 挂起位置和恢复行为需通过原型核验。

**增加一份 Sessions 所有的持久收件箱，保存尚未消费的输入与完成通知。** 必要字段包括消息 ID、目标线程、来源与来源 revision、类型、内容或结果引用、消费到的 Turn/处理状态。相同完成事件以来源子 Turn 和 revision 唯一约束去重；同一用户请求沿用客户端请求 ID，网络重试返回已有接收记录。该记录同时承担待投递工作，提交后通知 worker；定期扫描尚未处理的记录，补偿数据库提交成功而队列通知丢失的情况。

同一线程只允许一个写 checkpoint 的运行者。运行中的 Agent 在工具调用结果完整提交后的安全边界消费消息；闲置 Agent 按已登记输入启动新 Turn。无法在当前运行安全插入的补充要求进入后续 Turn，前端显示“已接收，等待处理”。不修改已经发给模型的输入，不并发调用同一 thread 的 `ainvoke`。

完成通知包含 `child_thread_id`、子 Turn/revision、状态、结果摘要和产物引用。父 Agent 已在执行时排队消费；父 Agent 闲置且仍有有效委派关系时启动结果处理 Turn。多个子结果可在一次处理前合并读取，避免每个完成事件分别生成重复总结。系统事件在存储与界面中标明真实来源，不伪装成用户发送的消息。

### 4.2 后台执行与恢复

现有 Taskiq 可承担独立 Agent 执行的投递与 worker 调度。Agent 任务使用独立的队列和并发预算，避免知识库解析占满执行资源；预算同时约束用户、整个 Agent 树和模型请求。普通等待不占据模型调用额度。

队列只传任务标识；worker 从数据库读取已授权的运行输入，由现有 Bundle 解析流程重建模型、工具和上下文。提交时持久保存顶层应用 ID、稳定子角色 ID、任务输入、已授权知识范围、附件引用、sandbox 归属，以及子模型采用 `inherit` 时所需的父模型选择。现有子线程只有父助手 ID、展示类型和空配置，尚不足以独立恢复。实际对象须由 worker 重新解析，不能序列化当前 `ToolRuntime` 或包含模型对象的 Bundle 跨进程投递。租约要以线程为并发边界，执行尝试还需拥有可校验的标识；旧 worker 失去所有权后，其迟到的 checkpoint、公开状态和产物提交均须被拒绝，checkpoint 的所有权校验需要在实际保存路径验证。

自动恢复读取 checkpoint 和持久任务记录。检索等可重放步骤可以重新执行；写文件、更新业务记录等动作需要根据持久操作记录及按执行保留的产物判定是否已完成。无法判定是否执行成功的副作用暂停并显示具体原因，不能承诺所有工具恰好执行一次。现有 workspace 路径和 Artifact URL 本身不提供完整的内容版本保证，不能直接作为副作用已执行的判断依据。

当前主执行在进程退出时会取消，孤立状态会被收敛为取消；因此“服务重启后自动恢复子任务”是新增能力，必须通过真实 worker 终止与恢复实验验收。Taskiq 代码已存在也不证明这条 Agent 调度路径已通过运行验收。

### 4.3 对业务模型的具体适配

| 对象 | 建议表达的事实 | 复用与变化 |
| --- | --- | --- |
| Thread | 一位 Agent 的持续上下文，或用户的主会话 | 复用父子关系；子线程可接收后续输入 |
| Turn / revision | 一轮输入引发的执行及其修订 | 复用状态和 Cell；增加用户输入、系统通知、Agent 消息的来源语义；允许子线程多个 Turn |
| 执行尝试 | 某 Turn/revision 当前由谁执行 | 在现有生命周期内持久保存领取与尝试信息，用于重启恢复和拒绝迟到写入 |
| 委派工具 Cell | 主助手已经成功发起委派 | 成功即结束本次工具调用；关联子线程，子任务进度单独展示 |
| 子任务卡片 | 子线程正在做什么、是否待回答、结果在哪里 | 从子线程当前 Turn 与已有产物读取，不复制另一份任务状态作为真相 |
| 持久收件箱 | 哪些输入和完成通知还没有被处理 | 新增，服务跨进程投递、去重与恢复；由 Sessions 管理 |
| 产物 | 报告、分析结果及所依据的具体版本 | 复用 artifact/workspace 存储；新增按子 Turn/revision/执行尝试保留的内容与来源关联，正式交付由整合者提交 |

子任务需保存发起它的父 `turn_id + revision`，连同既有 `tool_call_id` 用于报告归属、重发和过期结果判定；父 `cell_id` 沿用 `derive_tool_cell_id` 推导，对外提供关联。权限继承父会话已授权的数据范围与角色能力上限，恢复和读取时再次校验访问权限。异步执行不扩大知识库或文件权限。

在 DARPA 业务上，项目、公告、附件和知识库文档关系继续使用现有模型；异步能力改变的是研究任务执行与交付过程。发起任务时固定本次已选定的研究对象、筛选条件和资料范围；若后续修改，记录新的任务输入。对“目标指标、最低要求、已取得成果”的区分继续由 benchmarking 上下文与 Skill 负责。

对子任务依赖，保存实际所需输入或产物版本即可：研究结束才开始依赖它的写作，审验绑定特定报告版本。现有 `SubagentDependencyMiddleware` 只防止同轮同时调用写作和审验；异步后要根据实际任务和产物状态判断。若某资料研究失败，主助手可以重试、缩小报告范围并说明缺口，不能将失败自动变成完整研究完成。

产物版本通过已完成执行的唯一地址关联到保留的文件内容，后续执行使用新的文件路径，不覆盖已交给写作或审验的输入。当前子结果按 `child_thread_id` 命名，需调整为具体执行的归档；共享文件工具也需要限制写入本任务负责的工作目录，最终整合者才更新正式报告。这里增加的是完成异步依赖所需的内容保留与访问规则，无需另建通用文档版本平台。

对标镜鉴应用需要在主助手定义中接入委派及管理工具，并声明允许的子角色。新增 `benchmarking/researcher`，复用通用研究角色定义，按应用需要声明 `search_knowledge`、`read_document`、`list_related`，继承已授权的数据范围并使用 benchmarking 的业务上下文。写作、审验直接引用已有内置角色并核对工具与输入要求。应用行为由对应角色和 Prompt 表达，通用 Harness 负责执行机制。

### 4.4 输入、取消与前端展示

建议按以下用户可理解的规则实现：

- 输入框始终允许编辑；后台子任务进行时可以正常发送。主助手正在生成时，新消息可以提交并显示“等待处理”；涉及当前任务的补充在安全边界交付。
- 顶部或消息旁显示“正在回复”和“后台任务 2 项”等各自状态。`isStreaming` 只表示文本流，不再决定所有发送和任务控制权限。
- 每个后台任务展示名称、状态、最新进展、成果入口、补充要求与取消。等待人工输入时把问题关联到具体子任务；其他独立任务继续运行。
- 默认“停止本次任务”停止该任务的主执行和仍有效的子任务；子任务卡片的“取消”只取消该子任务。主助手自然回复结束不等于停止子任务。
- 用户重发或修改发起委派的原始 Turn 时，停止旧 revision 的相关子任务，旧结果保留在原来源下。新的运行只能使用明确接纳的结果，不能被旧版本的迟到结果覆盖。
- 子任务完成后更新卡片；有效结果触发主助手的后续处理。主会话历史追加新结果消息，已经完成的原回复保持历史语义。

“本次任务”以发起工作的主 Turn/revision 为范围，委派关系保存该来源。停止入口需要能控制该来源的活跃后代，即使主 Turn 已完成；现有仅针对当前活跃 Turn 的取消入口须相应扩展。用户追加独立问题形成新范围，补充既有工作的要求关联原范围；目标不清楚时，主助手先明确对象。主会话删除时停止该会话的全部活跃后代，再执行现有清理流程。

前后端增加**会话级事件订阅**，覆盖主线程及其可访问子线程的生命周期。保留已有 Cell 事件和地址；通知带实际来源线程、Turn、revision 与传输游标。前端按来源更新对应任务或消息。单个 Turn 的 `stream_end` 只结束该轮状态，不关闭整条会话订阅。

Redis 事件游标可续传；超出保留范围时，获取 PostgreSQL 当前快照并从明确的事件边界重新订阅，处理快照与订阅之间的竞争。页面关闭只断开订阅，不隐式取消运行。子任务持久化与完成通知须可靠关联；实时推送失败时，后台扫描仍可交付完成通知，页面恢复时能读到最终状态。

## 5. 改造顺序与验收依据

这些步骤共同组成完整功能，不把只有后台执行、无法恢复和交互的中间状态视为交付完成。

1. 扩展 Sessions 的输入与来源模型、子线程多 Turn、领取与恢复规则；实现原子接收和可重试调度。
2. 让子 Agent 使用独立执行路径；修改委派回执，加入消息、查询、等待与取消；扩展对标镜鉴主角色的委派能力和授权子角色，继续复用角色、Prompt、工具权限和知识范围解析。
3. 调整父子完成与取消传播、旧 revision 处理、产物版本依赖以及完成通知消费。
4. 扩展公开事件、会话快照与持续订阅；修改前端 `types.ts`、`protocol.ts`、`api.ts`、`use-agent-chat.ts`、Composer 和任务卡片。
5. 使用对标镜鉴的真实工作流验收，并回归共享 Harness 的 test、persona 消费者。

关键验收场景：两个研究任务启动后主助手能先回复，用户能继续补充；等待全部结果时不会因单条进展通知提前汇总；依赖等待释放 worker 后可以正确恢复；一个子任务失败不使其他独立任务丢失；子任务等待人工回答可单独恢复；重复投递只产生一个逻辑委派；worker 被终止后恢复同一任务；失去租约的 worker 无法覆盖 checkpoint；父会话取消或重发后迟到结果不会覆盖新版本；前端在快照与订阅并发变化时重连仍能看到完整任务状态；并行写作不会覆盖同一报告；线程越权和越界知识库访问仍被拒绝。

历史子任务和 Cell 按已有来源读取。上线前结束旧执行中的 Turn，再切换运行与事件语义；保留历史读取能力。运行恢复、消息投递和新前端必须作为同一套行为验收。本次仅完成文档和源码核对，以上验收尚未执行。

独立审阅：2026-10-15，`technical_design_reviewer` 实读目标仓库后审阅第 3—5 节，复审通过。裁决已纳入本文；通过范围为调研与改造建议，运行恢复、等待唤醒和订阅竞争仍须原型及故障实验验证。
