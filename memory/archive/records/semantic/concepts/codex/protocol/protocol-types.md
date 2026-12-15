---
type: Technical Reference
title: App Server 协议引用类型字典
description: daemon0.163.0实验导出的427个传递引用类型
tags: [lifekernel, reference, curation]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-06T10:13:55+08:00
sources:
  - id: original-record
    resource: git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md
    author: project:lifekernel
---

# App Server 协议引用类型字典

本页分拆自[研究概览](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，保留原研究的版本、时间和证据边界；2026-11-06 仅整理文档位置。

## 9. 引用类型完整字典（daemon0.163.0实验导出）

本字典展开第7节全部入参／响应和第8节事件／server-request的传递引用，包含复合输入、Thread/Turn/Item、source与collab枚举、Sandbox/权限、read-state、goal、队列、附件、搜索、section与project。`?`是schema非required；nullable保留`| null`。`integer`表示JSON整数；`unknown`表示schema未限定值。代码用union展示oneOf/anyOf，独占分支要求仍以原JSON Schema为准；开放对象的index signature仅表示schema未限制额外属性，不替服务器运行校验作保证。

```ts
type integer = number; // JSON Schema integer，另见字段format/minimum等约束
```

### `AbsolutePathBuf`

A path that is guaranteed to be absolute and normalized (though it is not guaranteed to be canonicalized or exist on the filesystem).

IMPORTANT: When deserializing an `AbsolutePathBuf`, a base path must be set using [AbsolutePathBufGuard::new]. If no base path is set, the deserialization will fail unless the path being deserialized is already absolute.

```ts
type AbsolutePathBuf = string;
```

### `ActivePermissionProfile`

```ts
type ActivePermissionProfile = {
  // Parent profile identifier from the selected permissions profile's `extends` setting, when present. {"default":null}
  "extends"?: string | null;
  // Identifier from `default_permissions` or the implicit built-in default, such as `:workspace` or a user-defined `[permissions.<id>]` profile.
  "id": string;
  [key: string]: unknown;
};
```

### `AdditionalContextEntry`

```ts
type AdditionalContextEntry = {
  "kind": AdditionalContextKind;
  "value": string;
  [key: string]: unknown;
};
```

### `AdditionalContextKind`

```ts
type AdditionalContextKind = "untrusted" | "application";
```

### `AdditionalFileSystemPermissions`

```ts
type AdditionalFileSystemPermissions = {
  "entries"?: Array<FileSystemSandboxEntry> | null;
  // {"format":"uint","minimum":1}
  "globScanMaxDepth"?: integer | null;
  // This will be removed in favor of `entries`.
  "read"?: Array<LegacyAppPathString> | null;
  // This will be removed in favor of `entries`.
  "write"?: Array<LegacyAppPathString> | null;
  [key: string]: unknown;
};
```

### `AdditionalNetworkPermissions`

```ts
type AdditionalNetworkPermissions = {
  "enabled"?: boolean | null;
  [key: string]: unknown;
};
```

### `AdditionalPermissionProfile`

```ts
type AdditionalPermissionProfile = {
  "fileSystem"?: AdditionalFileSystemPermissions | null;
  // Partial overlay used for per-command permission requests.
  "network"?: AdditionalNetworkPermissions | null;
  [key: string]: unknown;
};
```

### `AgentMessageDelivery`

```ts
type AgentMessageDelivery = "async";
```

### `AgentMessageDeltaNotification`

```ts
type AgentMessageDeltaNotification = {
  "delta": string;
  "itemId": string;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `AgentMessageInputContent`

```ts
type AgentMessageInputContent = { "text": string; "type": "input_text"; [key: string]: unknown; } | { "encrypted_content": string; "type": "encrypted_content"; [key: string]: unknown; };
```

### `AgentPath`

```ts
type AgentPath = string;
```

### `ApplyPatchApprovalParams`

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

### `ApplyPatchApprovalResponse`

```ts
type ApplyPatchApprovalResponse = {
  "decision": ReviewDecision;
  [key: string]: unknown;
};
```

### `ApprovalsReviewer`

Configures who approval requests are routed to for review. Examples include sandbox escapes, blocked network access, MCP approval prompts, and ARC escalations. Defaults to `user`. `auto_review` uses a carefully prompted subagent to gather relevant context and apply a risk-based decision framework before approving or denying the request. The legacy value `guardian_subagent` is accepted for compatibility.

```ts
type ApprovalsReviewer = "user" | "auto_review" | "guardian_subagent";
```

### `AskForApproval`

```ts
type AskForApproval = "untrusted" | "on-request" | "never" | { "granular": { "mcp_elicitations": boolean; "request_permissions"?: boolean /* {"default":false} */; "rules": boolean; "sandbox_approval": boolean; "skill_approval"?: boolean /* {"default":false} */; [key: string]: unknown; }; };
```

### `AsyncUserInputQuestion`

```ts
type AsyncUserInputQuestion = {
  "options"?: Array<string> | null;
  "title": string;
};
```

根约束／default：`{"additionalProperties":false}`。

### `AttestationGenerateParams`

```ts
type AttestationGenerateParams = { [key: string]: unknown; };
```

### `AttestationGenerateResponse`

```ts
type AttestationGenerateResponse = {
  // Opaque client attestation token.
  "token": string;
  [key: string]: unknown;
};
```

### `AutoReviewDecisionSource`

[UNSTABLE] Source that produced a terminal approval auto-review decision.

```ts
type AutoReviewDecisionSource = "agent";
```

### `ByteRange`

```ts
type ByteRange = {
  // {"format":"uint","minimum":0}
  "end": integer;
  // {"format":"uint","minimum":0}
  "start": integer;
  [key: string]: unknown;
};
```

### `CapabilityRootLocation`

Location used to resolve a selected capability root.

```ts
type CapabilityRootLocation = { "environmentId": string; "path": string; "type": "environment"; [key: string]: unknown; };
```

### `ChatgptAuthTokensRefreshParams`

```ts
type ChatgptAuthTokensRefreshParams = {
  // Workspace/account identifier that Codex was previously using.
  //
  // Clients that manage multiple accounts/workspaces can use this as a hint to refresh the token for the correct workspace.
  //
  // This may be `null` when the prior auth state did not include a workspace identifier (`chatgpt_account_id`).
  "previousAccountId"?: string | null;
  "reason": ChatgptAuthTokensRefreshReason;
  [key: string]: unknown;
};
```

### `ChatgptAuthTokensRefreshReason`

```ts
type ChatgptAuthTokensRefreshReason = "unauthorized";
```

### `ChatgptAuthTokensRefreshResponse`

```ts
type ChatgptAuthTokensRefreshResponse = {
  "accessToken": string;
  "chatgptAccountId": string;
  "chatgptPlanType"?: string | null;
  [key: string]: unknown;
};
```

### `ClientInfo`

```ts
type ClientInfo = {
  "name": string;
  "title"?: string | null;
  "version": string;
  [key: string]: unknown;
};
```

### `CodexErrorInfo`

This translation layer make sure that we expose codex error code in camel case.

When an upstream HTTP status is available (for example, from the Responses API or a provider), it is forwarded in `httpStatusCode` on the relevant `codexErrorInfo` variant.

```ts
type CodexErrorInfo = "contextWindowExceeded" | "sessionBudgetExceeded" | "usageLimitExceeded" | "rateLimitExceeded" | "flexUnavailable" | "serverOverloaded" | "cyberPolicy" | "misalignmentPolicyViolation" | "tooManyDenials" | "internalServerError" | "unauthorized" | "badRequest" | "threadRollbackFailed" | "sandboxError" | "other" | { "httpConnectionFailed": { "httpStatusCode"?: integer | null /* {"format":"uint16","minimum":0} */; [key: string]: unknown; }; } | { "responseStreamConnectionFailed": { "httpStatusCode"?: integer | null /* {"format":"uint16","minimum":0} */; [key: string]: unknown; }; } | { "responseStreamDisconnected": { "httpStatusCode"?: integer | null /* {"format":"uint16","minimum":0} */; [key: string]: unknown; }; } | { "responseTooManyFailedAttempts": { "httpStatusCode"?: integer | null /* {"format":"uint16","minimum":0} */; [key: string]: unknown; }; } | { "activeTurnNotSteerable": { "turnKind": NonSteerableTurnKind; [key: string]: unknown; }; } | string | { [key: string]: unknown; };
```

### `CodexResponseHandoffMode`

```ts
type CodexResponseHandoffMode = "thinking" | "commentary" | "bemTags";
```

### `CollabAgentState`

```ts
type CollabAgentState = {
  "message"?: string | null;
  "status": CollabAgentStatus;
  [key: string]: unknown;
};
```

### `CollabAgentStatus`

```ts
type CollabAgentStatus = "pendingInit" | "running" | "interrupted" | "completed" | "errored" | "shutdown" | "notFound";
```

### `CollabAgentTool`

```ts
type CollabAgentTool = "spawnAgent" | "sendInput" | "resumeAgent" | "wait" | "closeAgent" | "sendMessage" | "followupTask" | "interruptAgent" | "listAgents";
```

### `CollabAgentToolCallStatus`

```ts
type CollabAgentToolCallStatus = "inProgress" | "completed" | "failed" | "interrupted";
```

### `CollaborationMode`

Collaboration mode for a Codex session.

```ts
type CollaborationMode = {
  "mode": ModeKind;
  "settings": Settings;
  [key: string]: unknown;
};
```

### `CommandAction`

```ts
type CommandAction = { "command": string; "name": string; "path": LegacyAppPathString; "type": "read"; [key: string]: unknown; } | { "command": string; "path"?: string | null; "type": "listFiles"; [key: string]: unknown; } | { "command": string; "path"?: string | null; "query"?: string | null; "type": "search"; [key: string]: unknown; } | { "command": string; "type": "unknown"; [key: string]: unknown; };
```

### `CommandExecutionApprovalDecision`

```ts
type CommandExecutionApprovalDecision = "accept" | "acceptForSession" | { "acceptWithExecpolicyAmendment": { "execpolicy_amendment": Array<string>; [key: string]: unknown; }; } | { "applyNetworkPolicyAmendment": { "network_policy_amendment": NetworkPolicyAmendment; [key: string]: unknown; }; } | "decline" | "cancel";
```

### `CommandExecutionApprovalKind`

Distinguishes a command approval from input sent to an existing terminal.

```ts
type CommandExecutionApprovalKind = "command" | "writeStdin";
```

### `CommandExecutionOutputDeltaNotification`

```ts
type CommandExecutionOutputDeltaNotification = {
  "delta": string;
  "itemId": string;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `CommandExecutionRequestApprovalParams`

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

### `CommandExecutionRequestApprovalResponse`

```ts
type CommandExecutionRequestApprovalResponse = {
  "decision": CommandExecutionApprovalDecision;
  [key: string]: unknown;
};
```

### `CommandExecutionSource`

```ts
type CommandExecutionSource = "agent" | "userShell" | "unifiedExecStartup" | "unifiedExecInteraction";
```

### `CommandExecutionStatus`

```ts
type CommandExecutionStatus = "inProgress" | "completed" | "failed" | "declined";
```

### `ConfigWarningNotification`

```ts
type ConfigWarningNotification = {
  // Optional extra guidance or error details.
  "details"?: string | null;
  // Optional path to the config file that triggered the warning.
  "path"?: string | null;
  // Optional range for the error location inside the config file.
  "range"?: TextRange | null;
  // Concise summary of the warning.
  "summary": string;
  [key: string]: unknown;
};
```

### `ConfigurationReasoning`

Reasoning settings interpreted by the backend for the routed model.

```ts
type ConfigurationReasoning = {
  "effort": ReasoningEffort;
  [key: string]: unknown;
};
```

### `ContentItem`

```ts
type ContentItem = { "text": string; "type": "input_text"; [key: string]: unknown; } | { "image_url": string; [key: string]: unknown; } | { "file_id": string; [key: string]: unknown; } | { "audio_url": string; "type": "input_audio"; [key: string]: unknown; } | { "annotations"?: Array<unknown> | null; "logprobs"?: Array<unknown> | null; "text": string; "type": "output_text"; [key: string]: unknown; };
```

### `ContextCompactedNotification`

Deprecated: Use `ContextCompaction` item type instead.

```ts
type ContextCompactedNotification = {
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `ConversationTextRole`

```ts
type ConversationTextRole = "user" | "developer" | "assistant";
```

### `CurrentTimeReadParams`

```ts
type CurrentTimeReadParams = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `CurrentTimeReadResponse`

```ts
type CurrentTimeReadResponse = {
  // Current time as whole Unix seconds. {"format":"int64"}
  "currentTimeAt": integer;
  [key: string]: unknown;
};
```

### `CyberAccessProgram`

Requested cyber treatment for an OpenAI model turn. Authorization and model-tier restrictions remain server-owned.

```ts
type CyberAccessProgram = "standard" | "daybreakBlue" | "daybreakRed";
```

### `DynamicToolCallOutputContentItem`

```ts
type DynamicToolCallOutputContentItem = { "text": string; "type": "inputText"; [key: string]: unknown; } | { "imageUrl": string; "type": "inputImage"; [key: string]: unknown; } | { "audioUrl": string; "type": "inputAudio"; [key: string]: unknown; };
```

### `DynamicToolCallParams`

```ts
type DynamicToolCallParams = {
  "arguments": unknown;
  "callId": string;
  "namespace"?: string | null;
  "threadId": string;
  "tool": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `DynamicToolCallResponse`

```ts
type DynamicToolCallResponse = {
  "contentItems": Array<DynamicToolCallOutputContentItem>;
  "success": boolean;
  [key: string]: unknown;
};
```

### `DynamicToolCallStatus`

```ts
type DynamicToolCallStatus = "inProgress" | "completed" | "failed";
```

### `DynamicToolNamespaceTool`

```ts
type DynamicToolNamespaceTool = { "deferLoading"?: boolean; "description": string; "inputSchema": unknown; "name": string; "type": "function"; [key: string]: unknown; };
```

### `DynamicToolSpec`

```ts
type DynamicToolSpec = { "deferLoading"?: boolean; "description": string; "inputSchema": unknown; "name": string; "type": "function"; [key: string]: unknown; } | { "description": string; "name": string; "tools": Array<DynamicToolNamespaceTool>; "type": "namespace"; [key: string]: unknown; };
```

### `EnvironmentAddParams`

```ts
type EnvironmentAddParams = {
  // Optional raw bearer token for executor authentication, including reconnects. Requires a secure transport or a loopback destination.
  "authBearerToken"?: string | null;
  // Optional WebSocket connection timeout. The server default applies when omitted. {"format":"uint64","minimum":0}
  "connectTimeoutMs"?: integer | null;
  "environmentId": string;
  "execServerUrl": string;
  // Required skills supplied by this environment, checked before model inference.
  "skills"?: EnvironmentSkillsParams | null;
  // Optional X-Request-ID for the direct WebSocket upgrade, including reconnects. Requires a secure transport or a loopback destination.
  "websocketRequestId"?: string | null;
  [key: string]: unknown;
};
```

### `EnvironmentAddResponse`

```ts
type EnvironmentAddResponse = { [key: string]: unknown; };
```

### `EnvironmentConnectionNotification`

```ts
type EnvironmentConnectionNotification = {
  "environmentId": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `EnvironmentInfoParams`

```ts
type EnvironmentInfoParams = {
  "environmentId": string;
  [key: string]: unknown;
};
```

### `EnvironmentInfoResponse`

```ts
type EnvironmentInfoResponse = {
  // Default working directory reported by the environment, as a canonical file URI.
  "cwd"?: PathUri | null;
  "shell": EnvironmentShellInfo;
  [key: string]: unknown;
};
```

### `EnvironmentShellInfo`

```ts
type EnvironmentShellInfo = {
  // Stable shell name, for example `zsh`, `bash`, `powershell`, `sh`, or `cmd`.
  "name": string;
  // Target-native shell executable path or command name.
  "path": string;
  [key: string]: unknown;
};
```

### `EnvironmentSkillsParams`

```ts
type EnvironmentSkillsParams = {
  // Exact catalog names that must be available from this environment.
  "required"?: Array<string> | null;
  [key: string]: unknown;
};
```

### `EnvironmentStatusKind`

Current status observed by app-server without starting or recovering an environment.

For a currently ready remote environment, app-server asks the existing exec-server connection for `environment/status` without allowing recovery.

```ts
type EnvironmentStatusKind = "ready" | "pending" | "disconnected" | "unknown";
```

### `EnvironmentStatusParams`

Parameters for reading the current status of one configured environment.

```ts
type EnvironmentStatusParams = {
  // Environment id to inspect.
  "environmentId": string;
  [key: string]: unknown;
};
```

### `EnvironmentStatusResponse`

Current status for the requested environment.

```ts
type EnvironmentStatusResponse = {
  // Human-readable detail for `disconnected` and `unknown`; omitted for other statuses.
  "error"?: string | null;
  // Current status observed without starting or recovering the environment.
  "status": EnvironmentStatusKind;
  [key: string]: unknown;
};
```

### `ErrorNotification`

```ts
type ErrorNotification = {
  "error": TurnError;
  "threadId": string;
  "turnId": string;
  "willRetry": boolean;
  [key: string]: unknown;
};
```

### `ExecCommandApprovalParams`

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

### `ExecCommandApprovalResponse`

```ts
type ExecCommandApprovalResponse = {
  "decision": ReviewDecision;
  [key: string]: unknown;
};
```

### `FileChange`

```ts
type FileChange = { "content": string; "type": "add"; [key: string]: unknown; } | { "content": string; "type": "delete"; [key: string]: unknown; } | { "move_path"?: string | null; "type": "update"; "unified_diff": string; [key: string]: unknown; };
```

### `FileChangeApprovalDecision`

```ts
type FileChangeApprovalDecision = "accept" | "acceptForSession" | "decline" | "cancel";
```

### `FileChangeOutputDeltaNotification`

Deprecated legacy notification for `apply_patch` textual output.

The server no longer emits this notification.

```ts
type FileChangeOutputDeltaNotification = {
  "delta": string;
  "itemId": string;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `FileChangePatchUpdatedNotification`

```ts
type FileChangePatchUpdatedNotification = {
  "changes": Array<FileUpdateChange>;
  "itemId": string;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `FileChangeRequestApprovalParams`

```ts
type FileChangeRequestApprovalParams = {
  // [UNSTABLE] When set, the agent is asking the user to allow writes under this root for the remainder of the session (unclear if this is honored today).
  "grantRoot"?: string | null;
  "itemId": string;
  // Optional explanatory reason (e.g. request for extra write access).
  "reason"?: string | null;
  // Unix timestamp (in milliseconds) when this approval request started. {"format":"int64"}
  "startedAtMs": integer;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `FileChangeRequestApprovalResponse`

```ts
type FileChangeRequestApprovalResponse = {
  "decision": FileChangeApprovalDecision;
  [key: string]: unknown;
};
```

### `FileSystemAccessMode`

```ts
type FileSystemAccessMode = "read" | "write" | "deny";
```

### `FileSystemPath`

```ts
type FileSystemPath = { "path": LegacyAppPathString; "type": "path"; [key: string]: unknown; } | { "pattern": string; "type": "glob_pattern"; [key: string]: unknown; } | { "type": "special"; "value": FileSystemSpecialPath; [key: string]: unknown; };
```

### `FileSystemSandboxEntry`

```ts
type FileSystemSandboxEntry = {
  "access": FileSystemAccessMode;
  "path": FileSystemPath;
  [key: string]: unknown;
};
```

### `FileSystemSpecialPath`

```ts
type FileSystemSpecialPath = { "kind": "root"; [key: string]: unknown; } | { "kind": "minimal"; [key: string]: unknown; } | { "kind": "project_roots"; "subpath"?: LegacyAppPathString | null; [key: string]: unknown; } | { "kind": "tmpdir"; [key: string]: unknown; } | { "kind": "slash_tmp"; [key: string]: unknown; } | { "kind": "unknown"; "path": string; "subpath"?: LegacyAppPathString | null; [key: string]: unknown; };
```

### `FileUpdateChange`

```ts
type FileUpdateChange = {
  "diff": string;
  "kind": PatchChangeKind;
  "path": string;
  [key: string]: unknown;
};
```

### `FunctionCallOutputBody`

```ts
type FunctionCallOutputBody = string | Array<FunctionCallOutputContentItem>;
```

### `FunctionCallOutputContentItem`

Responses API compatible content items that can be returned by a tool call. This is a subset of ContentItem with the types we support as function call outputs.

```ts
type FunctionCallOutputContentItem = { "text": string; "type": "input_text"; [key: string]: unknown; } | { "image_url": string; [key: string]: unknown; } | { "file_id": string; [key: string]: unknown; } | { "audio_url": string; "type": "input_audio"; [key: string]: unknown; } | { "encrypted_content": string; "type": "encrypted_content"; [key: string]: unknown; };
```

### `GitInfo`

```ts
type GitInfo = {
  "branch"?: string | null;
  "originUrl"?: string | null;
  "sha"?: string | null;
  [key: string]: unknown;
};
```

### `GrantedPermissionProfile`

```ts
type GrantedPermissionProfile = {
  "fileSystem"?: AdditionalFileSystemPermissions | null;
  "network"?: AdditionalNetworkPermissions | null;
  [key: string]: unknown;
};
```

### `GuardianApprovalReview`

[UNSTABLE] Temporary approval auto-review payload used by `item/autoApprovalReview/*` notifications. This shape is expected to change soon.

```ts
type GuardianApprovalReview = {
  "rationale"?: string | null;
  "riskLevel"?: GuardianRiskLevel | null;
  "status": GuardianApprovalReviewStatus;
  "userAuthorization"?: GuardianUserAuthorization | null;
  [key: string]: unknown;
};
```

### `GuardianApprovalReviewAction`

```ts
type GuardianApprovalReviewAction = { "command": string; "cwd": LegacyAppPathString; "source": GuardianCommandSource; "type": "command"; [key: string]: unknown; } | { "argv": Array<string>; "cwd": AbsolutePathBuf; "program": string; "source": GuardianCommandSource; "type": "execve"; [key: string]: unknown; } | { "approvalId": string; "cwd": LegacyAppPathString; "processId": string; "stdin": string; "type": "writeStdin"; [key: string]: unknown; } | { "cwd": LegacyAppPathString; "files": Array<LegacyAppPathString>; "type": "applyPatch"; [key: string]: unknown; } | { "host": string; "port": integer /* {"format":"uint16","minimum":0} */; "protocol": NetworkApprovalProtocol; "target": string; "type": "networkAccess"; [key: string]: unknown; } | { "connectorId"?: string | null; "connectorName"?: string | null; "server": string; "toolName": string; "toolTitle"?: string | null; "type": "mcpToolCall"; [key: string]: unknown; } | { "permissions": RequestPermissionProfile; "reason"?: string | null; "type": "requestPermissions"; [key: string]: unknown; };
```

### `GuardianApprovalReviewStatus`

[UNSTABLE] Lifecycle state for an approval auto-review.

```ts
type GuardianApprovalReviewStatus = "inProgress" | "approved" | "denied" | "timedOut" | "aborted";
```

### `GuardianCommandSource`

```ts
type GuardianCommandSource = "shell" | "unifiedExec";
```

### `GuardianRiskLevel`

[UNSTABLE] Risk level assigned by approval auto-review.

```ts
type GuardianRiskLevel = "low" | "medium" | "high" | "critical";
```

### `GuardianUserAuthorization`

[UNSTABLE] Authorization level assigned by approval auto-review.

```ts
type GuardianUserAuthorization = "unknown" | "low" | "medium" | "high";
```

### `HookPromptFragment`

```ts
type HookPromptFragment = {
  "hookRunId": string;
  "text": string;
  [key: string]: unknown;
};
```

### `ImageDetail`

```ts
type ImageDetail = "auto" | "low" | "high" | "original";
```

### `ImageGenerationFailure`

```ts
type ImageGenerationFailure = { "limitId": string; "resetsAt"?: integer | null /* {"format":"int64"} */; "type": "usageLimitExceeded"; [key: string]: unknown; };
```

### `InitializeCapabilities`

Client-declared capabilities negotiated during initialize.

```ts
type InitializeCapabilities = {
  // Opt into receiving experimental API methods and fields. {"default":false}
  "experimentalApi"?: boolean;
  // Use explicit gateway OAuth login instead of automatic browser authorization. Applies to this app-server's gateway runtime; later connections cannot undo it.
  "explicitGatewayOauth"?: boolean;
  // MCP extension settings declared by the app-server client. {"additionalProperties":true}
  "extensions"?: { [key: string]: unknown; } | null;
  // Legacy opt-in for the `openai/form` MCP extension.
  //
  // New clients should declare `openai/form` in [`Self::extensions`].
  "mcpServerOpenaiFormElicitation"?: boolean;
  // Exact notification method names that should be suppressed for this connection (for example `thread/started`).
  "optOutNotificationMethods"?: Array<string> | null;
  // Opt into `attestation/generate` requests for upstream `x-oai-attestation`. {"default":false}
  "requestAttestation"?: boolean;
  [key: string]: unknown;
};
```

### `InitializeParams`

```ts
type InitializeParams = {
  "capabilities"?: InitializeCapabilities | null;
  "clientInfo": ClientInfo;
  [key: string]: unknown;
};
```

### `InitializeResponse`

```ts
type InitializeResponse = {
  // Absolute path to the server's $CODEX_HOME directory.
  "codexHome": AbsolutePathBuf;
  // Platform family for the running app-server target, for example `"unix"` or `"windows"`.
  "platformFamily": string;
  // Operating system for the running app-server target, for example `"macos"`, `"linux"`, or `"windows"`.
  "platformOs": string;
  "userAgent": string;
  [key: string]: unknown;
};
```

### `InternalChatMessageMetadataPassthrough`

Internal Responses API passthrough metadata copied into underlying chat messages.

Responses API strongly types this payload. Do not modify it without first getting API approval and making the corresponding Responses API change.

```ts
type InternalChatMessageMetadataPassthrough = {
  "turn_id"?: string | null;
  [key: string]: unknown;
};
```

### `ItemCompletedNotification`

```ts
type ItemCompletedNotification = {
  // Unix timestamp (in milliseconds) when this item lifecycle completed. {"format":"int64"}
  "completedAtMs": integer;
  "item": ThreadItem;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `ItemGuardianApprovalReviewCompletedNotification`

[UNSTABLE] Temporary notification payload for approval auto-review. This shape is expected to change soon.

```ts
type ItemGuardianApprovalReviewCompletedNotification = {
  "action": GuardianApprovalReviewAction;
  // Unix timestamp (in milliseconds) when this review completed. {"format":"int64"}
  "completedAtMs": integer;
  "decisionSource": AutoReviewDecisionSource;
  "review": GuardianApprovalReview;
  // Stable identifier for this review.
  "reviewId": string;
  // Unix timestamp (in milliseconds) when this review started. {"format":"int64"}
  "startedAtMs": integer;
  // Identifier for the reviewed item or tool call when one exists.
  //
  // In most cases, one review maps to one target item. The exceptions are - execve reviews, where a single command may contain multiple execve calls to review (only possible when using the shell_zsh_fork feature) - stdin reviews, which refer to the existing parent command item and have a separate approval ID in the action payload - network policy reviews, where there is no target item
  //
  // A network call is triggered by a CommandExecution item, so having a target_item_id set to the CommandExecution item would be misleading because the review is about the network call, not the command execution. Therefore, target_item_id is set to None for network policy reviews.
  "targetItemId"?: string | null;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `ItemGuardianApprovalReviewStartedNotification`

[UNSTABLE] Temporary notification payload for approval auto-review. This shape is expected to change soon.

```ts
type ItemGuardianApprovalReviewStartedNotification = {
  "action": GuardianApprovalReviewAction;
  "review": GuardianApprovalReview;
  // Stable identifier for this review.
  "reviewId": string;
  // Unix timestamp (in milliseconds) when this review started. {"format":"int64"}
  "startedAtMs": integer;
  // Identifier for the reviewed item or tool call when one exists.
  //
  // In most cases, one review maps to one target item. The exceptions are - execve reviews, where a single command may contain multiple execve calls to review (only possible when using the shell_zsh_fork feature) - stdin reviews, which refer to the existing parent command item and have a separate approval ID in the action payload - network policy reviews, where there is no target item
  //
  // A network call is triggered by a CommandExecution item, so having a target_item_id set to the CommandExecution item would be misleading because the review is about the network call, not the command execution. Therefore, target_item_id is set to None for network policy reviews.
  "targetItemId"?: string | null;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `ItemStartedNotification`

```ts
type ItemStartedNotification = {
  "item": ThreadItem;
  // Unix timestamp (in milliseconds) when this item lifecycle started. {"format":"int64"}
  "startedAtMs": integer;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `LegacyAppPathString`

```ts
type LegacyAppPathString = string;
```

### `LocalShellAction`

```ts
type LocalShellAction = { "command": Array<string>; "env"?: { [key: string]: string; } | null /* {"additionalProperties":{"type":"string"}} */; "timeout_ms"?: integer | null /* {"format":"uint64","minimum":0} */; "type": "exec"; "user"?: string | null; "working_directory"?: string | null; [key: string]: unknown; };
```

### `LocalShellStatus`

```ts
type LocalShellStatus = "completed" | "in_progress" | "incomplete";
```

### `McpAppDisplayMode`

```ts
type McpAppDisplayMode = "inline" | "fullscreen";
```

### `McpAppUi`

UI resource and display preference for model invocations, captured from the tool descriptor.

```ts
type McpAppUi = {
  "preferredModelDisplayMode": McpAppDisplayMode;
  "resourceUri": string;
  [key: string]: unknown;
};
```

### `McpElicitationArrayType`

```ts
type McpElicitationArrayType = "array";
```

### `McpElicitationBooleanSchema`

```ts
type McpElicitationBooleanSchema = {
  "default"?: boolean | null;
  "description"?: string | null;
  "title"?: string | null;
  "type": McpElicitationBooleanType;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpElicitationBooleanType`

```ts
type McpElicitationBooleanType = "boolean";
```

### `McpElicitationConstOption`

```ts
type McpElicitationConstOption = {
  "const": string;
  "title": string;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpElicitationEnumSchema`

```ts
type McpElicitationEnumSchema = McpElicitationSingleSelectEnumSchema | McpElicitationMultiSelectEnumSchema | McpElicitationLegacyTitledEnumSchema;
```

### `McpElicitationLegacyTitledEnumSchema`

```ts
type McpElicitationLegacyTitledEnumSchema = {
  "default"?: string | null;
  "description"?: string | null;
  "enum": Array<string>;
  "enumNames"?: Array<string> | null;
  "title"?: string | null;
  "type": McpElicitationStringType;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpElicitationMultiSelectEnumSchema`

```ts
type McpElicitationMultiSelectEnumSchema = McpElicitationUntitledMultiSelectEnumSchema | McpElicitationTitledMultiSelectEnumSchema;
```

### `McpElicitationNumberSchema`

```ts
type McpElicitationNumberSchema = {
  // {"format":"double"}
  "default"?: number | null;
  "description"?: string | null;
  // {"format":"double"}
  "maximum"?: number | null;
  // {"format":"double"}
  "minimum"?: number | null;
  "title"?: string | null;
  "type": McpElicitationNumberType;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpElicitationNumberType`

```ts
type McpElicitationNumberType = "number" | "integer";
```

### `McpElicitationObjectType`

```ts
type McpElicitationObjectType = "object";
```

### `McpElicitationPrimitiveSchema`

```ts
type McpElicitationPrimitiveSchema = McpElicitationEnumSchema | McpElicitationStringSchema | McpElicitationNumberSchema | McpElicitationBooleanSchema;
```

### `McpElicitationSchema`

Typed form schema for MCP `elicitation/create` requests.

This matches the `requestedSchema` shape from the MCP 2025-11-25 `ElicitRequestFormParams` schema.

```ts
type McpElicitationSchema = {
  "$schema"?: string | null;
  // {"additionalProperties":{"$ref":"#/definitions/McpElicitationPrimitiveSchema"}}
  "properties": { [key: string]: McpElicitationPrimitiveSchema; };
  "required"?: Array<string> | null;
  "type": McpElicitationObjectType;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpElicitationSingleSelectEnumSchema`

```ts
type McpElicitationSingleSelectEnumSchema = McpElicitationUntitledSingleSelectEnumSchema | McpElicitationTitledSingleSelectEnumSchema;
```

### `McpElicitationStringFormat`

```ts
type McpElicitationStringFormat = "email" | "uri" | "date" | "date-time";
```

### `McpElicitationStringSchema`

```ts
type McpElicitationStringSchema = {
  "default"?: string | null;
  "description"?: string | null;
  "format"?: McpElicitationStringFormat | null;
  // {"format":"uint32","minimum":0}
  "maxLength"?: integer | null;
  // {"format":"uint32","minimum":0}
  "minLength"?: integer | null;
  "title"?: string | null;
  "type": McpElicitationStringType;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpElicitationStringType`

```ts
type McpElicitationStringType = "string";
```

### `McpElicitationTitledEnumItems`

```ts
type McpElicitationTitledEnumItems = {
  "anyOf": Array<McpElicitationConstOption>;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpElicitationTitledMultiSelectEnumSchema`

```ts
type McpElicitationTitledMultiSelectEnumSchema = {
  "default"?: Array<string> | null;
  "description"?: string | null;
  "items": McpElicitationTitledEnumItems;
  // {"format":"uint64","minimum":0}
  "maxItems"?: integer | null;
  // {"format":"uint64","minimum":0}
  "minItems"?: integer | null;
  "title"?: string | null;
  "type": McpElicitationArrayType;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpElicitationTitledSingleSelectEnumSchema`

```ts
type McpElicitationTitledSingleSelectEnumSchema = {
  "default"?: string | null;
  "description"?: string | null;
  "oneOf": Array<McpElicitationConstOption>;
  "title"?: string | null;
  "type": McpElicitationStringType;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpElicitationUntitledEnumItems`

```ts
type McpElicitationUntitledEnumItems = {
  "enum": Array<string>;
  "type": McpElicitationStringType;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpElicitationUntitledMultiSelectEnumSchema`

```ts
type McpElicitationUntitledMultiSelectEnumSchema = {
  "default"?: Array<string> | null;
  "description"?: string | null;
  "items": McpElicitationUntitledEnumItems;
  // {"format":"uint64","minimum":0}
  "maxItems"?: integer | null;
  // {"format":"uint64","minimum":0}
  "minItems"?: integer | null;
  "title"?: string | null;
  "type": McpElicitationArrayType;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpElicitationUntitledSingleSelectEnumSchema`

```ts
type McpElicitationUntitledSingleSelectEnumSchema = {
  "default"?: string | null;
  "description"?: string | null;
  "enum": Array<string>;
  "title"?: string | null;
  "type": McpElicitationStringType;
};
```

根约束／default：`{"additionalProperties":false}`。

### `McpServerElicitationAction`

```ts
type McpServerElicitationAction = "accept" | "decline" | "cancel";
```

### `McpServerElicitationRequestParams`

```ts
type McpServerElicitationRequestParams = {
  "serverName": string;
  "threadId": string;
  // Active Codex turn when this elicitation was observed, if app-server could correlate one.
  //
  // This is nullable because MCP models elicitation as a standalone server-to-client request identified by the MCP server request id. It may be triggered during a turn, but turn context is app-server correlation rather than part of the protocol identity of the elicitation itself.
  "turnId"?: string | null;
  [key: string]: unknown;
};
```

### `McpServerElicitationRequestResponse`

```ts
type McpServerElicitationRequestResponse = {
  // Optional client metadata for form-mode action handling.
  "_meta"?: unknown;
  "action": McpServerElicitationAction;
  // Structured user input for accepted elicitations, mirroring RMCP `CreateElicitationResult`.
  //
  // This is nullable because decline/cancel responses have no content.
  "content"?: unknown;
  [key: string]: unknown;
};
```

### `McpToolCallAppContext`

```ts
type McpToolCallAppContext = {
  "actionName"?: string | null;
  "appName"?: string | null;
  "connectorId": string;
  "linkId"?: string | null;
  "resourceUri"?: string | null;
  [key: string]: unknown;
};
```

### `McpToolCallError`

```ts
type McpToolCallError = {
  "message": string;
  [key: string]: unknown;
};
```

### `McpToolCallProgressNotification`

```ts
type McpToolCallProgressNotification = {
  "itemId": string;
  "message": string;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `McpToolCallResult`

```ts
type McpToolCallResult = {
  "_meta"?: unknown;
  "content": Array<unknown>;
  "structuredContent"?: unknown;
  [key: string]: unknown;
};
```

### `McpToolCallStatus`

```ts
type McpToolCallStatus = "inProgress" | "completed" | "failed";
```

### `MemoryCitation`

```ts
type MemoryCitation = {
  "entries": Array<MemoryCitationEntry>;
  "threadIds": Array<string>;
  [key: string]: unknown;
};
```

### `MemoryCitationEntry`

```ts
type MemoryCitationEntry = {
  // {"format":"uint32","minimum":0}
  "lineEnd": integer;
  // {"format":"uint32","minimum":0}
  "lineStart": integer;
  "note": string;
  "path": string;
  [key: string]: unknown;
};
```

### `MessagePhase`

Classifies assistant text as commentary, a partial answer, or a terminal answer.

Providers do not emit this consistently, so callers must treat `None` as "phase unknown" and keep compatibility behavior for legacy models.

```ts
type MessagePhase = "commentary" | "partial_answer" | "final_answer";
```

### `MisalignmentErrorDetails`

```ts
type MisalignmentErrorDetails = {
  // A substantive localized explanation is required before offering continuation.
  "detailedExplanation"?: string | null;
  // Open-ended classification; clients must accept categories added by Responses.
  "errorType"?: string | null;
  // Opaque server-issued block target. Presence alone does not enable target-based continuation.
  "reviewTarget"?: string | null;
  // Instruction to submit as the next turn's user input if continuation is confirmed.
  "steer"?: MisalignmentSteer | null;
  [key: string]: unknown;
};
```

### `MisalignmentSteer`

```ts
type MisalignmentSteer = {
  "message": string;
  [key: string]: unknown;
};
```

### `ModeKind`

Initial collaboration mode to use when the TUI starts.

```ts
type ModeKind = "plan" | "default";
```

### `MultiAgentMode`

Controls the effective multi-agent delegation instructions for a turn. `custom` means the configured mode hint defines the policy instead of a built-in policy.

```ts
type MultiAgentMode = "explicitRequestOnly" | "proactive" | { "custom": string; };
```

### `NetworkAccess`

```ts
type NetworkAccess = "restricted" | "enabled";
```

### `NetworkApprovalContext`

```ts
type NetworkApprovalContext = {
  "host": string;
  "protocol": NetworkApprovalProtocol;
  [key: string]: unknown;
};
```

### `NetworkApprovalProtocol`

```ts
type NetworkApprovalProtocol = "http" | "https" | "socks5Tcp" | "socks5Udp";
```

### `NetworkPolicyAmendment`

```ts
type NetworkPolicyAmendment = {
  "action": NetworkPolicyRuleAction;
  "host": string;
  [key: string]: unknown;
};
```

### `NetworkPolicyRuleAction`

```ts
type NetworkPolicyRuleAction = "allow" | "deny";
```

### `NonSteerableTurnKind`

```ts
type NonSteerableTurnKind = "review" | "compact";
```

### `ParsedCommand`

```ts
type ParsedCommand = { "cmd": string; "name": string; "path": string; "type": "read"; [key: string]: unknown; } | { "cmd": string; "path"?: string | null; "type": "list_files"; [key: string]: unknown; } | { "cmd": string; "path"?: string | null; "query"?: string | null; "type": "search"; [key: string]: unknown; } | { "cmd": string; "type": "unknown"; [key: string]: unknown; };
```

### `PatchApplyStatus`

```ts
type PatchApplyStatus = "inProgress" | "completed" | "failed" | "declined";
```

### `PatchChangeKind`

```ts
type PatchChangeKind = { "type": "add"; [key: string]: unknown; } | { "type": "delete"; [key: string]: unknown; } | { "move_path"?: string | null; "type": "update"; [key: string]: unknown; };
```

### `PathUri`

```ts
type PathUri = string;
```

### `PermissionGrantScope`

```ts
type PermissionGrantScope = "turn" | "session";
```

### `PermissionsRequestApprovalParams`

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

### `PermissionsRequestApprovalResponse`

```ts
type PermissionsRequestApprovalResponse = {
  "permissions": GrantedPermissionProfile;
  // {"default":"turn"}
  "scope"?: PermissionGrantScope;
  // Review every subsequent command in this turn before normal sandboxed execution.
  "strictAutoReview"?: boolean | null;
  [key: string]: unknown;
};
```

### `Personality`

Deprecated: `friendly` and `pragmatic` no longer select a style.

```ts
type Personality = "none" | "friendly" | "pragmatic";
```

### `PlanDeltaNotification`

EXPERIMENTAL - proposed plan streaming deltas for plan items. Clients should not assume concatenated deltas match the completed plan item content.

```ts
type PlanDeltaNotification = {
  "delta": string;
  "itemId": string;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `Project`

```ts
type Project = {
  // {"format":"int64"}
  "createdAt": integer;
  "id": string;
  // {"additionalProperties":{"type":"string"}}
  "metadata": { [key: string]: string; };
  "name": string;
  // {"format":"int64"}
  "position": integer;
  // Newest non-archived member thread's recency, in Unix seconds; null when none exist. {"format":"int64"}
  "recencyAt"?: integer | null;
  "roots": Array<ProjectRoot>;
  // {"format":"int64"}
  "updatedAt": integer;
  [key: string]: unknown;
};
```

### `ProjectCreateParams`

```ts
type ProjectCreateParams = {
  "idempotencyKey": string;
  // {"additionalProperties":{"type":"string"}}
  "metadata"?: { [key: string]: string; } | null;
  "name": string;
  "roots": Array<ProjectRoot>;
  [key: string]: unknown;
};
```

### `ProjectCreateResponse`

```ts
type ProjectCreateResponse = {
  "project": Project;
  [key: string]: unknown;
};
```

### `ProjectDeleteParams`

```ts
type ProjectDeleteParams = {
  "projectId": string;
  [key: string]: unknown;
};
```

### `ProjectDeleteResponse`

```ts
type ProjectDeleteResponse = { [key: string]: unknown; };
```

### `ProjectImportParams`

```ts
type ProjectImportParams = {
  "idempotencyKey": string;
  // {"additionalProperties":{"type":"string"}}
  "metadata"?: { [key: string]: string; } | null;
  "name": string;
  "roots": Array<ProjectRoot>;
  "threads"?: Array<string> | null;
  [key: string]: unknown;
};
```

### `ProjectImportResponse`

```ts
type ProjectImportResponse = {
  "project": Project;
  [key: string]: unknown;
};
```

### `ProjectListParams`

```ts
type ProjectListParams = {
  "cursor"?: string | null;
  // {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  // Requires sortKey. Defaults to asc for position and desc for recencyAt.
  "sortDirection"?: SortDirection | null;
  // Defaults to position. Recency sorting always places empty projects last.
  "sortKey"?: ProjectSortKey | null;
  [key: string]: unknown;
};
```

### `ProjectListResponse`

```ts
type ProjectListResponse = {
  "data": Array<Project>;
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ProjectMoveParams`

```ts
type ProjectMoveParams = {
  "beforeProjectId"?: string | null;
  "projectId": string;
  [key: string]: unknown;
};
```

### `ProjectMoveResponse`

```ts
type ProjectMoveResponse = { [key: string]: unknown; };
```

### `ProjectReadParams`

```ts
type ProjectReadParams = {
  "projectId": string;
  [key: string]: unknown;
};
```

### `ProjectReadResponse`

```ts
type ProjectReadResponse = {
  "project": Project;
  [key: string]: unknown;
};
```

### `ProjectRoot`

```ts
type ProjectRoot = {
  "path": AbsolutePathBuf;
  [key: string]: unknown;
};
```

### `ProjectSortKey`

```ts
type ProjectSortKey = "position" | "recencyAt";
```

### `ProjectUpdateParams`

```ts
type ProjectUpdateParams = {
  // {"additionalProperties":{"type":"string"}}
  "metadata"?: { [key: string]: string; } | null;
  "name"?: string | null;
  "projectId": string;
  "roots"?: Array<ProjectRoot> | null;
  [key: string]: unknown;
};
```

### `ProjectUpdateResponse`

```ts
type ProjectUpdateResponse = {
  "project": Project;
  [key: string]: unknown;
};
```

### `QueuedSubmission`

```ts
type QueuedSubmission = {
  "clientUserMessageId": string;
  "id": string;
  "input": Array<UserInput>;
  [key: string]: unknown;
};
```

### `RealtimeConversationVersion`

```ts
type RealtimeConversationVersion = "v1" | "v2" | "v3";
```

### `RealtimeOutputModality`

```ts
type RealtimeOutputModality = "text" | "audio";
```

### `RealtimeVoice`

```ts
type RealtimeVoice = "alloy" | "arbor" | "ash" | "aube" | "ballad" | "breeze" | "bubbie" | "cedar" | "coral" | "cove" | "echo" | "ember" | "haetsal" | "hanul" | "himari" | "juniper" | "leher" | "maple" | "marin" | "miko" | "neer" | "porto" | "rindo" | "rio" | "rivage" | "sage" | "selva" | "shimmer" | "sol" | "sonna" | "spruce" | "tinta" | "vale" | "verse" | "viola";
```

### `RealtimeVoicesList`

```ts
type RealtimeVoicesList = {
  "defaultV1": RealtimeVoice;
  "defaultV2": RealtimeVoice;
  "v1": Array<RealtimeVoice>;
  "v2": Array<RealtimeVoice>;
  // {"default":[]}
  "v3"?: Array<RealtimeVoice>;
  [key: string]: unknown;
};
```

### `ReasoningEffort`

A non-empty reasoning effort value advertised by the model.

```ts
type ReasoningEffort = string;
```

根约束／default：`{"minLength":1}`。

### `ReasoningItemContent`

```ts
type ReasoningItemContent = { "text": string; "type": "reasoning_text"; [key: string]: unknown; } | { "text": string; "type": "text"; [key: string]: unknown; };
```

### `ReasoningItemReasoningSummary`

```ts
type ReasoningItemReasoningSummary = { "text": string; "type": "summary_text"; [key: string]: unknown; };
```

### `ReasoningSummary`

A summary of the reasoning performed by the model. This can be useful for debugging and understanding the model's reasoning process. See https://platform.openai.com/docs/guides/reasoning?api-mode=responses#reasoning-summaries

```ts
type ReasoningSummary = "auto" | "concise" | "detailed" | "none";
```

### `ReasoningSummaryPartAddedNotification`

```ts
type ReasoningSummaryPartAddedNotification = {
  "itemId": string;
  // {"format":"int64"}
  "summaryIndex": integer;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `ReasoningSummaryTextDeltaNotification`

```ts
type ReasoningSummaryTextDeltaNotification = {
  "delta": string;
  "itemId": string;
  // {"format":"int64"}
  "summaryIndex": integer;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `ReasoningTextDeltaNotification`

```ts
type ReasoningTextDeltaNotification = {
  // {"format":"int64"}
  "contentIndex": integer;
  "delta": string;
  "itemId": string;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `RequestId`

```ts
type RequestId = string | integer;
```

### `RequestPermissionProfile`

```ts
type RequestPermissionProfile = {
  "fileSystem"?: AdditionalFileSystemPermissions | null;
  "network"?: AdditionalNetworkPermissions | null;
};
```

根约束／default：`{"additionalProperties":false}`。

### `ResponseItem`

```ts
type ResponseItem = { "id"?: string | null; "role": string; "tools": Array<unknown>; "type": "additional_tools"; [key: string]: unknown; } | { "content": Array<ContentItem>; "encrypted_content"?: string | null; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "phase"?: MessagePhase | null; "role": string; "status"?: string | null; "type": "message"; [key: string]: unknown; } | { "author": string; "content": Array<AgentMessageInputContent>; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "recipient": string; "type": "agent_message"; [key: string]: unknown; } | { "content"?: Array<ReasoningItemContent> | null /* {"default":null} */; "encrypted_content"?: string | null; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "summary": Array<ReasoningItemReasoningSummary>; "type": "reasoning"; [key: string]: unknown; } | { "action": LocalShellAction; "call_id"?: string | null; "encrypted_content"?: string | null; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "status": LocalShellStatus; "type": "local_shell_call"; [key: string]: unknown; } | { "arguments": string; "call_id": string; "encrypted_content"?: string | null; "encrypted_function_args"?: Array<string> | null; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "name": string; "namespace"?: string | null; "status"?: string | null; "type": "function_call"; [key: string]: unknown; } | { "arguments": unknown; "call_id"?: string | null; "encrypted_content"?: string | null; "execution": string; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "status"?: string | null; "type": "tool_search_call"; [key: string]: unknown; } | { "call_id"?: string | null; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "name"?: string | null; "namespace"?: string | null; "output": FunctionCallOutputBody; "type": "function_call_output"; [key: string]: unknown; } | { "call_id": string; "encrypted_content"?: string | null; "id"?: string | null; "input": string; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "name": string; "namespace"?: string | null; "status"?: string | null; "type": "custom_tool_call"; [key: string]: unknown; } | { "call_id": string; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "name"?: string | null; "output": FunctionCallOutputBody; "type": "custom_tool_call_output"; [key: string]: unknown; } | { "call_id"?: string | null; "execution": string; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "status": string; "tools": Array<unknown>; "type": "tool_search_output"; [key: string]: unknown; } | { "action"?: ResponsesApiWebSearchAction | null; "encrypted_content"?: string | null; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "status"?: string | null; "type": "web_search_call"; [key: string]: unknown; } | { "encrypted_content"?: string | null; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "result": string; "revised_prompt"?: string | null; "status": string; "type": "image_generation_call"; [key: string]: unknown; } | { "encrypted_content": string; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "type": "compaction"; [key: string]: unknown; } | { "reasoning": ConfigurationReasoning; "type": "configuration_update"; [key: string]: unknown; } | { "type": "compaction_trigger"; [key: string]: unknown; } | { "encrypted_content"?: string | null; "id"?: string | null; "internal_chat_message_metadata_passthrough"?: InternalChatMessageMetadataPassthrough | null; "type": "context_compaction"; [key: string]: unknown; } | { "type": "other"; [key: string]: unknown; };
```

### `ResponsesApiWebSearchAction`

```ts
type ResponsesApiWebSearchAction = { "queries"?: Array<string> | null; "query"?: string | null; "type": "search"; [key: string]: unknown; } | { "type": "open_page"; "url"?: string | null; [key: string]: unknown; } | { "pattern"?: string | null; "type": "find_in_page"; "url"?: string | null; [key: string]: unknown; } | { "type": "other"; [key: string]: unknown; };
```

### `ReviewDecision`

User's decision in response to an ExecApprovalRequest.

```ts
type ReviewDecision = "approved" | { "approved_execpolicy_amendment": { "proposed_execpolicy_amendment": Array<string>; [key: string]: unknown; }; } | "approved_for_session" | "approved_mcp_policy_amendment" | { "network_policy_amendment": { "network_policy_amendment": NetworkPolicyAmendment; [key: string]: unknown; }; } | { "denied": { "rejection": string; [key: string]: unknown; }; } | "timed_out" | "abort";
```

### `ReviewDelivery`

```ts
type ReviewDelivery = "inline" | "detached";
```

### `ReviewStartParams`

```ts
type ReviewStartParams = {
  // Where to run the review: inline (default) on the current thread or detached on a new thread (returned in `reviewThreadId`). Detached delivery is deprecated and emits `deprecationNotice`. Use `thread/start` followed by an inline review for a separate review thread. {"default":null}
  "delivery"?: ReviewDelivery | null;
  "target": ReviewTarget;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ReviewStartResponse`

```ts
type ReviewStartResponse = {
  // Identifies the thread where the review runs.
  //
  // For inline reviews, this is the original thread id. For detached reviews, this is the id of the new review thread.
  "reviewThreadId": string;
  "turn": Turn;
  [key: string]: unknown;
};
```

### `ReviewTarget`

```ts
type ReviewTarget = { "type": "uncommittedChanges"; [key: string]: unknown; } | { "branch": string; "type": "baseBranch"; [key: string]: unknown; } | { "sha": string; "title"?: string | null; "type": "commit"; [key: string]: unknown; } | { "instructions": string; "type": "custom"; [key: string]: unknown; };
```

### `SandboxMode`

```ts
type SandboxMode = "read-only" | "workspace-write" | "danger-full-access";
```

### `SandboxPolicy`

```ts
type SandboxPolicy = { "type": "dangerFullAccess"; [key: string]: unknown; } | { "networkAccess"?: boolean /* {"default":false} */; "type": "readOnly"; [key: string]: unknown; } | { "networkAccess"?: NetworkAccess /* {"default":"restricted"} */; "type": "externalSandbox"; [key: string]: unknown; } | { "excludeSlashTmp"?: boolean /* {"default":false} */; "excludeTmpdirEnvVar"?: boolean /* {"default":false} */; "networkAccess"?: boolean /* {"default":false} */; "type": "workspaceWrite"; "writableRoots"?: Array<AbsolutePathBuf> /* {"default":[]} */; [key: string]: unknown; };
```

### `SelectedCapabilityRoot`

A user-selected root that can expose one or more runtime capabilities.

```ts
type SelectedCapabilityRoot = {
  // Stable identifier supplied by the capability selection platform.
  "id": string;
  // Where the selected root can be resolved.
  "location": CapabilityRootLocation;
  [key: string]: unknown;
};
```

### `ServerRequestResolvedNotification`

```ts
type ServerRequestResolvedNotification = {
  "requestId": RequestId;
  "threadId": string;
  [key: string]: unknown;
};
```

### `SessionSource`

```ts
type SessionSource = "cli" | "vscode" | "exec" | "appServer" | "unknown" | { "custom": string; } | { "subAgent": SubAgentSource; };
```

### `Settings`

Settings for a collaboration mode.

```ts
type Settings = {
  "developer_instructions"?: string | null;
  "model": string;
  "reasoning_effort"?: ReasoningEffort | null;
  [key: string]: unknown;
};
```

### `SortDirection`

```ts
type SortDirection = "asc" | "desc";
```

### `SubAgentActivityKind`

```ts
type SubAgentActivityKind = "started" | "interacted" | "interrupted" | "completed";
```

### `SubAgentSource`

```ts
type SubAgentSource = "review" | "compact" | "memory_consolidation" | { "thread_spawn": { "agent_nickname"?: string | null /* {"default":null} */; "agent_path"?: AgentPath | null /* {"default":null} */; "agent_role"?: string | null /* {"default":null} */; "depth": integer /* {"format":"int32"} */; "parent_thread_id": ThreadId; [key: string]: unknown; }; } | { "other": string; };
```

### `TerminalInteractionNotification`

```ts
type TerminalInteractionNotification = {
  "itemId": string;
  "processId": string;
  "stdin": string;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `TextElement`

```ts
type TextElement = {
  // Byte range in the parent `text` buffer that this element occupies.
  "byteRange": ByteRange;
  // Optional human-readable placeholder for the element, displayed in the UI.
  "placeholder"?: string | null;
  [key: string]: unknown;
};
```

### `TextPosition`

```ts
type TextPosition = {
  // 1-based column number (in Unicode scalar values). {"format":"uint","minimum":0}
  "column": integer;
  // 1-based line number. {"format":"uint","minimum":0}
  "line": integer;
  [key: string]: unknown;
};
```

### `TextRange`

```ts
type TextRange = {
  "end": TextPosition;
  "start": TextPosition;
  [key: string]: unknown;
};
```

### `Thread`

```ts
type Thread = {
  // Optional random unique nickname assigned to an AgentControl-spawned sub-agent.
  "agentNickname"?: string | null;
  // Optional role (agent_role) assigned to an AgentControl-spawned sub-agent.
  "agentRole"?: string | null;
  // Whether the app server accepts direct turn input for this loaded thread. `None` means the capability is unavailable, such as for an unloaded stored thread.
  "canAcceptDirectInput"?: boolean | null;
  // Version of the CLI that created the thread.
  "cliVersion": string;
  // Unix timestamp (in seconds) when the thread was created. {"format":"int64"}
  "createdAt": integer;
  // Working directory captured for the thread.
  "cwd": AbsolutePathBuf;
  // Saved Daybreak choice, independent of turn execution. Null if unset.
  "daybreakEnabled"?: boolean | null;
  // Current environments for a loaded thread, in priority order, primary first. `null` means the thread is not loaded or the server does not expose its selection. An empty list means no environments are selected. This does not report connection status. {"default":null}
  "environments"?: Array<ThreadEnvironment> | null;
  // Whether the thread is ephemeral and should not be materialized on disk.
  "ephemeral": boolean;
  // Optional implementation-specific thread data.
  "extra"?: ThreadExtra | null;
  // Source thread id when this thread was created by forking another thread.
  "forkedFromId"?: string | null;
  // Optional Git metadata captured when the thread was created.
  "gitInfo"?: GitInfo | null;
  // Persisted thread history contract selected when this thread was created. {"default":"legacy"}
  "historyMode"?: ThreadHistoryMode;
  // Identifier for this thread. Codex-generated thread IDs are UUIDv7.
  "id": string;
  // Current configured model when loaded, otherwise the latest persisted model. Null when unavailable. This is not per-turn execution telemetry.
  "model"?: string | null;
  // Model provider used for this thread (for example, 'openai').
  "modelProvider": string;
  // Optional user-facing thread title.
  "name"?: string | null;
  // Originator recorded when the thread was created, independent of its current client or executor. Null when the recorded originator is unavailable.
  "originator"?: string | null;
  // The ID of the parent thread. This will only be set if this thread is a subagent.
  "parentThreadId"?: string | null;
  // [UNSTABLE] Path to the thread on disk.
  "path"?: string | null;
  // Usually the first user message in the thread, if available.
  "preview": string;
  // Canonical project assignment owned by app-server, if any.
  "projectId": string | null;
  // Current configured reasoning effort when loaded, otherwise the latest persisted effort. Null when unset or unavailable. This is not per-turn execution telemetry.
  "reasoningEffort"?: ReasoningEffort | null;
  // Unix timestamp (in seconds) used for thread recency ordering. {"format":"int64"}
  "recencyAt"?: integer | null;
  // The independently persisted section selected for this thread, if any. {"default":null}
  "section"?: ThreadSection | null;
  // Unix timestamp in seconds when the thread entered its current section. {"format":"int64","default":null}
  "sectionEnteredAt"?: integer | null;
  // Session id shared by threads that belong to the same session tree.
  "sessionId": string;
  // Origin of the thread (CLI, VSCode, codex exec, codex app-server, etc.).
  "source": SessionSource;
  // Current runtime status for the thread.
  "status": ThreadStatus;
  // Optional analytics source classification for this thread.
  "threadSource"?: ThreadSource | null;
  // Only populated on `thread/resume`, `thread/fork`, and `thread/read` (when `includeTurns` is true) responses. For all other responses and notifications returning a Thread, the turns field will be an empty list.
  "turns": Array<Turn>;
  // Unix timestamp (in seconds) when the thread was last updated. {"format":"int64"}
  "updatedAt": integer;
  [key: string]: unknown;
};
```

### `ThreadActiveFlag`

```ts
type ThreadActiveFlag = "waitingOnApproval" | "waitingOnUserInput";
```

### `ThreadApproveGuardianDeniedActionParams`

```ts
type ThreadApproveGuardianDeniedActionParams = {
  // Serialized `codex_protocol::protocol::GuardianAssessmentEvent`.
  "event": unknown;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadApproveGuardianDeniedActionResponse`

```ts
type ThreadApproveGuardianDeniedActionResponse = { [key: string]: unknown; };
```

### `ThreadArchiveParams`

```ts
type ThreadArchiveParams = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadArchiveResponse`

```ts
type ThreadArchiveResponse = { [key: string]: unknown; };
```

### `ThreadArchivedNotification`

```ts
type ThreadArchivedNotification = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadAttachment`

An independently persisted attachment associated with a thread.

```ts
type ThreadAttachment = {
  "attachmentType": string;
  // {"format":"int64"}
  "createdAt": integer;
  "id": string;
  "identityKey": string;
  "payload": unknown;
  [key: string]: unknown;
};
```

### `ThreadAttachmentAddOutcome`

Result of attempting to associate an attachment with a thread.

```ts
type ThreadAttachmentAddOutcome = "created" | "existing";
```

### `ThreadAttachmentAddParams`

Parameters for creating or locating an attachment on its owning thread.

```ts
type ThreadAttachmentAddParams = {
  "attachmentType": string;
  "identityKey": string;
  "payload": unknown;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadAttachmentAddResponse`

The created or existing attachment.

```ts
type ThreadAttachmentAddResponse = {
  "attachment": ThreadAttachment;
  "outcome": ThreadAttachmentAddOutcome;
  [key: string]: unknown;
};
```

### `ThreadAttachmentListParams`

Parameters for listing attachments from one thread.

```ts
type ThreadAttachmentListParams = {
  "cursor"?: string | null;
  // {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadAttachmentListResponse`

One page of attachments associated with the requested thread.

```ts
type ThreadAttachmentListResponse = {
  "data": Array<ThreadAttachment>;
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadAttachmentOperation`

The persisted attachment change represented by a notification.

```ts
type ThreadAttachmentOperation = "created" | "deleted";
```

### `ThreadAttachmentOwner`

A thread that currently owns an attachment with the requested identity.

```ts
type ThreadAttachmentOwner = {
  // Whether the owning thread is archived, not whether it is currently executing a turn.
  "archived": boolean;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadAttachmentOwnerListParams`

Parameters for reverse lookup by attachment identity within this server's store.

```ts
type ThreadAttachmentOwnerListParams = {
  // Omitted or null returns all matches; false returns non-archived threads only.
  "archived"?: boolean | null;
  "attachmentType": string;
  "cursor"?: string | null;
  "identityKey": string;
  // {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  [key: string]: unknown;
};
```

### `ThreadAttachmentOwnerListResponse`

One page of matching owners, including threads without their own user messages.

```ts
type ThreadAttachmentOwnerListResponse = {
  "data": Array<ThreadAttachmentOwner>;
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadAttachmentRemoveParams`

Parameters for deleting an attachment by its stable thread-local identity.

```ts
type ThreadAttachmentRemoveParams = {
  "attachmentType": string;
  "identityKey": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadAttachmentRemoveResponse`

Successful deletion does not return additional attachment data.

```ts
type ThreadAttachmentRemoveResponse = { [key: string]: unknown; };
```

### `ThreadAttachmentUpdatedNotification`

Notification published after a thread attachment is created or deleted.

```ts
type ThreadAttachmentUpdatedNotification = {
  "attachmentId": string;
  "attachmentType": string;
  "identityKey": string;
  "operation": ThreadAttachmentOperation;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadBackgroundTerminal`

```ts
type ThreadBackgroundTerminal = {
  "command": string;
  // {"format":"double"}
  "cpuPercent"?: number | null;
  "cwd": LegacyAppPathString;
  "itemId": string;
  // {"format":"uint32","minimum":0}
  "osPid"?: integer | null;
  "processId": string;
  // {"format":"uint64","minimum":0}
  "rssKb"?: integer | null;
  [key: string]: unknown;
};
```

### `ThreadBackgroundTerminalsCleanParams`

```ts
type ThreadBackgroundTerminalsCleanParams = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadBackgroundTerminalsCleanResponse`

```ts
type ThreadBackgroundTerminalsCleanResponse = { [key: string]: unknown; };
```

### `ThreadBackgroundTerminalsListParams`

```ts
type ThreadBackgroundTerminalsListParams = {
  // Opaque pagination cursor returned by a previous call.
  "cursor"?: string | null;
  // Optional page size. {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadBackgroundTerminalsListResponse`

```ts
type ThreadBackgroundTerminalsListResponse = {
  "data": Array<ThreadBackgroundTerminal>;
  // Opaque cursor to pass to the next call to continue after the last item. If None, there are no more items to return.
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadBackgroundTerminalsTerminateParams`

```ts
type ThreadBackgroundTerminalsTerminateParams = {
  "processId": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadBackgroundTerminalsTerminateResponse`

```ts
type ThreadBackgroundTerminalsTerminateResponse = {
  "terminated": boolean;
  [key: string]: unknown;
};
```

### `ThreadClosedNotification`

```ts
type ThreadClosedNotification = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadCompactStartParams`

```ts
type ThreadCompactStartParams = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadCompactStartResponse`

```ts
type ThreadCompactStartResponse = { [key: string]: unknown; };
```

### `ThreadDecrementElicitationParams`

Parameters for `thread/decrement_elicitation`.

```ts
type ThreadDecrementElicitationParams = {
  // Thread whose out-of-band elicitation counter should be decremented.
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadDecrementElicitationResponse`

Response for `thread/decrement_elicitation`.

```ts
type ThreadDecrementElicitationResponse = {
  // Current out-of-band elicitation count after the decrement. {"format":"int64"}
  "count": integer;
  // Whether timeout accounting remains paused after applying the decrement.
  "paused": boolean;
  [key: string]: unknown;
};
```

### `ThreadDeleteParams`

```ts
type ThreadDeleteParams = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadDeleteResponse`

```ts
type ThreadDeleteResponse = { [key: string]: unknown; };
```

### `ThreadDeletedNotification`

```ts
type ThreadDeletedNotification = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadEnvironment`

An environment selected by a loaded thread, independent of connection status.

```ts
type ThreadEnvironment = {
  "cwd": LegacyAppPathString;
  "environmentId": string;
  "runtimeWorkspaceRoots": Array<LegacyAppPathString>;
  [key: string]: unknown;
};
```

### `ThreadExtra`

Extra app-server data for a thread.

```ts
type ThreadExtra = { [key: string]: unknown; };
```

### `ThreadForkParams`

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
  // Start from the loaded parent's effective config, tools, environments, and persisted history to maximize prompt-cache reuse. Requires a loaded, persisted parent and `ephemeral: true`. Enables `features.reasoning_effort_override` on the fork. Cannot be combined with configuration overrides, `path`, `lastTurnId`, or `beforeTurnId`.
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

### `ThreadForkResponse`

```ts
type ThreadForkResponse = {
  // Named or implicit built-in profile that produced the active permissions, when known. {"default":null}
  "activePermissionProfile"?: ActivePermissionProfile | null;
  "approvalPolicy": AskForApproval;
  // Reviewer currently used for approval requests on this thread.
  "approvalsReviewer": ApprovalsReviewer;
  "cwd": AbsolutePathBuf;
  // Saved list of disabled plugin IDs. Does not yet filter plugin capabilities. {"default":[]}
  "disabledPluginIds"?: Array<string>;
  // Environment-native paths to instruction source files currently loaded for this thread. {"default":[]}
  "instructionSources"?: Array<LegacyAppPathString>;
  "model": string;
  "modelProvider": string;
  // @deprecated Always `explicitRequestOnly`. Use `reasoningEffort` for Ultra behavior. {"default":"explicitRequestOnly"}
  "multiAgentMode"?: MultiAgentMode;
  "reasoningEffort"?: ReasoningEffort | null;
  // Thread-scoped runtime workspace roots used to materialize `:workspace_roots`. {"default":[]}
  "runtimeWorkspaceRoots"?: Array<AbsolutePathBuf>;
  // Legacy sandbox policy retained for compatibility. Experimental clients should prefer `activePermissionProfile` for profile provenance.
  "sandbox": SandboxPolicy;
  "serviceTier"?: string | null;
  "thread": Thread;
  [key: string]: unknown;
};
```

### `ThreadGoal`

```ts
type ThreadGoal = {
  // {"format":"int64"}
  "createdAt": integer;
  "objective": string;
  "status": ThreadGoalStatus;
  "threadId": string;
  // {"format":"int64"}
  "timeUsedSeconds": integer;
  // {"format":"int64"}
  "tokenBudget"?: integer | null;
  // {"format":"int64"}
  "tokensUsed": integer;
  // {"format":"int64"}
  "updatedAt": integer;
  [key: string]: unknown;
};
```

### `ThreadGoalClearParams`

```ts
type ThreadGoalClearParams = {
  // Missing provenance does not supply user authorization.
  "origin"?: ThreadGoalMutationOrigin | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadGoalClearResponse`

```ts
type ThreadGoalClearResponse = {
  "cleared": boolean;
  [key: string]: unknown;
};
```

### `ThreadGoalClearedNotification`

```ts
type ThreadGoalClearedNotification = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadGoalGetParams`

```ts
type ThreadGoalGetParams = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadGoalGetResponse`

```ts
type ThreadGoalGetResponse = {
  "goal"?: ThreadGoal | null;
  [key: string]: unknown;
};
```

### `ThreadGoalMutationOrigin`

Distinguishes explicit user actions from automatic goal lifecycle mutations.

```ts
type ThreadGoalMutationOrigin = "user" | "automatic";
```

### `ThreadGoalSetParams`

```ts
type ThreadGoalSetParams = {
  "objective"?: string | null;
  // Missing provenance does not supply user authorization.
  "origin"?: ThreadGoalMutationOrigin | null;
  "status"?: ThreadGoalStatus | null;
  "threadId": string;
  // {"format":"int64"}
  "tokenBudget"?: integer | null;
  [key: string]: unknown;
};
```

### `ThreadGoalSetResponse`

```ts
type ThreadGoalSetResponse = {
  "goal": ThreadGoal;
  [key: string]: unknown;
};
```

### `ThreadGoalStatus`

```ts
type ThreadGoalStatus = "active" | "paused" | "blocked" | "usageLimited" | "budgetLimited" | "complete";
```

### `ThreadGoalUpdatedNotification`

```ts
type ThreadGoalUpdatedNotification = {
  "goal": ThreadGoal;
  "threadId": string;
  "turnId"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadHistoryMode`

```ts
type ThreadHistoryMode = "legacy" | "paginated";
```

### `ThreadId`

```ts
type ThreadId = string;
```

### `ThreadIncrementElicitationParams`

Parameters for `thread/increment_elicitation`.

```ts
type ThreadIncrementElicitationParams = {
  // Thread whose out-of-band elicitation counter should be incremented.
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadIncrementElicitationResponse`

Response for `thread/increment_elicitation`.

```ts
type ThreadIncrementElicitationResponse = {
  // Current out-of-band elicitation count after the increment. {"format":"int64"}
  "count": integer;
  // Whether timeout accounting is paused after applying the increment.
  "paused": boolean;
  [key: string]: unknown;
};
```

### `ThreadInjectItemsParams`

```ts
type ThreadInjectItemsParams = {
  // Raw Responses API items to append to the thread's model-visible history.
  "items": Array<unknown>;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadInjectItemsResponse`

```ts
type ThreadInjectItemsResponse = { [key: string]: unknown; };
```

### `ThreadItem`

```ts
type ThreadItem = { "clientId"?: string | null; "content": Array<UserInput>; "id": string; "type": "userMessage"; [key: string]: unknown; } | { "fragments": Array<HookPromptFragment>; "id": string; "type": "hookPrompt"; [key: string]: unknown; } | { "delivery"?: AgentMessageDelivery | null /* {"default":null} */; "id": string; "memoryCitation"?: MemoryCitation | null /* {"default":null} */; "phase"?: MessagePhase | null /* {"default":null} */; "questions"?: Array<AsyncUserInputQuestion> | null /* {"default":null} */; "text": string; "type": "agentMessage"; [key: string]: unknown; } | { "id": string; "name": string; "namespace"?: string | null; "output": FunctionCallOutputBody; "type": "functionCallOutput"; [key: string]: unknown; } | { "id": string; "text": string; "type": "plan"; [key: string]: unknown; } | { "content"?: Array<string> /* {"default":[]} */; "id": string; "summary"?: Array<string> /* {"default":[]} */; "type": "reasoning"; [key: string]: unknown; } | { "aggregatedOutput"?: string | null; "command": string; "commandActions": Array<CommandAction>; "cwd": LegacyAppPathString; "durationMs"?: integer | null /* {"format":"int64"} */; "exitCode"?: integer | null /* {"format":"int32"} */; "id": string; "pluginId"?: string | null /* {"default":null} */; "processId"?: string | null; "scriptPath"?: string | null /* {"default":null} */; "source"?: CommandExecutionSource /* {"default":"agent"} */; "status": CommandExecutionStatus; "type": "commandExecution"; [key: string]: unknown; } | { "changes": Array<FileUpdateChange>; "id": string; "status": PatchApplyStatus; "type": "fileChange"; [key: string]: unknown; } | { "appContext"?: McpToolCallAppContext | null; "arguments": unknown; "durationMs"?: integer | null /* {"format":"int64"} */; "error"?: McpToolCallError | null; "id": string; "mcpAppResourceUri"?: string | null; "mcpAppUi"?: McpAppUi | null; "pluginId"?: string | null; "readOnlyHint"?: boolean | null; "result"?: McpToolCallResult | null; "server": string; "status": McpToolCallStatus; "tool": string; "type": "mcpToolCall"; [key: string]: unknown; } | { "arguments": unknown; "contentItems"?: Array<DynamicToolCallOutputContentItem> | null; "durationMs"?: integer | null /* {"format":"int64"} */; "id": string; "namespace"?: string | null; "status": DynamicToolCallStatus; "success"?: boolean | null; "tool": string; "type": "dynamicToolCall"; [key: string]: unknown; } | { "agentsStates": { [key: string]: CollabAgentState; } /* {"additionalProperties":{"$ref":"#/definitions/CollabAgentState"}} */; "id": string; "model"?: string | null; "prompt"?: string | null; "reasoningEffort"?: ReasoningEffort | null; "receiverThreadIds": Array<string>; "senderThreadId": string; "status": CollabAgentToolCallStatus; "tool": CollabAgentTool; "type": "collabAgentToolCall"; [key: string]: unknown; } | { "agentPath": string; "agentThreadId": string; "id": string; "kind": SubAgentActivityKind; "model"?: string | null; "reasoningEffort"?: ReasoningEffort | null; "type": "subAgentActivity"; [key: string]: unknown; } | { "action"?: WebSearchAction | null; "id": string; "query": string; "results"?: Array<unknown> | null /* {"default":null} */; "type": "webSearch"; [key: string]: unknown; } | { "id": string; "path": LegacyAppPathString; "type": "imageView"; [key: string]: unknown; } | { "durationMs": integer /* {"format":"uint64","minimum":0} */; "id": string; "type": "sleep"; [key: string]: unknown; } | { "failure"?: ImageGenerationFailure | null /* {"default":null} */; "id": string; "result": string; "revisedPrompt"?: string | null; "savedPath"?: AbsolutePathBuf | null; "status": string; "transparentBackground"?: boolean | null /* {"default":null} */; "type": "imageGeneration"; [key: string]: unknown; } | { "id": string; "review": string; "type": "enteredReviewMode"; [key: string]: unknown; } | { "id": string; "review": string; "type": "exitedReviewMode"; [key: string]: unknown; } | { "id": string; "type": "contextCompaction"; [key: string]: unknown; };
```

### `ThreadItemEntry`

```ts
type ThreadItemEntry = {
  // Unix timestamp (milliseconds) when the item completed, if recorded by the producer. {"format":"int64"}
  "completedAtMs"?: integer | null;
  "item": ThreadItem;
  // Unix timestamp (milliseconds) when the item started, if recorded by the producer. {"format":"int64"}
  "startedAtMs"?: integer | null;
  // Turn containing this item.
  "turnId": string;
  [key: string]: unknown;
};
```

### `ThreadItemsListAnchor`

An exclusive item position within the requested visible turn.

```ts
type ThreadItemsListAnchor = { "itemId": string; "type": "item"; [key: string]: unknown; };
```

### `ThreadItemsListCursor`

Starting position for an item-history page.

```ts
type ThreadItemsListCursor = string | ThreadItemsListAnchor;
```

### `ThreadItemsListParams`

```ts
type ThreadItemsListParams = {
  // Opaque continuation cursor or an exclusive item anchor in the requested visible turn. An item anchor requires a non-empty `turnId`; ascending (the default) returns items after it, and descending returns items before it. Continue with the returned string cursor.
  "cursor"?: ThreadItemsListCursor | null;
  // Optional item page size. {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  // Optional item pagination direction; defaults to ascending.
  "sortDirection"?: SortDirection | null;
  "threadId": string;
  // Optional turn id to filter by. When omitted, returns items across the thread.
  "turnId"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadItemsListResponse`

```ts
type ThreadItemsListResponse = {
  // Opaque cursor to pass as `cursor` when reversing `sortDirection`. This is only populated when the page contains at least one item.
  "backwardsCursor"?: string | null;
  "data": Array<ThreadItemEntry>;
  // Opaque cursor to pass to the next call to continue after the last item. if None, there are no more items to return.
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadItemsReadParams`

EXPERIMENTAL - retrieve a bounded set of persisted items from one turn.

```ts
type ThreadItemsReadParams = {
  // Item IDs to retrieve. Supply 1 to 100 IDs.
  "itemIds": Array<string>;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `ThreadItemsReadResponse`

EXPERIMENTAL - persisted items returned in canonical stored order.

```ts
type ThreadItemsReadResponse = {
  "data": Array<ThreadItemEntry>;
  [key: string]: unknown;
};
```

### `ThreadListCwdFilter`

```ts
type ThreadListCwdFilter = string | Array<string>;
```

### `ThreadListParams`

```ts
type ThreadListParams = {
  // Optional ancestor thread filter. Returns spawned descendants at any depth, excluding the ancestor itself. Mutually exclusive with `parentThreadId`.
  "ancestorThreadId"?: string | null;
  // Optional archived filter; when set to true, only archived threads are returned. If false or null, only non-archived threads are returned.
  "archived"?: boolean | null;
  // Opaque pagination cursor returned by a previous call.
  "cursor"?: string | null;
  // Optional cwd filter or filters; when set, only threads whose session cwd exactly matches one of these paths are returned.
  "cwd"?: ThreadListCwdFilter | null;
  // Thread IDs to exclude before applying the result limit. Up to 100 entries; invalid IDs or a larger list are rejected, never truncated. Send the same exclusions on each page. Omitted, null, or empty means no exclusions.
  "excludedThreadIds"?: Array<string> | null;
  // Optional page size; defaults to a reasonable server-side value. {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  // Optional provider filter; when set, only sessions recorded under these providers are returned. When present but empty, includes all providers.
  "modelProviders"?: Array<string> | null;
  // Optional originator allowlist, matching any supplied value exactly. Supported by hosted backends only; the local app-server rejects a nonempty list. Omitted or empty lists leave originators unrestricted.
  "originators"?: Array<string> | null;
  // Optional direct parent thread filter. Mutually exclusive with `ancestorThreadId`.
  "parentThreadId"?: string | null;
  // Omit to include every project, set to null for unassigned threads, or provide a project ID to return only threads in that project.
  "projectId"?: string | null;
  // Optional substring filter for the extracted thread title.
  "searchTerm"?: string | null;
  // Omit to include every section, set to `null` for unsectioned threads, or provide a section ID to return only threads in that section.
  "sectionId"?: string | null;
  // Optional sort direction; defaults to descending (newest first).
  "sortDirection"?: SortDirection | null;
  // Optional sort key; defaults to created_at.
  "sortKey"?: ThreadSortKey | null;
  // Optional source filter; when set, only sessions from these source kinds are returned. When omitted or empty, defaults to interactive sources.
  "sourceKinds"?: Array<ThreadSourceKind> | null;
  // If true, return from the state DB without scanning JSONL rollouts to repair thread metadata. Omitted or false preserves scan-and-repair behavior.
  "useStateDbOnly"?: boolean;
  [key: string]: unknown;
};
```

### `ThreadListResponse`

```ts
type ThreadListResponse = {
  // Opaque cursor to pass as `cursor` when reversing `sortDirection`. This is only populated when the page contains at least one thread. Use it with the opposite `sortDirection`; for timestamp sorts it anchors at the start of the page timestamp so same-second updates are not skipped.
  "backwardsCursor"?: string | null;
  "data": Array<Thread>;
  // Opaque cursor to pass to the next call to continue after the last item. if None, there are no more items to return.
  "nextCursor"?: string | null;
  // Local receipts for eligible threads on this page, keyed by thread ID. Null means durable read state is unavailable; an absent key means that row is ineligible. {"additionalProperties":{"$ref":"#/definitions/ThreadReadState"}}
  "readStates"?: { [key: string]: ThreadReadState; } | null;
  [key: string]: unknown;
};
```

### `ThreadLoadedListParams`

```ts
type ThreadLoadedListParams = {
  // Opaque pagination cursor returned by a previous call.
  "cursor"?: string | null;
  // Optional page size; defaults to no limit. {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  [key: string]: unknown;
};
```

### `ThreadLoadedListResponse`

```ts
type ThreadLoadedListResponse = {
  // Thread ids for sessions currently loaded in memory.
  "data": Array<string>;
  // Opaque cursor to pass to the next call to continue after the last item. if None, there are no more items to return.
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadMemoryMode`

```ts
type ThreadMemoryMode = "enabled" | "disabled";
```

### `ThreadMemoryModeSetParams`

```ts
type ThreadMemoryModeSetParams = {
  "mode": ThreadMemoryMode;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadMemoryModeSetResponse`

```ts
type ThreadMemoryModeSetResponse = { [key: string]: unknown; };
```

### `ThreadMetadataGitInfoUpdateParams`

```ts
type ThreadMetadataGitInfoUpdateParams = {
  // Omit to leave the stored branch unchanged, set to `null` to clear it, or provide a non-empty string to replace it.
  "branch"?: string | null;
  // Omit to leave the stored origin URL unchanged, set to `null` to clear it, or provide a non-empty string to replace it.
  "originUrl"?: string | null;
  // Omit to leave the stored commit unchanged, set to `null` to clear it, or provide a non-empty string to replace it.
  "sha"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadMetadataUpdateParams`

```ts
type ThreadMetadataUpdateParams = {
  // Save the client's Daybreak choice for this persistent thread. Omitted or null leaves it unchanged. This does not select a turn's `cyberAccessProgram` or grant access.
  "daybreakEnabled"?: boolean | null;
  // Patch the stored Git metadata for this thread. Omit a field to leave it unchanged, set it to `null` to clear it, or provide a string to replace the stored value.
  "gitInfo"?: ThreadMetadataGitInfoUpdateParams | null;
  // Omit to leave the project unchanged, use an empty string to clear it, or provide an existing project ID to assign it.
  "projectId"?: string | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadMetadataUpdateResponse`

```ts
type ThreadMetadataUpdateResponse = {
  "thread": Thread;
  [key: string]: unknown;
};
```

### `ThreadNameUpdatedNotification`

```ts
type ThreadNameUpdatedNotification = {
  "threadId": string;
  "threadName"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadPredictionRequestParams`

```ts
type ThreadPredictionRequestParams = {
  "sourceTurnId": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadPredictionRequestResponse`

```ts
type ThreadPredictionRequestResponse = { [key: string]: unknown; };
```

### `ThreadPredictionResult`

```ts
type ThreadPredictionResult = { "text"?: string | null; "type": "completed"; [key: string]: unknown; } | { "type": "failed"; [key: string]: unknown; };
```

### `ThreadPredictionUpdatedNotification`

```ts
type ThreadPredictionUpdatedNotification = {
  "result": ThreadPredictionResult;
  "sourceTurnId": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadProjectUpdatedNotification`

```ts
type ThreadProjectUpdatedNotification = {
  "projectId": string | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadQueueAddParams`

```ts
type ThreadQueueAddParams = {
  "clientUserMessageId": string;
  "input": Array<UserInput>;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadQueueAddResponse`

```ts
type ThreadQueueAddResponse = {
  "queuedSubmission": QueuedSubmission;
  [key: string]: unknown;
};
```

### `ThreadQueueChangedNotification`

```ts
type ThreadQueueChangedNotification = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadQueueDeleteParams`

```ts
type ThreadQueueDeleteParams = {
  "queuedSubmissionId": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadQueueDeleteResponse`

```ts
type ThreadQueueDeleteResponse = {
  "deleted": boolean;
  [key: string]: unknown;
};
```

### `ThreadQueueListParams`

```ts
type ThreadQueueListParams = {
  // Opaque pagination cursor returned by a previous call.
  "cursor"?: string | null;
  // Optional page size; defaults to the standard thread-list page size. {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadQueueListResponse`

```ts
type ThreadQueueListResponse = {
  "data": Array<QueuedSubmission>;
  // Opaque cursor for the next page, or `null` when no submissions remain.
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadQueueReorderParams`

```ts
type ThreadQueueReorderParams = {
  "queuedSubmissionIds": Array<string>;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadQueueReorderResponse`

```ts
type ThreadQueueReorderResponse = { [key: string]: unknown; };
```

### `ThreadQueueStartParams`

```ts
type ThreadQueueStartParams = {
  "queuedSubmissionId"?: string | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadQueueStartResponse`

```ts
type ThreadQueueStartResponse = {
  "turn": Turn;
  [key: string]: unknown;
};
```

### `ThreadQueueUpdateParams`

```ts
type ThreadQueueUpdateParams = {
  "input": Array<UserInput>;
  "queuedSubmissionId": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadQueueUpdateResponse`

```ts
type ThreadQueueUpdateResponse = {
  "queuedSubmission": QueuedSubmission;
  [key: string]: unknown;
};
```

### `ThreadReadParams`

```ts
type ThreadReadParams = {
  // When true, include turns and their items from rollout history. Full-history hydration is deprecated for paginated threads; prefer a metadata-only read and page with `thread/turns/list` and `thread/items/list`.
  "includeTurns"?: boolean;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadReadResponse`

```ts
type ThreadReadResponse = {
  // Local receipt. Null means this thread's durable read state is unavailable.
  "readState"?: ThreadReadState | null;
  "thread": Thread;
  [key: string]: unknown;
};
```

### `ThreadReadState`

The first unread position in a durable local thread. A null position means read. The opaque revision guards edits against activity or marks the caller has not seen.

```ts
type ThreadReadState = {
  "firstUnread"?: ThreadUnreadPosition | null;
  "revision": string;
  [key: string]: unknown;
};
```

### `ThreadReadStateChangedNotification`

```ts
type ThreadReadStateChangedNotification = {
  "readState": ThreadReadState;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadReadStateOperation`

```ts
type ThreadReadStateOperation = { "type": "read"; [key: string]: unknown; } | { "type": "unread"; [key: string]: unknown; };
```

### `ThreadReadStateUpdateParams`

```ts
type ThreadReadStateUpdateParams = {
  // Revision of the row or transcript actually seen. Conflicts require a fresh user action.
  "expectedRevision": string;
  "operation": ThreadReadStateOperation;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadReadStateUpdateResponse`

```ts
type ThreadReadStateUpdateResponse = {
  "readState": ThreadReadState;
  [key: string]: unknown;
};
```

### `ThreadRealtimeAppendAudioParams`

EXPERIMENTAL - append audio input to thread realtime.

```ts
type ThreadRealtimeAppendAudioParams = {
  "audio": ThreadRealtimeAudioChunk;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeAppendAudioResponse`

EXPERIMENTAL - response for appending realtime audio input.

```ts
type ThreadRealtimeAppendAudioResponse = { [key: string]: unknown; };
```

### `ThreadRealtimeAppendSpeechParams`

EXPERIMENTAL - append speakable text to thread realtime.

```ts
type ThreadRealtimeAppendSpeechParams = {
  "text": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeAppendSpeechResponse`

EXPERIMENTAL - response for appending realtime speech.

```ts
type ThreadRealtimeAppendSpeechResponse = { [key: string]: unknown; };
```

### `ThreadRealtimeAppendTextParams`

EXPERIMENTAL - append text input to thread realtime.

```ts
type ThreadRealtimeAppendTextParams = {
  // {"default":"user"}
  "role"?: ConversationTextRole;
  "text": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeAppendTextResponse`

EXPERIMENTAL - response for appending realtime text input.

```ts
type ThreadRealtimeAppendTextResponse = { [key: string]: unknown; };
```

### `ThreadRealtimeAudioChunk`

EXPERIMENTAL - thread realtime audio chunk.

```ts
type ThreadRealtimeAudioChunk = {
  "data": string;
  "itemId"?: string | null;
  // {"format":"uint16","minimum":0}
  "numChannels": integer;
  // {"format":"uint32","minimum":0}
  "sampleRate": integer;
  // {"format":"uint32","minimum":0}
  "samplesPerChannel"?: integer | null;
  [key: string]: unknown;
};
```

### `ThreadRealtimeBemItemPresentation`

EXPERIMENTAL - how an existing agent item appears in a realtime conversation.

```ts
type ThreadRealtimeBemItemPresentation = { "type": "wholeItem"; [key: string]: unknown; } | { "type": "inlineMarkdown"; [key: string]: unknown; } | { "index": integer /* {"format":"uint32","minimum":0} */; "type": "inlineVisualization"; [key: string]: unknown; };
```

### `ThreadRealtimeClosedNotification`

EXPERIMENTAL - emitted when thread realtime transport closes.

```ts
type ThreadRealtimeClosedNotification = {
  "reason"?: string | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeErrorNotification`

EXPERIMENTAL - emitted when thread realtime encounters an error.

```ts
type ThreadRealtimeErrorNotification = {
  "message": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeInitialItem`

EXPERIMENTAL - role-bearing text item included when a realtime V3 session starts.

```ts
type ThreadRealtimeInitialItem = {
  "role": ConversationTextRole;
  "text": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeItem`

EXPERIMENTAL - a thread-scoped realtime item in the canonical timeline.

```ts
type ThreadRealtimeItem = {
  "id": string;
  "realtimeSessionId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeItemAddedNotification`

EXPERIMENTAL - raw non-audio thread realtime item emitted by the backend.

```ts
type ThreadRealtimeItemAddedNotification = {
  "item": unknown;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeItemCompletedNotification`

EXPERIMENTAL - a realtime timeline item published after canonical commit.

```ts
type ThreadRealtimeItemCompletedNotification = {
  "item": ThreadRealtimeItem;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeItemStartedNotification`

EXPERIMENTAL - a realtime timeline item started before its content streams.

```ts
type ThreadRealtimeItemStartedNotification = {
  "item": ThreadRealtimeItem;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeItemTranscriptDeltaNotification`

EXPERIMENTAL - text appended to an active realtime transcript item.

```ts
type ThreadRealtimeItemTranscriptDeltaNotification = {
  "delta": string;
  "itemId": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeListVoicesParams`

EXPERIMENTAL - list voices supported by thread realtime.

```ts
type ThreadRealtimeListVoicesParams = { [key: string]: unknown; };
```

### `ThreadRealtimeListVoicesResponse`

EXPERIMENTAL - response for listing supported realtime voices.

```ts
type ThreadRealtimeListVoicesResponse = {
  "voices": RealtimeVoicesList;
  [key: string]: unknown;
};
```

### `ThreadRealtimeOutputAudioDeltaNotification`

EXPERIMENTAL - streamed output audio emitted by thread realtime.

```ts
type ThreadRealtimeOutputAudioDeltaNotification = {
  "audio": ThreadRealtimeAudioChunk;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeSdpNotification`

EXPERIMENTAL - emitted with the remote SDP for a WebRTC realtime session.

```ts
type ThreadRealtimeSdpNotification = {
  "sdp": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeSessionOutcome`

```ts
type ThreadRealtimeSessionOutcome = "ended" | "failed";
```

### `ThreadRealtimeStartParams`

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
  [key: string]: unknown;
};
```

### `ThreadRealtimeStartResponse`

EXPERIMENTAL - response for starting thread realtime.

```ts
type ThreadRealtimeStartResponse = { [key: string]: unknown; };
```

### `ThreadRealtimeStartTransport`

EXPERIMENTAL - transport used by thread realtime.

```ts
type ThreadRealtimeStartTransport = { "type": "websocket"; [key: string]: unknown; } | { "sdp": string; "type": "webrtc"; [key: string]: unknown; } | { "callId": string; "type": "existingCall"; [key: string]: unknown; };
```

### `ThreadRealtimeStartedNotification`

EXPERIMENTAL - emitted when thread realtime startup is accepted.

```ts
type ThreadRealtimeStartedNotification = {
  "realtimeSessionId"?: string | null;
  "threadId": string;
  "version": RealtimeConversationVersion;
  [key: string]: unknown;
};
```

### `ThreadRealtimeStopParams`

EXPERIMENTAL - stop thread realtime.

```ts
type ThreadRealtimeStopParams = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeStopResponse`

EXPERIMENTAL - response for stopping thread realtime.

```ts
type ThreadRealtimeStopResponse = { [key: string]: unknown; };
```

### `ThreadRealtimeTranscriptDeltaNotification`

EXPERIMENTAL - flat transcript delta emitted whenever realtime transcript text changes.

```ts
type ThreadRealtimeTranscriptDeltaNotification = {
  // Live transcript delta from the realtime event.
  "delta": string;
  "role": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeTranscriptDoneNotification`

EXPERIMENTAL - final transcript text emitted when realtime completes a transcript part.

```ts
type ThreadRealtimeTranscriptDoneNotification = {
  "role": string;
  // Final complete text for the transcript part.
  "text": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRealtimeTranscriptRole`

```ts
type ThreadRealtimeTranscriptRole = "user" | "assistant";
```

### `ThreadResumeInitialTurnsPageParams`

```ts
type ThreadResumeInitialTurnsPageParams = {
  // How much item detail to include for each returned turn; defaults to summary.
  "itemsView"?: TurnItemsView | null;
  // Optional turn page size. {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  // Optional turn pagination direction; defaults to descending.
  "sortDirection"?: SortDirection | null;
  [key: string]: unknown;
};
```

### `ThreadResumeParams`

There are three ways to resume a thread: 1. By thread_id: load the thread from disk by thread_id and resume it. 2. By history: instantiate the thread from memory and resume it. 3. By path: load the thread from disk by path and resume it.

For non-running threads, the precedence is: history > non-empty path > thread_id. If using history or a non-empty path for a non-running thread, the thread_id param will be ignored.

If thread_id identifies a running thread, app-server rejoins that thread and treats a non-empty path as a consistency check against the active rollout path. Empty string path values are treated as absent.

Prefer using thread_id whenever possible.

```ts
type ThreadResumeParams = {
  "approvalPolicy"?: AskForApproval | null;
  // Override where approval requests are routed for review on this thread and subsequent turns.
  "approvalsReviewer"?: ApprovalsReviewer | null;
  "baseInstructions"?: string | null;
  // {"additionalProperties":true}
  "config"?: { [key: string]: unknown; } | null;
  "cwd"?: string | null;
  "developerInstructions"?: string | null;
  // When true, return only thread metadata and live-resume state without populating `thread.turns`. This is useful when the client plans to call `thread/turns/list` immediately after resuming. Full-history hydration is deprecated for paginated threads; use this with `thread/turns/list` and `thread/items/list` instead.
  "excludeTurns"?: boolean;
  // [UNSTABLE] FOR CODEX CLOUD - DO NOT USE. If specified, the thread will be resumed with the provided history instead of loaded from disk.
  "history"?: Array<ResponseItem> | null;
  // When present, include a `thread/turns/list` page in the resume response so clients can bootstrap recent turns without a second request.
  "initialTurnsPage"?: ThreadResumeInitialTurnsPageParams | null;
  // Configuration overrides for the resumed thread, if any.
  "model"?: string | null;
  "modelProvider"?: string | null;
  // [UNSTABLE] Specify the rollout path to resume from. If specified for a non-running thread, the thread_id param will be ignored. If thread_id identifies a running thread, the path must match the active rollout path. {"default":null}
  "path"?: string | null;
  // Named profile id for the resumed thread. Cannot be combined with `sandbox`.
  "permissions"?: string | null;
  // @deprecated `friendly` and `pragmatic` no longer select a style. Changing this does not rewrite the thread's existing instructions.
  "personality"?: Personality | null;
  // Replace the thread's runtime workspace roots. Paths must be absolute.
  "runtimeWorkspaceRoots"?: Array<AbsolutePathBuf> | null;
  "sandbox"?: SandboxMode | null;
  "serviceTier"?: string | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadResumeResponse`

```ts
type ThreadResumeResponse = {
  // Named or implicit built-in profile that produced the active permissions, when known. {"default":null}
  "activePermissionProfile"?: ActivePermissionProfile | null;
  "approvalPolicy": AskForApproval;
  // Reviewer currently used for approval requests on this thread.
  "approvalsReviewer": ApprovalsReviewer;
  // Effective collaboration mode. Absent when resuming from an older server.
  "collaborationMode"?: CollaborationMode | null;
  "cwd": AbsolutePathBuf;
  // Saved list of disabled plugin IDs. Does not yet filter plugin capabilities. {"default":[]}
  "disabledPluginIds"?: Array<string>;
  // `thread/turns/list` page returned when requested by `initialTurnsPage`. {"default":null}
  "initialTurnsPage"?: TurnsPage | null;
  // Environment-native paths to instruction source files currently loaded for this thread. {"default":[]}
  "instructionSources"?: Array<LegacyAppPathString>;
  // Opaque cursor for hydrating paginated items backwards.
  //
  // Pass this as `cursor` to `thread/items/list` with `sortDirection: "desc"`. The first page includes the item identified by the cursor. {"default":null}
  "itemsBackwardsCursor"?: string | null;
  "model": string;
  "modelProvider": string;
  // @deprecated Always `explicitRequestOnly`. Use `reasoningEffort` for Ultra behavior. {"default":"explicitRequestOnly"}
  "multiAgentMode"?: MultiAgentMode;
  "reasoningEffort"?: ReasoningEffort | null;
  // Thread-scoped runtime workspace roots used to materialize `:workspace_roots`. {"default":[]}
  "runtimeWorkspaceRoots"?: Array<AbsolutePathBuf>;
  // Legacy sandbox policy retained for compatibility. Experimental clients should prefer `activePermissionProfile` for profile provenance.
  "sandbox": SandboxPolicy;
  "serviceTier"?: string | null;
  "thread": Thread;
  // Opaque cursor for hydrating paginated turns backwards.
  //
  // Pass this as `cursor` to `thread/turns/list` with `sortDirection: "desc"`. The first page includes the turn identified by the cursor. {"default":null}
  "turnsBackwardsCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadRevertParams`

Replace a paginated thread's durable history with the prefix before one turn.

This only changes persisted conversation history. It does not revert local file changes.

```ts
type ThreadRevertParams = {
  // Turn excluded from the replacement history, together with every later turn.
  "beforeTurnId": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadRevertResponse`

```ts
type ThreadRevertResponse = {
  // Opaque cursor for hydrating paginated items backwards.
  //
  // Pass this as `cursor` to `thread/items/list` with `sortDirection: "desc"`. The first page includes the item identified by the cursor.
  "itemsBackwardsCursor"?: string | null;
  // Updated loaded thread metadata. `turns` is always empty; hydrate retained history through `thread/turns/list`.
  "thread": Thread;
  // Opaque cursor for hydrating paginated turns backwards.
  //
  // Pass this as `cursor` to `thread/turns/list` with `sortDirection: "desc"`. The first page includes the turn identified by the cursor.
  "turnsBackwardsCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadRevertedNotification`

```ts
type ThreadRevertedNotification = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadSearchOccurrence`

One visible message occurrence returned by [`ThreadSearchOccurrencesResponse`].

```ts
type ThreadSearchOccurrence = {
  "itemId": string;
  "snippet": string;
  // Match range within `snippet`, in UTF-16 code units.
  "snippetMatchRange": ThreadSearchTextRange;
  // Opaque inclusive cursor accepted by `thread/turns/list` for this turn.
  "turnCursor": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `ThreadSearchOccurrencesParams`

Parameters for searching visible message occurrences within one paginated thread.

```ts
type ThreadSearchOccurrencesParams = {
  // Opaque cursor returned by a previous call for the same thread and search term.
  "cursor"?: string | null;
  // Optional occurrence page size. {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  // Case-insensitive literal substring to find in visible user messages and both partial and final assistant answers.
  "searchTerm": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadSearchOccurrencesResponse`

```ts
type ThreadSearchOccurrencesResponse = {
  // Occurrences in chronological message order.
  "data": Array<ThreadSearchOccurrence>;
  // Opaque cursor to continue after the last returned occurrence.
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadSearchParams`

```ts
type ThreadSearchParams = {
  // Optional archived filter; when set to true, only archived threads are returned. If false or null, only non-archived threads are returned.
  "archived"?: boolean | null;
  // Opaque pagination cursor returned by a previous call.
  "cursor"?: string | null;
  // Optional page size; defaults to a reasonable server-side value. {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  // Required substring/full-text query for thread search.
  "searchTerm": string;
  // Optional sort direction; defaults to descending (newest first).
  "sortDirection"?: SortDirection | null;
  // Optional sort key; defaults to created_at.
  "sortKey"?: ThreadSearchSortKey | null;
  // Optional source filter; when set, only sessions from these source kinds are returned. When omitted or empty, defaults to interactive sources.
  "sourceKinds"?: Array<ThreadSourceKind> | null;
  [key: string]: unknown;
};
```

### `ThreadSearchResponse`

```ts
type ThreadSearchResponse = {
  // Opaque cursor to pass as `cursor` when reversing `sortDirection`. This is only populated when the page contains at least one thread. Use it with the opposite `sortDirection`; for timestamp sorts it anchors at the start of the page timestamp so same-second updates are not skipped.
  "backwardsCursor"?: string | null;
  "data": Array<ThreadSearchResult>;
  // Opaque cursor to pass to the next call to continue after the last item. if None, there are no more items to return.
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadSearchResult`

```ts
type ThreadSearchResult = {
  "snippet": string;
  "thread": Thread;
  [key: string]: unknown;
};
```

### `ThreadSearchSortKey`

```ts
type ThreadSearchSortKey = "created_at" | "updated_at" | "recency_at";
```

### `ThreadSearchTextRange`

UTF-16 code-unit range within `snippet`.

```ts
type ThreadSearchTextRange = {
  // Exclusive UTF-16 code-unit offset. {"format":"uint32","minimum":0}
  "end": integer;
  // Inclusive UTF-16 code-unit offset. {"format":"uint32","minimum":0}
  "start": integer;
  [key: string]: unknown;
};
```

### `ThreadSection`

An independently persisted, user-visible thread section.

```ts
type ThreadSection = {
  // Optional appearance synchronized across clients. {"default":null}
  "appearance"?: ThreadSectionAppearance | null;
  // Opaque UUIDv7 identity that remains stable when the section is renamed.
  "id": string;
  // The current user-visible section name.
  "name": string;
  [key: string]: unknown;
};
```

### `ThreadSectionAppearance`

Extensible visual presentation for a custom thread section.

```ts
type ThreadSectionAppearance = {
  "color"?: string | null;
  "icon"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadSectionCreateParams`

Parameters for creating an independently persisted thread section.

```ts
type ThreadSectionCreateParams = {
  // {"default":null}
  "appearance"?: ThreadSectionAppearance | null;
  // The user-visible name of the section.
  "name": string;
  [key: string]: unknown;
};
```

### `ThreadSectionCreateResponse`

The independently persisted section created by the server.

```ts
type ThreadSectionCreateResponse = {
  "section": ThreadSection;
  [key: string]: unknown;
};
```

### `ThreadSectionDeleteParams`

Parameters for deleting an independently persisted thread section.

```ts
type ThreadSectionDeleteParams = {
  // The stable, server-generated identity of the section to delete.
  "sectionId": string;
  [key: string]: unknown;
};
```

### `ThreadSectionDeleteResponse`

Successful deletion does not return additional section data.

```ts
type ThreadSectionDeleteResponse = { [key: string]: unknown; };
```

### `ThreadSectionListParams`

Parameters for listing independently persisted thread sections.

```ts
type ThreadSectionListParams = {
  // Opaque pagination cursor returned by a previous call.
  "cursor"?: string | null;
  // Maximum number of sections to return. {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  [key: string]: unknown;
};
```

### `ThreadSectionListResponse`

One page of independently persisted thread sections.

```ts
type ThreadSectionListResponse = {
  "data": Array<ThreadSection>;
  // Opaque cursor for the next page, or `null` when no sections remain.
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadSectionMoveParams`

Parameters for moving a thread within a server-owned section ordering.

```ts
type ThreadSectionMoveParams = {
  // Existing thread to insert before; omission or null appends to the section.
  "beforeThreadId"?: string | null;
  // Destination section, or `null` to remove the thread from its section.
  "sectionId": string | null;
  // Thread to move into, within, or out of a section.
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadSectionMoveResponse`

```ts
type ThreadSectionMoveResponse = { [key: string]: unknown; };
```

### `ThreadSectionUpdateParams`

Parameters for updating an independently persisted thread section.

```ts
type ThreadSectionUpdateParams = {
  // Omit to preserve appearance, use `null` to clear it, or provide a replacement.
  "appearance"?: ThreadSectionAppearance | null;
  // The updated user-visible name of the section.
  "name": string;
  // The stable, server-generated identity of the section to update.
  "sectionId": string;
  [key: string]: unknown;
};
```

### `ThreadSectionUpdateResponse`

The independently persisted section after its name is updated.

```ts
type ThreadSectionUpdateResponse = {
  "section": ThreadSection;
  [key: string]: unknown;
};
```

### `ThreadSetNameParams`

```ts
type ThreadSetNameParams = {
  "name": string;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadSetNameResponse`

```ts
type ThreadSetNameResponse = { [key: string]: unknown; };
```

### `ThreadSettings`

```ts
type ThreadSettings = {
  "activePermissionProfile"?: ActivePermissionProfile | null;
  "approvalPolicy": AskForApproval;
  "approvalsReviewer": ApprovalsReviewer;
  "collaborationMode": CollaborationMode;
  "cwd": AbsolutePathBuf;
  // Saved list of disabled plugin IDs. Does not yet filter plugin capabilities. {"default":[]}
  "disabledPluginIds"?: Array<string>;
  "effort"?: ReasoningEffort | null;
  "model": string;
  "modelProvider": string;
  // @deprecated Always `explicitRequestOnly`. Use `effort` for Ultra behavior. {"default":"explicitRequestOnly"}
  "multiAgentMode"?: MultiAgentMode;
  // @deprecated Reports the saved setting; `friendly` and `pragmatic` no longer select a style.
  "personality"?: Personality | null;
  "sandboxPolicy": SandboxPolicy;
  "serviceTier"?: string | null;
  "summary"?: ReasoningSummary | null;
  [key: string]: unknown;
};
```

### `ThreadSettingsUpdateParams`

```ts
type ThreadSettingsUpdateParams = {
  // Override the approval policy for subsequent turns.
  "approvalPolicy"?: AskForApproval | null;
  // Override where approval requests are routed for subsequent turns.
  "approvalsReviewer"?: ApprovalsReviewer | null;
  // EXPERIMENTAL - Set a pre-set collaboration mode for subsequent turns.
  //
  // For `collaboration_mode.settings.developer_instructions`, `null` means "use the built-in instructions for the selected mode".
  "collaborationMode"?: CollaborationMode | null;
  // Override the working directory for subsequent turns.
  "cwd"?: string | null;
  // Replace this thread's disabled plugin IDs. Omitted/null preserves the list; [] clears it.
  "disabledPluginIds"?: Array<string> | null;
  // Override the reasoning effort for subsequent turns.
  "effort"?: ReasoningEffort | null;
  // Override the model for subsequent turns.
  "model"?: string | null;
  // @deprecated Ignored. Use `effort: "ultra"` for proactive multi-agent behavior.
  "multiAgentMode"?: MultiAgentMode | null;
  // Select a named permissions profile id for subsequent turns. Cannot be combined with `sandboxPolicy`.
  "permissions"?: string | null;
  // @deprecated `friendly` and `pragmatic` no longer select a style. Changing this does not rewrite the thread's existing instructions.
  "personality"?: Personality | null;
  // Override the sandbox policy for subsequent turns.
  "sandboxPolicy"?: SandboxPolicy | null;
  // Override the service tier for subsequent turns. `null` clears the current service tier; omission leaves it unchanged.
  "serviceTier"?: string | null;
  // Override the reasoning summary for subsequent turns.
  "summary"?: ReasoningSummary | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadSettingsUpdateResponse`

```ts
type ThreadSettingsUpdateResponse = { [key: string]: unknown; };
```

### `ThreadSettingsUpdatedNotification`

```ts
type ThreadSettingsUpdatedNotification = {
  "threadId": string;
  "threadSettings": ThreadSettings;
  [key: string]: unknown;
};
```

### `ThreadShellCommandParams`

```ts
type ThreadShellCommandParams = {
  // Shell command string evaluated by the thread's configured shell. Unlike `command/exec`, this intentionally preserves shell syntax such as pipes, redirects, and quoting. This runs unsandboxed with full access rather than inheriting the thread sandbox policy.
  "command": string;
  "threadId": string;
  // Maximum execution time in milliseconds. Defaults to one hour when omitted or null. Must be non-negative; zero requests an immediate timeout, not unlimited execution. Does not affect the immediate RPC acknowledgement. {"format":"int64"}
  "timeoutMs"?: integer | null;
  [key: string]: unknown;
};
```

### `ThreadShellCommandResponse`

```ts
type ThreadShellCommandResponse = { [key: string]: unknown; };
```

### `ThreadSortKey`

```ts
type ThreadSortKey = "created_at" | "updated_at" | "recency_at" | "section_position";
```

### `ThreadSource`

```ts
type ThreadSource = string;
```

### `ThreadSourceKind`

```ts
type ThreadSourceKind = "cli" | "vscode" | "exec" | "appServer" | "subAgent" | "subAgentReview" | "subAgentCompact" | "subAgentThreadSpawn" | "subAgentOther" | "unknown";
```

### `ThreadStartParams`

```ts
type ThreadStartParams = {
  // Allow a provider with an authoritative static model catalog to replace an unavailable requested model with its default.
  "allowProviderModelFallback"?: boolean;
  "approvalPolicy"?: AskForApproval | null;
  // Override where approval requests are routed for review on this thread and subsequent turns.
  "approvalsReviewer"?: ApprovalsReviewer | null;
  "baseInstructions"?: string | null;
  // {"additionalProperties":true}
  "config"?: { [key: string]: unknown; } | null;
  "cwd"?: string | null;
  // Initial Daybreak choice for this persistent thread. Omitted or null leaves it unset. This does not select a turn's `cyberAccessProgram` or grant access. Not supported for ephemeral threads.
  "daybreakEnabled"?: boolean | null;
  "developerInstructions"?: string | null;
  // {"default":null}
  "dynamicTools"?: Array<DynamicToolSpec> | null;
  // Optional sticky environments for this thread.
  //
  // Omitted selects the default environment when environment access is enabled. Empty disables environment access for turns that do not provide a turn override. Non-empty selects the first environment as the current turn environment.
  "environments"?: Array<TurnEnvironmentParams> | null;
  "ephemeral"?: boolean | null;
  // If true, opt into emitting raw Responses API items on the event stream. This is for internal use only (e.g. Codex Cloud).
  "experimentalRawEvents"?: boolean;
  // Persisted thread history contract to use for this new thread.
  "historyMode"?: ThreadHistoryMode | null;
  // Test-only experimental field used to validate experimental gating and schema filtering behavior in a stable way.
  "mockExperimentalField"?: string | null;
  "model"?: string | null;
  "modelProvider"?: string | null;
  // @deprecated Ignored. Use Ultra reasoning effort for proactive multi-agent behavior.
  "multiAgentMode"?: MultiAgentMode | null;
  // Named profile id for this thread. Cannot be combined with `sandbox`.
  "permissions"?: string | null;
  // @deprecated `friendly` and `pragmatic` no longer select a style.
  "personality"?: Personality | null;
  // Optional project identity for this new thread. Durable threads persist the assignment; ephemeral threads expose it only in live responses.
  "projectId"?: string | null;
  // Replace the thread's runtime workspace roots. Paths must be absolute.
  "runtimeWorkspaceRoots"?: Array<AbsolutePathBuf> | null;
  "sandbox"?: SandboxMode | null;
  // Capability roots selected for this thread by the hosting platform.
  "selectedCapabilityRoots"?: Array<SelectedCapabilityRoot> | null;
  "serviceName"?: string | null;
  "serviceTier"?: string | null;
  "sessionStartSource"?: ThreadStartSource | null;
  // Optional client-supplied analytics source classification for this thread.
  "threadSource"?: ThreadSource | null;
  [key: string]: unknown;
};
```

### `ThreadStartResponse`

```ts
type ThreadStartResponse = {
  // Named or implicit built-in profile that produced the active permissions, when known. {"default":null}
  "activePermissionProfile"?: ActivePermissionProfile | null;
  "approvalPolicy": AskForApproval;
  // Reviewer currently used for approval requests on this thread.
  "approvalsReviewer": ApprovalsReviewer;
  "cwd": AbsolutePathBuf;
  // Saved list of disabled plugin IDs. Does not yet filter plugin capabilities. {"default":[]}
  "disabledPluginIds"?: Array<string>;
  // Environment-native paths to instruction source files currently loaded for this thread. {"default":[]}
  "instructionSources"?: Array<LegacyAppPathString>;
  "model": string;
  "modelProvider": string;
  // @deprecated Always `explicitRequestOnly`. Use `reasoningEffort` for Ultra behavior. {"default":"explicitRequestOnly"}
  "multiAgentMode"?: MultiAgentMode;
  "reasoningEffort"?: ReasoningEffort | null;
  // Thread-scoped runtime workspace roots used to materialize `:workspace_roots`. {"default":[]}
  "runtimeWorkspaceRoots"?: Array<AbsolutePathBuf>;
  // Legacy sandbox policy retained for compatibility. Experimental clients should prefer `activePermissionProfile` for profile provenance.
  "sandbox": SandboxPolicy;
  "serviceTier"?: string | null;
  "thread": Thread;
  [key: string]: unknown;
};
```

### `ThreadStartSource`

```ts
type ThreadStartSource = "startup" | "clear";
```

### `ThreadStartedNotification`

```ts
type ThreadStartedNotification = {
  "thread": Thread;
  [key: string]: unknown;
};
```

### `ThreadStatus`

```ts
type ThreadStatus = { "type": "notLoaded"; [key: string]: unknown; } | { "type": "idle"; [key: string]: unknown; } | { "type": "systemError"; [key: string]: unknown; } | { "activeFlags": Array<ThreadActiveFlag>; "type": "active"; [key: string]: unknown; };
```

### `ThreadStatusChangedNotification`

```ts
type ThreadStatusChangedNotification = {
  "status": ThreadStatus;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadTimelineEntry`

EXPERIMENTAL - one item or turn boundary in canonical rollout order.

```ts
type ThreadTimelineEntry = { "item": ThreadItem; "position": integer /* {"format":"uint64","minimum":0} */; "turnId": string; "type": "item"; [key: string]: unknown; } | { "item": ThreadRealtimeItem; "position": integer /* {"format":"uint64","minimum":0} */; "type": "realtime"; [key: string]: unknown; } | { "position": integer /* {"format":"uint64","minimum":0} */; "started_at"?: integer | null /* {"format":"int64"} */; "turn_id": string; "type": "turnStarted"; [key: string]: unknown; } | { "completed_at"?: integer | null /* {"format":"int64"} */; "duration_ms"?: integer | null /* {"format":"int64"} */; "error"?: TurnError | null; "position": integer /* {"format":"uint64","minimum":0} */; "started_at"?: integer | null /* {"format":"int64"} */; "status": TurnStatus; "turn_id": string; "type": "turnCompleted"; [key: string]: unknown; };
```

### `ThreadTimelineListParams`

EXPERIMENTAL - list ordinary and realtime thread history in rollout order.

```ts
type ThreadTimelineListParams = {
  "cursor"?: string | null;
  // {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadTimelineListResponse`

EXPERIMENTAL - a bounded timeline page with its resolved opening voice state.

```ts
type ThreadTimelineListResponse = {
  "activeRealtimeSessionAtPageStart"?: string | null;
  "data": Array<ThreadTimelineEntry>;
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadTokenUsage`

```ts
type ThreadTokenUsage = {
  "last": TokenUsageBreakdown;
  // {"format":"int64"}
  "modelContextWindow"?: integer | null;
  "total": TokenUsageBreakdown;
  [key: string]: unknown;
};
```

### `ThreadTokenUsageUpdatedNotification`

```ts
type ThreadTokenUsageUpdatedNotification = {
  "threadId": string;
  "tokenUsage": ThreadTokenUsage;
  "turnId": string;
  [key: string]: unknown;
};
```

### `ThreadTurnsListParams`

```ts
type ThreadTurnsListParams = {
  // Opaque cursor to pass to the next call to continue after the last turn.
  "cursor"?: string | null;
  // How much item detail to include for each returned turn; defaults to summary.
  "itemsView"?: TurnItemsView | null;
  // Optional turn page size. {"format":"uint32","minimum":0}
  "limit"?: integer | null;
  // Optional turn pagination direction; defaults to descending.
  "sortDirection"?: SortDirection | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadTurnsListResponse`

```ts
type ThreadTurnsListResponse = {
  // Opaque cursor to pass as `cursor` when reversing `sortDirection`. This is only populated when the page contains at least one turn. Use it with the opposite `sortDirection` to include the anchor turn again and catch updates to that turn.
  "backwardsCursor"?: string | null;
  "data": Array<Turn>;
  // Opaque cursor to pass to the next call to continue after the last turn. if None, there are no more turns to return.
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `ThreadUnarchiveParams`

```ts
type ThreadUnarchiveParams = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadUnarchiveResponse`

```ts
type ThreadUnarchiveResponse = {
  "thread": Thread;
  [key: string]: unknown;
};
```

### `ThreadUnarchivedNotification`

```ts
type ThreadUnarchivedNotification = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadUnreadPosition`

```ts
type ThreadUnreadPosition = { "type": "threadStart"; [key: string]: unknown; } | { "turnId": string; "type": "turn"; [key: string]: unknown; };
```

### `ThreadUnsubscribeParams`

```ts
type ThreadUnsubscribeParams = {
  "threadId": string;
  [key: string]: unknown;
};
```

### `ThreadUnsubscribeResponse`

```ts
type ThreadUnsubscribeResponse = {
  "status": ThreadUnsubscribeStatus;
  [key: string]: unknown;
};
```

### `ThreadUnsubscribeStatus`

```ts
type ThreadUnsubscribeStatus = "notLoaded" | "notSubscribed" | "unsubscribed";
```

### `TokenUsageBreakdown`

```ts
type TokenUsageBreakdown = {
  // {"format":"int64","default":0}
  "cacheWriteInputTokens"?: integer;
  // {"format":"int64"}
  "cachedInputTokens": integer;
  // {"format":"int64"}
  "inputTokens": integer;
  // {"format":"int64"}
  "outputTokens": integer;
  // {"format":"int64"}
  "reasoningOutputTokens": integer;
  // {"format":"int64"}
  "totalTokens": integer;
  [key: string]: unknown;
};
```

### `ToolRequestUserInputAnswer`

EXPERIMENTAL. Captures a user's answer to a request_user_input question.

```ts
type ToolRequestUserInputAnswer = {
  "answers": Array<string>;
  [key: string]: unknown;
};
```

### `ToolRequestUserInputOption`

EXPERIMENTAL. Defines a single selectable option for request_user_input.

```ts
type ToolRequestUserInputOption = {
  "description": string;
  "label": string;
  [key: string]: unknown;
};
```

### `ToolRequestUserInputParams`

EXPERIMENTAL. Params sent with a request_user_input event.

```ts
type ToolRequestUserInputParams = {
  // @deprecated Use `isBlocking` to decide whether the request should block. {"format":"uint64","minimum":0,"default":null}
  "autoResolutionMs"?: integer | null;
  "isBlocking": boolean;
  "itemId": string;
  "questions": Array<ToolRequestUserInputQuestion>;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `ToolRequestUserInputQuestion`

EXPERIMENTAL. Represents one request_user_input question and its required options.

```ts
type ToolRequestUserInputQuestion = {
  "header": string;
  "id": string;
  // {"default":false}
  "isOther"?: boolean;
  // {"default":false}
  "isSecret"?: boolean;
  "options"?: Array<ToolRequestUserInputOption> | null;
  "question": string;
  [key: string]: unknown;
};
```

### `ToolRequestUserInputResponse`

EXPERIMENTAL. Response payload mapping question ids to answers.

```ts
type ToolRequestUserInputResponse = {
  // {"additionalProperties":{"$ref":"#/definitions/ToolRequestUserInputAnswer"}}
  "answers": { [key: string]: ToolRequestUserInputAnswer; };
  [key: string]: unknown;
};
```

### `Turn`

```ts
type Turn = {
  // Unix timestamp (in seconds) when the turn completed. {"format":"int64"}
  "completedAt"?: integer | null;
  // Duration between turn start and completion in milliseconds, if known. {"format":"int64"}
  "durationMs"?: integer | null;
  // Error associated with a failed or interrupted turn.
  "error"?: TurnError | null;
  // Identifier for this turn. Codex-generated turn IDs are UUIDv7.
  "id": string;
  // Thread items currently included in this turn payload.
  "items": Array<ThreadItem>;
  // Describes how much of `items` has been loaded for this turn. {"default":"full"}
  "itemsView"?: TurnItemsView;
  // ID of the first turn in the chain of work that led to this turn. Pass this as `rootTurnId` when starting work on behalf of this turn. May be null in older history or a `review/start` response.
  "rootTurnId"?: string | null;
  // Unix timestamp (in seconds) when the turn started. {"format":"int64"}
  "startedAt"?: integer | null;
  "status": TurnStatus;
  [key: string]: unknown;
};
```

### `TurnCompletedNotification`

```ts
type TurnCompletedNotification = {
  "threadId": string;
  "turn": Turn;
  [key: string]: unknown;
};
```

### `TurnDiffUpdatedNotification`

Notification that the turn-level unified diff has changed. Contains the latest aggregated diff across all file changes in the turn.

```ts
type TurnDiffUpdatedNotification = {
  "diff": string;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `TurnEnvironmentParams`

```ts
type TurnEnvironmentParams = {
  "cwd": LegacyAppPathString;
  "environmentId": string;
  // Environment-native runtime workspace roots. Omitted defaults to `cwd`.
  "runtimeWorkspaceRoots"?: Array<LegacyAppPathString> | null;
  [key: string]: unknown;
};
```

### `TurnError`

```ts
type TurnError = {
  // {"default":null}
  "additionalDetails"?: string | null;
  "codexErrorInfo"?: CodexErrorInfo | null;
  "message": string;
  // Optional public explanation and continuation instruction for a misalignment block. {"default":null}
  "misalignment"?: MisalignmentErrorDetails | null;
  [key: string]: unknown;
};
```

### `TurnInterruptParams`

```ts
type TurnInterruptParams = {
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `TurnInterruptResponse`

```ts
type TurnInterruptResponse = { [key: string]: unknown; };
```

### `TurnItemsView`

```ts
type TurnItemsView = "notLoaded" | "summary" | "full";
```

### `TurnModerationMetadataNotification`

```ts
type TurnModerationMetadataNotification = {
  "metadata": unknown;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `TurnPlanStep`

```ts
type TurnPlanStep = {
  "status": TurnPlanStepStatus;
  "step": string;
  [key: string]: unknown;
};
```

### `TurnPlanStepStatus`

```ts
type TurnPlanStepStatus = "pending" | "inProgress" | "completed";
```

### `TurnPlanUpdatedNotification`

```ts
type TurnPlanUpdatedNotification = {
  "explanation"?: string | null;
  "plan": Array<TurnPlanStep>;
  "threadId": string;
  "turnId": string;
  [key: string]: unknown;
};
```

### `TurnSettingsUpdateParams`

Experimental settings changes for one running turn, not future turns. Unsupported fields are rejected rather than silently ignored. Any live task kind may accept publication. Child sessions and consumers of frozen initial settings are unchanged.

```ts
type TurnSettingsUpdateParams = {
  // Changes the active turn's reviewer without changing future thread settings. Already captured steps and pending approvals retain their original reviewer.
  "approvalsReviewer"?: ApprovalsReviewer | null;
  // Omission or `null` leaves the effort unchanged.
  "effort"?: ReasoningEffort | null;
  // Omission or `null` leaves the model unchanged.
  "model"?: string | null;
  // `null` clears the requested tier; omission leaves it unchanged.
  "serviceTier"?: string | null;
  // Omission or `null` leaves the summary preference unchanged.
  "summary"?: ReasoningSummary | null;
  "threadId": string;
  "turnId": string;
};
```

根约束／default：`{"additionalProperties":false}`。

### `TurnSettingsUpdateResponse`

```ts
type TurnSettingsUpdateResponse = {
  "status": TurnSettingsUpdateStatus;
  [key: string]: unknown;
};
```

### `TurnSettingsUpdateStatus`

```ts
type TurnSettingsUpdateStatus = "applied" | "targetUnavailable";
```

### `TurnStartParams`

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
  // Optional metadata to enrich Codex's ResponsesAPI turn metadata.
  //
  // Entries are flattened into the JSON string sent as `client_metadata["x-codex-turn-metadata"]` on ResponsesAPI HTTP and websocket requests.
  //
  // They are not sent as top-level ResponsesAPI `client_metadata` keys, and reserved keys such as `session_id`, `thread_id`, `turn_id`, and `window_id` cannot be overridden. {"additionalProperties":{"type":"string"}}
  "responsesapiClientMetadata"?: { [key: string]: string; } | null;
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

### `TurnStartResponse`

```ts
type TurnStartResponse = {
  "turn": Turn;
  [key: string]: unknown;
};
```

### `TurnStartedNotification`

```ts
type TurnStartedNotification = {
  "threadId": string;
  "turn": Turn;
  [key: string]: unknown;
};
```

### `TurnStatus`

```ts
type TurnStatus = "completed" | "interrupted" | "failed" | "inProgress";
```

### `TurnSteerParams`

```ts
type TurnSteerParams = {
  // Optional client-provided context fragments keyed by an opaque source identifier. {"additionalProperties":{"$ref":"#/definitions/AdditionalContextEntry"}}
  "additionalContext"?: { [key: string]: AdditionalContextEntry; } | null;
  "clientUserMessageId"?: string | null;
  // Required active turn id precondition. The request fails when it does not match the currently active turn.
  "expectedTurnId": string;
  "input": Array<UserInput>;
  // Optional metadata to enrich Codex's ResponsesAPI turn metadata.
  //
  // Entries are flattened into the JSON string sent as `client_metadata["x-codex-turn-metadata"]` on ResponsesAPI HTTP and websocket requests.
  //
  // They are not sent as top-level ResponsesAPI `client_metadata` keys, and reserved keys such as `session_id`, `thread_id`, `turn_id`, and `window_id` cannot be overridden. {"additionalProperties":{"type":"string"}}
  "responsesapiClientMetadata"?: { [key: string]: string; } | null;
  "threadId": string;
  [key: string]: unknown;
};
```

### `TurnSteerResponse`

```ts
type TurnSteerResponse = {
  "turnId": string;
  [key: string]: unknown;
};
```

### `TurnToolOutput`

```ts
type TurnToolOutput = {
  "name": string;
  "namespace"?: string | null;
  "output": FunctionCallOutputBody;
  // Requests retention of this output in the thread's model history.
  "retain"?: boolean;
  [key: string]: unknown;
};
```

### `TurnsPage`

```ts
type TurnsPage = {
  "backwardsCursor"?: string | null;
  "data": Array<Turn>;
  "nextCursor"?: string | null;
  [key: string]: unknown;
};
```

### `UserInput`

```ts
type UserInput = { "text": string; "text_elements"?: Array<TextElement> /* {"default":[]} */; "type": "text"; [key: string]: unknown; } | { "url": string; [key: string]: unknown; } | { "fileId": string; [key: string]: unknown; } | { "detail"?: ImageDetail | null /* {"default":null} */; "path": string; "type": "localImage"; [key: string]: unknown; } | { "type": "audio"; "url": string; [key: string]: unknown; } | { "path": string; "type": "localAudio"; [key: string]: unknown; } | { "name": string; "path": string; "type": "skill"; [key: string]: unknown; } | { "name": string; "path": string; "type": "mention"; [key: string]: unknown; };
```

### `WarningNotification`

```ts
type WarningNotification = {
  // Concise warning message for the user.
  "message": string;
  // Optional thread target when the warning applies to a specific thread.
  "threadId"?: string | null;
  [key: string]: unknown;
};
```

### `WebSearchAction`

```ts
type WebSearchAction = { "queries"?: Array<string> | null; "query"?: string | null; "type": "search"; [key: string]: unknown; } | { "type": "openPage"; "url"?: string | null; [key: string]: unknown; } | { "pattern"?: string | null; "type": "findInPage"; "url"?: string | null; [key: string]: unknown; } | { "type": "other"; [key: string]: unknown; };
```
