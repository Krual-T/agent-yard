---
type: Technical Design
title: AI4SS 前端接口复用与 mock 开发约定
description: 复用DARPA会话客户端；FE4与E/D已交独立PR，补充压缩上下文后的继续与重发拒绝边界及断流恢复约定
tags: [work, datgs, ai4ss, darpa, frontend, api, mock]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a18cd8-071e-7262-b81b-4521322d3f89
    author: human:tang-shaokun
    title: 2026-10-30要求复用DARPA与mock并行开发；10月31日确认输入控制语义，授权前后端子智能体实施与集成验收
  - resource: git://datgs-frontend/a1ace36e5c60a8603dfe821bbae3a194bbfbba56
    title: 开发机暂停前的 AI4SS 前端，核对共享客户端、类型、控制器、Research 创建与已有 HTTP/SSE 测试
  - resource: git://darpa_fullstack/f7f211ef8a2db8fb0342e98b4724b9a7d1286e23
    title: 本次只读 DARPA 前端来源
  - resource: git://darpa_backend/2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6
    title: 本次只读 DARPA API、Pydantic 模型、公开事件与 Redis 快照测试
  - resource: git://datgs-backend/7e7fae0c8adc9412734cabb0feb52cf15ef40c12
    title: B 工作树中 ResearchTaskCreate、ResearchTaskView 和任务路由的只读依据
  - resource: git://datgs-backend/97a4bb9ad08dc484e26113b2a493c48734b204c6/docs/design/AGENT_SESSION_RECOVERY.md
    title: E 已审设计的历史、SSE、503/410 与暂停状态约定
  - resource: git://datgs-backend/9afacc8d51720b5d8744ac0b64697325c0bc1ed9/docs/design/AGENT_RUNTIME_INPUTS.md
    title: D 已审设计的消息、状态、agents、停止和继续约定
---

# AI4SS 前端接口复用与 mock 开发约定

2026-10-31。本人要求前后端按预先明确的接口并行开发；能够复用 DARPA 的部分直接复用，后端未就绪时用符合实际协议的 mock 数据继续开发。本文供 FE4 与后端 E/D 共同接续，内部实现由对应代码仓库的设计负责。本人已授权子智能体同时开发前后端，各自提交 PR；主控在临时集成分支部署5000/5006后验收。

10月31日续验：前后端现已分别交付PR1309与PR950，并临时集成部署；下文最初盘点中的“尚未接入”描述保留当时依据。当前运行版本见[部署记录](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md#10月31日fe4与ed临时集成)，实际通过、失败及未覆盖场景见[UI问题记录](/archive/records/semantic/entities/projects/datgs/ai4ss/acceptance-2026-10-31.md#10月31日集成验收)。压缩后的安全拒绝与断流恢复约定随本轮修订补充如下。

## 已有基础与本次取舍

AI4SS 已有从 DARPA 迁入的 `src/agent-conversation/`，其中包含请求函数、HTTP/SSE 解析、历史归并、输入控制和会话组件。此次逐文件比较的 `lib/agent/types.ts`，差异只有文件路径相关的五个可选字段；消息、历史、事件和运行控制类型保持相同。`lib/agent/api.ts` 已有 messages、inputs、agents、cancel、continue 和会话 events 的请求函数。

FE4 直接使用这些函数、类型和控制器，补充下表已确认的目标差异。mock 在 HTTP/SSE 边界提供响应，实际页面继续执行原来的请求、事件解析和状态更新。复用现有测试中的 `fetch` 拦截和 `Response` / `ReadableStream`；页面预览由 FE4 在隔离环境连接同样的响应样例。本次交付为接口盘点和样例数据，尚未将这些样例接入可运行的页面。

| 需要适配的边界 | 已核实依据与实施要求 |
| --- | --- |
| 路由与登录 | DARPA 会话前缀为 `/agent`，DATGS 为 `/agent-sessions`。继续复用 DATGS 的 `getApiBase`、`authHeaders` 和身份失效处理，资源权限由真实后端判断 |
| Research 创建 | 使用 DATGS 的空间、项目、研究任务入口。`ResearchTaskCreate.presentation_version` 默认 `v1`，AI4SS 创建请求显式传顶层 `presentation_version: "v2"`；现有 `createTask` 尚未发送该字段 |
| 任务与会话身份 | `ResearchTaskView.id` 就是传给会话组件的 `threadId`；返回字段没有单独的 `thread_id`。项目 ID 用于共享文件归属，会话请求仍使用任务自己的 ID |
| E 的恢复响应 | 已审设计增加 `503 stream_recovering` 和 `Retry-After`；现有 `AgentApiError` 未保存该响应头，需要修改 `use-agent-chat` 与 `use-subagent-history` 两处订阅的恢复逻辑 |
| DATGS 暂停状态 | 已审 E/D 设计保留 `pausing`、`paused`，现有前端运行、工具和结束事件类型尚未接纳；同时调整类型、显示和继续入口 |
| D 的 Agent 摘要 | 沿 DARPA 字段，目标设计补充每个 Agent 的 `status_message`、`context_usage`。按后端可空定义处理 `description` 等字段 |
| 暂停与继续 | 页面使用“暂停/继续”，底层沿用 `cancel/continue` 与 `cancelled`。停止收尾未完成时处理 `thread_busy`；正常暂停后可无需新消息、同轮同 revision 继续，尚未被 Checkpoint 采用的初始输入使用原 ID 恢复投递 |
| resend | 复用 `edited_from_message_id` 定位本轮被编辑的用户 Cell，保留其前面的真实输入顺序，新 revision 从编辑处重跑；保留 DATGS 附件和上传会话处理 |
| 文件与附件 | 保留已迁入的 DATGS 线程附件、项目 Sandbox 和文件路径适配。F1/F2 增强仍按原计划后置 |

初次盘点使用列出的固定提交。2026-10-31实施前已刷新远端：后端 `origin/develop@e6a93f72` 包含PR935，前端为 `origin/develop@77b7b821`。下文是本轮目标接口，实际可用性随代码交付与主控验收核验。

## Inbox 与两种消费时机

每个目标 Agent 使用一个持久化 Inbox，内部按 `delivery` 形成两个有序逻辑队列。沿用同一张消息表和现有公开字段：`next_step` 对应 `immediate`，在下一次模型调用前采用；`next_turn` 对应 `after_current`，在当前轮结束后开启后续轮次。空闲时两种输入均可按顺序启动新轮。

引导操作将同一消息的 `delivery` 从 `after_current` 改成 `immediate`，保留 `message_id`。运行中领取 `immediate` 时，前面的 `after_current` 不阻塞它。助手输出和工具结果继续进入历史。

队列由 `status.pending_inputs` 返回，`inputs_changed` 通知前端刷新；`GET messages` 提供输入投递记录。`delivered` 表示输入已被 Checkpoint 持久采用，并完成同轮消息确认。正常暂停保留恢复原任务所需输入，用户主动撤回的输入继续保持撤回。

## FE4 使用的 HTTP 接口

下表会话路径均相对 `/agent-sessions`。通用会话 API 直接返回模型 JSON；Research API 使用 `{code,status,msg,data}` 包装，沿用两边已有请求函数。

| 操作 | 输入与返回 | 复用依据／联调来源 |
| --- | --- | --- |
| `GET /threads/{id}/status` | 返回 `name/state/turn_id/revision/turn_seq/status_message/pending_inputs/context_usage`。空会话 state 为 `idle`、轮次字段为 null、待输入为数组 | DARPA `ThreadStatusResponse`；完整 v2 由 D 提供 |
| `GET /threads/{id}/agents` | 返回 `{agents:[...]}`，每项包含 Agent 身份、父级、助手、运行摘要、待处理消息数和最新结果 | DARPA `AgentListResponse`；目标 D 摘要含上表补充字段 |
| `GET /threads/{id}/turns?limit=3&cursor=...` | 完整轮次分页，limit 默认 3、范围 1—10；返回 `thread/turns/next_cursor/has_more`，每轮包含当前 revision 的 Cells | 既有 DATGS 分页；E 补充恢复 |
| `GET /threads/{id}/events` | 首次快照与后续事件；参数和错误见下一节 | DARPA 会话订阅；E |
| `POST /threads/{id}/messages` | `{msg_id,content,delivery,attachment_ids}`；HTTP 202 返回单条消息，表示已接收。普通发送显式传 `after_current` | DARPA `SendAgentMessageRequest/AgentMessageResponse`；D |
| `GET /threads/{id}/messages` | HTTP 200 返回 `{messages:[...]}`，包含 queued、delivered、cancelled 消息 | DARPA；D |
| `PATCH /threads/{id}/inputs/{input_id}` | `{delivery:"immediate"}`；HTTP 200 返回更新后的消息。修改正文先撤回，再以新消息 ID 发送 | DARPA `UpdatePendingInputRequest`；D |
| `DELETE /threads/{id}/inputs/{input_id}` | HTTP 200 返回原消息，state 为 `cancelled`；只撤回尚可撤回的输入 | DARPA；D |
| `POST /threads/{id}/cancel` | 等待目标分支停止后，HTTP 200 返回 `{agent_id,state:"cancelled"}` | DARPA；D |
| `POST /threads/{id}/turns/{turn_id}/continue` | `{expected_revision}`；HTTP 202 返回 `{thread_id,turn_id,revision,state:"pending"}`。正常暂停后无需新消息、同轮同 revision 恢复；停止收尾必须完成。已采用的初始输入从 Checkpoint 继续；尚未采用的原输入恢复投递；主动撤回保持撤回。paused 按原分支继续，failed 使用 retry | DARPA 字段；停止事实沿用PR935，恢复语义由 D 实施 |
| `POST /threads/{id}/turns/{turn_id}/retry` | `{expected_revision}`；HTTP 202 返回上述接受对象 | 已迁入客户端；后端实际路由交付时联调 |
| `POST /threads/{id}/turns/{turn_id}/resend` | `{content,msg_id,expected_revision,edited_from_message_id,attachment_ids}`；目标必须属于当前会话最新轮当前 revision 的用户 Cell。保留编辑前输入，新 `msg_id` 与目标 ID 不同，revision 加一。旧请求省略目标 ID 时仅在当前轮恰好一条用户 Cell 时可推导 | 已迁入的 DARPA 客户端；扩展既有 DATGS 路由与多输入重跑 |
| `POST /threads/{id}/turns/{turn_id}/resume` | `{cell_id,response}` 或 `{cell_id,questions}`，二者只能出现一项；一次表单最多4道问题，用于等待回答 | 已迁入的 DARPA 客户端与既有 DATGS 路由 |
| `GET /threads/{id}/cells/{cell_id}/details?offset=0&limit=20` | 返回 `tool_name/kind/items/total/offset/next_offset`；limit 最大 20 | DARPA；B |

Research 创建使用 `POST /research-domains/{domain_id}/projects/{project_id}/tasks`，HTTP 201、包装内 code 为 200；示例请求：

```json
{"task_type_key":"literature_review","name":"文献综述示例","presentation_version":"v2"}
```

返回 `data.id` 作为会话 ID，`data.config.presentation_version` 应为 `v2`。沿现有空间与项目创建函数完成归属，保持任务类型的既有可用范围；mock 覆盖已支持的 `literature_review`，不据此开放新的任务类型。

Dashboard 发起研究时，前端依次调用现有接口创建名为“未命名”的项目、创建任务、提交首条消息。项目内新建对话直接使用当前项目。后端负责资源持久化和权限校验。创建期间显示加载状态，收到首条消息接受响应后再执行现有 Motion 过渡并进入项目。失败保留草稿，复用已成功取得的项目、任务 ID；首消息沿用原 `msg_id`。创建响应未知时刷新资源列表，提示查看已创建资源，不自动再次 POST 创建。

### 压缩后的继续与定点重发

正常暂停继续仍无需新消息。后端PR950续验修订优先使用持久Inbox的`delivered`事实；即使初始输入已被上下文整理移除，也从原Checkpoint继续。仅对`queued`检查采用窗口：原ID还在Checkpoint时继续；原ID缺失且没有摘要时，按原ID首次投递。若原ID缺失但已有摘要，无法确认是否已经采用，返回`409 assistant_turn_rejected`、`details.reason=continue_context_unavailable`，保持暂停、原轮次、Inbox和Checkpoint不变。

定点重发必须能确定目标之前的真实前缀。已采用目标被压缩移除、摘要可能包含目标及其后文，或`queued`目标ID缺失但已有摘要时，返回`409 assistant_turn_rejected`、`details.reason=edit_context_unavailable`；拒绝发生在停止原运行、增加revision或写Inbox之前。真正未采用且无摘要的输入、以及旧摘要之后才新增且前缀确定的输入仍可重发。本轮未实现历史Checkpoint重建；这些拒绝不能记作重发成功或普通新消息追加。

## SSE、状态与错误处理

首次请求显式传 `include_tree=false&history_limit=3`，接收 `event: session_snapshot`。data 为 `{root,invocations,events}`，root 与分页历史共用结构。先替换快照，再按顺序处理增量；运行中快照允许同时包含尚未形成持久完整 Cell 的文本前缀。DARPA 真实 Redis 快照测试以“正在”“生成”得到前缀“正在生成”，续接只收到“结果”，本次样例沿用这段文本。

增量沿用 `cell_state`、`cell_delta`、`turn_state`、`stream_end`、`inputs_changed`、`context_usage`。除前端类型中省略了轮次字段的 `inputs_changed` 外，源码中的实际事件封装均携带 `thread_id/turn_id/revision`；样例保留完整封装。`stream_end` 结束对应轮次，会话流继续接收下一轮。`inputs_changed` 触发读取对应会话 status，并在必要时刷新历史和轮次状态。

| 场景 | 前端动作与状态保证 |
| --- | --- |
| 正常续接 | 只在完整帧成功处理后保存 SSE id；携带最后成功游标重连。游标为后端生成的不透明字符串；`Last-Event-ID` 优先于 query cursor |
| `503 stream_recovering` | 保留游标，按 `Retry-After` 持续可取消退避；无效或缺少响应头时从 2 秒开始，指数基准最大 30 秒，服务端要求更长时遵守其值 |
| 临时事件连接故障 | 网络断线、EOF、5xx、408和429持续可取消退避，保留最后成功游标；不因累计4次失败永久终止。只有fetch/read传输边界的异常归为网络错误，协议解析和状态回调错误不据此无限重试 |
| 事件连接无字节 | 当前后端每15秒发送`: ping`注释心跳；45秒无任何非空原始字节则取消该次订阅，沿最后成功游标重连。注释续期但不推进游标，status轮询不能替代SSE活跃事实；换会话、身份变化或卸载清理旧请求和计时器 |
| 永久事件请求错误 | 401/403/404等不可恢复4xx停止订阅并提示；410仍单独执行下行的重快照。切换会话、身份变化与卸载取消等待和旧流 |
| `410 stream_expired` | 清除旧游标，重新请求快照，使用新快照替换旧状态 |
| 切换任务、身份改变或卸载 | 中止旧请求、流和重试计时器，迟到结果不得更新新会话 |
| `pending/running/pausing/paused` | 按目标状态显示。暂停工具显示暂停；未知工具状态保留未知信息。paused 可继续，failed 使用 retry，pausing 期间保持原轮约束 |
| `waiting_for_input` | 显示原提问并通过 resume 提交答案；重连保留该 Cell 和等待状态 |
| 网络中断、请求结果未知 | 保留输入和原消息 ID，读取当前状态或按后端去重约定重试；HTTP 202、queued 和 pending 均不等于处理完成 |
| `409 revision_conflict` | 刷新目标轮次并保留尚未发送的草稿，不用旧 revision 再提交控制操作 |
| `409 thread_busy` | 即使轮次已显示 cancelled，停止收尾期间仍可能拒绝继续；保持原状态，刷新后等待停止收尾 |

同一 `msg_id` 的重试保留线程、正文、发送者和附件；修改投递方式使用 PATCH，再次编辑正文使用新消息 ID。显示 queued/delivered/cancelled 必须对应响应或后续状态，不以定时器替代服务端状态。

## mock 数据与使用范围

[配套 JSON 样例](/semantic/entities/projects/datgs/ai4ss-api-examples.json) 是根据已读源码、DARPA 测试场景和 E/D 目标约定编写的数据设计，未采集业务会话。固定 UUID 用于关联会话、轮次和消息，不包含登录凭据、用户资料或内部运行身份。`meta` 和各样例名称属于资料组织；响应时只发送对应对象的 `body`，或 SSE 的 `data`。

| 样例 | 来源／用途 |
| --- | --- |
| `createTask` | B 的实际 Research 创建请求与完整任务响应；验证显式 v2 和 `data.id` |
| `sessionSnapshot`、`liveEvents` | DARPA 实际历史、公开事件形状与快照前缀恢复测试；验证原解析器、归并和结束状态 |
| `statusRunning`、`agents`、`sessionStates`、`queuedInput` | DARPA 通用字段加 D 的目标状态与摘要；每个 sessionStates 条目提供完整 status、agents、history 响应，用于操作后的回读 |
| `guideInput`、`withdrawInput` | D 输入操作约定；它们是从同一 queued 状态出发的独立分支，分别重置场景后执行 |
| `waitingQuestion`、`resumeQuestion` | DARPA 提问 Cell 的公开字段和有效 resume 请求；三个选项均含 selected，末项为“其他”；页面提交完整 questions 快照，仅选中的业务项为 true |
| `cancelAgent`、`continueTurn`、`continueEvents` | D 停止与满足条件的原轮继续；同 revision 接续保留历史 |
| `recovering`、`expired`、`recoverySnapshot`、`revisionConflict` | 已审 E/D 错误响应与新快照；验证可取消重试、可观察的快照替换及冲突处理 |
| `threadBusy` | 停止收尾期间的继续拒绝，保持当前状态并刷新 |
| `pausedToolEvent`、`pausedEvents` | DATGS E/D 的目标扩展；暂停工具沿用有效提问输入，包含 paused 的 stream_end |

现有控制器在引导、停止和非 delta 事件后会重新读取 status，并更新待输入、运行地址和轮次状态。因此 mock 需随场景切换后续 GET 响应。JSON 的 `scenarios` 给出操作顺序和对象引用；`sessionStates.<场景>.status/agents/history` 分别作为三个 GET 的完整响应体，history 与快照的 root 共用模型。

| 场景 | 起点、操作与后续响应 |
| --- | --- |
| 文本续接并完成 | 从 running 开始，队列为空、Agent 排队数为 0；发送原快照与 liveEvents，随后三个 GET 都使用 completed，历史包含完整文本 |
| 入队后引导 | POST 后使用 queued，PATCH 后使用 guided；inputs_changed 触发回读时仍返回 immediate 的同一消息，Agent 排队数为 1 |
| 入队后撤回 | 独立重置到 running，POST 后使用 queued；DELETE 后回到 running，待输入清空、Agent 排队数归零 |
| 停止后继续 | 分别覆盖原输入已采用与尚未采用；停止收尾完成后，无需新消息，接受继续后使用 pending，后续事件使用 runningAfterContinue，保持原轮、revision 和原输入 ID |
| 等待回答 | 从 waiting 开始，status、轮次均为 waiting_for_input，历史包含原提问；有效 resume 接受后使用 pendingAfterResume，原问题保留到后续 Cell 更新 |
| 暂停后继续 | 从 paused 开始，工具、轮次、status 和 stream_end 均为 paused；接受继续后使用 pendingAfterPause，保持原轮和暂停 Cell，等待后续 Cell 更新 |
| 恢复中 503 | 原快照后连续返回六次 recovering，保留游标且可取消重试；恢复续接后使用 completed |
| 游标失效 410 | 原快照为 running、文本只有前缀；失效后返回 completed 的 recoverySnapshot，三个 GET 同步使用 completed，确认旧内容被替换 |
| 停止收尾期间继续 | 从 cancelled 开始返回 threadBusy；三个 GET 继续返回 cancelled，等待收尾后可再次继续 |

复用已有 `event-resume.test.ts` 的 HTTP/ReadableStream 入口和 `protocol.test.ts` 的真实解析器，让样例经过原控制器和消息组件。开发页面使用隔离的请求拦截或 mock 服务返回同样的 JSON/SSE；接口切回真实后端时继续使用相同的应用请求路径、状态机和组件。页面中的样例内容应标注“示例”，相关实现留在 FE4 自己的任务工作树。

样例覆盖成功、恢复中超过四次503、410后快照替换、消息入队后引导/撤回、停止后同revision继续、暂停和等待回答。本轮执行顺序按本人要求：子智能体编写实现但不运行测试，双方PR提交后由主控集成部署，先进行UI基础功能与端到端检查并记录问题，最后按模块选择必要测试。

## 接续开发与完成判断

FE4 现在可以推进创建入口、v2 请求、共享会话接线、恢复重试和暂停状态支持，使用样例完成界面与客户端行为验证。后端 B → E → D 的真实实现依赖保留，分别提供对应接口的最终联调来源；前端进度与这些后端任务并行安排。

10月30日接口盘点和十个连续mock场景完成，独立设计复审通过；当时47份通用请求、响应和事件通过DARPA原有Pydantic模型校验。10月31日按本轮讨论更新暂停继续、双逻辑队列与resend，并开始前后端并行实现。真实账号、权限、数据库/Redis恢复和模型调用按[开发清单](/semantic/entities/projects/datgs/ai4ss-development-plan.md)记录实际验收结果；5000/5006本轮更新已经本人授权。

这种按接口样例开展前后端并行开发的方式也与 [OpenAPI 官方对 Examples 和 mock 响应的说明](https://learn.openapis.org/specification/docs.html#adding-examples)一致。本项目优先复用现有类型、请求和测试入口，无需为本次盘点新增另一套客户端或接口框架。
