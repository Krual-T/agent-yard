---
type: Technical Reference
title: CLI 0.164.0 的协议增量
description: 相对原daemon版本的新增方法和结构差异
tags: [lifekernel, reference, curation]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:29:01+08:00"
sources:
  - id: original-record
    resource: git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md
    author: project:lifekernel
---

# CLI 0.164.0 的协议增量

本页分拆自[研究概览](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，保留原研究的版本、时间和证据边界；2026-11-06 仅整理文档位置。

## 10. CLI0.164.0协议增量（当前daemon未暴露的两项及结构变化）

以下只属于0.164.0生成协议。当前daemon自报0.163.0，没有因为CLI中存在这些方法就判定该运行服务已支持这些方法。本节未执行任何sample/cancel请求。与前文同名类型在本节指0.164.0版本；本节未重复且结构相同的引用类型沿用第9节展示的定义。

### `thread/sample`

所属层：CLI0.164.0 App Server实验协议；未在daemon0.163.0导出或当前App工具目录出现。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `disableMcp` | `boolean` | 否 | 未声明 | 未声明 | Disable MCP servers when the inherited window uses incremental tools on Responses Lite. |
| `effort` | `ReasoningEffort \| null` | 否 | 未声明 | 未声明 | Applied only when the provider and model support cache-preserving reasoning-effort updates. |
| `expectedTurnId` | `string` | 是 | 未声明 | 未声明 | The loaded source's latest completed, failed, or interrupted turn. Stale or active sources are rejected. |
| `prompt` | `string` | 是 | 未声明 | 未声明 | — |
| `responsesapiClientMetadata` | `{ [key: string]: string; } \| null` | 否 | 未声明 | {"additionalProperties":{"type":"string"}} | Optional metadata to enrich Codex's ResponsesAPI turn metadata. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `turnTrigger` | `string \| null` | 否 | 未声明 | 未声明 | — |

成功返回类型：`ThreadSampleResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cachedInputTokens` | `integer \| null` | 否 | 未声明 | {"format":"int64"} | — |
| `inputTokens` | `integer \| null` | 否 | 未声明 | {"format":"int64"} | — |
| `outputTokens` | `integer \| null` | 否 | 未声明 | {"format":"int64"} | — |
| `responseId` | `string` | 是 | 未声明 | 未声明 | — |
| `sourceTurnId` | `string` | 是 | 未声明 | 未声明 | — |
| `text` | `string \| null` | 否 | 未声明 | 未声明 | Assistant text from the response, or null if it attempted a tool call or completed without text. |

返回结构示意（协议占位，未执行）：

```json
{
  "cachedInputTokens": "<integer | null>",
  "inputTokens": "<integer | null>",
  "outputTokens": "<integer | null>",
  "responseId": "<string>",
  "sourceTurnId": "<string>",
  "text": "<string | null>"
}
```

未取得实际成功／失败／busy或取消样本；具体采样生命周期、事件先后及幂等实现保持未知。

### `thread/sample/cancel`

所属层：CLI0.164.0 App Server实验协议；未在daemon0.163.0导出或当前App工具目录出现。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `requestId` | `RequestId` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadSampleCancelResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（协议占位，未执行）：

```json
{}
```

未取得实际成功／失败／busy或取消样本；具体采样生命周期、事件先后及幂等实现保持未知。

### 0.164.0新增或结构改变的完整引用类型


#### `AdditionalPermissionProfile`（0.164.0）

```ts
type AdditionalPermissionProfile = {
  "fileSystem"?: AdditionalFileSystemPermissions | null;
  // Partial overlay used for per-command permission requests.
  "network"?: AdditionalNetworkPermissions | null;
  [key: string]: unknown;
};
```

#### `ApplyPatchApprovalParams`（0.164.0）

```ts
type ApplyPatchApprovalParams = {
  // Use to correlate this with [codex_protocol::protocol::PatchApplyBeginEvent] and [codex_protocol::protocol::PatchApplyEndEvent].
  "callId": string;
  "conversationId": ThreadId;
  // {"additionalProperties":{"$ref":"#/definitions/FileChange"}}
  "fileChanges": { [key: string]: FileChange; };
  // When set, the agent is asking the user to allow writes under this root for the remainder of the session (unclear if this is honored today).
  "grantRoot"?: string | null;
  // Optional explanatory reason (e.g. request for extra write access).
  "reason"?: string | null;
  [key: string]: unknown;
};
```

#### `CommandExecutionRequestApprovalParams`（0.164.0）

```ts
type CommandExecutionRequestApprovalParams = {
  // Optional additional permissions requested for this command.
  "additionalPermissions"?: AdditionalPermissionProfile | null;
  // Unique identifier for this specific approval callback.
  //
  // For regular shell/unified_exec approvals, this is null.
  //
  // For zsh-exec-bridge subcommand approvals, multiple callbacks can belong to one parent `itemId`, so `approvalId` is a distinct opaque callback id (a UUID) used to disambiguate routing. Stdin approvals also use a distinct callback id; inspect `kind` to distinguish them.
  "approvalId"?: string | null;
  // Ordered list of decisions the client may present for this prompt.
  "availableDecisions"?: Array<CommandExecutionApprovalDecision> | null;
  // The command to be executed.
  "command"?: string | null;
  // Best-effort parsed command actions for friendly display.
  "commandActions"?: Array<CommandAction> | null;
  // The command's working directory.
  "cwd"?: LegacyAppPathString | null;
  // Environment in which the command will run. {"default":null}
  "environmentId"?: string | null;
  "itemId": string;
  // Kind of action under review. Defaults to `command` for older servers. {"default":"command"}
  "kind"?: CommandExecutionApprovalKind;
  // Optional context for a managed-network approval prompt.
  "networkApprovalContext"?: NetworkApprovalContext | null;
  // Optional proposed execpolicy amendment to allow similar commands without prompting.
  "proposedExecpolicyAmendment"?: Array<string> | null;
  // Optional proposed network policy amendments (allow/deny host) for future requests.
  "proposedNetworkPolicyAmendments"?: Array<NetworkPolicyAmendment> | null;
  // Optional explanatory reason (e.g. request for network access).
  "reason"?: string | null;
  // Unix timestamp (in milliseconds) when this approval request started. {"format":"int64"}
  "startedAtMs": integer;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

#### `ExecCommandApprovalParams`（0.164.0）

```ts
type ExecCommandApprovalParams = {
  // Identifier for this specific approval callback.
  "approvalId"?: string | null;
  // Use to correlate this with [codex_protocol::protocol::ExecCommandBeginEvent] and [codex_protocol::protocol::ExecCommandEndEvent].
  "callId": string;
  "command": Array<string>;
  "conversationId": ThreadId;
  "cwd": string;
  "parsedCmd": Array<ParsedCommand>;
  "reason"?: string | null;
  [key: string]: unknown;
};
```

#### `ImageGenerationInputImage`（0.164.0）

A local image file successfully read for this exact image-generation request.

```ts
type ImageGenerationInputImage = {
  "path": AbsolutePathBuf;
  // Lowercase SHA-256 of the file bytes read before image normalization.
  "sha256": string;
  [key: string]: unknown;
};
```

#### `NetworkApprovalContext`（0.164.0）

```ts
type NetworkApprovalContext = {
  "host": string;
  "protocol": NetworkApprovalProtocol;
  [key: string]: unknown;
};
```

#### `PermissionsRequestApprovalParams`（0.164.0）

```ts
type PermissionsRequestApprovalParams = {
  "cwd": LegacyAppPathString;
  // {"default":null}
  "environmentId"?: string | null;
  "itemId": string;
  "permissions": RequestPermissionProfile;
  "reason"?: string | null;
  // Unix timestamp (in milliseconds) when this approval request started. {"format":"int64"}
  "startedAtMs": integer;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

#### `ThreadForkParams`（0.164.0）

There are two ways to fork a thread: 1. By thread_id: load the thread from disk by thread_id and fork it into a new thread. 2. By path: load the thread from disk by path and fork it into a new thread.

If using a non-empty path, the thread_id param will be ignored. Empty string path values are treated as absent.

Prefer using thread_id whenever possible.

```ts
type ThreadForkParams = {
  "approvalPolicy"?: AskForApproval | null;
  // Override where approval requests are routed for review on this thread and subsequent turns.
  "approvalsReviewer"?: ApprovalsReviewer | null;
  "baseInstructions"?: string | null;
  // Optional turn id to fork before, excluding that turn and all later turns. Cannot be combined with `last_turn_id`.
  "beforeTurnId"?: string | null;
  // {"additionalProperties":true}
  "config"?: { [key: string]: unknown; } | null;
  "cwd"?: string | null;
  // When true, carry the source thread's current goal into the fork without starting its initial automatic continuation. The next explicit turn owns the goal lifecycle, and normal automatic continuation resumes after it.
  "deferGoalContinuation"?: boolean;
  "developerInstructions"?: string | null;
  "ephemeral"?: boolean;
  // When true, return only thread metadata and live fork state without populating `thread.turns`. This is useful when the client plans to call `thread/turns/list` immediately after forking. Full-history hydration is deprecated for paginated threads; use this with `thread/turns/list` and `thread/items/list` instead.
  "excludeTurns"?: boolean;
  // Disable MCP servers in prediction mode when the inherited window uses incremental tools on Responses Lite. Requires `experimentalPredictionMode: true`.
  "experimentalDisablePredictionMcp"?: boolean;
  // Start from the loaded parent's effective config, tools, environments, and persisted history to maximize prompt-cache reuse. Requires a loaded, persisted parent and `ephemeral: true`. Enables `features.reasoning_effort_override` on the fork. Only `config.thread_unload_delay_secs` may override the inherited config. Cannot be combined with `path`, `lastTurnId`, or `beforeTurnId`.
  "experimentalPredictionMode"?: boolean;
  // Optional last turn id to fork through, inclusive.
  //
  // When specified, turns after `last_turn_id` are omitted from the fork. The referenced turn cannot be in progress.
  "lastTurnId"?: string | null;
  // Configuration overrides for the forked thread, if any.
  "model"?: string | null;
  "modelProvider"?: string | null;
  // [UNSTABLE] Specify the rollout path to fork from. If specified, the thread_id param will be ignored. {"default":null}
  "path"?: string | null;
  // Named profile id for the forked thread. Cannot be combined with `sandbox`.
  "permissions"?: string | null;
  // Replace the thread's runtime workspace roots. Paths must be absolute.
  "runtimeWorkspaceRoots"?: Array<AbsolutePathBuf> | null;
  "sandbox"?: SandboxMode | null;
  "serviceTier"?: string | null;
  "threadId": string;
  // Optional client-supplied analytics source classification for this forked thread.
  "threadSource"?: ThreadSource | null;
  [key: string]: unknown;
};
```

#### `ThreadItem`（0.164.0）

```ts
type ThreadItem = { "clientId"?: string | null; "content": Array<UserInput>; "id": string; "type": "userMessage"; [key: string]: unknown; } | { "fragments": Array<HookPromptFragment>; "id": string; "type": "hookPrompt"; [key: string]: unknown; } | { "delivery"?: AgentMessageDelivery | null /* {"default":null} */; "id": string; "memoryCitation"?: MemoryCitation | null /* {"default":null} */; "phase"?: MessagePhase | null /* {"default":null} */; "questions"?: Array<AsyncUserInputQuestion> | null /* {"default":null} */; "text": string; "type": "agentMessage"; [key: string]: unknown; } | { "id": string; "name": string; "namespace"?: string | null; "output": FunctionCallOutputBody; "type": "functionCallOutput"; [key: string]: unknown; } | { "id": string; "text": string; "type": "plan"; [key: string]: unknown; } | { "content"?: Array<string> /* {"default":[]} */; "id": string; "summary"?: Array<string> /* {"default":[]} */; "type": "reasoning"; [key: string]: unknown; } | { "aggregatedOutput"?: string | null; "command": string; "commandActions": Array<CommandAction>; "cwd": LegacyAppPathString; "durationMs"?: integer | null /* {"format":"int64"} */; "exitCode"?: integer | null /* {"format":"int32"} */; "id": string; "pluginId"?: string | null /* {"default":null} */; "processId"?: string | null; "scriptPath"?: string | null /* {"default":null} */; "source"?: CommandExecutionSource /* {"default":"agent"} */; "status": CommandExecutionStatus; "type": "commandExecution"; [key: string]: unknown; } | { "changes": Array<FileUpdateChange>; "id": string; "status": PatchApplyStatus; "type": "fileChange"; [key: string]: unknown; } | { "appContext"?: McpToolCallAppContext | null; "arguments": unknown; "durationMs"?: integer | null /* {"format":"int64"} */; "error"?: McpToolCallError | null; "id": string; "mcpAppResourceUri"?: string | null; "mcpAppUi"?: McpAppUi | null; "pluginId"?: string | null; "readOnlyHint"?: boolean | null; "result"?: McpToolCallResult | null; "server": string; "status": McpToolCallStatus; "tool": string; "type": "mcpToolCall"; [key: string]: unknown; } | { "arguments": unknown; "contentItems"?: Array<DynamicToolCallOutputContentItem> | null; "durationMs"?: integer | null /* {"format":"int64"} */; "id": string; "namespace"?: string | null; "status": DynamicToolCallStatus; "success"?: boolean | null; "tool": string; "type": "dynamicToolCall"; [key: string]: unknown; } | { "agentsStates": { [key: string]: CollabAgentState; } /* {"additionalProperties":{"$ref":"#/definitions/CollabAgentState"}} */; "id": string; "model"?: string | null; "prompt"?: string | null; "reasoningEffort"?: ReasoningEffort | null; "receiverThreadIds": Array<string>; "senderThreadId": string; "status": CollabAgentToolCallStatus; "tool": CollabAgentTool; "type": "collabAgentToolCall"; [key: string]: unknown; } | { "agentPath": string; "agentThreadId": string; "id": string; "kind": SubAgentActivityKind; "model"?: string | null; "reasoningEffort"?: ReasoningEffort | null; "type": "subAgentActivity"; [key: string]: unknown; } | { "action"?: WebSearchAction | null; "id": string; "query": string; "results"?: Array<unknown> | null /* {"default":null} */; "type": "webSearch"; [key: string]: unknown; } | { "id": string; "path": LegacyAppPathString; "type": "imageView"; [key: string]: unknown; } | { "durationMs": integer /* {"format":"uint64","minimum":0} */; "id": string; "type": "sleep"; [key: string]: unknown; } | { "fileId": string; [key: string]: unknown; } | { "result": string; [key: string]: unknown; } | { "id": string; "review": string; "type": "enteredReviewMode"; [key: string]: unknown; } | { "id": string; "review": string; "type": "exitedReviewMode"; [key: string]: unknown; } | { "id": string; "type": "contextCompaction"; [key: string]: unknown; };
```

#### `ThreadRealtimeStartParams`（0.164.0）

EXPERIMENTAL - start a thread-scoped realtime session.

```ts
type ThreadRealtimeStartParams = {
  // Relays public reasoning summaries as quiet context for realtime V3 delegations. Defaults to false.
  "backendReasoningStatus"?: boolean;
  // Leaves Codex response handoffs to the client's explicit append calls instead of forwarding them automatically. Defaults to false.
  "clientManagedHandoffs"?: boolean | null;
  // Overrides BEM channel prefixes by `analysis`, `commentary`, or `final`. Omitted channels retain their default uppercase bracketed prefixes. {"additionalProperties":{"items":{"type":"string"},"type":"array"}}
  "codexResponseHandoffChannelPrefixes"?: { [key: string]: Array<string>; } | null;
  // Selects how automatic Codex responses are routed in Frameless Bidi sessions. Omitted values default to `thinking`. Realtime V1 and V2 ignore this setting.
  "codexResponseHandoffMode"?: CodexResponseHandoffMode | null;
  // Optional prefix added to automatic Codex response items when `codexResponsesAsItems` is true.
  "codexResponseItemPrefix"?: string | null;
  // Sends automatic Codex responses as realtime conversation items instead of handoff appends.
  "codexResponsesAsItems"?: boolean | null;
  // Controls whether a realtime V3 delegation produces an acknowledgement filler. Omitted values preserve the Realtime API's default behavior.
  "delegationAckFiller"?: boolean | null;
  // Routes any transcript tail remaining at session end through Codex. Defaults to false. TODO: Remove this rollout knob once transcript-tail flushing is always enabled.
  "flushTranscriptTailOnSessionEnd"?: boolean | null;
  // Set to false to start without Codex's startup context. Omitted or null includes it.
  "includeStartupContext"?: boolean | null;
  // Adds complete role-bearing text items to the initial Frameless Bidi session history. This is only supported by realtime V3 and is sent during session startup. Requests are limited to 128 items and 8,192 estimated text tokens in total.
  "initialItems"?: Array<ThreadRealtimeInitialItem> | null;
  // Overrides the configured realtime model for this session only.
  "model"?: string | null;
  // Selects text or audio output for the realtime session. Transport and voice stay independent so clients can choose how they connect separately from what the model emits.
  "outputModality": RealtimeOutputModality;
  "prompt"?: string | null;
  // Developer instructions given to the backing Codex model when this realtime session ends.
  "realtimeEndInstructions"?: string | null;
  "realtimeSessionId"?: string | null;
  // Developer instructions given to the backing Codex model when this realtime session starts.
  "realtimeStartInstructions"?: string | null;
  "threadId": string;
  "transport"?: ThreadRealtimeStartTransport | null;
  // Overrides the configured realtime protocol version for this session only.
  "version"?: RealtimeConversationVersion | null;
  "voice"?: RealtimeVoice | null;
  // Client-generated identifier for the product voice session. This is distinct from `realtimeSessionId`.
  "voiceSessionId"?: string | null;
  [key: string]: unknown;
};
```

#### `ThreadSampleCancelParams`（0.164.0）

```ts
type ThreadSampleCancelParams = {
  "requestId": RequestId;
};
```

#### `ThreadSampleCancelResponse`（0.164.0）

```ts
type ThreadSampleCancelResponse = { [key: string]: unknown; };
```

#### `ThreadSampleParams`（0.164.0）

```ts
type ThreadSampleParams = {
  // Disable MCP servers when the inherited window uses incremental tools on Responses Lite.
  "disableMcp"?: boolean;
  // Applied only when the provider and model support cache-preserving reasoning-effort updates.
  "effort"?: ReasoningEffort | null;
  // The loaded source's latest completed, failed, or interrupted turn. Stale or active sources are rejected.
  "expectedTurnId": string;
  "prompt": string;
  // Optional metadata to enrich Codex's ResponsesAPI turn metadata. {"additionalProperties":{"type":"string"}}
  "responsesapiClientMetadata"?: { [key: string]: string; } | null;
  "threadId": string;
  "turnTrigger"?: string | null;
  [key: string]: unknown;
};
```

#### `ThreadSampleResponse`（0.164.0）

```ts
type ThreadSampleResponse = {
  // {"format":"int64"}
  "cachedInputTokens"?: integer | null;
  // {"format":"int64"}
  "inputTokens"?: integer | null;
  // {"format":"int64"}
  "outputTokens"?: integer | null;
  "responseId": string;
  "sourceTurnId": string;
  // Assistant text from the response, or null if it attempted a tool call or completed without text.
  "text"?: string | null;
  [key: string]: unknown;
};
```

#### `TurnStartParams`（0.164.0）

```ts
type TurnStartParams = {
  // Optional client-provided context fragments keyed by an opaque source identifier. {"additionalProperties":{"$ref":"#/definitions/AdditionalContextEntry"}}
  "additionalContext"?: { [key: string]: AdditionalContextEntry; } | null;
  // Override the approval policy for this turn and subsequent turns.
  "approvalPolicy"?: AskForApproval | null;
  // Override where approval requests are routed for review on this turn and subsequent turns.
  "approvalsReviewer"?: ApprovalsReviewer | null;
  "clientUserMessageId"?: string | null;
  // EXPERIMENTAL - Set a pre-set collaboration mode. Takes precedence over model, reasoning_effort, and developer instructions if set.
  //
  // For `collaboration_mode.settings.developer_instructions`, `null` means "use the built-in instructions for the selected mode".
  "collaborationMode"?: CollaborationMode | null;
  // Override the working directory for this turn and subsequent turns.
  "cwd"?: string | null;
  // EXPERIMENTAL - Request an authorized cyber program for this turn. Omission preserves automatic behavior. This does not grant access.
  "cyberAccessProgram"?: CyberAccessProgram | null;
  // Replace this thread's disabled plugin IDs. Omitted/null preserves the list; [] clears it.
  "disabledPluginIds"?: Array<string> | null;
  // Override the reasoning effort for this turn and subsequent turns.
  "effort"?: ReasoningEffort | null;
  // Optional environments for this turn and subsequent turns.
  //
  // Omitted uses the thread sticky environments. Empty disables environment access for this turn. Non-empty selects the first environment as the current turn environment for this turn.
  "environments"?: Array<TurnEnvironmentParams> | null;
  "input": Array<UserInput>;
  // Override the model for this turn and subsequent turns.
  "model"?: string | null;
  // @deprecated Ignored. Use `effort: "ultra"` for proactive multi-agent behavior.
  "multiAgentMode"?: MultiAgentMode | null;
  // Optional JSON Schema used to constrain the final assistant message for this turn.
  "outputSchema"?: unknown;
  // ID of the turn that caused this new turn to start.
  //
  // Set this when starting work on behalf of another turn, such as delegated work in a different thread. Leave unset for work started directly by the user. Ignored when this request adds input to an active turn.
  "parentTurnId"?: string | null;
  // Select a named permissions profile id for this turn and subsequent turns. Cannot be combined with `sandboxPolicy`.
  "permissions"?: string | null;
  // @deprecated `friendly` and `pragmatic` no longer select a style. Changing this does not rewrite the thread's existing instructions.
  "personality"?: Personality | null;
  // Optional metadata to enrich Codex's ResponsesAPI turn metadata. Replaces unprotected client-provided entries when supplied; an empty map clears them.
  //
  // Entries are flattened into the JSON string sent as `client_metadata["x-codex-turn-metadata"]` on ResponsesAPI HTTP and websocket requests.
  //
  // They are not sent as top-level ResponsesAPI `client_metadata` keys, and reserved keys such as `session_id`, `thread_id`, `turn_id`, and `window_id` cannot be overridden. {"additionalProperties":{"type":"string"}}
  "responsesapiClientMetadata"?: { [key: string]: string; } | null;
  // Merge entries into the ResponsesAPI turn metadata without removing existing entries. Applied after `responsesapiClientMetadata` if both are provided; reserved keys remain protected. {"additionalProperties":{"type":"string"}}
  "responsesapiClientMetadataPatch"?: { [key: string]: string; } | null;
  // ID of the first turn in the chain of work that led to this new turn.
  //
  // When setting `parentTurnId`, set this to the parent turn's `rootTurnId` when known. This keeps descendant work attributed to the original turn. If omitted, the new turn becomes its own root. Ignored when this request adds input to an active turn.
  "rootTurnId"?: string | null;
  // Replace the thread's runtime workspace roots for this turn and subsequent turns. Paths must be absolute.
  "runtimeWorkspaceRoots"?: Array<AbsolutePathBuf> | null;
  // Override the sandbox policy for this turn and subsequent turns.
  "sandboxPolicy"?: SandboxPolicy | null;
  // Override the service tier for this turn and subsequent turns.
  "serviceTier"?: string | null;
  // Override the service tier only when this request starts a new turn. Use "default" for standard speed. Omitted or null inherits the thread's tier. Does not change the thread's tier or a turn being steered.
  "serviceTierForTurn"?: string | null;
  // Override the reasoning summary for this turn and subsequent turns.
  "summary"?: ReasoningSummary | null;
  "threadId": string;
  "toolOutput"?: TurnToolOutput | null;
  // Optional source classification for the caller that starts this turn. Ignored when this request steers an already-active turn.
  "turnTrigger"?: string | null;
  [key: string]: unknown;
};
```

#### `TurnSteerParams`（0.164.0）

```ts
type TurnSteerParams = {
  // Optional client-provided context fragments keyed by an opaque source identifier. {"additionalProperties":{"$ref":"#/definitions/AdditionalContextEntry"}}
  "additionalContext"?: { [key: string]: AdditionalContextEntry; } | null;
  "clientUserMessageId"?: string | null;
  // Required active turn id precondition. The request fails when it does not match the currently active turn.
  "expectedTurnId": string;
  "input": Array<UserInput>;
  // Optional metadata to enrich Codex's ResponsesAPI turn metadata. Replaces unprotected client-provided entries when supplied; an empty map clears them.
  //
  // Entries are flattened into the JSON string sent as `client_metadata["x-codex-turn-metadata"]` on ResponsesAPI HTTP and websocket requests.
  //
  // They are not sent as top-level ResponsesAPI `client_metadata` keys, and reserved keys such as `session_id`, `thread_id`, `turn_id`, and `window_id` cannot be overridden. {"additionalProperties":{"type":"string"}}
  "responsesapiClientMetadata"?: { [key: string]: string; } | null;
  // Merge entries into the ResponsesAPI turn metadata without removing existing entries. Applied after `responsesapiClientMetadata` if both are provided; reserved keys remain protected. {"additionalProperties":{"type":"string"}}
  "responsesapiClientMetadataPatch"?: { [key: string]: string; } | null;
  "threadId": string;
  [key: string]: unknown;
};
```
