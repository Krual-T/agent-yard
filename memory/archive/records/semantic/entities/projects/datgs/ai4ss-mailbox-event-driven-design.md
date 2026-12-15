---
type: Technical Design
title: AI4SS 消息盒子按轮次接续设计
description: 消息到达与轮次收尾定向接续，移除全库扫描；PR973已合入72e42226并部署5006，434项回归通过
tags: [work, datgs, ai4ss, agent-runtime, mailbox]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:29:01+08:00"
sources:
  - resource: conversation://codex/01a1a0cf-92af-7443-af16-ac936193fb30
    author: human:tang-shaokun
    title: 2026-11-03明确immediate与after_current两种消息，要求轮次结束接续；随后质疑独立补偿进程，要求直接参考Pi、DSH、Codex简化
  - resource: git://datgs-backend/f336d72d88bcda778cacf744faed5b577bfbaf3b
    title: 开发机origin/develop固定基线；本设计核查的Session、Mailbox、运行协调、仓储及测试
  - resource: git://datgs-backend/995ea6f45c5c970c1844bf6fba169dd318d4f526
    title: 2026-11-04事件驱动接续实现；关停准备清理、原子收尾及真实PG/Redis测试
  - resource: git://datgs-backend/adee1968d5dae4754b7696118ebf22cd32451659
    title: 2026-11-04显式取消允许重试部分收尾，保留权限和停止证据校验
  - resource: git://datgs-backend/8d211597846d27280ef7ab9bc12ac20c536dfa17
    title: 2026-11-04恢复回归等待完整收尾任务，193项非CLI通过
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/973
    title: 按消息和轮次事件接续消息盒子；PR973已合入develop@72e42226
  - resource: command://ssh/fayu-dev-tsk/2026-11-04-mailbox-5006
    title: 本人要求重新部署5006；12:51从eb309254更新到72e42226，四个API worker及后端、5000代理检查通过，环境文件保持原样
  - resource: git://codex/966932124/codex-rs/tui/src/chatwidget/turn_runtime.rs
    title: Codex CLI完成事件触发下一条排队输入
  - resource: https://github.com/earendil-works/pi/blob/b06c1f2cf1dea6af8748ddeee18c23587d2cb7c6/packages/agent/src/agent-loop.ts
    title: Pi在任务准备结束时检查follow-up并继续外层循环
  - resource: https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/core/agent-loop/src/agent.ts
    title: 11月3日核查DSH轮次循环与inbox检查
---

# AI4SS 消息盒子按轮次接续设计

初稿日期：2026-11-03；本次修订：2026-11-04。删去独立补偿并补清显式恢复后，定向技术复核通过。本人随后明确“开始改”，实现通过434项定向回归及独立审阅，PR973已合入`develop@72e42226`；本人要求重新部署5006后，12:51完成更新，详见第10、11节。设计核查基线为 `origin/develop@f336d72d88bcda778cacf744faed5b577bfbaf3b`；实施从更新后的 `origin/develop@b65ced6e1932f0da9f1ba898e44503fab8b6947b` 开始。

## 1. 要改成什么

正常消费由两个动作推动：**消息入库后尝试启动该线程；当前轮次完整收尾后尝试接下一轮。** 没有可领取的消息就退出本次调度，等待下一次触发。挂有mailbox的运行在下一模型步骤读取 `immediate`；`after_current` 等待后续轮次启动，作为该轮次的初始输入。

普通根线程v2中，现有 `create_turn` 等入口可能未挂mailbox，中间件不会读取当前轮追加输入。本次保留这些入口的运行方式；它们尚未采用的消息在completed收尾时解除绑定，再由后继轮次消费。AI4SS已有mailbox运行继续支持当前轮immediate注入。

按线程调度继续放在 `AgentSessionService`，运行和取消继续交给 `AgentSessionRunCoordinator`。这里的专用调度职责由现有会话组件承担。每个运行的执行归属继续由 PostgreSQL 的 `active_run_id`、Redis owner 和根线程 mutation 保证，首期无需新增常驻 Agent 执行服务或 Celery 任务队列。

API 的启动流程移除每两秒全库扫描，正常接续完全由消息到达和轮次完成触发。服务器异常退出后消息仍保存在数据库，重启服务不会自动消费历史队列。用户显式发送、继续或重试时，仅操作指定线程；遗留运行占用按现有恢复流程处理。

这里采用会话内事件驱动的消费循环：Pi在准备结束时调用 `getFollowUpMessages`，有输入便继续外层循环；DSH通过 `kick` 的轮次循环和inbox检查接续；已核查的Codex CLI通过完成事件调用 `maybe_send_next_queued_input`。DATGS直接复用已有完成回调表达相同触发关系，同时保留多API进程共享会话所需的现有互斥。

本次产品验收聚焦AI4SS；共享消息能力继续覆盖已进入inbox的根线程v2会话。现有 `/messages` 也接受普通根线程v2，仓库测试覆盖 `default/domain_id=None`，因此不增加AI4SS助手ID或domain限定。v1请求继续使用原链路。

## 2. 当前调用链和要替换的位置

改造前调用链：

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

改造前 `run_successor_launcher` 已有注入点，但bootstrap未绑定；收尾代码先调用successor、后调用mailbox.settle。消息整理必须完成后才允许后继轮次启动。

## 3. 要改哪些模块

下表路径均相对于后端仓库根，记录本次改动职责。

| 文件／模块 | 具体改动 |
| --- | --- |
| `sessions/bootstrap.py` | 删除自动启动 `scan_mailboxes()` 的语句。创建Service后绑定现有 `coordinator.run_successor_launcher`，回调按request.thread_id调用Service的定向启动入口。 |
| `sessions/agent_session_service.py` | 入队提交并退出mutation后，定向调用 `_launch_mailbox`；待处理消息由after_current改为immediate后也触发一次。该入口检查closing、空队列，随后在mutation内重新领取。删除 `scan_mailboxes` 及其独占使用的全局恢复代码。 |
| `sessions/agent_session_run_coordinator.py` | 在旧Runtime完全退出、领域资源释放后收集已采用消息ID；将消息收尾参数传入最终持久化。完成提交、Redis结束及owner释放后再调用successor。在最终登记及创建运行Task前复核closing。 |
| `sessions/public_event_dispatcher.py`（含 `StoreSink`） | 在现有 `finish_run` 链中透传消息收尾参数；持久化完成后发布inputs_changed及结束事件。继续使用原mutation、fence和公开事件协议。 |
| `sessions/repositories/agent_session_repository.py` | 扩展已有 `finish_run`：在一次数据库事务内完成inbox收尾、最终状态写入和active_run_id清空。 |
| `sessions/repositories/agent_message_repository.py` | 把现有acknowledge／requeue逻辑整理成仓储内部可复用实现，供正常模型确认及最终收尾使用；删除扫描器独占使用的 `launch_candidates`、`orphan_candidates`。 |
| `sessions/agent_mailbox.py`、`harness/agent_mailbox.py` | 最终收尾职责进入Repository后，删除现有 `settle` 方法及Protocol声明；保留claim_messages、acknowledge_messages和activate。 |
| `tests/shared/sessions/`及直接相关AI4SS测试 | 补充接续、最终提交、并发入队、关闭，以及重启不消费历史队列的场景；测试位置见第8节。 |

以上 `sessions/` 指 `app/modules/agent/sessions/`。HTTP路由、两种delivery、公开响应结构、消息表和前端发送协议继续复用。`harness/middleware/agent_mailbox.py` 的模型前注入机制继续复用。

## 4. 改完后的调用链

### 4.1 消息到达，启动第一轮

1. API调用 `send_agent_message`，按原规则校验用户、线程、应用权限及附件。
2. 在原mutation保护下调用 `enqueue`，持久化到 `agent_sessions_message`，提交后发布输入变化。
3. 退出入队的mutation，再调用 `_launch_mailbox(thread_id)`。HTTP成功表示消息已接收；模型完成由原SSE和状态接口通知。
4. `_launch_mailbox` 先检查closing和该线程是否还有queued消息；持有mutation后重新调用 `claim_next_turn`。运行中的线程返回空闲调度结果，其消息继续留在数据库。
5. 领取成功后，继续走现有用户权限复核、`SessionExtension.prepare/freeze`、`_runtime_request`、`_begin_and_start`。
6. `_begin_segment`认领PG active_run_id并建立Redis segment；Coordinator取得owner租约后启动后台Runtime。`_claim_and_spawn_locked`在异步认领完成后、登记active_requests和创建Task之前再次检查closing，从检查到登记和spawn均保持同步执行。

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

Coordinator对根线程v2的已完成收尾触发定向检查，最终是否能启动仍由 `claim_next_turn` 的持久状态准入决定；v1保留原有successor触发条件。bootstrap绑定的回调只负责按thread进入现有启动链，不创建第二套轮次管理。

### 4.4 重试、继续和暂停

`retry_turn → resend_turn`、`resume_turn`、`continue_turn`继续直接调用现有Coordinator。它们产生的mailbox运行在最终收尾时进入同一接续链。暂停和waiting_for_input沿用现有领取阻断条件，需通过既有重试／继续接口推进。

`update_pending_input(withdraw=False)`在修改delivery并提交后定向尝试启动；带mailbox运行中的immediate由模型前中间件读取。撤回只修改消息状态，不产生新的调度。

## 5. 数据和并发必须怎样处理

### 5.1 继续使用现有持久化表

| 表 | 使用的字段及用途 |
| --- | --- |
| `agent_sessions_message` | content存正文；delivery为immediate或after_current；state为queued/delivered/cancelled；thread_id定位线程；turn_id/revision绑定轮次；runtime_user、attachments、context继续沿用。 |
| `agent_sessions_thread` | runtime_config存initial_message_id、当前消息轮次及paused等运行上下文；mutation_fence、pending_publication继续保证公开写入次序。 |
| `agent_sessions_public_turn` | active_run_id记录正在占用该轮次的run；最终状态的写入与运行写入权的撤销继续在finish_run中提交。 |

本次没有新增表、状态枚举或消息副本。现有消息索引 `(thread_id, state, create_time)` 供定向消费使用。

### 5.2 最终收尾必须与撤销运行占用同事务

扩展现有 `agent_session_repository.finish_run` 的可选参数 `mailbox_message_ids: list[str] | None`：None表示v1无需inbox收尾；v2传入已采用ID列表。挂mailbox的运行从已停止Runtime的checkpoint取ID；未挂mailbox的v2运行传空列表，仍能整理绑定在该轮但尚未被读取的消息。

Repository在现有根线程fence和当前run身份校验后，在同一注入AsyncSession内完成：确认该thread/turn/revision的已采用消息；按原规则在completed时解除未采用消息的轮次绑定；保存最终状态并清空active_run_id。期间使用仓储内部实现复用现有确认逻辑，业务层不创建或传递AsyncSession。

这个顺序保证：**其他请求能领取下一轮时，旧轮次的inbox已经整理完成。** 如果事务回滚，旧active_run_id和inbox状态一起保留；如果提交成功但响应丢失，按PG状态判断结果。进程退出或完成回调失败留下的queued消息保留到下一次显式操作，不承诺无人操作时自动恢复执行。

delivered继续表示已经纳入模型输入，不表示模型成功回答。未采用immediate按已有completed收尾规则重新排队，不另加消息类型或生命周期政策。

### 5.3 入队与结束并发，怎样保证不漏唤醒

入队和结束都经过同一根线程mutation，并在Repository里使用行锁。两个触发源都做定向尝试：

- 入队先提交：旧run尚在，第一次尝试可以返回；旧run完成后再检查队列。
- 结束先提交：结束后的检查可能看到空队列；随后入队提交会再次尝试。
- 两次尝试并发：`claim_next_turn`在锁内复核active_run_id和pending轮次，胜者启动，另一方退出。
- 进程在入队提交后、尝试启动前退出：持久消息仍为queued；重启不会主动消费，用户再次显式操作该线程时才重新尝试。

预检查只减少无效启动尝试，权威判断始终在锁内领取。实现时不得把“预检查无运行”当成启动授权。

多个服务共用PG数据时，必须共用同一Redis缓存实例、逻辑库和key前缀。现有PublicationFenceLost围栏保留；事件接续改变调度时机，跨服务互斥仍依赖这项部署约束。

## 6. 进程退出后如何处理

启动API只初始化资源。历史queued消息和旧run状态保留在PostgreSQL，重启、打开页面和读取历史均不触发模型执行。消息到达、轮次完成及用户显式继续／重试只处理相应thread，不查询其他线程的启动候选。

没有遗留运行占用时，重新发送消息（包括同一msg_id的幂等重试）或将待处理输入改为immediate，会定向尝试领取该线程的队列。存在遗留active_run_id时，新消息可以入队，领取继续等待旧运行收敛；仅Redis owner过期不足以判定外部工具已经停止。

运维先确认旧执行器和外部工具停止，并完成领域资源清理，再运行 `scripts/recover_agent_session_run.py`。该脚本记录 `--application-cleanup-statement` 等前置清理声明、收敛旧run，不启动队列。恢复后，paused／cancelled的v2轮次走 `continue_turn`，failed走 `retry_turn`，waiting_for_input走原 `resume_turn`。已完成轮次的队列由再次发送或修改待处理输入触发。消息采用状态继续由既有继续逻辑及本设计的最终收尾确认。

删除 `scan_mailboxes` 后，同时删除仅由它调用的 `_recover_mailbox_orphan` 及两条全局候选查询。具体删除前核对最新分支的全部调用者，保留其他显式入口依赖的停止确认、领域资源释放和消息确认代码。普通API承担当前请求及已启动任务的生命周期，不承担无人操作时全库接管会话的职责。

正常completed整理剩余输入后接续；paused与waiting_for_input阻断新轮；failed/cancelled是否可领取下一条沿用现有claim_next_turn及paused规则。异常退出后自动执行属于另一个产品承诺，本次设计不引入相应后台进程、定时任务或扫描开关。

## 7. 按什么顺序实施

1. 先实现最终收尾的单事务：Repository内部复用消息确认，Dispatcher透传，Coordinator收集ID；删除重复的mailbox.settle。
2. 再绑定successor，调整到完整收尾后调用，覆盖inbox运行及普通v2结束时已有排队消息的情况；在Coordinator最终登记及spawn之前补closing门禁。
3. 调整发送和修改待处理输入的定向触发；验证两种消息、并发和重试继续链路。
4. 删除API bootstrap两秒扫描及扫描器独占使用的Service／Repository方法，更新现有Session变更记录。
5. 在隔离PG/Redis环境验证后交付一个PR。上线覆盖共用同一PG会话命名空间的全部API实例，确认旧 `scan_mailboxes` 全部停用；只更新单台会保留其他旧实例的全库调度。回滚通过恢复原API版本完成。

## 8. 怎样验证

| 场景 | 必须观察到的结果 |
| --- | --- |
| 运行A期间加入after_current B、C | A结束后B立即由完成路径启动，B结束后C启动；没有后台扫描参与。 |
| 挂有mailbox的A运行中加入immediate I | 下一次模型输入包含I，I只确认一次，不为I强行另建并行run。 |
| 普通未挂mailbox的v2运行收到追加输入 | 保持当前运行方式，completed收尾解除未采用输入绑定，后继轮次消费，不因删除扫描而遗漏。 |
| 空闲线程收到新消息／将待处理输入改为immediate | 定向启动，无需扫描器参与。 |
| 入队和A最终提交分别抢先／两个API同时尝试 | 排队消息最终被处理，每个turn只存在一个有效active_run_id和执行owner。 |
| 最终收尾事务中途失败 | 消息状态、绑定与active_run_id一起回滚；不存在已释放运行占用而消息尚未整理的状态。 |
| 入队提交后模拟进程退出；最终提交后模拟接续回调失败 | queued消息保留；重启API不消费，之后对该线程的显式操作可再次尝试；已经delivered的输入不重复执行。 |
| 原执行器退出并遗留active_run_id | 新消息只入队；确认执行器停止、完成领域清理并执行单run人工恢复后，显式继续原轮次，完成后接续排队输入。 |
| 启动另一台普通API，数据库已有其他线程的排队消息 | 没有全局候选扫描、后台启动或因调度主动修改其他线程的mutation_fence。 |
| 暂停、waiting_for_input、停止确认缺失、owner丢失、优雅关闭 | 保持现有准入与安全恢复规则；closing后不启动新的模型运行。 |
| prepare挂起期间开始关闭／owner认领挂起期间开始关闭 | 最终登记及spawn前复核closing，两种时序均不创建新的模型运行Task；准备资源、owner及运行占用按未启动路径收敛。 |
| v1普通聊天、写作／审验及AI4SS重试继续 | 现有行为不回退；普通API启动没有全库扫描任务，带inbox的v2可正常接续。 |

复用并扩展 `tests/shared/sessions/integration/test_agent_message_inbox.py`、`test_run_finalization_repository.py`、`test_run_cleanup_protocol.py`、`test_cancel_lock_wait.py`、`test_public_event_owner_fence.py` 和相关Service单元测试。执行使用项目现行入口 `uv run pytest <选定路径>`；共享生命周期改动增加直接相关的AI4SS run_lifecycle及重试／继续回归。

以上是验收条件；本次实际执行范围、结果与未验证边界见第10节。

## 9. 独立审阅

初审以2026-11-03的216行初稿和固定后端基线为对象，结论为需修改：要求限定当前轮immediate注入的适用范围，并明确Coordinator最终spawn处的关闭门禁。两项已按裁决修订；同时补全PublicTurn实表、恢复初始化路径和全部共享实例停用旧扫描的上线条件。

同一独立审阅者对此前242行修订稿定向复核，结论为通过。随后本人质疑新增补偿进程的复杂度，要求直接参考Pi、DSH、Codex；本页已移除该进程及全局恢复扫描，明确进程重启后由显式操作处理历史队列。

2026-11-04对223行删减稿的定向初审确认正常接续成立，要求补清显式恢复契约：人工脚本只记录已经完成的领域清理声明并收敛旧run，不执行领域清理或启动队列。第6节已写明前置清理及各状态的既有继续入口，第8节补充相应验收。同一审阅者对228行修订稿的第5.1、6、8、9节复核通过，无剩余设计阻断项。该轮仅审阅设计；后续实施记录如下。

实施独立审阅覆盖`b65ced6e..995ea6f45c5c970c1844bf6fba169dd318d4f526`的8个生产模块，另核查工作区cancel_turn小修及关联测试，结论通过，无阻断项。确认消息整理与运行撤权同事务、旧owner释放后接续、最终spawn前关闭复核、权限重查及v1接续条件保留；取消入口允许部分收尾重试仍受既有停止证据校验。此次审阅为静态实现审阅，没有独立重复执行测试或操作服务。

## 10. 2026-11-04实施与验证

实际开发位置为 `fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/mailbox-event-driven`，主题分支 `user/tangshaokun/mailbox-event-driven`。基线为 `b65ced6e1932f0da9f1ba898e44503fab8b6947b`，实现提交 `995ea6f45c5c970c1844bf6fba169dd318d4f526`，取消重试修复提交 `adee1968d5dae4754b7696118ebf22cd32451659`，恢复测试等待完整收尾的最终提交 `8d211597846d27280ef7ab9bc12ac20c536dfa17`。三笔已推送并创建[PR973](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/973)，首次交付目标为`develop@b65ced6e1932f0da9f1ba898e44503fab8b6947b`，当时状态UNDER_REVIEW；该阶段没有修改共享主工作区、业务配置或服务状态，后续部署见第11节。

实现已移除bootstrap的两秒扫描、扫描专用孤儿恢复及两条全局候选查询。发送和修改待处理输入先退出入队mutation，再定向启动；正常接续复用既有successor回调。消息确认、completed时未采用消息解绑、终态和active_run_id清空合并到最终PG事务；普通未挂mailbox的根v2也能接续追加消息。v1及已有paused、waiting、failed/cancelled准入政策继续沿用。

独立代码审查发现下一轮prepare已取得资源后，旧run任务在关停中被取消，会绕过原有`except Exception`收尾。已增加取消分支，以shield等待准备资源或未启动run清理后重抛；覆盖freeze和owner认领响应两个窗口及重复取消。最终spawn前仍有closing复核。

真实CLI回归还发现既有`recover_agent_session_run.py`未加载集中ORM模型注册，独立进程更新会话时找不到`research_project`外键目标。脚本已复用`app.models`注册入口，原失败CLI用例定向复验通过。

围栏回归发现显式取消的部分收尾重试缺口：第一次最终写入失败后，第二次取消被发布流的recovering状态挡在收尾入口之外。修复仅让cancel_turn在原权限检查后进入允许恢复的mutation；Coordinator继续核验确切run、owner和停止证据，其他启动／继续入口保持原准入。定向14项通过，覆盖原失败用例、无有效停止证据、崩溃未确认、权限、错误revision和v1/v2锁等待；与下表重复的用例不另累计。

验证使用隔离的真实PostgreSQL/Redis测试容器、测试身份、LangGraph及Checkpoint；模型、领域扩展与故障屏障使用公开替身边界。

| 实际范围 | 结果 |
| --- | --- |
| 消息／运行仓储及最终事务失败整体回滚 | 84通过 |
| Service、AI4SS及审验运行资源 | 64通过 |
| 新接续及迁移到真实PG/Redis的生命周期测试 | 20通过 |
| 真实bootstrap、A→B→C、immediate、普通v2、并发、重启与回调故障后的幂等重发 | 6通过，原5项及新增1项分别执行 |
| 下一轮准备／owner认领时关停和重复取消 | 4通过 |
| 运行清理协议 | 15通过 |
| 写作、无checkpointer清理及取消锁等待 | 32通过，来自首轮选测已通过部分 |
| Owner围栏、停止确认、人工恢复与重试继续 | 209通过；非CLI 193项480.87秒，CLI 16项382.27秒，串行分组执行 |

共434个不同用例通过，重复执行不累计。新增测试Ruff、测试规则检查、diff检查与正常提交静态门禁通过；存在非阻断的可读性提示。旧测试中已失效的发布流准备、模块注入位置及锁屏障按现有公开边界修正；重发场景等待公开Coordinator.tasks完成，避免仅看到PG撤权时仍与事件发布锁竞争。未通过测试替身绕过真实PG/Redis。围栏组日志、JUnit及exit标记保留在开发机`/tmp/datgs-mailbox-fence.XfjsID/`。

PR交付后确认任务工作树无未交付修改、运行进程或容器挂载，已回收开发机任务工作树；本地及远端主题分支和三笔提交均保留。

上述测试未执行负载压测或真实模型调用。部署应覆盖共用该PG会话数据的全部API worker，否则旧实例仍会运行扫描器；还应统一Redis实例、逻辑库及key前缀。重启不消费历史queued；异常旧run先确认执行器及工具停止、完成领域清理，再显式恢复。

本轮没有推进后端独立Wiki维护游标；读取时仍停在2026-09-08的`3549a41dca25f2534272f905ef86c9952d4e9cd7`。该维护流程于2026-11-06[退役](/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md#datgs-开发者-wiki-维护退役)。

## 11. 2026-11-04部署5006

本人明确要求“重新部署5006”。只读回查云效确认PR973已为MERGED，最新目标为`72e42226aa0d0756cd4ec7b6ee3821c382611ac0`，文件树与已验证来源`8d211597`一致；本次没有执行PR合并。部署前确认同项目没有其他占用任务、共享后端源码干净、业务部署接口返回true，Redis运行owner、线程mutation及项目协调租约均为0。

在既有`.dev/ai4ss-integration.lock`内，使用原`shutdown_all.sh`优雅停止旧API，原目录从`eb309254`快进到上述develop提交，再通过`./scripts/dev.sh start backend --api-only --backend-port 5006`启动。12:51服务更新完成，四个worker、后端OpenAPI和5000代理检查通过；后端`.env`逐字cmp与备份一致，继续使用Redis31/32/33，没有执行数据库迁移或新的模型任务。当前进程、日志与回退资料统一见[部署记录](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。
