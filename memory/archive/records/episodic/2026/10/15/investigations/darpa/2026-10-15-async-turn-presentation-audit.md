---
type: Research Record
title: "DARPA 异步输入、Turn 生命周期与展示核查"
description: "研究记录：DARPA 异步输入、Turn 生命周期与展示核查；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-15-async-turn-presentation-audit.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:15+08:00"
---

# DARPA 异步输入、Turn 生命周期与展示核查

核查日期：2026-10-15。初次核查按用户要求检查异步输入、展示层和 Turn 状态机；随后用户授权实施，并提供真实会话异常要求继续调查。本文保留初次核查基线，末节记录实施与会话异常证据。

开发机：`fayu-dev-tsk`。前端仓库 `/home/tsk/projects/darpa_fullstack`，`develop@7eab1f8e`；后端独立仓库 `/home/tsk/projects/darpa_fullstack/darpa_backend`，`develop@575e046a`。开始时前端 `.vscode/settings.json` 有既有修改，后端工作区干净。下文前端路径相对 fullstack，后端路径相对 backend。

**确认四组问题。现有 Turn 状态机能够继续使用；消息分组、状态恢复与编辑重发仍有依赖单条用户输入的逻辑，需要共同调整。仅将队列加入 `status` 不能修复这些问题。**

## 已确认的问题

### 同轮多条用户输入后，编辑重发会报错

普通用户输入启动 Turn，运行中再采用一条 `immediate` 用户输入，便会有多条用户 Cell。前端仍提供重发入口，但后端 `resend_turn` 调用 `_user_cell`，要求本 revision 恰好一条用户 Cell，多条时返回 `dependency_unavailable`。

证据：`app/modules/agent/sessions/repositories/agent_message_repository.py:175` 确认投递并创建追加 Cell；`app/modules/agent/sessions/service.py:650` 调用选择函数，`:1457` 校验唯一性；`frontend/hooks/use-agent-chat.ts:487` 从最新 Turn 的首条用户消息构造重发。

关联修法还涉及 `app/modules/agent/harness/orchestrator.py:662`：它使用 `last_visible_human_index` 定位编辑位置，未按 `edited_from_message_id` 查找。当前多输入请求被 Sessions 提前拒绝，不能报告为已经改错消息；放开校验时必须同步修正定位及后续上下文处理。

### 系统触发的 Turn 收到用户补充后，显示顺序会变化

子任务完成通知让主 Agent 启动无用户输入的 Turn，先产生助手输出；用户随后立即补充要求。`cellsToChatTurns` 从任意位置取出首条用户消息作为 `turn.user`，MessageList 固定先显示这个字段，再显示其余 Cells，导致后发的补充排到先前助手工作之前。

证据：`frontend/lib/agent/protocol.ts:272`、`:280`；`frontend/components/agent-chat/message-list.tsx:305`。

真实函数结果：

```json
{"stored":["assistant-first","user-later"],"render":["user-later","assistant-first"]}
```

建议保留按位置排序的完整 Cells 序列。用户、助手与工具按序展示；编辑目标通过明确 ID 选择。

### 自动启动的新 Turn 尚无 Cell 时，运行状态缺少对应展示对象

`historyToCells` 把 Turn 展平成 Cells，`cellsToChatTurns` 再重建 Turn，空 Turn 在此过程中消失。MessageList 仅接收 `isStreaming`，使用 `isLast && isStreaming` 判断当前运行。即使 status 已返回新的活动 Turn，也可能把上一个有内容的 Turn 标为运行中；没有任何 Cells 时显示欢迎内容。

自动启动还缺少专门通知：`start_queued` 创建 Turn、建立 Redis segment 并启动协调器；协调器写入 running 状态，但这些变化没有发布会话级 Turn 事件。Harness 的模型开始事件只记录计时。正常无摘要场景下，首个模型输出块前可能没有前端可用的新事件。

此前事件安排的 status 刷新可能恰好读到新 Turn，因此不能断言所有自动启动都要等到首个 token。可以确定的是缺少启动通知，且空 Turn 的展示身份会消失。

证据：

- `frontend/lib/agent/protocol.ts:87`、`:263`：历史展平与重建。
- `frontend/components/agent-chat/agent-chat-page.tsx:223`：向 MessageList 传入运行布尔值。
- `frontend/components/agent-chat/message-list.tsx:204`、`:247`：空内容与最后一轮判断。
- `app/modules/agent/sessions/agent_control.py:54`、`run_coordinator.py:414`：创建、启动与状态写入。
- `app/modules/agent/harness/presentation/event_projector.py:134`：模型开始只记录内部计时。
- `app/modules/agent/sessions/events/redis_store.py:355`：`notify_agent` 使用内部通知流，与前端 session stream 分开。

真实历史转换结果：一个 `cells=[]` 的 Turn 经转换后，Turn 数量为 `0`。

建议保留 Turn 元数据，允许 `cells=[]`；按 `turn_id + revision` 匹配活动执行。创建、开始、等待与终态均从后端既有状态写入路径发布公开更新。空的活动 Turn 显示“等待执行／正在处理”。

### 旧 Turn 被当作 completed，历史接口也缺少逐轮状态

取消已有部分输出的 Turn，再启动下一轮。实时 `stream_end` 已保存 cancelled 状态，但 MessageList 的 completed 判断含 `!isLast`，旧 Turn 会直接满足。单用户输入时，折叠规则可能把原部分回答收进处理过程，将追加的“已停止生成”当作最终答案。

后端内部 PublicTurn 已保存状态，公开历史 `TurnCells` 却没有 `status`。Redis session snapshot 在有效期内可以重放终态事件补回部分信息；缓存过期后，单靠历史接口无法恢复每一轮的终止性质。

证据：`frontend/lib/agent/protocol.ts:129`、`:138`；`frontend/components/agent-chat/message-list.tsx:253`、`:255`；`app/modules/agent/sessions/schemas.py:126`、`service.py:979`。Redis 保存与快照回放终态事件见 `events/redis_store.py:268`、`service.py:318`。

建议历史、首次快照、实时事件与 status 使用相同的 Turn 状态数据。完成、失败、取消均按该 Turn 自身状态判断；终止原因由 Turn 状态展示，保留已有助手正文。

## 已有能力与调整范围

前端已按 `turn_id/revision` 分组，同一 Turn 的后续用户消息会保留并渲染，也已阻止这类内容被整体折叠。一般的“用户输入、助手内容、用户补充、助手继续”顺序已经支持。

内部 Agent/system 消息保留真实来源，设置 `user_visible=False`，未发现 Harness 将其投影为用户气泡的路径。子 Agent 已有独立真实 Turn/revision；事件投影的跨线程错误见末节真实会话核查。

后端已有 `pending/running/waiting_for_input/completed/failed/cancelled` 状态、按 Thread 的执行所有权及人工回答恢复路径。建议继续使用现有对象和状态枚举。

## 建议明确的生命周期与操作

Turn 表示一段可以暂停和恢复、具有明确结束结果的执行。它可以由用户输入、Agent 消息或系统通知触发，执行中可以采用多条输入。

| 场景 | Turn 的处理 |
| --- | --- |
| 闲置时收到输入 | 创建新 Turn |
| 运行中采用 immediate 输入 | 保持当前 Turn，按采用顺序增加输入 |
| 收到 after_current 输入 | 保留在待处理队列，当前 Turn 结束后再创建新 Turn |
| 等待人工回答 | 保持当前 Turn 的 waiting_for_input；明确回答后恢复同一 Turn |
| 子任务结果到达 | 主 Agent 正在运行时按投递规则采用；闲置时可触发新 Turn，保留触发来源 |
| 完成、失败或取消 | 保存该 Turn 的终态，释放其执行资源 |

Turn 的公开元数据应包含触发来源及关联输入/子任务，使没有用户气泡的执行也能说明起因。主 Agent 一轮完成后，子 Agent 可以继续；前端分别显示当前主 Turn 与子任务状态。

前述队列方案还需要：status 返回活动 Turn 的身份与状态、当前待处理输入；队列移除已消费项后，已启动 Turn 的来源仍能独立恢复。前端保存 Turn 元数据及有序 Cells，后端状态变化保存后发布对应事件；迟到的旧 Turn 事件按身份处理。

三种操作分别定义目标：

- 队列再次编辑：按 input ID 撤回未领取输入，成功后将正文和附件返回输入框。
- 历史输入编辑：按 message ID 定位公开 Cell 和 checkpoint 中的对应输入，明确从该位置重新执行的范围。
- 执行重试：按 Turn ID/revision 操作。依据该轮已采用的完整输入与恢复位置处理，不可简单重发首条用户消息；无用户消息的系统 Turn 也需要明确重试语义。

以上为审查建议。历史编辑的重新执行范围、失败重试与已有工具副作用的关系，需要在实现设计中写清楚，不能仅移除 `_user_cell` 数量校验。

## 验证证据

在开发机前端目录使用 Node `v24.11.1`，直接导入真实 `lib/agent/protocol.ts`，没有替换依赖、调用模型或业务接口。以下是已执行命令的等价可读形式：

```javascript
import { cellsToChatTurns, historyToCells, applyAgentEvent } from './lib/agent/protocol.ts';
const address = { thread_id: 't', turn_id: 'r', revision: 1 };
let cells = [];
for (const [id, role] of [['assistant-first', 'assistant'], ['user-later', 'user']]) {
  cells = applyAgentEvent(cells, {
    ...address, type: 'cell_state',
    data: { cell_id: id, kind: 'message', status: 'completed',
      payload: { role, content: id, attachments: [] } }
  });
}
const turn = cellsToChatTurns(cells)[0];
console.log({ stored: cells.map(c => c.cell_id),
  render: [turn.user?.cell_id, ...turn.responseCells.map(c => c.cell_id)] });
console.log(cellsToChatTurns(historyToCells({
  thread: { thread_id: 't' },
  turns: [{ turn_id: 'pending', turn_seq: 1, revision: 1, cells: [] }]
})).length);
```

两项实际结果见对应问题，执行退出码为 0。其余发现通过前后端调用路径确认，未进行浏览器或完整 HTTP/数据库端到端复现。

后续验收应覆盖：即时补充；系统触发后接收用户补充；自动续轮首个输出前的状态和停止入口；空 Turn 失败；人工回答恢复；取消后开启新 Turn；Redis 事件缓存失效后恢复历史状态；多输入编辑与重试。主聊天与人物对话复用 MessageList 和 Hook，需要共同验证。

## 真实会话异常核查

用户提供的会话为 `e95c2519-1f15-4b1d-b20e-00ba2df7818a`，子 Thread 为 `aee10815-173f-4ee9-8261-594926a76627`。开发机部署目录为 `/home/tsk/projects/darpa_fullstack/darpa_backend`；API worker 于北京时间 14:56:16 启动。调查只读访问业务 PostgreSQL、checkpoint、日志和 DARPA Langfuse 项目，没有修改或清理该会话数据。

数据库在 17:32 左右的只读快照确认：

| 对象 | 实际记录 |
| --- | --- |
| 子 Thread | 52 个 completed Turn、1 个 cancelled Turn |
| 主 Thread | 160 个 completed Turn、1 个 failed Turn |
| 子 Thread 输入 | 两条：初始 agent/immediate 已 delivered，后续 agent/after_current 最终 cancelled |
| 主 Thread 完成通知 | 第一条包含真实成果；另有 51 条完全相同、没有成果正文的 completed 通知 |
| 子 Thread checkpoint | 15 条消息，仅包含首条任务的 mailbox ID，第二条输入从未出现在恢复状态中 |

初始输入 ID 为 `eac44766-ca41-4649-8b7a-451bf73e123b`，真实首轮 Turn 为 `4a5fc066-6db2-49cc-a7a9-c5961c47cb93`；第二条输入 ID 为 `a3b73472-0250-41c5-b5fa-dd6c8802406f`。51 条空成果通知写入时间为 16:45:44.825 至 16:46:14.978。checkpoint 使用官方 `AsyncPostgresSaver` 和项目 `aget_thread_state` 重建，连接设置 `default_transaction_read_only=on`，没有调用 setup 或运行模型。

日志 `logs/2026-10-15/darpa_2026-10-15.log:1044` 记录 16:45:02 的外键错误：子回复写入的 `turn_id=a45b99c2-0487-55d5-9861-f65ae6c0f3b4` 不存在。对真实子 Thread 调用旧 `derive_subagent_turn_id`，结果与该错误 ID 完全相同。真实 StateGraph、ToolNode 和 `asyncio.create_task` 实验复现了子事件进入父事件流：任务继承了父 LangChain 回调上下文，旧投影逻辑又将这些事件归到未创建的子 Turn。

Langfuse 使用团队 `observe-darpa-agents` Skill 的 v4 Observations API 查询，已确认项目为 DARPA：`cmv87gdy80006o907l68nt5j7`。主 trace 为 `3293a30ca909683d875712e14fa2f27a`，根 observation 为 `b9af6968df5eba0b`，16:45:02.676 结束且状态为 ERROR。`spawn_agent` observation `45ec31cad5cb119f` 的回执包含同一子 Thread、初始输入 ID 和 pending 状态，与业务数据库一致。该时间窗按子 session 查询全部 observations 为空；后续重复 Turn 未查到对应逻辑根轨迹。这属于观测缺口，不能据此推断模型没有执行。

隔离 PostgreSQL／Redis 回归已复现：agent 或 system 初始输入未确认采用时，completed 收尾会解除它的 Turn 关联，使同一输入再次被领取；每个新 Turn 又生成一个新的完成通知 ID。实现需同时保证独立执行上下文、真实事件归属和输入消费确认，不能仅靠完成通知内容去重。

进一步使用与生产一致的运行配置复现了空完成的起因。`asyncio.create_task` 默认继承父任务的 Context，其中包含 LangChain 的 `metadata.run_id`。项目把新 run_id 写在 `configurable`；LangChain `ensure_config` 只在 metadata 没有该字段时传播，因此保留了父任务的旧值。LangGraph 根据 `metadata.run_id` 与 checkpoint 的 run_id 判断是否恢复原执行，第二条输入被当作恢复已完成的图，跳过节点并立即结束。该测试在修复前明确缺少第二条输入的执行记录，修复后两条输入均执行、各自 checkpoint.run_id 正确，且只确认一次、无下一轮重复领取。

后端修复包括：每轮协调器 Task 使用独立 `contextvars.Context()`；EventProjector 只处理自身 Thread 的事件，并固定使用已创建的真实 Turn；收尾保留未确认的初始输入与 Turn 关联，禁止自动重新领取。模型前输入领取与确认分离，使用同步 checkpoint 持久化后再确认采用。正常完成时尚未采用的运行中追加输入仍可进入下一轮。

18:02 的隔离真实模型烟测完成，耗时 66.84 秒，使用已整合后端 `develop@46164a66` 的工作树代码。主子 immediate/after_current、幂等投递、spawn/list/wait、持续 SSE、闲置唤醒、取消与资源释放全部通过；输出在开发机后端 `.test-impact/async-agent-smoke-final.json`。测试禁用 Langfuse，使用可丢弃 PostgreSQL/Redis 与文件目录，未改动业务会话。该结果证明真实模型协作流程可以运行，独立 Langfuse 轨迹展示尚未验收。

## 最终实现与验证

动态队列由 `status.pending_inputs` 提供；运行时普通发送固定 `after_current`，三个聊天入口已删除发送时机下拉框。队列“引导”保留原输入 ID，将其改为 `immediate`，前端在当前步骤后显示“待查看”，正式 Cell 采用同 ID 替换。临时投影同时核对 Turn 和 revision，旧修订的未采用输入继续留在队列。活跃 Turn 的 immediate 不可撤回；终态且 owner 释放后允许撤回未采用输入。初始公开消息使用历史编辑与整轮重试。

历史编辑按输入 ID 恢复 checkpoint，并保留目标之前的用户及内部输入。整轮重试复用输入 ID、迁移 revision、重新确认采用，避免连续重试引用未写入 checkpoint 的新 ID。输入顺序从当前 checkpoint 祖先链读取，覆盖先排队后引导、内部来源和摘要删除后的恢复，不新增采用序号或数据库迁移。

协调器与 Harness 分别显式关闭各自持有的事件流；关闭返回前，底层节点完成清理且不再执行后续节点。真实 PostgreSQL 计费回归确认：正常耗尽为 success，提前关闭和取消为 cancelled，业务异常为 failed。

定向证据包括 Sessions 最后 17 项数据库／HTTP 回归、Harness 21 项图执行／顺序回归、4 项真实计费回归，以及前端 14 项协议测试、全量类型检查、定向 ESLint 和生产构建。前端提交为 `7165d00e`，包含移除下拉框的 `8dd7dd40`。后端整合最新 `develop@ff727561` 后再次运行真实模型协作，7 组检查全部通过，耗时 59.32 秒，输出在 `.test-impact/async-agent-smoke-integrated.json`；模型验收未连接业务数据库或 Langfuse。

最终提交门禁治理 44 项通过，受影响测试 544 项通过、5 项 external 排除、4 条依赖弃用警告，业务测试耗时 613.34 秒。后端实现提交为 `b007ff3b`，验收文档提交为 `3ed569e8`。已快进合入开发机两个正式 `develop`：fullstack 为 `7165d00e`，backend 为 `3ed569e8`，并通过 Git 祖先检查确认包含本轮成果。前端既有 `.vscode/settings.json` 修改保留，后端工作区干净。未推送中央远程、无新增数据库迁移，原异常会话数据没有清理。

用户随后明确要求重启。2026-10-15 20:15（北京时间），在开发机正式工作区通过 `service/frontend-build.sh` 和 `service/run.sh` 完成前端构建及两端重启，版本仍为上述提交。停止旧前端时，已登记 PID 1546048 收到 SIGTERM 并释放端口，但超过 45 秒未退出；核对 PID、工作目录、进程组与服务记录后终止该残留进程，再继续正式入口。后端 supervisor PID 为 2357153，启动入口确认 API 和 Taskiq 就绪；前端 `/login`、后端 `/docs` 返回 200，OpenAPI 的输入 PATCH/DELETE 与 Turn retry POST 路由均存在。部署日志位于 `service/.run/async-restart-build.log` 与 `service/.run/async-restart-services.log`。本次检查证明进程和 HTTP 入口可用，未在业务会话中重新执行任务。
