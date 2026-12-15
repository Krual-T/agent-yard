---
type: Technical Reference
title: 线程状态、错误、游标与事件
description: 状态层次、分页、等待输入和服务端事件的原研究说明
tags: [lifekernel, reference, curation]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:32:25+08:00"
sources:
  - id: original-record
    resource: git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md
    author: project:lifekernel
---

# 线程状态、错误、游标与事件

本页分拆自[研究概览](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，保留原研究的版本、时间和证据边界；2026-11-06 仅整理文档位置。

## 8. 状态、错误、游标与事件的统一读法

### 8.1 线程、轮次、请求和Agent状态分别判定

| 维度 | 本机声明／实际证据 | 解释与调用影响 |
| --- | --- | --- |
| ThreadStatus | notLoaded、idle、systemError、active | notLoaded是未装载，idle是当时没有活动运行；两者不能取代最新turn的结果判定 |
| ThreadActiveFlag | waitingOnApproval、waitingOnUserInput | 它们属于active的flags，turn仍可inProgress；没有独立的TurnStatus.waiting_input |
| TurnStatus | completed、interrupted、failed、inProgress | turn/completed通知含前三种终止结果中的实际status：completed/interrupted/failed；名称本身不代表成功 |
| GoalStatus | active、paused、blocked、usageLimited、budgetLimited、complete | 是goal预算与自动续行状态；goal.paused不等于提供turn/pause API |
| CollabAgentStatus（历史item协议） | pendingInit、running、interrupted、completed、errored、shutdown、notFound | 与工具调用自身的CollabAgentToolCallStatus（inProgress/completed/failed/interrupted）分别记录；不把此enum强加给当前list_agents返回 |
| App list_threads.status | 本轮观察字符串idle／active | 列表投影；read/wait中thread.status为对象。不要把字符串和对象混合解析 |
| App wait wake | 此前null；主控另有turnCompleted实例 | timedOut:false和一个winner，不表示全部targets都完成；完整reason枚举未知 |
| Handoff／worktree operation | 来自App说明中的operationId／revision／准备阶段 | 与目标threadId及turn状态不同。准备中的clientThreadId不能充当可执行threadId |

在等待用户／审批时，按原server request ID和其response schema作答；普通send/steer文本没有自动对应并解决该请求的保证。当前工具样本没有覆盖全部waiting状态；本报告不建议靠新prompt消除用户原有等待。

`thread/resume`、`turn/start`、`turn/steer`、`turn/interrupt`的语义明确分开：加载／重入实例、发起工作、补充活动轮、结束活动轮。当前本机协议没有以普通文本恢复同一个已interrupted turn的`turn/resume`。共享执行目录、fork历史或子智能体身份都没有把这些操作合并成一个动作。

### 8.2 三种成功回执和错误边界

App的调用成功、App Server接受一个请求、模型任务成功是三个判定点。发送回执只有threadId时，需要后续read/wait观察实际turn；turn/start回inProgress时需要事件或历史；最终依据turn.status，而不是是否出现assistant文本或turn/completed方法名。

生成的RPC错误外壳为：

```ts
type JSONRPCError = {
  id: RequestId; // 见字典；本连接请求ID
  error: {
    code: integer; // int64，无固定枚举
    message: string;
    data?: unknown; // schema允许任意JSON
  };
};
```

本轮两个**实际只读错误**通过既有连接的RpcError保留code/message如下，未修改用户状态：

| 调用 | 观测错误（经本地客户端投影，不是伪造原始wire外壳） |
| --- | --- |
| thread/read，threadId=00000000-0000-0000-0000-000000000000、includeTurns=false | code=-32600；message=`thread not loaded: 00000000-0000-0000-0000-000000000000` |
| thread/items/list，当前thread、limit=1、cursor=contract-invalid-cursor | code=-32600；message=`invalid cursor: contract-invalid-cursor` |

它们与合法的队列`data:[]`不同。没有把这两个错误码推广为所有缺失ID或所有无效参数的固定码。官网对item anchor的另一些无效参数写了-32602，实际记录仍保留本轮的-32600。

初始化缺失／重复、实验API未协商、unsupported存储方法、active-turn前置不匹配等会产生请求错误；逐方法返回类型本身不声明完整错误union。turn执行失败另走error通知和failed turn，CodexErrorInfo在字典展开。App入口迁移提示、MCP isError、RPC error和turn.error分别处理。

写请求超时或连接丢失时，即使回执未知，写请求也可能已经产生副作用。现有自有宿主`lib/codex.ts`对mutating请求标记uncertain、不自动重发；这是该客户端的源码行为，不是所有RPC的端到端幂等承诺。App发送没有可传的幂等键；queue.clientUserMessageId的字段存在也没有独立证明全链路去重。project/create/import的idempotencyKey是另一套显式协议。

### 8.3 分页、范围与等待的边界

| 入口 | 分页／截断／等待 |
| --- | --- |
| App list_threads | 只有limit；置顶始终全量。没有cursor，不把它视作全量历史分页API |
| App list_archived_threads | cursor→nextCursor；默认10；末页其他分支待实测 |
| App read_thread | turn游标；turnLimit；includeOutputs和每项maxOutputCharsPerItem；后者由主控实际参数校验确认上界20000，其余默认与边界仍按第5.7节证据记录 |
| App wait_threads | 每目标afterCursor，最多8个，默认120000ms，0快照；commentary不唤醒，超时给compact进度。一次唤醒的polls可以只含winner |
| App get_handoff_status | operationId+afterRevision，waitMs 0–60000；具体操作终态对象未知 |
| collaboration.wait_agent | 当前树mailbox，无target游标；默认30000ms，10000–3600000；摘要与异步投递正文分开 |
| thread/list/search/loaded/list、项目／section／附件／queue／timeline | 各自的opaque cursor和limit，不能互换游标；所有字段与默认见对应Params |
| thread/turns/list | 默认desc，itemsView默认summary；nextCursor与backwardsCursor反向续页，反向可重新含anchor turn |
| thread/items/list | 默认asc；cursor有schema定义的string／结构化分支；item anchor排除该item，需在visible history范围内 |
| thread/read includeTurns | 无turnLimit/cursor；paginated全历史加载已弃用，不能伪装成范围读取 |
| thread/resume initialTurnsPage／excludeTurns | 是加载返回的bootstrap选择；可能关联已装载实例、设置和goal续行，不能取代只读历史接口 |

所有cursor按opaque值保留，包括主控wait完成样本中的`702d5b82-4c7f-4cfc-9d0a-b1768f990b43:14`。不据内部格式生成下一页或据revision猜turn数。游标保证的视图、读取发生的时刻和模型忙碌状态不同步；历史引用需要真实thread/turn/item身份和可见范围。

已有Web宿主存在一个应单独记录的实现差异：`lib/host-tools.ts`声明read_thread默认10轮／每轮60项以及参数边界，但`src/native/server.ts`的readThread callback只转发`thread/read {threadId,includeTurns:true}`，丢弃cursor、turnLimit、includeOutputs和maxOutputCharsPerItem。handler单测验证的是注入stub收到参数，不能替代对server callback实际读取范围的验证。该问题来自本报告基线源码，本次未修复；它也不能作为桌面App工具默认值的来源。


### 8.4 事件与等待输入的协议表

这些是server notification，不是可调用工具；客户端从已有连接读取，不能用方法同名写请求替代。未采样完整事件序列，以下为生成schema。

| 通知名 | Params类型 | 结构（完整属性类型；必填性见字典） |
| --- | --- | --- |
| `error` | `ErrorNotification` | `{ "error": TurnError; "threadId": string; "turnId": string; "willRetry": boolean; [key: string]: unknown; }` |
| `thread/started` | `ThreadStartedNotification` | `{ "thread": Thread; [key: string]: unknown; }` |
| `thread/status/changed` | `ThreadStatusChangedNotification` | `{ "status": ThreadStatus; "threadId": string; [key: string]: unknown; }` |
| `thread/readState/changed` | `ThreadReadStateChangedNotification` | `{ "readState": ThreadReadState; "threadId": string; [key: string]: unknown; }` |
| `thread/archived` | `ThreadArchivedNotification` | `{ "threadId": string; [key: string]: unknown; }` |
| `thread/deleted` | `ThreadDeletedNotification` | `{ "threadId": string; [key: string]: unknown; }` |
| `thread/unarchived` | `ThreadUnarchivedNotification` | `{ "threadId": string; [key: string]: unknown; }` |
| `thread/closed` | `ThreadClosedNotification` | `{ "threadId": string; [key: string]: unknown; }` |
| `thread/reverted` | `ThreadRevertedNotification` | `{ "threadId": string; [key: string]: unknown; }` |
| `thread/name/updated` | `ThreadNameUpdatedNotification` | `{ "threadId": string; "threadName"?: string \| null; [key: string]: unknown; }` |
| `thread/attachment/updated` | `ThreadAttachmentUpdatedNotification` | `{ "attachmentId": string; "attachmentType": string; "identityKey": string; "operation": ThreadAttachmentOperation; "threadId": string; [key: string]: unknown; }` |
| `thread/goal/updated` | `ThreadGoalUpdatedNotification` | `{ "goal": ThreadGoal; "threadId": string; "turnId"?: string \| null; [key: string]: unknown; }` |
| `thread/prediction/updated` | `ThreadPredictionUpdatedNotification` | `{ "result": ThreadPredictionResult; "sourceTurnId": string; "threadId": string; [key: string]: unknown; }` |
| `thread/goal/cleared` | `ThreadGoalClearedNotification` | `{ "threadId": string; [key: string]: unknown; }` |
| `thread/queue/changed` | `ThreadQueueChangedNotification` | `{ "threadId": string; [key: string]: unknown; }` |
| `thread/project/updated` | `ThreadProjectUpdatedNotification` | `{ "projectId": string \| null; "threadId": string; [key: string]: unknown; }` |
| `thread/environment/connected` | `EnvironmentConnectionNotification` | `{ "environmentId": string; "threadId": string; [key: string]: unknown; }` |
| `thread/environment/disconnected` | `EnvironmentConnectionNotification` | `{ "environmentId": string; "threadId": string; [key: string]: unknown; }` |
| `thread/settings/updated` | `ThreadSettingsUpdatedNotification` | `{ "threadId": string; "threadSettings": ThreadSettings; [key: string]: unknown; }` |
| `thread/tokenUsage/updated` | `ThreadTokenUsageUpdatedNotification` | `{ "threadId": string; "tokenUsage": ThreadTokenUsage; "turnId": string; [key: string]: unknown; }` |
| `turn/started` | `TurnStartedNotification` | `{ "threadId": string; "turn": Turn; [key: string]: unknown; }` |
| `turn/completed` | `TurnCompletedNotification` | `{ "threadId": string; "turn": Turn; [key: string]: unknown; }` |
| `turn/diff/updated` | `TurnDiffUpdatedNotification` | `{ "diff": string; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `turn/plan/updated` | `TurnPlanUpdatedNotification` | `{ "explanation"?: string \| null; "plan": Array<TurnPlanStep>; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/started` | `ItemStartedNotification` | `{ "item": ThreadItem; "startedAtMs": integer /* {"format":"int64"} */; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/autoApprovalReview/started` | `ItemGuardianApprovalReviewStartedNotification` | `{ "action": GuardianApprovalReviewAction; "review": GuardianApprovalReview; "reviewId": string; "startedAtMs": integer /* {"format":"int64"} */; "targetItemId"?: string \| null; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/autoApprovalReview/completed` | `ItemGuardianApprovalReviewCompletedNotification` | `{ "action": GuardianApprovalReviewAction; "completedAtMs": integer /* {"format":"int64"} */; "decisionSource": AutoReviewDecisionSource; "review": GuardianApprovalReview; "reviewId": string; "startedAtMs": integer /* {"format":"int64"} */; "targetItemId"?: string \| null; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/completed` | `ItemCompletedNotification` | `{ "completedAtMs": integer /* {"format":"int64"} */; "item": ThreadItem; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/agentMessage/delta` | `AgentMessageDeltaNotification` | `{ "delta": string; "itemId": string; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/plan/delta` | `PlanDeltaNotification` | `{ "delta": string; "itemId": string; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/commandExecution/outputDelta` | `CommandExecutionOutputDeltaNotification` | `{ "delta": string; "itemId": string; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/commandExecution/terminalInteraction` | `TerminalInteractionNotification` | `{ "itemId": string; "processId": string; "stdin": string; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/fileChange/outputDelta` | `FileChangeOutputDeltaNotification` | `{ "delta": string; "itemId": string; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/fileChange/patchUpdated` | `FileChangePatchUpdatedNotification` | `{ "changes": Array<FileUpdateChange>; "itemId": string; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `serverRequest/resolved` | `ServerRequestResolvedNotification` | `{ "requestId": RequestId; "threadId": string; [key: string]: unknown; }` |
| `item/mcpToolCall/progress` | `McpToolCallProgressNotification` | `{ "itemId": string; "message": string; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/reasoning/summaryTextDelta` | `ReasoningSummaryTextDeltaNotification` | `{ "delta": string; "itemId": string; "summaryIndex": integer /* {"format":"int64"} */; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/reasoning/summaryPartAdded` | `ReasoningSummaryPartAddedNotification` | `{ "itemId": string; "summaryIndex": integer /* {"format":"int64"} */; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `item/reasoning/textDelta` | `ReasoningTextDeltaNotification` | `{ "contentIndex": integer /* {"format":"int64"} */; "delta": string; "itemId": string; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `thread/compacted` | `ContextCompactedNotification` | `{ "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `turn/moderationMetadata` | `TurnModerationMetadataNotification` | `{ "metadata": unknown; "threadId": string; "turnId": string; [key: string]: unknown; }` |
| `warning` | `WarningNotification` | `{ "message": string; "threadId"?: string \| null; [key: string]: unknown; }` |
| `configWarning` | `ConfigWarningNotification` | `{ "details"?: string \| null; "path"?: string \| null; "range"?: TextRange \| null; "summary": string; [key: string]: unknown; }` |
| `thread/realtime/started` | `ThreadRealtimeStartedNotification` | `{ "realtimeSessionId"?: string \| null; "threadId": string; "version": RealtimeConversationVersion; [key: string]: unknown; }` |
| `thread/realtime/itemAdded` | `ThreadRealtimeItemAddedNotification` | `{ "item": unknown; "threadId": string; [key: string]: unknown; }` |
| `thread/realtime/item/started` | `ThreadRealtimeItemStartedNotification` | `{ "item": ThreadRealtimeItem; "threadId": string; [key: string]: unknown; }` |
| `thread/realtime/item/transcript/delta` | `ThreadRealtimeItemTranscriptDeltaNotification` | `{ "delta": string; "itemId": string; "threadId": string; [key: string]: unknown; }` |
| `thread/realtime/item/completed` | `ThreadRealtimeItemCompletedNotification` | `{ "item": ThreadRealtimeItem; "threadId": string; [key: string]: unknown; }` |
| `thread/realtime/transcript/delta` | `ThreadRealtimeTranscriptDeltaNotification` | `{ "delta": string; "role": string; "threadId": string; [key: string]: unknown; }` |
| `thread/realtime/transcript/done` | `ThreadRealtimeTranscriptDoneNotification` | `{ "role": string; "text": string; "threadId": string; [key: string]: unknown; }` |
| `thread/realtime/outputAudio/delta` | `ThreadRealtimeOutputAudioDeltaNotification` | `{ "audio": ThreadRealtimeAudioChunk; "threadId": string; [key: string]: unknown; }` |
| `thread/realtime/sdp` | `ThreadRealtimeSdpNotification` | `{ "sdp": string; "threadId": string; [key: string]: unknown; }` |
| `thread/realtime/error` | `ThreadRealtimeErrorNotification` | `{ "message": string; "threadId": string; [key: string]: unknown; }` |
| `thread/realtime/closed` | `ThreadRealtimeClosedNotification` | `{ "reason"?: string \| null; "threadId": string; [key: string]: unknown; }` |

### 8.5 Server-initiated请求与回应

服务端向客户端发有id的request，客户端以同id返回response/result；这是独立于turn/start的回应通道。用户提问、工具approval、额外权限和MCP elicitation各自有schema，不应将普通peer prompt视为对这些请求的回应。以下所有请求和回应类型均来自本机生成schema；本轮没有作答或批准用户动作。

#### `item/commandExecution/requestApproval`

NEW APIs Sent when approval is requested for a specific command execution. This request is used for Turns started via turn/start.

| 服务端请求参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `additionalPermissions` | `AdditionalPermissionProfile \| null` | 否 | 未声明 | 未声明 | Optional additional permissions requested for this command. |
| `approvalId` | `string \| null` | 否 | 未声明 | 未声明 | Unique identifier for this specific approval callback.<br><br>For regular shell/unified_exec approvals, this is null.<br><br>For zsh-exec-bridge subcommand approvals, multiple callbacks can belong to one parent &#96;itemId&#96;, so &#96;approvalId&#96; is a distinct opaque callback id (a UUID) used to disambiguate routing. Stdin approvals also use a distinct callback id; inspect &#96;kind&#96; to distinguish them. |
| `availableDecisions` | `Array<CommandExecutionApprovalDecision> \| null` | 否 | 未声明 | 未声明 | Ordered list of decisions the client may present for this prompt. |
| `command` | `string \| null` | 否 | 未声明 | 未声明 | The command to be executed. |
| `commandActions` | `Array<CommandAction> \| null` | 否 | 未声明 | 未声明 | Best-effort parsed command actions for friendly display. |
| `cwd` | `LegacyAppPathString \| null` | 否 | 未声明 | 未声明 | The command's working directory. |
| `environmentId` | `string \| null` | 否 | `null` | 未声明 | Environment in which the command will run. |
| `itemId` | `string` | 是 | 未声明 | 未声明 | — |
| `kind` | `CommandExecutionApprovalKind` | 否 | `"command"` | 未声明 | Kind of action under review. Defaults to &#96;command&#96; for older servers. |
| `networkApprovalContext` | `NetworkApprovalContext \| null` | 否 | 未声明 | 未声明 | Optional context for a managed-network approval prompt. |
| `proposedExecpolicyAmendment` | `Array<string> \| null` | 否 | 未声明 | 未声明 | Optional proposed execpolicy amendment to allow similar commands without prompting. |
| `proposedNetworkPolicyAmendments` | `Array<NetworkPolicyAmendment> \| null` | 否 | 未声明 | 未声明 | Optional proposed network policy amendments (allow/deny host) for future requests. |
| `reason` | `string \| null` | 否 | 未声明 | 未声明 | Optional explanatory reason (e.g. request for network access). |
| `startedAtMs` | `integer` | 是 | 未声明 | {"format":"int64"} | Unix timestamp (in milliseconds) when this approval request started. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `turnId` | `string` | 是 | 未声明 | 未声明 | — |

客户端回应：`CommandExecutionRequestApprovalResponse`。

| 回应字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `decision` | `CommandExecutionApprovalDecision` | 是 | 未声明 | 未声明 | — |

#### `item/fileChange/requestApproval`

Sent when approval is requested for a specific file change. This request is used for Turns started via turn/start.

| 服务端请求参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `grantRoot` | `string \| null` | 否 | 未声明 | 未声明 | [UNSTABLE] When set, the agent is asking the user to allow writes under this root for the remainder of the session (unclear if this is honored today). |
| `itemId` | `string` | 是 | 未声明 | 未声明 | — |
| `reason` | `string \| null` | 否 | 未声明 | 未声明 | Optional explanatory reason (e.g. request for extra write access). |
| `startedAtMs` | `integer` | 是 | 未声明 | {"format":"int64"} | Unix timestamp (in milliseconds) when this approval request started. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `turnId` | `string` | 是 | 未声明 | 未声明 | — |

客户端回应：`FileChangeRequestApprovalResponse`。

| 回应字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `decision` | `FileChangeApprovalDecision` | 是 | 未声明 | 未声明 | — |

#### `item/tool/requestUserInput`

EXPERIMENTAL - Request input from the user for a tool call.

| 服务端请求参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `autoResolutionMs` | `integer \| null` | 否 | `null` | {"format":"uint64","minimum":0} | @deprecated Use &#96;isBlocking&#96; to decide whether the request should block. |
| `isBlocking` | `boolean` | 是 | 未声明 | 未声明 | — |
| `itemId` | `string` | 是 | 未声明 | 未声明 | — |
| `questions` | `Array<ToolRequestUserInputQuestion>` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `turnId` | `string` | 是 | 未声明 | 未声明 | — |

客户端回应：`ToolRequestUserInputResponse`。

| 回应字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `answers` | `{ [key: string]: ToolRequestUserInputAnswer; }` | 是 | 未声明 | {"additionalProperties":{"$ref":"#/definitions/ToolRequestUserInputAnswer"}} | — |

#### `mcpServer/elicitation/request`

Request input for an MCP server elicitation.

| 服务端请求参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `serverName` | `string` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `turnId` | `string \| null` | 否 | 未声明 | 未声明 | Active Codex turn when this elicitation was observed, if app-server could correlate one.<br><br>This is nullable because MCP models elicitation as a standalone server-to-client request identified by the MCP server request id. It may be triggered during a turn, but turn context is app-server correlation rather than part of the protocol identity of the elicitation itself. |

客户端回应：`McpServerElicitationRequestResponse`。

| 回应字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `_meta` | `unknown` | 否 | 未声明 | 未声明 | Optional client metadata for form-mode action handling. |
| `action` | `McpServerElicitationAction` | 是 | 未声明 | 未声明 | — |
| `content` | `unknown` | 否 | 未声明 | 未声明 | Structured user input for accepted elicitations, mirroring RMCP &#96;CreateElicitationResult&#96;.<br><br>This is nullable because decline/cancel responses have no content. |

#### `item/permissions/requestApproval`

Request approval for additional permissions from the user.

| 服务端请求参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cwd` | `LegacyAppPathString` | 是 | 未声明 | 未声明 | — |
| `environmentId` | `string \| null` | 否 | `null` | 未声明 | — |
| `itemId` | `string` | 是 | 未声明 | 未声明 | — |
| `permissions` | `RequestPermissionProfile` | 是 | 未声明 | 未声明 | — |
| `reason` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `startedAtMs` | `integer` | 是 | 未声明 | {"format":"int64"} | Unix timestamp (in milliseconds) when this approval request started. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `turnId` | `string` | 是 | 未声明 | 未声明 | — |

客户端回应：`PermissionsRequestApprovalResponse`。

| 回应字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `permissions` | `GrantedPermissionProfile` | 是 | 未声明 | 未声明 | — |
| `scope` | `PermissionGrantScope` | 否 | `"turn"` | 未声明 | — |
| `strictAutoReview` | `boolean \| null` | 否 | 未声明 | 未声明 | Review every subsequent command in this turn before normal sandboxed execution. |

#### `item/tool/call`

Execute a dynamic tool call on the client.

| 服务端请求参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `arguments` | `unknown` | 是 | 未声明 | 未声明 | — |
| `callId` | `string` | 是 | 未声明 | 未声明 | — |
| `namespace` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `tool` | `string` | 是 | 未声明 | 未声明 | — |
| `turnId` | `string` | 是 | 未声明 | 未声明 | — |

客户端回应：`DynamicToolCallResponse`。

| 回应字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `contentItems` | `Array<DynamicToolCallOutputContentItem>` | 是 | 未声明 | 未声明 | — |
| `success` | `boolean` | 是 | 未声明 | 未声明 | — |

#### `account/chatgptAuthTokens/refresh`



| 服务端请求参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `previousAccountId` | `string \| null` | 否 | 未声明 | 未声明 | Workspace/account identifier that Codex was previously using.<br><br>Clients that manage multiple accounts/workspaces can use this as a hint to refresh the token for the correct workspace.<br><br>This may be &#96;null&#96; when the prior auth state did not include a workspace identifier (&#96;chatgpt_account_id&#96;). |
| `reason` | `ChatgptAuthTokensRefreshReason` | 是 | 未声明 | 未声明 | — |

客户端回应：`ChatgptAuthTokensRefreshResponse`。

| 回应字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `accessToken` | `string` | 是 | 未声明 | 未声明 | — |
| `chatgptAccountId` | `string` | 是 | 未声明 | 未声明 | — |
| `chatgptPlanType` | `string \| null` | 否 | 未声明 | 未声明 | — |

#### `attestation/generate`

Generate a fresh upstream attestation result on demand.

服务端请求参数：schema未声明属性；类型为`{ [key: string]: unknown; }`。

客户端回应：`AttestationGenerateResponse`。

| 回应字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `token` | `string` | 是 | 未声明 | 未声明 | Opaque client attestation token. |

#### `currentTime/read`

Read the current time from an external clock owned by the client.

| 服务端请求参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

客户端回应：`CurrentTimeReadResponse`。

| 回应字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `currentTimeAt` | `integer` | 是 | 未声明 | {"format":"int64"} | Current time as whole Unix seconds. |

#### `applyPatchApproval`

DEPRECATED APIs below Request to approve a patch. This request is used for Turns started via the legacy APIs (i.e. SendUserTurn, SendUserMessage).

| 服务端请求参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `callId` | `string` | 是 | 未声明 | 未声明 | Use to correlate this with [codex_protocol::protocol::PatchApplyBeginEvent] and [codex_protocol::protocol::PatchApplyEndEvent]. |
| `conversationId` | `ThreadId` | 是 | 未声明 | 未声明 | — |
| `fileChanges` | `{ [key: string]: FileChange; }` | 是 | 未声明 | {"additionalProperties":{"$ref":"#/definitions/FileChange"}} | — |
| `grantRoot` | `string \| null` | 否 | 未声明 | 未声明 | When set, the agent is asking the user to allow writes under this root for the remainder of the session (unclear if this is honored today). |
| `reason` | `string \| null` | 否 | 未声明 | 未声明 | Optional explanatory reason (e.g. request for extra write access). |

客户端回应：`ApplyPatchApprovalResponse`。

| 回应字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `decision` | `ReviewDecision` | 是 | 未声明 | 未声明 | — |

#### `execCommandApproval`

Request to exec a command. This request is used for Turns started via the legacy APIs (i.e. SendUserTurn, SendUserMessage).

| 服务端请求参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `approvalId` | `string \| null` | 否 | 未声明 | 未声明 | Identifier for this specific approval callback. |
| `callId` | `string` | 是 | 未声明 | 未声明 | Use to correlate this with [codex_protocol::protocol::ExecCommandBeginEvent] and [codex_protocol::protocol::ExecCommandEndEvent]. |
| `command` | `Array<string>` | 是 | 未声明 | 未声明 | — |
| `conversationId` | `ThreadId` | 是 | 未声明 | 未声明 | — |
| `cwd` | `string` | 是 | 未声明 | 未声明 | — |
| `parsedCmd` | `Array<ParsedCommand>` | 是 | 未声明 | 未声明 | — |
| `reason` | `string \| null` | 否 | 未声明 | 未声明 | — |

客户端回应：`ExecCommandApprovalResponse`。

| 回应字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `decision` | `ReviewDecision` | 是 | 未声明 | 未声明 | — |

### 8.6 本机0.163.0 daemon与0.164.0 CLI的差异

CLI额外的thread/turn方法：`thread/sample`、`thread/sample/cancel`。daemon额外而CLI没有的thread/turn方法：无。

下面比较相同方法的根Params/Response属性名；类型变化随后列出。不据属性名相同就认定运行行为完全相同。

| 类型 | 0.164新增根属性 | 0.164移除根属性 |
| --- | --- | --- |
| `ThreadForkParams` | experimentalDisablePredictionMcp | 无 |
| `ThreadRealtimeStartParams` | voiceSessionId | 无 |
| `TurnStartParams` | responsesapiClientMetadataPatch | 无 |
| `TurnSteerParams` | responsesapiClientMetadataPatch | 无 |

传递引用中剔除description/title后结构发生变化的类型：`ThreadItem`、`ThreadForkParams`、`TurnStartParams`、`TurnSteerParams`、`ThreadRealtimeStartParams`、`CommandExecutionRequestApprovalParams`、`AdditionalPermissionProfile`、`NetworkApprovalContext`、`PermissionsRequestApprovalParams`、`ApplyPatchApprovalParams`、`ExecCommandApprovalParams`。当前调用以实际daemon字典为准；没有把CLI新增字段发给daemon。
