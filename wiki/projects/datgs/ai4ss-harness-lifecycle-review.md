---
type: Technical Design
title: AI4SS 会话结束流程与 Harness 业务边界审阅
description: 统一收尾与PG原子撤权已实施，核心独立复核通过；8023893a最后两项写作单独复验通过，PR935仍保留整组及退出验证限制
tags: [datgs, ai4ss, harness, architecture, lifecycle]
status: draft
generated:
  by: agent:jarvis
verified:
  by: agent:technical-design-reviewer
  at: 2026-10-30T11:55:26+08:00
sources:
  - resource: conversation://codex/01a18aa1-b467-7aa0-8415-96eaffcfe99a
    author: human:tang-shaokun
    title: 2026-10-30 要求解释停止确认、审查业务耦合并给出最佳方案，随后确认按方案实施
  - resource: git://datgs-backend/3fe99280bd2a7cbf34c4ac37e66e757255710112
    title: 待合入B分支源码及现有测试，只读核对
  - resource: git://datgs-backend/a3c36f04912ef3e51be69ade4b6884d4f8496a2d
    title: 统一运行收尾与原子撤权实施提交，独立源码复核通过
  - resource: git://datgs-backend/8023893a38a7fb1e535b347f93d5ae42151ebb16
    title: 同步develop后的最终来源，修正结束提交、父运行资格及其他消费者测试准备
  - resource: https://docs.python.org/3.11/library/asyncio-task.html
    title: Python 3.11 取消与任务等待
  - resource: https://docs.python.org/3.11/reference/expressions.html#asynchronous-generator-iterator-methods
    title: 异步生成器的异常传播与关闭
  - resource: https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/
    title: Redis 租约有效期、续租及按所有者释放
---

2026-10-30。用户要求 AI4SS 业务与通用 Harness 解耦，并排查其他业务耦合，随后确认按本页方案实施。第一阶段运行收尾、准入、恢复及直接相关应用生命周期已完成代码修改，核心提交通过独立源码复核。最终来源为 `8023893a`；整 B 分支回归发现的消费者测试准备已修正，最后两项写作用例已单独复验通过。原整组失败及 Docker 退出仍有验证限制，暂不建议合入。沿用原 B PR #935，本轮未合并 PR、部署服务或升级共享数据库。实施和验证边界见文末；权限、工具、展示和派发政策迁移仍按后续独立阶段处理。

**建议采用统一的运行结束流程：先等待实际执行与必要清理退出，继续持有执行租约，然后在一个 PostgreSQL 事务里写最终状态并清空 `active_run_id`。** 下一次操作依据这次持久提交判断是否可以接续。这样可以替代 B 分支新增的 `stopped_run_id`，同时让旧执行失去继续写入的资格。

取消监听可以在本轮执行结果确定后停止。会话 owner 的续租应持续到必要收尾与最终提交完成。两者承担不同职责，不宜一起在收尾之前取消。

**检查范围与证据版本**

开发机 `fayu-dev-tsk`；仓库工作树 `/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol`；分支 `user/tangshaokun/agent-conversation-protocol`；固定提交 `3fe99280bd2a7cbf34c4ac37e66e757255710112`，检查时工作树干净。[B PR #935](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/935) 尚未合入、部署。本文中的源代码定位均为该开发机工作树内路径。

覆盖 `harness/`、`sessions/`、共享配置和 bootstrap，以及 AI4SS、Review、Write 的相关消费者。初次审阅以固定提交及现有测试为证据；实施阶段的实际验证另见文末。项目规则将执行引擎放在 `harness/`，跨应用会话、持久化、运行控制放在 `sessions/`，业务实现放在 `applications/`。本方案沿用该分工。

**原实现为什么会卡住**

通用协调器 `_run_segment()` 先提交 Turn 的 `completed`、发送 `stream_end`，外层 `_cleanup_run()` 随后停止辅助任务、等待可选生命周期回调、释放 owner，最后保存停止确认。当前代码允许 PostgreSQL 已完成而 Redis segment 仍为 running 的窗口。

独立复现已覆盖：PG 提交完成 → 公开取消接口写入 R1 的取消标记 → Redis segment 丢失 → R1 完全退出、停止确认已落库 → 下一条消息被拒绝。原因是 `wait_for_previous_run()` 遇到残留取消标记时只认可 `cancelled`，从而拒绝已经完成且停止的 R1。AI4SS 业务回调并非触发这条竞争的必要条件。

还发现一处必要的退出等待：`_run_segment()` 的取消分支没有显式 `aclose()` 运行事件流。取消发生在消费事件、写入公开状态期间时，异步生成器会悬挂在上一次 yield。Python 3.11 对照实验显示：未显式关闭时，消费任务已退出而流内部 finally 尚未开始；显式等待 `aclose()` 时，消费任务等待该 finally 完成。这是语言级验证，产品运行链还需对应回归。

关闭时还须保留真实原因：`aclose()` 注入 `GeneratorExit`，当前计费生命周期会沿默认 `success` 结算。消费侧取消时先把捕获的 `CancelledError` 传播进仍打开的流；消费侧失败继续传播原异常，复用已有 `athrow(error)` 路径；最后始终等待 `aclose()`。正常耗尽沿正常结果结束。这样既等待 finally，又让现有消费者收到正确的取消或失败结果。

定位：[结束事件](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/sessions/agent_session_run_coordinator.py:951)、[统一清理](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/sessions/agent_session_run_coordinator.py:734)、[错误放行条件](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/sessions/agent_session_run_coordinator.py:94)、[运行流的 finally](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/sessions/agent_session_run_coordinator.py:1002)。

**两个后台任务在干什么**

| 任务 | 当前工作 | 应何时停止 |
| --- | --- | --- |
| 取消监听 `_wait_for_stop` | 默认每0.5秒读取 Redis 的 cancel/pause 意图，让实际执行进程收到其他 API worker 接受的请求 | 主执行结果确定，或取消已传播并等待实际执行退出后 |
| owner 续租 `_refresh_run_owner` | 默认每10秒延长当前 worker 的执行租约，租期120秒；失去所有权时中止继续执行 | 必要清理及最终持久提交完成后；仍需按原 owner 身份释放 Redis key |

请求取消是发出停止请求。`task.cancel()` 后还须等待任务退出；Python 官方文档明确允许任务在 finally 中完成清理。租约持续保护尚在运行的工作，续租和释放都必须核对原所有者，见 [Python 任务取消](https://docs.python.org/3.11/library/asyncio-task.html#task-cancellation) 和 [Redis 租约](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)。

当前 owner 任务还调用应用的 `run_lifecycle.refresh()`。保留现有 `refresh()/finish()` 接口和会话心跳，由应用生命周期内部同步资源刷新与释放。仍需保护的资源丢失时返回失败；正常释放阶段及释放完成后的刷新返回正常，避免把主动退出误判为 owner 丢失。`finish()` 的完成标志只在实际成功后设置，失败步骤能够再次执行。不新增每应用心跳任务或全局调度框架。会话 owner 的心跳在收尾阶段仍受监督，异常时中止尚未提交的正常结束流程。

**推荐结束顺序**

```mermaid
flowchart TD
    A[主执行产生结果或收到取消] --> B[传播真实原因并等待执行、事件流和受管子任务退出]
    B --> C[停止并等待取消监听]
    C --> D[完成必要生命周期回调和最终Cell写入]
    D --> E[PG同一事务：写最终状态并撤销根及所属子Turn的资格]
    E --> F[投递结束事件，按旧run清理Redis状态]
    F --> G[停止续租并按原owner释放执行租约]
    H[会话owner持续续租并监测丢失] -.保护.-> B
    H -.保护.-> D
    H -.保护.-> E
```

执行循环返回已有 `StreamEndEvent` 所表达的结果，由外层结束流程统一提交，不在内部提前发布根 Turn 的终态。正常完成、取消、失败、暂停、等待输入、启动失败均走相同的资格撤销规则；等待输入和暂停保留相应 checkpoint。

应用的必需收尾、子 Turn/Cell 终态、审验领域任务状态、取消时的 checkpoint 清理，都在撤销本次写资格之前完成。统一结束事务只处理会话数据库状态，不把 Redis I/O 或业务服务调用塞进 Repository 事务。执行时长使用主执行结束时刻计算，保持原先的计时口径。

根结束事务同时清空本次执行所属、且 `active_run_id=R1` 的子 Turn 资格，保留其已写入状态与 attempt 历史；独立运行身份的子任务须完成自身结束流程，不能被父事务顺带清除。子 Turn 创建及重认领在持锁事务中核对父执行仍有本次资格，避免根结束后又产生 R1 的新子资格。暂停或等待输入时保留 checkpoint，本轮根及所属子 Turn 的写资格全部撤销，以便下次按新 run 重用子 Turn。

保留当前竞争规则：主执行已返回有效结果时，结果优先；取消先被执行进程处理时，等待执行退出后以取消结果收尾。晚到的取消仅指向旧 run，最终状态一旦提交即不可被它改写。取消 API 的“已接收”仍表示请求已提交，实际结果以最终持久状态为准。

**持久状态与准入**

| PostgreSQL | 含义与允许操作 |
| --- | --- |
| pending/running/pausing，ID为空或非空 | 尚未达到接续条件；pending+NULL 仍可能是尚未认领的任务 |
| completed/failed/cancelled + active_run_id=NULL | 本次执行已收尾，可按既有规则发新消息、重发或删除 |
| paused/waiting_for_input + active_run_id=NULL | 当前执行已退出，按既有规则继续、恢复、放弃或另开一轮 |
| 任何状态 + active_run_id=R1 | R1仍持有写资格，或尚待确认恢复；不能仅凭Redis owner过期放行 |

结束事务以 `thread_id/turn_id/revision/expected_run_id` 校验当前执行，写最终状态并清空资格。已有 `lock_current_run()` 和 `update_status()` 的精确身份条件可以复用。所有会话写入继续要求相同资格，因此清空之后 R1 的迟到写入会失败。

`append_turn()`、替换 revision 和 `claim_run()` 应在原有线程/Turn 行锁事务里复核上述条件。resume/continue 的状态切换与新 run 认领合并为一次条件写入。准入仍分别执行权限、消息幂等、waiting Cell、checkpoint 和 abandon 校验。

`wait_for_previous_run()`、`quiesce()`、`request_cancel()` 以 PG 的当前资格和状态为准。等待函数在原超时预算内持续复读匹配地址的 PG 状态与资格：匹配 Turn/revision、状态可接续且资格为空时结束等待；R1仍活跃时继续等待；资格已换或revision变化时返回冲突；资源不存在时按现有错误处理。不能读一次 PG 后继续进入旧 `wait_until_quiescent()`。已经持久收尾的旧 run 不再被 Redis 的 cancel、owner 或旧 segment 否决，实际准入事务仍须复核条件。Redis 不可用时，新任务需要 Redis 本身的启动条件，依旧可返回依赖故障；“遗留旧状态”和“基础设施不可用”分别处理。

结束事务直接返回已持久化的终态事件，随后仅投递 Redis。不能清空资格后再调用旧 Dispatcher 重做同一次数据库持久化。保留 PostgreSQL-first 顺序和现有快照恢复合同。

**同 revision 恢复时的实时流边界**

当前暂停/恢复可在同一 revision 创建新 run，Redis Stream 会被复用；`_BEGIN_SEGMENT_SCRIPT` 已写入 `_segment_init`，订阅目前跳过该记录。PG收尾提交后可能立即开始R2，因此R1的最终投递必须继续校验旧run身份，被新段替换后跳过；旧订阅遇到后续 `_segment_init` 必须终止旧段读取，沿现有失效/快照恢复合同转向当前段，不能继续消费R2。复用已有内部段标记，不给公开事件新增run字段，也不增加outbox。

**异常与恢复**

- 必需清理尚未退出或发生错误：不撤销资格，不发布成功完成；原进程在时使用原 request，在当前执行及既有关闭预算内重试可重试清理。回调只在实际成功后记为完成，保证重复调用不会跳过失败步骤。仍无法完成时保留可定位的原 run。
- 续租丢失：停止未完成工作并等待退出，禁止继续作为正常 owner 提交；身份已被替换时旧事务条件失败。
- 最终 PG 提交前进程崩溃：保留 active ID。现有恢复 CLI 只负责部署侧确认执行已停止、必要 checkpoint 清理及会话终结；它重建的请求不含原 `run_lifecycle`，不能宣称重放了应用收尾。应用必需释放或补偿由应用完成并纳入恢复声明，未完成时保留资格。AI4SS 当时使用的 Brief 版本不得用当前版本冒充。租约过期本身不确认原执行已停止，不新增通用业务恢复框架。
- PG 提交后进程崩溃或 Redis 投递失败：最终状态和空资格已经持久保存，下一轮按 PG 准入；旧 Redis 清理只能按旧 run/owner 比较后删除或更新，不能触碰新 run。
- API 等待旧 run 时可能持有 Redis thread mutation lock。最终提交复用短暂的 PG 行锁/CAS，不能再申请这个被等待方持有的 Redis 锁，否则形成互等。
- 旧终态且 active ID非空：停止旧worker、确认已退出后按精确身份恢复，保留原结果并清空资格；不能按终态批量推定已清理。已有 `stopped_run_id==active_run_id` 的确认可用作证据。部署前核对B迁移是否已在其他环境执行；已执行迁移不改写历史。
- 恢复的重复调用：当前资格已空时返回“当前已收尾，无需处理”，不为旧 run 再生成终态事件；当前资格已换或revision变化时拒绝旧恢复。清空后不再声称仅靠当前Turn行验证了某个历史run的停止事实。公开历史不暴露active ID；工具attempt仍保存run ID。

**为什么选择复用 active_run_id**

这列已经承担“哪个执行允许写入当前 Turn”的职责。收尾成功时撤销资格，和最终状态同事务提交，可以同时提供准入依据与旧写入隔离。新增 `stopped_run_id` 会继续维护两份身份及两次持久提交。本次检查未发现公开产品合同要求终态后继续保留 `active_run_id` 的旧值。

代价是必须同步修改准入、终态Dispatcher、子执行、启动失败和运维恢复的直接消费者；旧停止标记相关测试也要改为验证新的不变量。该选择是面向当前改造的推荐方案，不建议只删除字段或仅移动一行 `completed` 更新。

**业务耦合排查结果**

初次审阅时，纯 `harness/` 没有显式导入 `applications/`、`sessions/`，排查仍识别出以下八类业务耦合。本轮移除运行请求的 `domain_id` 及研究专用 Sandbox 判断，应用传入明确的 `sandbox_id`；其余政策及数据边界按后续独立阶段处理。

| 初次排查的位置与行为 | 修正归属 |
| --- | --- |
| `AgentRuntimeRequest.domain_id`及研究专用Sandbox判断；Session扩展按非空domain固定选择research | AI4SS提供确定的sandbox_id和隐藏上下文；按应用身份选择已有扩展 |
| 共享config反向导入Review、Write；审验职责、体裁、Copilot策略及write_feedback_revision进入核心请求/上下文 | 应用拥有业务输入及默认策略，Harness消费已解析能力；保留公开字段和历史序列化兼容 |
| Sandbox权限按review/write角色ID及主稿路径硬编码 | 应用提供路径权限策略；Harness统一执行门禁 |
| 工具解析按pishu_report和review_copilot决定能力；通用字数工具读取写作Skill脚本 | 应用组装Bundle；共享计算能力提取到既有通用代码位置 |
| spawn_agent公开review_assignment、硬编码角色超时；依赖中间件按中文业务角色删除调用 | 审验参数包装归Review；超时归角色定义；相关应用通过main_middlewares装配依赖规则 |
| 投影层按业务ID决定供应商脱敏，并内置审验工具输出字段 | 应用提供展示政策，业务工具复用ToolProjector注册；公共事件/Cell合同留共享层 |
| Session服务直接准备Write、创建Review任务并判断业务终态；共享RedisStore持有Review槽位算法 | 应用完成业务准入和准备，复用run_preparation/run_lifecycle；审验槽位归Review适配器 |
| Harness默认创建计费服务，并在Sandbox层执行QT授权查询 | bootstrap注入计费行为；QT适配器提供已授权挂载；Harness负责执行 |

这些规则均有真实调用者和已有测试。AI4SS 自己实现 `ResearchRunLifecycle`、通用层等待 `finish()`，属于合理扩展；通用层知道研究域、审验场景、写作体裁、具体业务路径，才需要移回应用。

研究项目外键和Brief版本目前还存在共享线程模型中，线程列表仓储也联查研究/审验业务。它们属于较大的持久化边界调整，单独处理；本次修复无需迁移这些业务表。经典做法是让应用装配依赖和策略，通用核心执行协议，继续复用现有 `RuntimeApplication`、`SessionExtension`、`RuntimeRunPreparation`、`RuntimeRunLifecycle`、`ToolProjector`，不另造插件框架。

关键定位：

- [运行请求中的研究字段](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/harness/orchestrator.py:100)、[扩展选择](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/sessions/session_extension.py:61)。
- [共享配置反向依赖](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/config.py:12)、[核心业务上下文](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/harness/runtime_context/assistant_context.py:40)。
- [文件权限特判](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/harness/sandbox_runtime.py:68)、[工具能力特判](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/harness/tools/manager.py:126)。
- [派发业务参数](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/harness/tools/registrants/spawn_agent_tool.py:1333)、[业务依赖中间件](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/harness/middleware/subagent_dependency.py:16)。
- [展示政策特判](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/harness/presentation/academic_source_disclosure.py:49)、[业务工具摘要](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/harness/presentation/tool_details.py:57)。
- [共享服务的业务准备](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/sessions/agent_session_service.py:263)、[审验槽位](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/sessions/redis_agent_session_store.py:693)。
- [默认计费服务](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/harness/orchestrator.py:142)、[QT授权](/home/tsk/projects/datgs/worktrees/datgs-backend/agent-conversation-protocol/app/modules/agent/harness/sandbox_runtime.py:260)。

**落地顺序与验收**

第一份改动完成通用结束流程、资格撤销、准入和恢复，并移除运行请求中的研究专用判断；应用生命周期只修与此流程直接相关的幂等、续租及释放合同。第二份改动按应用移动现存权限、工具、展示和派发政策，保持公开行为；共享业务数据模型另开主题。这样每份变更都能按真实消费者验证。

关键验收场景：

1. 无业务扩展的普通运行：最终结束事件出现后立即发新消息成功；后台必要任务已退出。
2. 事件消费／公开状态持久化期间取消：原CancelledError传播到运行流，计费记录cancelled；消费异常记录failed；流内部finally及受管子任务结束前不撤销资格。
3. 收尾阻塞超过owner租期：心跳持续；真正失去owner时不正常提交。
4. 完成提交与取消竞争，segment存在/丢失两种情况：完成提交后迟到取消不阻塞新消息。
5. 等待调用先读到R1活跃，随后PG提交成功而Redis释放失败：在途等待通过复读PG结束；快照已完成，旧身份清理不修改新run，同revision旧订阅不读新段。
6. 暂停、等待输入、重发、删除、启动失败：保留原权限/业务规则，资格撤销和新认领具备事务条件；暂停后复用同一逻辑子Turn时能按R2重新认领，R1迟到子写入被拒绝。
7. 错run、错revision、迟到Cell/子执行更新：不能修改已结束或新认领的执行。
8. 必需回调失败、关闭超时、PG提交前后崩溃：不得伪造退出事实，恢复幂等且有明确结果。
9. AI4SS、Chat、Review、Write 的直接消费者：业务策略移动前后公开合同、工具能力和权限保持一致。

上述为实施验收要求，实际执行与未验证事项见下方实施记录。最初设计证据包括固定提交源码、已有测试及一项 Python 3.11 退出顺序对照实验。

独立初审认可统一收尾、复用写资格和现有扩展接口的方向，要求补齐取消原因传播、所属子Turn资格撤销、在途等待持续复读PG、应用故障恢复边界四项合同。修订后定向复核通过，确认四项合同和关联验收场景闭合，未发现新阻断项；这一结论是设计审阅通过，不代表产品实现或回归测试已经通过。

**实施记录（2026-10-30）**

开发位置与分支沿用上文。核心实现 `a3c36f04` 独立源码复核通过；随后普通同步 `develop@753fcbf0`，再以 `d606d4ac`、`8023893a` 修正消费者测试准备，当前来源为 `8023893a38a7fb1e535b347f93d5ae42151ebb16`。正常提交静态门禁通过。

- 协调器传播真实取消或失败原因并关闭执行流、等待受管子任务退出，随后停止取消监听；应用清理及 PG 提交期间继续续租。必需清理失败时保留原 request 与运行资格重试，超过关停截止后不补交完成。
- 仓储一次事务提交最终状态和时长，撤销根及同 run 子孙的资格，保留独立子 run；旧写入及根结束后的子资格创建被拒绝。准入、在途等待和新认领均依据 PG 并持锁复核。
- 最终持久提交后只投递已有终态事件，按旧身份清理 Redis。残留取消、owner 或 segment 不阻塞已撤权回合；后续段初始化终止同 revision 旧订阅读取。
- 等待输入提交窗口的取消按既有流程清理 checkpoint；暂停和普通等待保留 checkpoint。通用 owner 与应用资源认领都补偿“已生效但响应被取消”的窗口，保留原始取消原因。
- AI4SS Brief 和领域租约、Review 额度释放保留在应用生命周期；恢复 CLI 要求原执行已退出及应用清理声明，不重建原业务对象。历史 `stopped_run_id` 列保留，正常结束不再写第二份停止确认。
- 无 DDL 的 `20261030_0002` 汇合已提交的 `20261029_0003` 和 `20261030_0001`，旧迁移不变；已确认唯一 head，隔离升级及漂移验证纳入最终回归。

阶段性定向验证覆盖真实 PG/Redis/LangGraph 的等待取消、嵌套子任务、清理重试、租约丢失、关停、启动失败与 CLI。最后一组启动取消及生命周期回归为 29 项通过；其中 6 个新例先因 Redis owner 或 PG active 残留失败，修正后全部通过。原取消竞争场景及前后 20 个场景按原顺序复测全部通过。各组有重叠，不相加。

整 B 分支受影响门禁基于 `9746820e` 选出约 4210 项，包含会话展示协议和上下文用量消费者，范围大于本次结束问题。前段因旧上传夹具直接取消、等待后台任务且使用默认 checkpoint 地址，在退出清理阶段超时中断；后半段分段执行为 1540 passed、7 failed、3 deselected。本人追问测试数量后，本轮收窄为已失败用例和直接相关场景，不再追加整分支回归。

消费者准备修正包含：上传夹具使用测试容器 checkpoint 地址并调用正式 `aclose()`；历史消息追加下一轮前完成原回合；审验重放认领真实父运行；工具装配使用已有隔离注册表；历史 schema 行加入真实新增的 `context_usage=None`，公开 assignment 默认字段、已注册模型路由及历史对象当前路径契约与 develop 对齐。没有降低原业务结果断言。最后两项写作准备改用原 run 的正式 `finish_run`，同时保存终态并撤销资格。

已取得的定向绿色结果包括：路由文件 51 项、工具装配和 Schema 18 项、上传和确认接口 10 项及关闭后无残留任务的两个正例、历史 checkpoint 5 项、schema 保留数据和公开投影两项、真实 PG 子任务一项、审验派发重放一项。Word 导出 5 个场景的断言执行通过，但 pytest 退出时 Docker 容器回收返回 409，整次命令退出码为 1；不能将该命令记作通过。

17:48 按本人要求，在原 PR 来源工作树 `8023893a` 仅单独执行写作准入的 `test_waiting_write_turn_can_resume_without_new_turn_admission`、`test_failed_write_turn_allows_recovery_turn`，结果为 **2 passed in 17.07s**，命令退出码 0。前者验证等待用户输入后接续原 Turn 并保留草稿，后者验证失败且完成收尾后能够启动新 Turn；使用真实隔离 PG/Redis 和 RecordingCoordinator，不调用真实模型。本轮没有追加其他测试。报告与日志位于原工作树 `.test-impact/reports/write-two-case.xml`、`.test-impact/reports/write-two-case.log`。

验证仍有明确限制：原取消竞争用例在整组曾失败，主进程超时退出前没有输出其原始堆栈，后续单项及前后 20 场景通过，原整组失败未再次复现。CLI 单项在原预算下通过，组合曾超时；子进程导入和启动测量受宿主负载影响，CLI 和 ready 等待预算均保持原值。

17:13:57 的宿主快照为 8 核、load 148.47/66.85/32.05，诊断 Python 出现 D 状态、只读 SSH 也阻塞。当时已停止新增测试并回收自建诊断进程；17:48 仅按本人要求补验上述两项，不根据过载测量调整超时。最终来源未重跑完整分支，当前保持待验结论，暂不建议合入。诊断日志保留在开发机原工作树及测试修复工作树的 `.test-impact/`。
