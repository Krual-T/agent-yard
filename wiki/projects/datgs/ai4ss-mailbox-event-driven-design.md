---
type: Technical Design
title: AI4SS 消息盒子按轮次接续设计
description: 消息到达定向唤醒、轮次收尾后接续；模块、调用链、事务与独立恢复入口已通过技术审阅，待实现
tags: [work, datgs, ai4ss, agent-runtime, mailbox]
status: stable
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a1a0cf-92af-7443-af16-ac936193fb30
    author: human:tang-shaokun
    title: 2026-11-03明确immediate与after_current两种消息，要求改为轮次结束接续并写清模块和调用链
  - resource: git://datgs-backend/f336d72d88bcda778cacf744faed5b577bfbaf3b
    title: 开发机origin/develop固定基线；本设计核查的Session、Mailbox、运行协调、仓储及测试
  - resource: git://codex/966932124/codex-rs/tui/src/chatwidget/turn_runtime.rs
    title: Codex CLI完成事件触发下一条排队输入
  - resource: https://github.com/earendil-works/pi/blob/b06c1f2cf1dea6af8748ddeee18c23587d2cb7c6/packages/agent/src/agent-loop.ts
    title: Pi在任务准备结束时检查follow-up并继续外层循环
  - resource: https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/core/agent-loop/src/agent.ts
    title: 11月3日核查DSH轮次循环与inbox检查
---

# AI4SS 消息盒子按轮次接续设计

日期：2026-11-03。状态：技术审阅通过，待实现与验证。源码基线是 `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend` 的 `origin/develop@f336d72d88bcda778cacf744faed5b577bfbaf3b`；当前服务目录仍为 `develop@eb309254`，实施时从最新目标分支创建任务工作树。

## 1. 要改成什么

正常消费由两个动作推动：**消息入库后尝试启动该线程；当前轮次完整收尾后尝试接下一轮。** 没有可领取的消息就退出本次调度，等待下一次触发。挂有mailbox的运行在下一模型步骤读取 `immediate`；`after_current` 等待后续轮次成为它的初始输入。

普通根线程v2中，现有 `create_turn` 等入口可能未挂mailbox，中间件不会读取当前轮追加输入。本次保留这些入口的运行方式；它们尚未采用的消息在completed收尾时解除绑定，再由后继轮次消费。AI4SS已有mailbox运行继续支持当前轮immediate注入。

按线程调度继续放在 `AgentSessionService`，运行和取消继续交给 `AgentSessionRunCoordinator`。这里的专用调度职责由现有会话组件承担。每个运行的执行归属继续由 PostgreSQL 的 `active_run_id`、Redis owner 和根线程 mutation 保证，首期无需新增常驻 Agent 执行服务或 Celery 任务队列。

API 的启动流程移除每两秒全库扫描。单独提供显式启动的补偿进程，启动后分页检查一次、随后每轮间隔30秒补偿，处理遗漏启动和安全的旧run收尾。正常轮次接续直接发生在完成路径中。

本次产品验收聚焦AI4SS；共享消息能力继续覆盖已进入inbox的根线程v2会话。现有 `/messages` 也接受普通根线程v2，仓库测试覆盖 `default/domain_id=None`，因此不增加AI4SS助手ID或domain限定。v1请求继续使用原链路。

## 2. 当前调用链和要替换的位置

当前主线：

```text
POST /agent-sessions/{thread_id}/messages
  → AgentSessionService.send_agent_message
  → agent_message_repository.enqueue
  → _launch_mailbox(thread_id)
  → claim_next_turn → 资源准备 → _begin_and_start
  → Coordinator.start → asyncio运行任务
  → Middleware在模型调用前领取immediate
  → Coordinator._cleanup_run释放旧run
  → SessionAgentMailbox.settle整理消息

每个API worker的bootstrap
  → scan_mailboxes
  → 每2秒全库launch_candidates → _launch_mailbox
```

当前 `run_successor_launcher` 已有注入点，但bootstrap未绑定；收尾代码先调用successor、后调用mailbox.settle。直接绑定回调还不够：消息整理必须完成后才允许后继轮次启动。

## 3. 要改哪些模块

下表路径均相对于后端仓库根；“修改”是拟实施内容。

| 文件／模块 | 具体改动 |
| --- | --- |
| `sessions/bootstrap.py` | 删除自动启动 `scan_mailboxes()` 的语句。创建Service后绑定现有 `coordinator.run_successor_launcher`，回调按request.thread_id调用Service的定向启动入口。 |
| `sessions/agent_session_service.py` | 入队提交并退出mutation后，定向调用 `_launch_mailbox`；待处理消息由after_current改为immediate后也触发一次。该入口检查closing、空队列，随后在mutation内重新领取。将扫描拆成有限、可重复调用的补偿操作。 |
| `sessions/agent_session_run_coordinator.py` | 在旧Runtime完全退出、领域资源释放后收集已采用消息ID；将消息收尾参数传入最终持久化。完成提交、Redis结束及owner释放后再调用successor。在最终登记及创建运行Task前复核closing。 |
| `sessions/public_event_dispatcher.py`（含 `StoreSink`） | 在现有 `finish_run` 链中透传消息收尾参数；持久化完成后发布inputs_changed及结束事件。继续使用原mutation、fence和公开事件协议。 |
| `sessions/repositories/agent_session_repository.py` | 扩展已有 `finish_run`：在一次数据库事务内完成inbox收尾、最终状态写入和active_run_id清空。 |
| `sessions/repositories/agent_message_repository.py` | 把现有acknowledge／requeue逻辑整理成仓储内部可复用实现，供正常模型确认及最终收尾使用；给补偿候选查询补稳定排序、分页及现有准入过滤。 |
| `sessions/agent_mailbox.py`、`harness/agent_mailbox.py` | 最终收尾职责进入Repository后，删除现有 `settle` 方法及Protocol声明；保留claim_messages、acknowledge_messages和activate。 |
| 新增 `scripts/run_agent_mailbox_recovery.py` | 显式启动补偿进程；复用现有应用初始化和关闭流程，在持续运行的asyncio事件循环中做分页补偿，并承载由它补偿启动的运行。 |
| `tests/shared/sessions/`及直接相关AI4SS测试 | 补充接续、最终提交、并发入队、关闭和恢复场景；测试位置见第8节。 |

以上 `sessions/` 指 `app/modules/agent/sessions/`。HTTP路由、两种delivery、公开响应结构、消息表和前端发送协议继续复用。`harness/middleware/agent_mailbox.py` 的模型前注入机制继续复用。

## 4. 改完后的调用链

### 4.1 消息到达，启动第一轮

1. API调用 `send_agent_message`，按原规则校验用户、线程、应用权限及附件。
2. 在原mutation保护下调用 `enqueue`，持久化到 `agent_sessions_message`，提交后发布输入变化。
3. 退出入队的mutation，再调用 `_launch_mailbox(thread_id)`。HTTP成功表示消息已接收；模型完成由原SSE和状态接口通知。
4. `_launch_mailbox` 先检查closing和该线程是否还有queued消息；持有mutation后重新调用 `claim_next_turn`。运行中的线程返回空闲调度结果，其消息继续留在数据库。
5. 领取成功后，继续走现有用户权限复核、`SessionExtension.prepare/freeze`、`_runtime_request`、`_begin_and_start`。
6. `_begin_segment`认领PG active_run_id并建立Redis segment；Coordinator取得owner租约后启动后台Runtime。`_claim_and_spawn_locked`在异步认领完成后、登记active_requests和创建Task之前再次检查closing，检查到登记和spawn之间保持同步执行。

消息ID幂等规则沿用原实现。领取不将消息标成delivered；实际进入模型输入时才确认。

若最终启动检查发现已经closing，由Coordinator释放本次owner并抛出能进入现有未启动收敛路径的异常，调用方沿用 `_fail_unstarted_run` 及准备资源释放流程清理运行占用。入口检查用于减少无效准备，最终检查保证关停快照之后不会新增模型运行Task。

### 4.2 带mailbox的运行读取immediate

```text
AgentMailboxMiddleware.abefore_model
  → SessionAgentMailbox.claim_messages
  → verify_executor
  → agent_message_repository.claim_for_turn
  → 将immediate及本轮initial_message加入模型上下文
  → awrap_model_call
  → acknowledge_messages → state=delivered
  → 模型调用
```

这条链路保持原样，适用于request.mailbox非空的运行，所有读取都按当前thread/turn/revision/run校验。`after_current`不会在这个步骤中作为普通追加输入领取。普通无mailbox的v2运行采用第1节所述的完成后消费方式。

### 4.3 一轮结束，接下一轮

```mermaid
sequenceDiagram
    participant R as 当前Runtime
    participant C as RunCoordinator
    participant D as Dispatcher
    participant P as PostgreSQL
    participant S as SessionService
    R-->>C: Runtime及工具流退出
    C->>C: 领域资源收尾，读取已采用消息ID
    C->>D: finish_run(状态, 消息收尾参数)
    D->>P: 单事务：确认消息、整理剩余消息、终态、撤销active_run_id
    P-->>D: 提交成功
    D-->>C: 发布公开结束状态
    C->>C: Redis段结束、释放旧owner
    C->>S: successor：尝试该thread的下一轮
    S->>P: claim_next_turn重新判断并领取一条
    alt 有可领取消息
        S->>C: 准备并启动新run
        C->>R: 新后台运行任务
    else 没有可领取消息
        S-->>C: 返回，等待下一次消息触发
    end
```

图中接续发生在旧轮次完成收尾之后。新轮次由新的后台Task承载；旧Task等待启动准备完成便退出，调用栈不会随轮次数累积。

Coordinator对根线程v2的已完成收尾触发定向检查，最终是否能启动仍由 `claim_next_turn` 的持久状态准入决定；v1保留原有successor触发条件。bootstrap绑定的回调只做按thread进入现有启动链，不创建第二套轮次管理。

### 4.4 重试、继续和暂停

`retry_turn → resend_turn`、`resume_turn`、`continue_turn`继续直接调用现有Coordinator。它们产生的mailbox运行在最终收尾时进入同一接续链。暂停和waiting_for_input沿用现有领取阻断条件，需通过既有重试／继续接口推进。

`update_pending_input(withdraw=False)`在修改delivery并提交后定向尝试启动；带mailbox运行中的immediate由模型前中间件读取。撤回只修改消息状态，不产生新的调度。

## 5. 数据和并发必须怎样处理

### 5.1 继续使用现有持久化表

| 表 | 使用的字段及用途 |
| --- | --- |
| `agent_sessions_message` | content存正文；delivery为immediate或after_current；state为queued/delivered/cancelled；thread_id定位线程；turn_id/revision绑定轮次；runtime_user、attachments、context继续沿用。 |
| `agent_sessions_thread` | runtime_config存initial_message_id、当前消息轮次及paused等运行上下文；mutation_fence、pending_publication继续保证公开写入次序。 |
| `agent_sessions_public_turn` | active_run_id记录正在占用该轮次的run；最后状态与撤销运行写入权继续在finish_run提交。 |

本次没有新增表、状态枚举或消息副本。现有消息索引 `(thread_id, state, create_time)` 供定向消费使用；补偿规模增大后再依据查询计划决定索引。

### 5.2 最终收尾必须与撤销运行占用同事务

扩展现有 `agent_session_repository.finish_run` 的可选参数 `mailbox_message_ids: list[str] | None`：None表示v1无需inbox收尾；v2传入已采用ID列表。挂mailbox的运行从已停止Runtime的checkpoint取ID；未挂mailbox的v2运行传空列表，仍能整理绑定在该轮但尚未被读取的消息。

Repository在现有根线程fence和当前run身份校验后，在同一注入AsyncSession内完成：确认该thread/turn/revision的已采用消息；按原规则在completed时解除未采用消息的轮次绑定；保存最终状态并清空active_run_id。期间使用仓储内部实现复用现有确认逻辑，业务层不创建或传递AsyncSession。

这个顺序保证：**其他请求能领取下一轮时，旧轮次的inbox已经整理完成。** 如果事务回滚，旧active_run_id和inbox状态一起保留；如果提交成功但响应丢失，按PG状态判断结果，补偿进程处理遗漏接续。

delivered继续表示已经纳入模型输入，不表示模型成功回答。未采用immediate按已有completed收尾规则重新排队，不另加消息类型或生命周期政策。

### 5.3 入队与结束并发，怎样保证不漏唤醒

入队和结束都经过同一根线程mutation，并在Repository里使用行锁。两个触发源都做定向尝试：

- 入队先提交：旧run尚在，第一次尝试可以返回；旧run完成后再检查队列。
- 结束先提交：结束后的检查可能看到空队列；随后入队提交会再次尝试。
- 两次尝试并发：`claim_next_turn`在锁内复核active_run_id和pending轮次，胜者启动，另一方退出。
- 进程在入队提交后、尝试启动前退出：持久消息仍为queued，由独立补偿入口发现。

预检查只减少无效启动尝试，权威判断始终在锁内领取。实现时不得把“预检查无运行”当成启动授权。

多个服务共用PG数据时，必须共用同一Redis缓存实例、逻辑库和key前缀。现有PublicationFenceLost围栏保留；事件接续改变调度时机，跨服务互斥仍依赖这项部署约束。

## 6. 补偿与故障恢复

API bootstrap不启动扫描。运维显式运行独立补偿入口，默认在指定部署实例运行一份；开发者启动普通API不会扫描并启动别人的排队线程。

补偿进程复用现有应用初始化，完整配置LLM、附件、SessionExtension、数据库、Redis和Coordinator；不监听HTTP。具体入口为：

```text
app.core.settings.load_settings()
  → app.main.create_app(settings)
  → async with app.router.lifespan_context(app)
  → resources = app.state.resources
  → coordinator = resources.agent_session_run_coordinator
  → AgentSessionService(redis_store=coordinator.redis_store,
                        run_coordinator=coordinator,
                        background_task_starter=resources.start_background_task)
  → 在持续事件循环中执行分页补偿
```

`AppResources`尚无Service字段，重建一个轻量Service即可，继续使用同一个Coordinator、数据库和Redis资源。拟提供命令 `uv run python -m scripts.run_agent_mailbox_recovery`，使用指定部署的同一套配置。

进程持续运行直到退出，补偿唤醒的Agent可正常运行。SIGTERM使循环退出lifespan，由现有生命周期先关闭Session Coordinator，再关闭checkpointer及其余资源。现有Celery async_task在单次协程返回后停止驱动事件循环，不用于包装 `_launch_mailbox` 后立即返回。

补偿每次分页完整遍历两类候选，采用thread_id稳定排序和游标，每页100条。候选按根线程v2、未删除、已有inbox限定，不按AI4SS domain_id收窄。领取前重新校验现有paused、当前轮次及active_run_id条件；过滤仅减少无效候选，不代替领取。

1. **遗漏启动**：queued消息满足现有领取准入时，定向调用 `_launch_mailbox`；模型启动后仍由完成回调正常接续。
2. **旧run失主**：复用 `_recover_mailbox_orphan`。owner消失并且存在PG stopped_run_id或Redis停止确认时，核对checkpoint、释放领域资源、暂停线程并收敛旧run。单独的owner超时不触发模型重跑。

每轮补偿结束后等待30秒再开始下一轮，正常消息由定向触发立即尝试启动。每个候选的锁获取使用有限等待，单个候选失败记录后继续其他候选；分页游标不会因同一条阻塞记录反复返回而停住。显式运维恢复脚本 `recover_agent_session_run.py`继续处理需要人工证明旧进程及外部副作用已停止的情形。

现有状态政策保持：正常completed整理剩余输入后接续；paused与waiting_for_input阻断新轮；failed/cancelled是否可领取下一条沿用现有claim_next_turn及paused规则，不在本次另定失败队列策略。

## 7. 按什么顺序实施

1. 先实现最终收尾的单事务：Repository内部复用消息确认，Dispatcher透传，Coordinator收集ID；删除重复的mailbox.settle。
2. 再绑定successor，调整到完整收尾后调用，覆盖inbox运行及普通v2结束时已有排队消息的情况；在Coordinator最终登记及spawn之前补closing门禁。
3. 调整发送和修改待处理输入的定向触发；验证两种消息、并发和重试继续链路。
4. 增加补偿入口、分页及有限锁等待；复用应用资源生命周期。
5. 删除API bootstrap两秒扫描及旧无限循环，更新相关启动说明和现有Session变更记录。
6. 在隔离PG/Redis环境验证后交付一个PR。上线覆盖共用同一PG会话命名空间的全部API实例，确认旧 `scan_mailboxes` 全部停用，再启动一份补偿进程；只更新单台会保留其他旧实例的全库调度。回滚时恢复旧API版本并停掉新补偿入口。

## 8. 怎样验证

| 场景 | 必须观察到的结果 |
| --- | --- |
| 运行A期间加入after_current B、C | A结束后B立即由完成路径启动，B结束后C启动；测试中禁止调用补偿查询。 |
| 挂有mailbox的A运行中加入immediate I | 下一次模型输入包含I，I只确认一次，不为I强行另建并行run。 |
| 普通未挂mailbox的v2运行收到追加输入 | 保持当前运行方式，completed收尾解除未采用输入绑定，后继轮次消费，不因删除扫描而遗漏。 |
| 空闲线程收到新消息／将待处理输入改为immediate | 定向启动，无需扫描器参与。 |
| 入队和A最终提交分别抢先／两个API同时尝试 | 排队消息最终被处理，每个turn只存在一个有效active_run_id和执行owner。 |
| 最终收尾事务中途失败 | 消息状态、绑定与active_run_id一起回滚；不存在已释放运行占用而消息尚未整理的状态。 |
| 入队提交后模拟进程退出；最终提交后模拟接续回调失败 | 分页补偿找到遗留消息并启动；不会再次执行已经delivered的输入。 |
| 超过100个候选，首批存在暂停／被占用线程 | 游标继续推进，后续可运行线程得到补偿；每个候选有限等待。 |
| 暂停、waiting_for_input、停止确认缺失、owner丢失、优雅关闭 | 保持现有准入与安全恢复规则；closing后不启动新的模型运行。 |
| prepare挂起期间开始关闭／owner认领挂起期间开始关闭 | 最终登记及spawn前复核closing，两种时序均不创建新的模型运行Task；准备资源、owner及运行占用按未启动路径收敛。 |
| v1普通聊天、写作／审验及AI4SS重试继续 | 现有行为不回退；普通API启动没有全库扫描任务，带inbox的v2可正常接续。 |

复用并扩展 `tests/shared/sessions/integration/test_agent_message_inbox.py`、`test_run_finalization_repository.py`、`test_run_cleanup_protocol.py`、`test_cancel_lock_wait.py`、`test_public_event_owner_fence.py` 和相关Service单元测试。执行使用项目现行入口 `uv run pytest <选定路径>`；共享生命周期改动增加直接相关的AI4SS run_lifecycle及重试／继续回归。

以上是实施时的验收条件，尚未作为新实现测试执行。

## 9. 独立审阅

初审以2026-11-03的216行初稿和固定后端基线为对象，结论为需修改：要求限定当前轮immediate注入的适用范围，并明确Coordinator最终spawn处的关闭门禁。两项已按裁决修订；同时补全PublicTurn实表、恢复初始化路径和全部共享实例停用旧扫描的上线条件。

同一独立审阅者对242行修订稿的第1、3、4.1、4.2、4.4、5.1、6、7、8、9节定向复核，结论为通过，未发现新增实质设计问题。技术裁决无须用户补充决定。审阅基于固定源码，未执行pytest、故障注入、应用进程启停或部署验证。
