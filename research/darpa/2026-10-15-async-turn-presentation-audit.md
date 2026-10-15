# DARPA 异步输入、Turn 生命周期与展示核查

核查日期：2026-10-15。用户要求检查异步输入是否影响展示层与 Turn 状态机，并提出解决建议。本轮查阅代码、执行两项真实前端纯函数复现，未修改业务实现、数据库或服务。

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

内部 Agent/system 消息保留真实来源，设置 `user_visible=False`，未发现 Harness 将其投影为用户气泡的路径。子 Agent 输出使用各自实际 Turn/revision。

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
