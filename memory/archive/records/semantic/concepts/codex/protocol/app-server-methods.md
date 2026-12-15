---
type: Technical Reference
title: App Server 请求方法契约
description: 原daemon版本72项相关请求的参数与返回字段参考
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

# App Server 请求方法契约

本页分拆自[研究概览](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，保留原研究的版本、时间和证据边界；2026-11-06 仅整理文档位置。

## 7. App Server逐方法协议契约

本节按实际daemon0.163.0二进制导出的`ClientRequest.json`及v1/v2 schema生成；0.164.0差异单列。它不是App工具的返回声明，也没有把generated-schema实验方法当作全局可调用工具。

### 7.1 阅读参数、返回和类型字典的方法

每个方法的参数表逐字段给出类型、required、default、数值／格式约束和原schema描述；没有声明的默认值明确写“未声明”。方法全部使用camelCase RPC字段，不能混用App工具的snake_case工具名或协作工具的参数。

- `S`：同一个二进制的不带`--experimental`导出也包含该方法。具体字段仍可能实验性，表内“实验导出新增字段”说明根参数差异。
- `E`：只在`--experimental`导出出现，调用连接需要相应`capabilities.experimentalApi:true`；不自动修改现有连接。
- `?`／可选，与`null`分开。nullable类型仍可能是required；没有把“可省略”当成“能传null”。
- JSON Schema中的integer保留为`integer`，另记format／minimum。uint32格式不在表外偷添一个未声明的maximum。
- 参数和返回中的引用类型在第9节展开；代码是schema的紧凑转录，类型字典内保留嵌套default和限制。自由JSON用`unknown`／开放对象表示，不能自行补字段。
- 每个“返回结构示意”只列schema声明的字段，以类型名作占位；不是执行结果、有效业务fixture或必填判断依据。完整必填性以紧随其后的返回字段表为准。`{}`意味着该响应schema没有声明属性，并不据此断言禁止其他属性。
- 没有schema的额外运行前提、逐方法错误码与幂等实现不硬填；通用错误、状态和事件见第8节，逐方法备注说明已知边界。

连接先initialize再initialized；开启实验接口是该连接的能力协商。thread/read、turns/list、items/list可以只读取持久历史；resume则加载或重入运行实例，会进入后续turn的生命周期。[官方连接说明](https://learn.chatgpt.com/docs/app-server)

### 7.2 方法总表（实际daemon0.163.0）

| 方法 | 稳定导出 | Params → Response | 用途、状态、副作用和已知限制 |
| --- | --- | --- | --- |
| `initialize` | S | `InitializeParams` → `InitializeResponse` | 初始化本连接。实测0.163.0的userAgent；需再发initialized notification。重复初始化／未初始化请求的错误语义见通用段。 |
| `thread/start` | S | `ThreadStartParams` → `ThreadStartResponse` | 写：创建thread及订阅该连接的事件；不等同turn/start。ephemeral、historyMode和工作区／权限覆盖按入参前提处理；本轮未执行。 |
| `thread/resume` | S | `ThreadResumeParams` → `ThreadResumeResponse` | 写／加载：按threadId重入现有运行实例或加载历史。非运行时history > 非空path > threadId；运行中path只作一致性检查。不是只读，也不是恢复已interrupted turn的同名操作。 |
| `thread/fork` | S | `ThreadForkParams` → `ThreadForkResponse` | 写：复制历史产生新thread。lastTurnId含该轮且该轮不可inProgress，beforeTurnId不含该轮，两者互斥；可ephemeral。deferGoalContinuation涉及goal续行，不推断无副作用。 |
| `thread/archive` | S | `ThreadArchiveParams` → `ThreadArchiveResponse` | 写：归档持久日志。官网描述会尝试归档spawn后代；每个实际归档对象分别发事件，后代失败并不必然使根请求失败。本轮未执行。 |
| `thread/delete` | S | `ThreadDeleteParams` → `ThreadDeleteResponse` | 破坏性写：删除持久thread及spawn后代的官方语义；不是取消订阅或归档。本轮未调用，具体错误与业务清理没有实测。 |
| `thread/unsubscribe` | S | `ThreadUnsubscribeParams` → `ThreadUnsubscribeResponse` | 修改本连接订阅；status可unsubscribed/notSubscribed/notLoaded。最后订阅离开后的卸载有活动宽限期，不能理解为立即取消运行。 |
| `thread/increment_elicitation` | E | `ThreadIncrementElicitationParams` → `ThreadIncrementElicitationResponse` | 写：增加thread-local带外elicitation计数，计数非零时暂停timeout accounting；它不是工具wait或模型turn暂停。 |
| `thread/decrement_elicitation` | E | `ThreadDecrementElicitationParams` → `ThreadDecrementElicitationResponse` | 写：减少同一带外elicitation计数；到零恢复timeout accounting。配对及下溢错误未实测。 |
| `thread/name/set` | S | `ThreadSetNameParams` → `ThreadSetNameResponse` | 写：设置真实thread name，关联thread/name/updated；返回空属性schema不等同App改名工具的结果。 |
| `thread/prediction/request` | E | `ThreadPredictionRequestParams` → `ThreadPredictionRequestResponse` | 写／计算：请求给定sourceTurnId的预测；结果与prediction/updated事件相关。前提、模型成本和忙碌规则未实测。 |
| `thread/goal/set` | S | `ThreadGoalSetParams` → `ThreadGoalSetResponse` | 写：设置／修改goal，可能参与自动继续。status是Goal状态，不是TurnStatus；预算、暂停等字段保留原schema语义。 |
| `thread/goal/get` | S | `ThreadGoalGetParams` → `ThreadGoalGetResponse` | 只读goal；可能返回null。没有goal与目标完成是不同状态。 |
| `thread/goal/clear` | S | `ThreadGoalClearParams` → `ThreadGoalClearResponse` | 写：清除goal，关联goal/cleared，不用于删除thread或中断任意工具。 |
| `thread/queue/add` | E | `ThreadQueueAddParams` → `ThreadQueueAddResponse` | 写：添加input和clientUserMessageId，回queuedSubmission。schema没有证明同ID冲突处理、持久化事务或投递exactly-once；未额外采样。 |
| `thread/queue/list` | E | `ThreadQueueListParams` → `ThreadQueueListResponse` | 只读分页队列；本轮实测data:[]、nextCursor:null。不是读取turn历史。 |
| `thread/queue/update` | E | `ThreadQueueUpdateParams` → `ThreadQueueUpdateResponse` | 写：按queuedSubmissionId替换input，回queuedSubmission。并发消费或不存在ID的错误／幂等性未实测。 |
| `thread/queue/delete` | E | `ThreadQueueDeleteParams` → `ThreadQueueDeleteResponse` | 写：按queuedSubmissionId删除，回deleted:boolean。不能把deleted:false解释为网络失败；可能已不在队列，具体原因需其他证据。 |
| `thread/queue/reorder` | E | `ThreadQueueReorderParams` → `ThreadQueueReorderResponse` | 写：提交queuedSubmissionIds顺序。是否要求全量ID、并发冲突和不在队列ID的处理未在schema中说明。 |
| `thread/queue/start` | E | `ThreadQueueStartParams` → `ThreadQueueStartResponse` | 写／执行：启动队列提交，回Turn。queuedSubmissionId可省略或null；默认选哪项、忙碌时是否拒绝等前提未由schema明确，未采样。 |
| `thread/metadata/update` | S | `ThreadMetadataUpdateParams` → `ThreadMetadataUpdateResponse` | 写：更新daybreakEnabled、gitInfo、projectId。projectId省略不变、空字符串清空、已有ID重新关联；当前schema没有isPinned。 |
| `thread/attachment/add` | S | `ThreadAttachmentAddParams` → `ThreadAttachmentAddResponse` | 写：以attachmentType+identityKey给thread关联自由JSON payload。不是上传文件字节或赋予任意文件读取权。 |
| `thread/attachment/list` | S | `ThreadAttachmentListParams` → `ThreadAttachmentListResponse` | 只读分页thread附件；元素结构见ThreadAttachment。与App list_artifacts聚合结果分开。 |
| `thread/attachmentOwner/list` | S | `ThreadAttachmentOwnerListParams` → `ThreadAttachmentOwnerListResponse` | 只读：反查某个attachmentType+identityKey的拥有thread，可按archived筛选；不假定包含全宿主App附件。 |
| `thread/attachment/remove` | S | `ThreadAttachmentRemoveParams` → `ThreadAttachmentRemoveResponse` | 写：移除thread附件关联；没有由此推断外部PR、原始文件或工作树已删除。 |
| `thread/section/move` | S | `ThreadSectionMoveParams` → `ThreadSectionMoveResponse` | 写：在服务端section排序中移动thread，sectionId:null移出，beforeThreadId省略或null追加。不是转移执行宿主。 |
| `thread/settings/update` | E | `ThreadSettingsUpdateParams` → `ThreadSettingsUpdateResponse` | 写：修改thread设置；permissions/sandboxPolicy及其他互斥关系以描述为准。不是给当前active turn追加输入。 |
| `thread/memoryMode/set` | E | `ThreadMemoryModeSetParams` → `ThreadMemoryModeSetResponse` | 写：设置thread memory mode；不替代会话读态、消息收件箱或用户授权。 |
| `thread/unarchive` | S | `ThreadUnarchiveParams` → `ThreadUnarchiveResponse` | 写：恢复归档thread，回Thread并关联unarchived事件；不是恢复先前运行中的turn。 |
| `thread/compact/start` | S | `ThreadCompactStartParams` → `ThreadCompactStartResponse` | 写／执行：异步压缩历史，空响应后仍要看turn/item事件。不是整个任务已完成的回执。 |
| `thread/shellCommand` | S | `ThreadShellCommandParams` → `ThreadShellCommandResponse` | 执行：用户发起shell命令；官网明确在sandbox外full access执行，不继承thread sandbox policy。不能作为只读调研探针。 |
| `thread/approveGuardianDeniedAction` | S | `ThreadApproveGuardianDeniedActionParams` → `ThreadApproveGuardianDeniedActionResponse` | 写／执行：批准指定已被guardian拒绝的动作；属于额外权限／执行决策，本轮未调用。 |
| `thread/backgroundTerminals/clean` | E | `ThreadBackgroundTerminalsCleanParams` → `ThreadBackgroundTerminalsCleanResponse` | 执行：清理thread全部运行中后台终端；可能打断真实进程。 |
| `thread/backgroundTerminals/list` | E | `ThreadBackgroundTerminalsListParams` → `ThreadBackgroundTerminalsListResponse` | 只读：列loaded thread后台终端，cursor分页；不等同turn运行状态。 |
| `thread/backgroundTerminals/terminate` | E | `ThreadBackgroundTerminalsTerminateParams` → `ThreadBackgroundTerminalsTerminateResponse` | 执行：按app-server processId终止一个后台终端。不是turn/interrupt。 |
| `thread/revert` | S | `ThreadRevertParams` → `ThreadRevertResponse` | 破坏性历史写：移除beforeTurnId及后续turn；官网说明不回退文件，仅persistent paginated且loaded thread支持；本轮未执行。 |
| `thread/list` | S | `ThreadListParams` → `ThreadListResponse` | 只读、过滤后分页；含projectId/sectionId、source、parent/ancestor等过滤。parent与ancestor不可合用；没有App全置顶聚合。 |
| `project/list` | E | `ProjectListParams` → `ProjectListResponse` | 只读服务端项目列表，cursor分页；与App跨host项目聚合分开。 |
| `project/read` | E | `ProjectReadParams` → `ProjectReadResponse` | 只读指定project。项目本体不是thread的实际消息历史。 |
| `project/create` | E | `ProjectCreateParams` → `ProjectCreateResponse` | 写：创建项目，idempotencyKey是显式参数。没有把这套幂等规则套给App create_thread或peer发送。 |
| `project/import` | E | `ProjectImportParams` → `ProjectImportResponse` | 写：导入项目及可选thread关联，含idempotencyKey；具体导入冲突处理未采样。 |
| `project/update` | E | `ProjectUpdateParams` → `ProjectUpdateResponse` | 写：更新project字段；省略／null／roots的语义看schema原说明，实际并发行为未知。 |
| `project/move` | E | `ProjectMoveParams` → `ProjectMoveResponse` | 写：修改项目顺序，beforeProjectId可选；不是移动工作区文件或执行宿主。 |
| `project/delete` | E | `ProjectDeleteParams` → `ProjectDeleteResponse` | 写：删除project记录；级联范围未本轮执行，不能等同thread/delete。 |
| `threadSection/list` | S | `ThreadSectionListParams` → `ThreadSectionListResponse` | 只读持久section及顺序，cursor分页。 |
| `threadSection/create` | S | `ThreadSectionCreateParams` → `ThreadSectionCreateResponse` | 写：创建用户可见section；不是新建thread或项目。 |
| `threadSection/update` | S | `ThreadSectionUpdateParams` → `ThreadSectionUpdateResponse` | 写：按sectionId更新name/appearance；不隐含变更模型。 |
| `threadSection/delete` | S | `ThreadSectionDeleteParams` → `ThreadSectionDeleteResponse` | 写：删section；是否、如何重新安置其中thread不由空响应推断，保留实现缺口。 |
| `thread/search` | E | `ThreadSearchParams` → `ThreadSearchResponse` | 只读：substring/full-text查询thread；cursor分页，默认interactive sources，省略archived只非归档。没有声称与list.searchTerm完全同义。 |
| `thread/searchOccurrences` | E | `ThreadSearchOccurrencesParams` → `ThreadSearchOccurrencesResponse` | 只读：查询指定thread的搜索命中位置；命中字段见类型，不把搜索片段当全量原文。 |
| `thread/loaded/list` | S | `ThreadLoadedListParams` → `ThreadLoadedListResponse` | 只读：只列已装载thread IDs，有自己的cursor；不是全部持久历史。 |
| `thread/read` | S | `ThreadReadParams` → `ThreadReadResponse` | 只读元数据；includeTurns:true对paginated历史有弃用限制。实测false回thread和readState，turns为空。 |
| `thread/readState/update` | E | `ThreadReadStateUpdateParams` → `ThreadReadStateUpdateResponse` | 写：expectedRevision保护读态更新，operation是带判别字段的union；不是简单read:boolean无条件覆盖。冲突错误结构未实测。 |
| `thread/turns/list` | S | `ThreadTurnsListParams` → `ThreadTurnsListResponse` | 只读历史，默认倒序，itemsView省略summary；backwardsCursor反向取页会包含锚turn以反映更新。实测notLoaded不装载items。 |
| `thread/items/list` | S | `ThreadItemsListParams` → `ThreadItemsListResponse` | 只读items，可限制turnId；默认asc。需要支持item分页的存储；anchor排除锚item；cursor本机类型包含字符串及结构化分支。 |
| `thread/items/read` | E | `ThreadItemsReadParams` → `ThreadItemsReadResponse` | 只读指定turn中的itemIds；不是按用户自由范围加载所有history。缺失／越界ID的处理未实测。 |
| `thread/inject_items` | S | `ThreadInjectItemsParams` → `ThreadInjectItemsResponse` | 写：注入预建Responses API items并进入未来模型历史，不启动用户turn。会改变后续上下文，不作为引用读取。 |
| `turn/start` | S | `TurnStartParams` → `TurnStartResponse` | 写／执行：input或toolOutput发起工作，回Turn不是最终结果。toolOutput与非空input互斥；运行中toolOutput由官网说明可排给当前turn。一般input的所有busy分支未采样。 |
| `turn/settings/update` | E | `TurnSettingsUpdateParams` → `TurnSettingsUpdateResponse` | 写：按threadId+turnId更新运行设置；允许字段比turn/start少，生效边界／竞态未实测。 |
| `turn/steer` | S | `TurnSteerParams` → `TurnSteerResponse` | 写：给active turn追加input，expectedTurnId必须匹配；无active turn失败，无新turn/started；不接受model/cwd等turn/start覆盖字段。 |
| `turn/interrupt` | S | `TurnInterruptParams` → `TurnInterruptResponse` | 写／中断：指定threadId+turnId发取消请求。成功最终turn.status=interrupted；RPC空响应不是所有外部副作用均已撤销。 |
| `thread/realtime/start` | E | `ThreadRealtimeStartParams` → `ThreadRealtimeStartResponse` | 实时会话写／执行：按该方法建立、追加audio/text/speech或停止realtime；realtime session、turn与peer handoff分开。本轮未调用，状态及事件按类型声明。 |
| `thread/realtime/appendAudio` | E | `ThreadRealtimeAppendAudioParams` → `ThreadRealtimeAppendAudioResponse` | 实时会话写／执行：按该方法建立、追加audio/text/speech或停止realtime；realtime session、turn与peer handoff分开。本轮未调用，状态及事件按类型声明。 |
| `thread/realtime/appendText` | E | `ThreadRealtimeAppendTextParams` → `ThreadRealtimeAppendTextResponse` | 实时会话写／执行：按该方法建立、追加audio/text/speech或停止realtime；realtime session、turn与peer handoff分开。本轮未调用，状态及事件按类型声明。 |
| `thread/realtime/appendSpeech` | E | `ThreadRealtimeAppendSpeechParams` → `ThreadRealtimeAppendSpeechResponse` | 实时会话写／执行：按该方法建立、追加audio/text/speech或停止realtime；realtime session、turn与peer handoff分开。本轮未调用，状态及事件按类型声明。 |
| `thread/realtime/stop` | E | `ThreadRealtimeStopParams` → `ThreadRealtimeStopResponse` | 实时会话写／执行：按该方法建立、追加audio/text/speech或停止realtime；realtime session、turn与peer handoff分开。本轮未调用，状态及事件按类型声明。 |
| `thread/timeline/list` | E | `ThreadTimelineListParams` → `ThreadTimelineListResponse` | 只读timeline分页。timeline item不是直接替代turn/item历史；变体按schema列出。 |
| `thread/realtime/listVoices` | E | `ThreadRealtimeListVoicesParams` → `ThreadRealtimeListVoicesResponse` | 只读：列realtime可用voice；不自动启动语音会话。 |
| `review/start` | S | `ReviewStartParams` → `ReviewStartResponse` | 执行：对thread发起review，delivery和target为协议enum/union，返回reviewThreadId与Turn。不是普通peer消息。 |
| `environment/add` | E | `EnvironmentAddParams` → `EnvironmentAddResponse` | 写：按ID添加／替换远端environment，包含execServerUrl及可选凭据；本轮未发送凭据或连接新环境。 |
| `environment/info` | E | `EnvironmentInfoParams` → `EnvironmentInfoResponse` | 只读已配置environment信息；未知ID、连接或协议错误是请求错误。 |
| `environment/status` | E | `EnvironmentStatusParams` → `EnvironmentStatusResponse` | 只读已配置environment状态；不推断其在线即可访问任意项目。 |

### 7.3 逐方法全部参数与返回

以下响应均为schema声明；实际取样只限第4节列出的只读操作。除明确已有证据，所有逐方法busy、空结果、无效ID、并发修改、权限不足的错误码／对象均未实测，不从返回类型构造错误承诺。无参数方法以空对象调用；没有响应属性不表示模型工作已完成。

#### 7.3.1 `initialize`

所属层：App Server客户端请求；S（方法存在于非实验导出）。初始化本连接。实测0.163.0的userAgent；需再发initialized notification。重复初始化／未初始化请求的错误语义见通用段。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `capabilities` | `InitializeCapabilities \| null` | 否 | 未声明 | 未声明 | — |
| `clientInfo` | `ClientInfo` | 是 | 未声明 | 未声明 | — |

成功返回类型：`InitializeResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `codexHome` | `AbsolutePathBuf` | 是 | 未声明 | 未声明 | Absolute path to the server's $CODEX_HOME directory. |
| `platformFamily` | `string` | 是 | 未声明 | 未声明 | Platform family for the running app-server target, for example &#96;"unix"&#96; or &#96;"windows"&#96;. |
| `platformOs` | `string` | 是 | 未声明 | 未声明 | Operating system for the running app-server target, for example &#96;"macos"&#96;, &#96;"linux"&#96;, or &#96;"windows"&#96;. |
| `userAgent` | `string` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "codexHome": "<AbsolutePathBuf>",
  "platformFamily": "<string>",
  "platformOs": "<string>",
  "userAgent": "<string>"
}
```

#### 7.3.2 `thread/start`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：创建thread及订阅该连接的事件；不等同turn/start。ephemeral、historyMode和工作区／权限覆盖按入参前提处理；本轮未执行。

方法原说明：NEW APIs

实验导出新增根参数：`allowProviderModelFallback`、`daybreakEnabled`、`dynamicTools`、`environments`、`experimentalRawEvents`、`historyMode`、`mockExperimentalField`、`multiAgentMode`、`permissions`、`projectId`、`runtimeWorkspaceRoots`、`selectedCapabilityRoots`。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `allowProviderModelFallback` | `boolean` | 否 | 未声明 | 未声明 | Allow a provider with an authoritative static model catalog to replace an unavailable requested model with its default. |
| `approvalPolicy` | `AskForApproval \| null` | 否 | 未声明 | 未声明 | — |
| `approvalsReviewer` | `ApprovalsReviewer \| null` | 否 | 未声明 | 未声明 | Override where approval requests are routed for review on this thread and subsequent turns. |
| `baseInstructions` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `config` | `{ [key: string]: unknown; } \| null` | 否 | 未声明 | {"additionalProperties":true} | — |
| `cwd` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `daybreakEnabled` | `boolean \| null` | 否 | 未声明 | 未声明 | Initial Daybreak choice for this persistent thread. Omitted or null leaves it unset. This does not select a turn's &#96;cyberAccessProgram&#96; or grant access. Not supported for ephemeral threads. |
| `developerInstructions` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `dynamicTools` | `Array<DynamicToolSpec> \| null` | 否 | `null` | 未声明 | — |
| `environments` | `Array<TurnEnvironmentParams> \| null` | 否 | 未声明 | 未声明 | Optional sticky environments for this thread.<br><br>Omitted selects the default environment when environment access is enabled. Empty disables environment access for turns that do not provide a turn override. Non-empty selects the first environment as the current turn environment. |
| `ephemeral` | `boolean \| null` | 否 | 未声明 | 未声明 | — |
| `experimentalRawEvents` | `boolean` | 否 | 未声明 | 未声明 | If true, opt into emitting raw Responses API items on the event stream. This is for internal use only (e.g. Codex Cloud). |
| `historyMode` | `ThreadHistoryMode \| null` | 否 | 未声明 | 未声明 | Persisted thread history contract to use for this new thread. |
| `mockExperimentalField` | `string \| null` | 否 | 未声明 | 未声明 | Test-only experimental field used to validate experimental gating and schema filtering behavior in a stable way. |
| `model` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `modelProvider` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `multiAgentMode` | `MultiAgentMode \| null` | 否 | 未声明 | 未声明 | @deprecated Ignored. Use Ultra reasoning effort for proactive multi-agent behavior. |
| `permissions` | `string \| null` | 否 | 未声明 | 未声明 | Named profile id for this thread. Cannot be combined with &#96;sandbox&#96;. |
| `personality` | `Personality \| null` | 否 | 未声明 | 未声明 | @deprecated &#96;friendly&#96; and &#96;pragmatic&#96; no longer select a style. |
| `projectId` | `string \| null` | 否 | 未声明 | 未声明 | Optional project identity for this new thread. Durable threads persist the assignment; ephemeral threads expose it only in live responses. |
| `runtimeWorkspaceRoots` | `Array<AbsolutePathBuf> \| null` | 否 | 未声明 | 未声明 | Replace the thread's runtime workspace roots. Paths must be absolute. |
| `sandbox` | `SandboxMode \| null` | 否 | 未声明 | 未声明 | — |
| `selectedCapabilityRoots` | `Array<SelectedCapabilityRoot> \| null` | 否 | 未声明 | 未声明 | Capability roots selected for this thread by the hosting platform. |
| `serviceName` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `serviceTier` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `sessionStartSource` | `ThreadStartSource \| null` | 否 | 未声明 | 未声明 | — |
| `threadSource` | `ThreadSource \| null` | 否 | 未声明 | 未声明 | Optional client-supplied analytics source classification for this thread. |

成功返回类型：`ThreadStartResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `activePermissionProfile` | `ActivePermissionProfile \| null` | 否 | `null` | 未声明 | Named or implicit built-in profile that produced the active permissions, when known. |
| `approvalPolicy` | `AskForApproval` | 是 | 未声明 | 未声明 | — |
| `approvalsReviewer` | `ApprovalsReviewer` | 是 | 未声明 | 未声明 | Reviewer currently used for approval requests on this thread. |
| `cwd` | `AbsolutePathBuf` | 是 | 未声明 | 未声明 | — |
| `disabledPluginIds` | `Array<string>` | 否 | `[]` | 未声明 | Saved list of disabled plugin IDs. Does not yet filter plugin capabilities. |
| `instructionSources` | `Array<LegacyAppPathString>` | 否 | `[]` | 未声明 | Environment-native paths to instruction source files currently loaded for this thread. |
| `model` | `string` | 是 | 未声明 | 未声明 | — |
| `modelProvider` | `string` | 是 | 未声明 | 未声明 | — |
| `multiAgentMode` | `MultiAgentMode` | 否 | `"explicitRequestOnly"` | 未声明 | @deprecated Always &#96;explicitRequestOnly&#96;. Use &#96;reasoningEffort&#96; for Ultra behavior. |
| `reasoningEffort` | `ReasoningEffort \| null` | 否 | 未声明 | 未声明 | — |
| `runtimeWorkspaceRoots` | `Array<AbsolutePathBuf>` | 否 | `[]` | 未声明 | Thread-scoped runtime workspace roots used to materialize &#96;:workspace_roots&#96;. |
| `sandbox` | `SandboxPolicy` | 是 | 未声明 | 未声明 | Legacy sandbox policy retained for compatibility. Experimental clients should prefer &#96;activePermissionProfile&#96; for profile provenance. |
| `serviceTier` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `thread` | `Thread` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "activePermissionProfile": "<ActivePermissionProfile | null>",
  "approvalPolicy": "<AskForApproval>",
  "approvalsReviewer": "<ApprovalsReviewer>",
  "cwd": "<AbsolutePathBuf>",
  "disabledPluginIds": "<Array<string>>",
  "instructionSources": "<Array<LegacyAppPathString>>",
  "model": "<string>",
  "modelProvider": "<string>",
  "multiAgentMode": "<MultiAgentMode>",
  "reasoningEffort": "<ReasoningEffort | null>",
  "runtimeWorkspaceRoots": "<Array<AbsolutePathBuf>>",
  "sandbox": "<SandboxPolicy>",
  "serviceTier": "<string | null>",
  "thread": "<Thread>"
}
```

#### 7.3.3 `thread/resume`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写／加载：按threadId重入现有运行实例或加载历史。非运行时history > 非空path > threadId；运行中path只作一致性检查。不是只读，也不是恢复已interrupted turn的同名操作。

Params原说明：There are three ways to resume a thread: 1. By thread_id: load the thread from disk by thread_id and resume it. 2. By history: instantiate the thread from memory and resume it. 3. By path: load the thread from disk by path and resume it.

For non-running threads, the precedence is: history > non-empty path > thread_id. If using history or a non-empty path for a non-running thread, the thread_id param will be ignored.

If thread_id identifies a running thread, app-server rejoins that thread and treats a non-empty path as a consistency check against the active rollout path. Empty string path values are treated as absent.

Prefer using thread_id whenever possible.

实验导出新增根参数：`history`、`initialTurnsPage`、`path`、`permissions`、`runtimeWorkspaceRoots`。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `approvalPolicy` | `AskForApproval \| null` | 否 | 未声明 | 未声明 | — |
| `approvalsReviewer` | `ApprovalsReviewer \| null` | 否 | 未声明 | 未声明 | Override where approval requests are routed for review on this thread and subsequent turns. |
| `baseInstructions` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `config` | `{ [key: string]: unknown; } \| null` | 否 | 未声明 | {"additionalProperties":true} | — |
| `cwd` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `developerInstructions` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `excludeTurns` | `boolean` | 否 | 未声明 | 未声明 | When true, return only thread metadata and live-resume state without populating &#96;thread.turns&#96;. This is useful when the client plans to call &#96;thread/turns/list&#96; immediately after resuming. Full-history hydration is deprecated for paginated threads; use this with &#96;thread/turns/list&#96; and &#96;thread/items/list&#96; instead. |
| `history` | `Array<ResponseItem> \| null` | 否 | 未声明 | 未声明 | [UNSTABLE] FOR CODEX CLOUD - DO NOT USE. If specified, the thread will be resumed with the provided history instead of loaded from disk. |
| `initialTurnsPage` | `ThreadResumeInitialTurnsPageParams \| null` | 否 | 未声明 | 未声明 | When present, include a &#96;thread/turns/list&#96; page in the resume response so clients can bootstrap recent turns without a second request. |
| `model` | `string \| null` | 否 | 未声明 | 未声明 | Configuration overrides for the resumed thread, if any. |
| `modelProvider` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `path` | `string \| null` | 否 | `null` | 未声明 | [UNSTABLE] Specify the rollout path to resume from. If specified for a non-running thread, the thread_id param will be ignored. If thread_id identifies a running thread, the path must match the active rollout path. |
| `permissions` | `string \| null` | 否 | 未声明 | 未声明 | Named profile id for the resumed thread. Cannot be combined with &#96;sandbox&#96;. |
| `personality` | `Personality \| null` | 否 | 未声明 | 未声明 | @deprecated &#96;friendly&#96; and &#96;pragmatic&#96; no longer select a style. Changing this does not rewrite the thread's existing instructions. |
| `runtimeWorkspaceRoots` | `Array<AbsolutePathBuf> \| null` | 否 | 未声明 | 未声明 | Replace the thread's runtime workspace roots. Paths must be absolute. |
| `sandbox` | `SandboxMode \| null` | 否 | 未声明 | 未声明 | — |
| `serviceTier` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadResumeResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `activePermissionProfile` | `ActivePermissionProfile \| null` | 否 | `null` | 未声明 | Named or implicit built-in profile that produced the active permissions, when known. |
| `approvalPolicy` | `AskForApproval` | 是 | 未声明 | 未声明 | — |
| `approvalsReviewer` | `ApprovalsReviewer` | 是 | 未声明 | 未声明 | Reviewer currently used for approval requests on this thread. |
| `collaborationMode` | `CollaborationMode \| null` | 否 | 未声明 | 未声明 | Effective collaboration mode. Absent when resuming from an older server. |
| `cwd` | `AbsolutePathBuf` | 是 | 未声明 | 未声明 | — |
| `disabledPluginIds` | `Array<string>` | 否 | `[]` | 未声明 | Saved list of disabled plugin IDs. Does not yet filter plugin capabilities. |
| `initialTurnsPage` | `TurnsPage \| null` | 否 | `null` | 未声明 | &#96;thread/turns/list&#96; page returned when requested by &#96;initialTurnsPage&#96;. |
| `instructionSources` | `Array<LegacyAppPathString>` | 否 | `[]` | 未声明 | Environment-native paths to instruction source files currently loaded for this thread. |
| `itemsBackwardsCursor` | `string \| null` | 否 | `null` | 未声明 | Opaque cursor for hydrating paginated items backwards.<br><br>Pass this as &#96;cursor&#96; to &#96;thread/items/list&#96; with &#96;sortDirection: "desc"&#96;. The first page includes the item identified by the cursor. |
| `model` | `string` | 是 | 未声明 | 未声明 | — |
| `modelProvider` | `string` | 是 | 未声明 | 未声明 | — |
| `multiAgentMode` | `MultiAgentMode` | 否 | `"explicitRequestOnly"` | 未声明 | @deprecated Always &#96;explicitRequestOnly&#96;. Use &#96;reasoningEffort&#96; for Ultra behavior. |
| `reasoningEffort` | `ReasoningEffort \| null` | 否 | 未声明 | 未声明 | — |
| `runtimeWorkspaceRoots` | `Array<AbsolutePathBuf>` | 否 | `[]` | 未声明 | Thread-scoped runtime workspace roots used to materialize &#96;:workspace_roots&#96;. |
| `sandbox` | `SandboxPolicy` | 是 | 未声明 | 未声明 | Legacy sandbox policy retained for compatibility. Experimental clients should prefer &#96;activePermissionProfile&#96; for profile provenance. |
| `serviceTier` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `thread` | `Thread` | 是 | 未声明 | 未声明 | — |
| `turnsBackwardsCursor` | `string \| null` | 否 | `null` | 未声明 | Opaque cursor for hydrating paginated turns backwards.<br><br>Pass this as &#96;cursor&#96; to &#96;thread/turns/list&#96; with &#96;sortDirection: "desc"&#96;. The first page includes the turn identified by the cursor. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "activePermissionProfile": "<ActivePermissionProfile | null>",
  "approvalPolicy": "<AskForApproval>",
  "approvalsReviewer": "<ApprovalsReviewer>",
  "collaborationMode": "<CollaborationMode | null>",
  "cwd": "<AbsolutePathBuf>",
  "disabledPluginIds": "<Array<string>>",
  "initialTurnsPage": "<TurnsPage | null>",
  "instructionSources": "<Array<LegacyAppPathString>>",
  "itemsBackwardsCursor": "<string | null>",
  "model": "<string>",
  "modelProvider": "<string>",
  "multiAgentMode": "<MultiAgentMode>",
  "reasoningEffort": "<ReasoningEffort | null>",
  "runtimeWorkspaceRoots": "<Array<AbsolutePathBuf>>",
  "sandbox": "<SandboxPolicy>",
  "serviceTier": "<string | null>",
  "thread": "<Thread>",
  "turnsBackwardsCursor": "<string | null>"
}
```

#### 7.3.4 `thread/fork`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：复制历史产生新thread。lastTurnId含该轮且该轮不可inProgress，beforeTurnId不含该轮，两者互斥；可ephemeral。deferGoalContinuation涉及goal续行，不推断无副作用。

Params原说明：There are two ways to fork a thread: 1. By thread_id: load the thread from disk by thread_id and fork it into a new thread. 2. By path: load the thread from disk by path and fork it into a new thread.

If using a non-empty path, the thread_id param will be ignored. Empty string path values are treated as absent.

Prefer using thread_id whenever possible.

实验导出新增根参数：`beforeTurnId`、`deferGoalContinuation`、`experimentalPredictionMode`、`path`、`permissions`、`runtimeWorkspaceRoots`。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `approvalPolicy` | `AskForApproval \| null` | 否 | 未声明 | 未声明 | — |
| `approvalsReviewer` | `ApprovalsReviewer \| null` | 否 | 未声明 | 未声明 | Override where approval requests are routed for review on this thread and subsequent turns. |
| `baseInstructions` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `beforeTurnId` | `string \| null` | 否 | 未声明 | 未声明 | Optional turn id to fork before, excluding that turn and all later turns. Cannot be combined with &#96;last_turn_id&#96;. |
| `config` | `{ [key: string]: unknown; } \| null` | 否 | 未声明 | {"additionalProperties":true} | — |
| `cwd` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `deferGoalContinuation` | `boolean` | 否 | 未声明 | 未声明 | When true, carry the source thread's current goal into the fork without starting its initial automatic continuation. The next explicit turn owns the goal lifecycle, and normal automatic continuation resumes after it. |
| `developerInstructions` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `ephemeral` | `boolean` | 否 | 未声明 | 未声明 | — |
| `excludeTurns` | `boolean` | 否 | 未声明 | 未声明 | When true, return only thread metadata and live fork state without populating &#96;thread.turns&#96;. This is useful when the client plans to call &#96;thread/turns/list&#96; immediately after forking. Full-history hydration is deprecated for paginated threads; use this with &#96;thread/turns/list&#96; and &#96;thread/items/list&#96; instead. |
| `experimentalPredictionMode` | `boolean` | 否 | 未声明 | 未声明 | Start from the loaded parent's effective config, tools, environments, and persisted history to maximize prompt-cache reuse. Requires a loaded, persisted parent and &#96;ephemeral: true&#96;. Enables &#96;features.reasoning_effort_override&#96; on the fork. Cannot be combined with configuration overrides, &#96;path&#96;, &#96;lastTurnId&#96;, or &#96;beforeTurnId&#96;. |
| `lastTurnId` | `string \| null` | 否 | 未声明 | 未声明 | Optional last turn id to fork through, inclusive.<br><br>When specified, turns after &#96;last_turn_id&#96; are omitted from the fork. The referenced turn cannot be in progress. |
| `model` | `string \| null` | 否 | 未声明 | 未声明 | Configuration overrides for the forked thread, if any. |
| `modelProvider` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `path` | `string \| null` | 否 | `null` | 未声明 | [UNSTABLE] Specify the rollout path to fork from. If specified, the thread_id param will be ignored. |
| `permissions` | `string \| null` | 否 | 未声明 | 未声明 | Named profile id for the forked thread. Cannot be combined with &#96;sandbox&#96;. |
| `runtimeWorkspaceRoots` | `Array<AbsolutePathBuf> \| null` | 否 | 未声明 | 未声明 | Replace the thread's runtime workspace roots. Paths must be absolute. |
| `sandbox` | `SandboxMode \| null` | 否 | 未声明 | 未声明 | — |
| `serviceTier` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `threadSource` | `ThreadSource \| null` | 否 | 未声明 | 未声明 | Optional client-supplied analytics source classification for this forked thread. |

成功返回类型：`ThreadForkResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `activePermissionProfile` | `ActivePermissionProfile \| null` | 否 | `null` | 未声明 | Named or implicit built-in profile that produced the active permissions, when known. |
| `approvalPolicy` | `AskForApproval` | 是 | 未声明 | 未声明 | — |
| `approvalsReviewer` | `ApprovalsReviewer` | 是 | 未声明 | 未声明 | Reviewer currently used for approval requests on this thread. |
| `cwd` | `AbsolutePathBuf` | 是 | 未声明 | 未声明 | — |
| `disabledPluginIds` | `Array<string>` | 否 | `[]` | 未声明 | Saved list of disabled plugin IDs. Does not yet filter plugin capabilities. |
| `instructionSources` | `Array<LegacyAppPathString>` | 否 | `[]` | 未声明 | Environment-native paths to instruction source files currently loaded for this thread. |
| `model` | `string` | 是 | 未声明 | 未声明 | — |
| `modelProvider` | `string` | 是 | 未声明 | 未声明 | — |
| `multiAgentMode` | `MultiAgentMode` | 否 | `"explicitRequestOnly"` | 未声明 | @deprecated Always &#96;explicitRequestOnly&#96;. Use &#96;reasoningEffort&#96; for Ultra behavior. |
| `reasoningEffort` | `ReasoningEffort \| null` | 否 | 未声明 | 未声明 | — |
| `runtimeWorkspaceRoots` | `Array<AbsolutePathBuf>` | 否 | `[]` | 未声明 | Thread-scoped runtime workspace roots used to materialize &#96;:workspace_roots&#96;. |
| `sandbox` | `SandboxPolicy` | 是 | 未声明 | 未声明 | Legacy sandbox policy retained for compatibility. Experimental clients should prefer &#96;activePermissionProfile&#96; for profile provenance. |
| `serviceTier` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `thread` | `Thread` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "activePermissionProfile": "<ActivePermissionProfile | null>",
  "approvalPolicy": "<AskForApproval>",
  "approvalsReviewer": "<ApprovalsReviewer>",
  "cwd": "<AbsolutePathBuf>",
  "disabledPluginIds": "<Array<string>>",
  "instructionSources": "<Array<LegacyAppPathString>>",
  "model": "<string>",
  "modelProvider": "<string>",
  "multiAgentMode": "<MultiAgentMode>",
  "reasoningEffort": "<ReasoningEffort | null>",
  "runtimeWorkspaceRoots": "<Array<AbsolutePathBuf>>",
  "sandbox": "<SandboxPolicy>",
  "serviceTier": "<string | null>",
  "thread": "<Thread>"
}
```

#### 7.3.5 `thread/archive`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：归档持久日志。官网描述会尝试归档spawn后代；每个实际归档对象分别发事件，后代失败并不必然使根请求失败。本轮未执行。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadArchiveResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.6 `thread/delete`

所属层：App Server客户端请求；S（方法存在于非实验导出）。破坏性写：删除持久thread及spawn后代的官方语义；不是取消订阅或归档。本轮未调用，具体错误与业务清理没有实测。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadDeleteResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.7 `thread/unsubscribe`

所属层：App Server客户端请求；S（方法存在于非实验导出）。修改本连接订阅；status可unsubscribed/notSubscribed/notLoaded。最后订阅离开后的卸载有活动宽限期，不能理解为立即取消运行。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadUnsubscribeResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `ThreadUnsubscribeStatus` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "status": "<ThreadUnsubscribeStatus>"
}
```

#### 7.3.8 `thread/increment_elicitation`

所属层：App Server客户端请求；E（仅实验导出）。写：增加thread-local带外elicitation计数，计数非零时暂停timeout accounting；它不是工具wait或模型turn暂停。

方法原说明：Increment the thread-local out-of-band elicitation counter.

This is used by external helpers to pause timeout accounting while a user approval or other elicitation is pending outside the app-server request flow.

Params原说明：Parameters for `thread/increment_elicitation`.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | Thread whose out-of-band elicitation counter should be incremented. |

成功返回类型：`ThreadIncrementElicitationResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `count` | `integer` | 是 | 未声明 | {"format":"int64"} | Current out-of-band elicitation count after the increment. |
| `paused` | `boolean` | 是 | 未声明 | 未声明 | Whether timeout accounting is paused after applying the increment. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "count": "<integer>",
  "paused": "<boolean>"
}
```

#### 7.3.9 `thread/decrement_elicitation`

所属层：App Server客户端请求；E（仅实验导出）。写：减少同一带外elicitation计数；到零恢复timeout accounting。配对及下溢错误未实测。

方法原说明：Decrement the thread-local out-of-band elicitation counter.

When the count reaches zero, timeout accounting resumes for the thread.

Params原说明：Parameters for `thread/decrement_elicitation`.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | Thread whose out-of-band elicitation counter should be decremented. |

成功返回类型：`ThreadDecrementElicitationResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `count` | `integer` | 是 | 未声明 | {"format":"int64"} | Current out-of-band elicitation count after the decrement. |
| `paused` | `boolean` | 是 | 未声明 | 未声明 | Whether timeout accounting remains paused after applying the decrement. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "count": "<integer>",
  "paused": "<boolean>"
}
```

#### 7.3.10 `thread/name/set`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：设置真实thread name，关联thread/name/updated；返回空属性schema不等同App改名工具的结果。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `string` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadSetNameResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.11 `thread/prediction/request`

所属层：App Server客户端请求；E（仅实验导出）。写／计算：请求给定sourceTurnId的预测；结果与prediction/updated事件相关。前提、模型成本和忙碌规则未实测。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `sourceTurnId` | `string` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadPredictionRequestResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.12 `thread/goal/set`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：设置／修改goal，可能参与自动继续。status是Goal状态，不是TurnStatus；预算、暂停等字段保留原schema语义。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `objective` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `origin` | `ThreadGoalMutationOrigin \| null` | 否 | 未声明 | 未声明 | Missing provenance does not supply user authorization. |
| `status` | `ThreadGoalStatus \| null` | 否 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `tokenBudget` | `integer \| null` | 否 | 未声明 | {"format":"int64"} | — |

成功返回类型：`ThreadGoalSetResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `goal` | `ThreadGoal` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "goal": "<ThreadGoal>"
}
```

#### 7.3.13 `thread/goal/get`

所属层：App Server客户端请求；S（方法存在于非实验导出）。只读goal；可能返回null。没有goal与目标完成是不同状态。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadGoalGetResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `goal` | `ThreadGoal \| null` | 否 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "goal": "<ThreadGoal | null>"
}
```

#### 7.3.14 `thread/goal/clear`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：清除goal，关联goal/cleared，不用于删除thread或中断任意工具。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `origin` | `ThreadGoalMutationOrigin \| null` | 否 | 未声明 | 未声明 | Missing provenance does not supply user authorization. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadGoalClearResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cleared` | `boolean` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "cleared": "<boolean>"
}
```

#### 7.3.15 `thread/queue/add`

所属层：App Server客户端请求；E（仅实验导出）。写：添加input和clientUserMessageId，回queuedSubmission。schema没有证明同ID冲突处理、持久化事务或投递exactly-once；未额外采样。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `clientUserMessageId` | `string` | 是 | 未声明 | 未声明 | — |
| `input` | `Array<UserInput>` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadQueueAddResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `queuedSubmission` | `QueuedSubmission` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "queuedSubmission": "<QueuedSubmission>"
}
```

#### 7.3.16 `thread/queue/list`

所属层：App Server客户端请求；E（仅实验导出）。只读分页队列；本轮实测data:[]、nextCursor:null。不是读取turn历史。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque pagination cursor returned by a previous call. |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | Optional page size; defaults to the standard thread-list page size. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadQueueListResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Array<QueuedSubmission>` | 是 | 未声明 | 未声明 | — |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor for the next page, or &#96;null&#96; when no submissions remain. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "data": "<Array<QueuedSubmission>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.17 `thread/queue/update`

所属层：App Server客户端请求；E（仅实验导出）。写：按queuedSubmissionId替换input，回queuedSubmission。并发消费或不存在ID的错误／幂等性未实测。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `input` | `Array<UserInput>` | 是 | 未声明 | 未声明 | — |
| `queuedSubmissionId` | `string` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadQueueUpdateResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `queuedSubmission` | `QueuedSubmission` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "queuedSubmission": "<QueuedSubmission>"
}
```

#### 7.3.18 `thread/queue/delete`

所属层：App Server客户端请求；E（仅实验导出）。写：按queuedSubmissionId删除，回deleted:boolean。不能把deleted:false解释为网络失败；可能已不在队列，具体原因需其他证据。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `queuedSubmissionId` | `string` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadQueueDeleteResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `deleted` | `boolean` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "deleted": "<boolean>"
}
```

#### 7.3.19 `thread/queue/reorder`

所属层：App Server客户端请求；E（仅实验导出）。写：提交queuedSubmissionIds顺序。是否要求全量ID、并发冲突和不在队列ID的处理未在schema中说明。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `queuedSubmissionIds` | `Array<string>` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadQueueReorderResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.20 `thread/queue/start`

所属层：App Server客户端请求；E（仅实验导出）。写／执行：启动队列提交，回Turn。queuedSubmissionId可省略或null；默认选哪项、忙碌时是否拒绝等前提未由schema明确，未采样。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `queuedSubmissionId` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadQueueStartResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `turn` | `Turn` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "turn": "<Turn>"
}
```

#### 7.3.21 `thread/metadata/update`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：更新daybreakEnabled、gitInfo、projectId。projectId省略不变、空字符串清空、已有ID重新关联；当前schema没有isPinned。

实验导出新增根参数：`daybreakEnabled`、`projectId`。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `daybreakEnabled` | `boolean \| null` | 否 | 未声明 | 未声明 | Save the client's Daybreak choice for this persistent thread. Omitted or null leaves it unchanged. This does not select a turn's &#96;cyberAccessProgram&#96; or grant access. |
| `gitInfo` | `ThreadMetadataGitInfoUpdateParams \| null` | 否 | 未声明 | 未声明 | Patch the stored Git metadata for this thread. Omit a field to leave it unchanged, set it to &#96;null&#96; to clear it, or provide a string to replace the stored value. |
| `projectId` | `string \| null` | 否 | 未声明 | 未声明 | Omit to leave the project unchanged, use an empty string to clear it, or provide an existing project ID to assign it. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadMetadataUpdateResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `thread` | `Thread` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "thread": "<Thread>"
}
```

#### 7.3.22 `thread/attachment/add`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：以attachmentType+identityKey给thread关联自由JSON payload。不是上传文件字节或赋予任意文件读取权。

Params原说明：Parameters for creating or locating an attachment on its owning thread.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `attachmentType` | `string` | 是 | 未声明 | 未声明 | — |
| `identityKey` | `string` | 是 | 未声明 | 未声明 | — |
| `payload` | `unknown` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadAttachmentAddResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `attachment` | `ThreadAttachment` | 是 | 未声明 | 未声明 | — |
| `outcome` | `ThreadAttachmentAddOutcome` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "attachment": "<ThreadAttachment>",
  "outcome": "<ThreadAttachmentAddOutcome>"
}
```

#### 7.3.23 `thread/attachment/list`

所属层：App Server客户端请求；S（方法存在于非实验导出）。只读分页thread附件；元素结构见ThreadAttachment。与App list_artifacts聚合结果分开。

Params原说明：Parameters for listing attachments from one thread.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadAttachmentListResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Array<ThreadAttachment>` | 是 | 未声明 | 未声明 | — |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "data": "<Array<ThreadAttachment>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.24 `thread/attachmentOwner/list`

所属层：App Server客户端请求；S（方法存在于非实验导出）。只读：反查某个attachmentType+identityKey的拥有thread，可按archived筛选；不假定包含全宿主App附件。

Params原说明：Parameters for reverse lookup by attachment identity within this server's store.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `archived` | `boolean \| null` | 否 | 未声明 | 未声明 | Omitted or null returns all matches; false returns non-archived threads only. |
| `attachmentType` | `string` | 是 | 未声明 | 未声明 | — |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `identityKey` | `string` | 是 | 未声明 | 未声明 | — |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | — |

成功返回类型：`ThreadAttachmentOwnerListResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Array<ThreadAttachmentOwner>` | 是 | 未声明 | 未声明 | — |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "data": "<Array<ThreadAttachmentOwner>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.25 `thread/attachment/remove`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：移除thread附件关联；没有由此推断外部PR、原始文件或工作树已删除。

Params原说明：Parameters for deleting an attachment by its stable thread-local identity.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `attachmentType` | `string` | 是 | 未声明 | 未声明 | — |
| `identityKey` | `string` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadAttachmentRemoveResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.26 `thread/section/move`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：在服务端section排序中移动thread，sectionId:null移出，beforeThreadId省略或null追加。不是转移执行宿主。

Params原说明：Parameters for moving a thread within a server-owned section ordering.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `beforeThreadId` | `string \| null` | 否 | 未声明 | 未声明 | Existing thread to insert before; omission or null appends to the section. |
| `sectionId` | `string \| null` | 是 | 未声明 | 未声明 | Destination section, or &#96;null&#96; to remove the thread from its section. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | Thread to move into, within, or out of a section. |

成功返回类型：`ThreadSectionMoveResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.27 `thread/settings/update`

所属层：App Server客户端请求；E（仅实验导出）。写：修改thread设置；permissions/sandboxPolicy及其他互斥关系以描述为准。不是给当前active turn追加输入。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `approvalPolicy` | `AskForApproval \| null` | 否 | 未声明 | 未声明 | Override the approval policy for subsequent turns. |
| `approvalsReviewer` | `ApprovalsReviewer \| null` | 否 | 未声明 | 未声明 | Override where approval requests are routed for subsequent turns. |
| `collaborationMode` | `CollaborationMode \| null` | 否 | 未声明 | 未声明 | EXPERIMENTAL - Set a pre-set collaboration mode for subsequent turns.<br><br>For &#96;collaboration_mode.settings.developer_instructions&#96;, &#96;null&#96; means "use the built-in instructions for the selected mode". |
| `cwd` | `string \| null` | 否 | 未声明 | 未声明 | Override the working directory for subsequent turns. |
| `disabledPluginIds` | `Array<string> \| null` | 否 | 未声明 | 未声明 | Replace this thread's disabled plugin IDs. Omitted/null preserves the list; [] clears it. |
| `effort` | `ReasoningEffort \| null` | 否 | 未声明 | 未声明 | Override the reasoning effort for subsequent turns. |
| `model` | `string \| null` | 否 | 未声明 | 未声明 | Override the model for subsequent turns. |
| `multiAgentMode` | `MultiAgentMode \| null` | 否 | 未声明 | 未声明 | @deprecated Ignored. Use &#96;effort: "ultra"&#96; for proactive multi-agent behavior. |
| `permissions` | `string \| null` | 否 | 未声明 | 未声明 | Select a named permissions profile id for subsequent turns. Cannot be combined with &#96;sandboxPolicy&#96;. |
| `personality` | `Personality \| null` | 否 | 未声明 | 未声明 | @deprecated &#96;friendly&#96; and &#96;pragmatic&#96; no longer select a style. Changing this does not rewrite the thread's existing instructions. |
| `sandboxPolicy` | `SandboxPolicy \| null` | 否 | 未声明 | 未声明 | Override the sandbox policy for subsequent turns. |
| `serviceTier` | `string \| null` | 否 | 未声明 | 未声明 | Override the service tier for subsequent turns. &#96;null&#96; clears the current service tier; omission leaves it unchanged. |
| `summary` | `ReasoningSummary \| null` | 否 | 未声明 | 未声明 | Override the reasoning summary for subsequent turns. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadSettingsUpdateResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.28 `thread/memoryMode/set`

所属层：App Server客户端请求；E（仅实验导出）。写：设置thread memory mode；不替代会话读态、消息收件箱或用户授权。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `mode` | `ThreadMemoryMode` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadMemoryModeSetResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.29 `thread/unarchive`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：恢复归档thread，回Thread并关联unarchived事件；不是恢复先前运行中的turn。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadUnarchiveResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `thread` | `Thread` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "thread": "<Thread>"
}
```

#### 7.3.30 `thread/compact/start`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写／执行：异步压缩历史，空响应后仍要看turn/item事件。不是整个任务已完成的回执。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadCompactStartResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.31 `thread/shellCommand`

所属层：App Server客户端请求；S（方法存在于非实验导出）。执行：用户发起shell命令；官网明确在sandbox外full access执行，不继承thread sandbox policy。不能作为只读调研探针。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `command` | `string` | 是 | 未声明 | 未声明 | Shell command string evaluated by the thread's configured shell. Unlike &#96;command/exec&#96;, this intentionally preserves shell syntax such as pipes, redirects, and quoting. This runs unsandboxed with full access rather than inheriting the thread sandbox policy. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `timeoutMs` | `integer \| null` | 否 | 未声明 | {"format":"int64"} | Maximum execution time in milliseconds. Defaults to one hour when omitted or null. Must be non-negative; zero requests an immediate timeout, not unlimited execution. Does not affect the immediate RPC acknowledgement. |

成功返回类型：`ThreadShellCommandResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.32 `thread/approveGuardianDeniedAction`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写／执行：批准指定已被guardian拒绝的动作；属于额外权限／执行决策，本轮未调用。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `event` | `unknown` | 是 | 未声明 | 未声明 | Serialized &#96;codex_protocol::protocol::GuardianAssessmentEvent&#96;. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadApproveGuardianDeniedActionResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.33 `thread/backgroundTerminals/clean`

所属层：App Server客户端请求；E（仅实验导出）。执行：清理thread全部运行中后台终端；可能打断真实进程。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadBackgroundTerminalsCleanResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.34 `thread/backgroundTerminals/list`

所属层：App Server客户端请求；E（仅实验导出）。只读：列loaded thread后台终端，cursor分页；不等同turn运行状态。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque pagination cursor returned by a previous call. |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | Optional page size. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadBackgroundTerminalsListResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Array<ThreadBackgroundTerminal>` | 是 | 未声明 | 未声明 | — |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to pass to the next call to continue after the last item. If None, there are no more items to return. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "data": "<Array<ThreadBackgroundTerminal>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.35 `thread/backgroundTerminals/terminate`

所属层：App Server客户端请求；E（仅实验导出）。执行：按app-server processId终止一个后台终端。不是turn/interrupt。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `processId` | `string` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadBackgroundTerminalsTerminateResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `terminated` | `boolean` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "terminated": "<boolean>"
}
```

#### 7.3.36 `thread/revert`

所属层：App Server客户端请求；S（方法存在于非实验导出）。破坏性历史写：移除beforeTurnId及后续turn；官网说明不回退文件，仅persistent paginated且loaded thread支持；本轮未执行。

Params原说明：Replace a paginated thread's durable history with the prefix before one turn.

This only changes persisted conversation history. It does not revert local file changes.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `beforeTurnId` | `string` | 是 | 未声明 | 未声明 | Turn excluded from the replacement history, together with every later turn. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadRevertResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `itemsBackwardsCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor for hydrating paginated items backwards.<br><br>Pass this as &#96;cursor&#96; to &#96;thread/items/list&#96; with &#96;sortDirection: "desc"&#96;. The first page includes the item identified by the cursor. |
| `thread` | `Thread` | 是 | 未声明 | 未声明 | Updated loaded thread metadata. &#96;turns&#96; is always empty; hydrate retained history through &#96;thread/turns/list&#96;. |
| `turnsBackwardsCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor for hydrating paginated turns backwards.<br><br>Pass this as &#96;cursor&#96; to &#96;thread/turns/list&#96; with &#96;sortDirection: "desc"&#96;. The first page includes the turn identified by the cursor. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "itemsBackwardsCursor": "<string | null>",
  "thread": "<Thread>",
  "turnsBackwardsCursor": "<string | null>"
}
```

#### 7.3.37 `thread/list`

所属层：App Server客户端请求；S（方法存在于非实验导出）。只读、过滤后分页；含projectId/sectionId、source、parent/ancestor等过滤。parent与ancestor不可合用；没有App全置顶聚合。

实验导出新增根参数：`ancestorThreadId`、`parentThreadId`、`projectId`。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `ancestorThreadId` | `string \| null` | 否 | 未声明 | 未声明 | Optional ancestor thread filter. Returns spawned descendants at any depth, excluding the ancestor itself. Mutually exclusive with &#96;parentThreadId&#96;. |
| `archived` | `boolean \| null` | 否 | 未声明 | 未声明 | Optional archived filter; when set to true, only archived threads are returned. If false or null, only non-archived threads are returned. |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque pagination cursor returned by a previous call. |
| `cwd` | `ThreadListCwdFilter \| null` | 否 | 未声明 | 未声明 | Optional cwd filter or filters; when set, only threads whose session cwd exactly matches one of these paths are returned. |
| `excludedThreadIds` | `Array<string> \| null` | 否 | 未声明 | 未声明 | Thread IDs to exclude before applying the result limit. Up to 100 entries; invalid IDs or a larger list are rejected, never truncated. Send the same exclusions on each page. Omitted, null, or empty means no exclusions. |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | Optional page size; defaults to a reasonable server-side value. |
| `modelProviders` | `Array<string> \| null` | 否 | 未声明 | 未声明 | Optional provider filter; when set, only sessions recorded under these providers are returned. When present but empty, includes all providers. |
| `originators` | `Array<string> \| null` | 否 | 未声明 | 未声明 | Optional originator allowlist, matching any supplied value exactly. Supported by hosted backends only; the local app-server rejects a nonempty list. Omitted or empty lists leave originators unrestricted. |
| `parentThreadId` | `string \| null` | 否 | 未声明 | 未声明 | Optional direct parent thread filter. Mutually exclusive with &#96;ancestorThreadId&#96;. |
| `projectId` | `string \| null` | 否 | 未声明 | 未声明 | Omit to include every project, set to null for unassigned threads, or provide a project ID to return only threads in that project. |
| `searchTerm` | `string \| null` | 否 | 未声明 | 未声明 | Optional substring filter for the extracted thread title. |
| `sectionId` | `string \| null` | 否 | 未声明 | 未声明 | Omit to include every section, set to &#96;null&#96; for unsectioned threads, or provide a section ID to return only threads in that section. |
| `sortDirection` | `SortDirection \| null` | 否 | 未声明 | 未声明 | Optional sort direction; defaults to descending (newest first). |
| `sortKey` | `ThreadSortKey \| null` | 否 | 未声明 | 未声明 | Optional sort key; defaults to created_at. |
| `sourceKinds` | `Array<ThreadSourceKind> \| null` | 否 | 未声明 | 未声明 | Optional source filter; when set, only sessions from these source kinds are returned. When omitted or empty, defaults to interactive sources. |
| `useStateDbOnly` | `boolean` | 否 | 未声明 | 未声明 | If true, return from the state DB without scanning JSONL rollouts to repair thread metadata. Omitted or false preserves scan-and-repair behavior. |

成功返回类型：`ThreadListResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `backwardsCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to pass as &#96;cursor&#96; when reversing &#96;sortDirection&#96;. This is only populated when the page contains at least one thread. Use it with the opposite &#96;sortDirection&#96;; for timestamp sorts it anchors at the start of the page timestamp so same-second updates are not skipped. |
| `data` | `Array<Thread>` | 是 | 未声明 | 未声明 | — |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to pass to the next call to continue after the last item. if None, there are no more items to return. |
| `readStates` | `{ [key: string]: ThreadReadState; } \| null` | 否 | 未声明 | {"additionalProperties":{"$ref":"#/definitions/ThreadReadState"}} | Local receipts for eligible threads on this page, keyed by thread ID. Null means durable read state is unavailable; an absent key means that row is ineligible. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "backwardsCursor": "<string | null>",
  "data": "<Array<Thread>>",
  "nextCursor": "<string | null>",
  "readStates": "<{ [key: string]: ThreadReadState; } | null>"
}
```

#### 7.3.38 `project/list`

所属层：App Server客户端请求；E（仅实验导出）。只读服务端项目列表，cursor分页；与App跨host项目聚合分开。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | — |
| `sortDirection` | `SortDirection \| null` | 否 | 未声明 | 未声明 | Requires sortKey. Defaults to asc for position and desc for recencyAt. |
| `sortKey` | `ProjectSortKey \| null` | 否 | 未声明 | 未声明 | Defaults to position. Recency sorting always places empty projects last. |

成功返回类型：`ProjectListResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Array<Project>` | 是 | 未声明 | 未声明 | — |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "data": "<Array<Project>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.39 `project/read`

所属层：App Server客户端请求；E（仅实验导出）。只读指定project。项目本体不是thread的实际消息历史。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `projectId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ProjectReadResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `project` | `Project` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "project": "<Project>"
}
```

#### 7.3.40 `project/create`

所属层：App Server客户端请求；E（仅实验导出）。写：创建项目，idempotencyKey是显式参数。没有把这套幂等规则套给App create_thread或peer发送。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `idempotencyKey` | `string` | 是 | 未声明 | 未声明 | — |
| `metadata` | `{ [key: string]: string; } \| null` | 否 | 未声明 | {"additionalProperties":{"type":"string"}} | — |
| `name` | `string` | 是 | 未声明 | 未声明 | — |
| `roots` | `Array<ProjectRoot>` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ProjectCreateResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `project` | `Project` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "project": "<Project>"
}
```

#### 7.3.41 `project/import`

所属层：App Server客户端请求；E（仅实验导出）。写：导入项目及可选thread关联，含idempotencyKey；具体导入冲突处理未采样。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `idempotencyKey` | `string` | 是 | 未声明 | 未声明 | — |
| `metadata` | `{ [key: string]: string; } \| null` | 否 | 未声明 | {"additionalProperties":{"type":"string"}} | — |
| `name` | `string` | 是 | 未声明 | 未声明 | — |
| `roots` | `Array<ProjectRoot>` | 是 | 未声明 | 未声明 | — |
| `threads` | `Array<string> \| null` | 否 | 未声明 | 未声明 | — |

成功返回类型：`ProjectImportResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `project` | `Project` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "project": "<Project>"
}
```

#### 7.3.42 `project/update`

所属层：App Server客户端请求；E（仅实验导出）。写：更新project字段；省略／null／roots的语义看schema原说明，实际并发行为未知。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `metadata` | `{ [key: string]: string; } \| null` | 否 | 未声明 | {"additionalProperties":{"type":"string"}} | — |
| `name` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `projectId` | `string` | 是 | 未声明 | 未声明 | — |
| `roots` | `Array<ProjectRoot> \| null` | 否 | 未声明 | 未声明 | — |

成功返回类型：`ProjectUpdateResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `project` | `Project` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "project": "<Project>"
}
```

#### 7.3.43 `project/move`

所属层：App Server客户端请求；E（仅实验导出）。写：修改项目顺序，beforeProjectId可选；不是移动工作区文件或执行宿主。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `beforeProjectId` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `projectId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ProjectMoveResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.44 `project/delete`

所属层：App Server客户端请求；E（仅实验导出）。写：删除project记录；级联范围未本轮执行，不能等同thread/delete。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `projectId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ProjectDeleteResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.45 `threadSection/list`

所属层：App Server客户端请求；S（方法存在于非实验导出）。只读持久section及顺序，cursor分页。

Params原说明：Parameters for listing independently persisted thread sections.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque pagination cursor returned by a previous call. |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | Maximum number of sections to return. |

成功返回类型：`ThreadSectionListResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Array<ThreadSection>` | 是 | 未声明 | 未声明 | — |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor for the next page, or &#96;null&#96; when no sections remain. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "data": "<Array<ThreadSection>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.46 `threadSection/create`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：创建用户可见section；不是新建thread或项目。

Params原说明：Parameters for creating an independently persisted thread section.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `appearance` | `ThreadSectionAppearance \| null` | 否 | `null` | 未声明 | — |
| `name` | `string` | 是 | 未声明 | 未声明 | The user-visible name of the section. |

成功返回类型：`ThreadSectionCreateResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `section` | `ThreadSection` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "section": "<ThreadSection>"
}
```

#### 7.3.47 `threadSection/update`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：按sectionId更新name/appearance；不隐含变更模型。

Params原说明：Parameters for updating an independently persisted thread section.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `appearance` | `ThreadSectionAppearance \| null` | 否 | 未声明 | 未声明 | Omit to preserve appearance, use &#96;null&#96; to clear it, or provide a replacement. |
| `name` | `string` | 是 | 未声明 | 未声明 | The updated user-visible name of the section. |
| `sectionId` | `string` | 是 | 未声明 | 未声明 | The stable, server-generated identity of the section to update. |

成功返回类型：`ThreadSectionUpdateResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `section` | `ThreadSection` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "section": "<ThreadSection>"
}
```

#### 7.3.48 `threadSection/delete`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：删section；是否、如何重新安置其中thread不由空响应推断，保留实现缺口。

Params原说明：Parameters for deleting an independently persisted thread section.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `sectionId` | `string` | 是 | 未声明 | 未声明 | The stable, server-generated identity of the section to delete. |

成功返回类型：`ThreadSectionDeleteResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.49 `thread/search`

所属层：App Server客户端请求；E（仅实验导出）。只读：substring/full-text查询thread；cursor分页，默认interactive sources，省略archived只非归档。没有声称与list.searchTerm完全同义。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `archived` | `boolean \| null` | 否 | 未声明 | 未声明 | Optional archived filter; when set to true, only archived threads are returned. If false or null, only non-archived threads are returned. |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque pagination cursor returned by a previous call. |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | Optional page size; defaults to a reasonable server-side value. |
| `searchTerm` | `string` | 是 | 未声明 | 未声明 | Required substring/full-text query for thread search. |
| `sortDirection` | `SortDirection \| null` | 否 | 未声明 | 未声明 | Optional sort direction; defaults to descending (newest first). |
| `sortKey` | `ThreadSearchSortKey \| null` | 否 | 未声明 | 未声明 | Optional sort key; defaults to created_at. |
| `sourceKinds` | `Array<ThreadSourceKind> \| null` | 否 | 未声明 | 未声明 | Optional source filter; when set, only sessions from these source kinds are returned. When omitted or empty, defaults to interactive sources. |

成功返回类型：`ThreadSearchResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `backwardsCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to pass as &#96;cursor&#96; when reversing &#96;sortDirection&#96;. This is only populated when the page contains at least one thread. Use it with the opposite &#96;sortDirection&#96;; for timestamp sorts it anchors at the start of the page timestamp so same-second updates are not skipped. |
| `data` | `Array<ThreadSearchResult>` | 是 | 未声明 | 未声明 | — |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to pass to the next call to continue after the last item. if None, there are no more items to return. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "backwardsCursor": "<string | null>",
  "data": "<Array<ThreadSearchResult>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.50 `thread/searchOccurrences`

所属层：App Server客户端请求；E（仅实验导出）。只读：查询指定thread的搜索命中位置；命中字段见类型，不把搜索片段当全量原文。

Params原说明：Parameters for searching visible message occurrences within one paginated thread.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor returned by a previous call for the same thread and search term. |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | Optional occurrence page size. |
| `searchTerm` | `string` | 是 | 未声明 | 未声明 | Case-insensitive literal substring to find in visible user messages and both partial and final assistant answers. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadSearchOccurrencesResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Array<ThreadSearchOccurrence>` | 是 | 未声明 | 未声明 | Occurrences in chronological message order. |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to continue after the last returned occurrence. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "data": "<Array<ThreadSearchOccurrence>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.51 `thread/loaded/list`

所属层：App Server客户端请求；S（方法存在于非实验导出）。只读：只列已装载thread IDs，有自己的cursor；不是全部持久历史。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque pagination cursor returned by a previous call. |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | Optional page size; defaults to no limit. |

成功返回类型：`ThreadLoadedListResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Array<string>` | 是 | 未声明 | 未声明 | Thread ids for sessions currently loaded in memory. |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to pass to the next call to continue after the last item. if None, there are no more items to return. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "data": "<Array<string>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.52 `thread/read`

所属层：App Server客户端请求；S（方法存在于非实验导出）。只读元数据；includeTurns:true对paginated历史有弃用限制。实测false回thread和readState，turns为空。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `includeTurns` | `boolean` | 否 | 未声明 | 未声明 | When true, include turns and their items from rollout history. Full-history hydration is deprecated for paginated threads; prefer a metadata-only read and page with &#96;thread/turns/list&#96; and &#96;thread/items/list&#96;. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadReadResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `readState` | `ThreadReadState \| null` | 否 | 未声明 | 未声明 | Local receipt. Null means this thread's durable read state is unavailable. |
| `thread` | `Thread` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "readState": "<ThreadReadState | null>",
  "thread": "<Thread>"
}
```

#### 7.3.53 `thread/readState/update`

所属层：App Server客户端请求；E（仅实验导出）。写：expectedRevision保护读态更新，operation是带判别字段的union；不是简单read:boolean无条件覆盖。冲突错误结构未实测。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `expectedRevision` | `string` | 是 | 未声明 | 未声明 | Revision of the row or transcript actually seen. Conflicts require a fresh user action. |
| `operation` | `ThreadReadStateOperation` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadReadStateUpdateResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `readState` | `ThreadReadState` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "readState": "<ThreadReadState>"
}
```

#### 7.3.54 `thread/turns/list`

所属层：App Server客户端请求；S（方法存在于非实验导出）。只读历史，默认倒序，itemsView省略summary；backwardsCursor反向取页会包含锚turn以反映更新。实测notLoaded不装载items。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to pass to the next call to continue after the last turn. |
| `itemsView` | `TurnItemsView \| null` | 否 | 未声明 | 未声明 | How much item detail to include for each returned turn; defaults to summary. |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | Optional turn page size. |
| `sortDirection` | `SortDirection \| null` | 否 | 未声明 | 未声明 | Optional turn pagination direction; defaults to descending. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadTurnsListResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `backwardsCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to pass as &#96;cursor&#96; when reversing &#96;sortDirection&#96;. This is only populated when the page contains at least one turn. Use it with the opposite &#96;sortDirection&#96; to include the anchor turn again and catch updates to that turn. |
| `data` | `Array<Turn>` | 是 | 未声明 | 未声明 | — |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to pass to the next call to continue after the last turn. if None, there are no more turns to return. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "backwardsCursor": "<string | null>",
  "data": "<Array<Turn>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.55 `thread/items/list`

所属层：App Server客户端请求；S（方法存在于非实验导出）。只读items，可限制turnId；默认asc。需要支持item分页的存储；anchor排除锚item；cursor本机类型包含字符串及结构化分支。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cursor` | `ThreadItemsListCursor \| null` | 否 | 未声明 | 未声明 | Opaque continuation cursor or an exclusive item anchor in the requested visible turn. An item anchor requires a non-empty &#96;turnId&#96;; ascending (the default) returns items after it, and descending returns items before it. Continue with the returned string cursor. |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | Optional item page size. |
| `sortDirection` | `SortDirection \| null` | 否 | 未声明 | 未声明 | Optional item pagination direction; defaults to ascending. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `turnId` | `string \| null` | 否 | 未声明 | 未声明 | Optional turn id to filter by. When omitted, returns items across the thread. |

成功返回类型：`ThreadItemsListResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `backwardsCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to pass as &#96;cursor&#96; when reversing &#96;sortDirection&#96;. This is only populated when the page contains at least one item. |
| `data` | `Array<ThreadItemEntry>` | 是 | 未声明 | 未声明 | — |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | Opaque cursor to pass to the next call to continue after the last item. if None, there are no more items to return. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "backwardsCursor": "<string | null>",
  "data": "<Array<ThreadItemEntry>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.56 `thread/items/read`

所属层：App Server客户端请求；E（仅实验导出）。只读指定turn中的itemIds；不是按用户自由范围加载所有history。缺失／越界ID的处理未实测。

Params原说明：EXPERIMENTAL - retrieve a bounded set of persisted items from one turn.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `itemIds` | `Array<string>` | 是 | 未声明 | 未声明 | Item IDs to retrieve. Supply 1 to 100 IDs. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `turnId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadItemsReadResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Array<ThreadItemEntry>` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "data": "<Array<ThreadItemEntry>>"
}
```

#### 7.3.57 `thread/inject_items`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：注入预建Responses API items并进入未来模型历史，不启动用户turn。会改变后续上下文，不作为引用读取。

方法原说明：Append raw Responses API items to the thread history without starting a user turn.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `Array<unknown>` | 是 | 未声明 | 未声明 | Raw Responses API items to append to the thread's model-visible history. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadInjectItemsResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.58 `turn/start`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写／执行：input或toolOutput发起工作，回Turn不是最终结果。toolOutput与非空input互斥；运行中toolOutput由官网说明可排给当前turn。一般input的所有busy分支未采样。

实验导出新增根参数：`additionalContext`、`collaborationMode`、`cyberAccessProgram`、`environments`、`multiAgentMode`、`permissions`、`responsesapiClientMetadata`、`runtimeWorkspaceRoots`。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `additionalContext` | `{ [key: string]: AdditionalContextEntry; } \| null` | 否 | 未声明 | {"additionalProperties":{"$ref":"#/definitions/AdditionalContextEntry"}} | Optional client-provided context fragments keyed by an opaque source identifier. |
| `approvalPolicy` | `AskForApproval \| null` | 否 | 未声明 | 未声明 | Override the approval policy for this turn and subsequent turns. |
| `approvalsReviewer` | `ApprovalsReviewer \| null` | 否 | 未声明 | 未声明 | Override where approval requests are routed for review on this turn and subsequent turns. |
| `clientUserMessageId` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `collaborationMode` | `CollaborationMode \| null` | 否 | 未声明 | 未声明 | EXPERIMENTAL - Set a pre-set collaboration mode. Takes precedence over model, reasoning_effort, and developer instructions if set.<br><br>For &#96;collaboration_mode.settings.developer_instructions&#96;, &#96;null&#96; means "use the built-in instructions for the selected mode". |
| `cwd` | `string \| null` | 否 | 未声明 | 未声明 | Override the working directory for this turn and subsequent turns. |
| `cyberAccessProgram` | `CyberAccessProgram \| null` | 否 | 未声明 | 未声明 | EXPERIMENTAL - Request an authorized cyber program for this turn. Omission preserves automatic behavior. This does not grant access. |
| `disabledPluginIds` | `Array<string> \| null` | 否 | 未声明 | 未声明 | Replace this thread's disabled plugin IDs. Omitted/null preserves the list; [] clears it. |
| `effort` | `ReasoningEffort \| null` | 否 | 未声明 | 未声明 | Override the reasoning effort for this turn and subsequent turns. |
| `environments` | `Array<TurnEnvironmentParams> \| null` | 否 | 未声明 | 未声明 | Optional environments for this turn and subsequent turns.<br><br>Omitted uses the thread sticky environments. Empty disables environment access for this turn. Non-empty selects the first environment as the current turn environment for this turn. |
| `input` | `Array<UserInput>` | 是 | 未声明 | 未声明 | — |
| `model` | `string \| null` | 否 | 未声明 | 未声明 | Override the model for this turn and subsequent turns. |
| `multiAgentMode` | `MultiAgentMode \| null` | 否 | 未声明 | 未声明 | @deprecated Ignored. Use &#96;effort: "ultra"&#96; for proactive multi-agent behavior. |
| `outputSchema` | `unknown` | 否 | 未声明 | 未声明 | Optional JSON Schema used to constrain the final assistant message for this turn. |
| `parentTurnId` | `string \| null` | 否 | 未声明 | 未声明 | ID of the turn that caused this new turn to start.<br><br>Set this when starting work on behalf of another turn, such as delegated work in a different thread. Leave unset for work started directly by the user. Ignored when this request adds input to an active turn. |
| `permissions` | `string \| null` | 否 | 未声明 | 未声明 | Select a named permissions profile id for this turn and subsequent turns. Cannot be combined with &#96;sandboxPolicy&#96;. |
| `personality` | `Personality \| null` | 否 | 未声明 | 未声明 | @deprecated &#96;friendly&#96; and &#96;pragmatic&#96; no longer select a style. Changing this does not rewrite the thread's existing instructions. |
| `responsesapiClientMetadata` | `{ [key: string]: string; } \| null` | 否 | 未声明 | {"additionalProperties":{"type":"string"}} | Optional metadata to enrich Codex's ResponsesAPI turn metadata.<br><br>Entries are flattened into the JSON string sent as &#96;client_metadata["x-codex-turn-metadata"]&#96; on ResponsesAPI HTTP and websocket requests.<br><br>They are not sent as top-level ResponsesAPI &#96;client_metadata&#96; keys, and reserved keys such as &#96;session_id&#96;, &#96;thread_id&#96;, &#96;turn_id&#96;, and &#96;window_id&#96; cannot be overridden. |
| `rootTurnId` | `string \| null` | 否 | 未声明 | 未声明 | ID of the first turn in the chain of work that led to this new turn.<br><br>When setting &#96;parentTurnId&#96;, set this to the parent turn's &#96;rootTurnId&#96; when known. This keeps descendant work attributed to the original turn. If omitted, the new turn becomes its own root. Ignored when this request adds input to an active turn. |
| `runtimeWorkspaceRoots` | `Array<AbsolutePathBuf> \| null` | 否 | 未声明 | 未声明 | Replace the thread's runtime workspace roots for this turn and subsequent turns. Paths must be absolute. |
| `sandboxPolicy` | `SandboxPolicy \| null` | 否 | 未声明 | 未声明 | Override the sandbox policy for this turn and subsequent turns. |
| `serviceTier` | `string \| null` | 否 | 未声明 | 未声明 | Override the service tier for this turn and subsequent turns. |
| `serviceTierForTurn` | `string \| null` | 否 | 未声明 | 未声明 | Override the service tier only when this request starts a new turn. Use "default" for standard speed. Omitted or null inherits the thread's tier. Does not change the thread's tier or a turn being steered. |
| `summary` | `ReasoningSummary \| null` | 否 | 未声明 | 未声明 | Override the reasoning summary for this turn and subsequent turns. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `toolOutput` | `TurnToolOutput \| null` | 否 | 未声明 | 未声明 | — |
| `turnTrigger` | `string \| null` | 否 | 未声明 | 未声明 | Optional source classification for the caller that starts this turn. Ignored when this request steers an already-active turn. |

成功返回类型：`TurnStartResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `turn` | `Turn` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "turn": "<Turn>"
}
```

#### 7.3.59 `turn/settings/update`

所属层：App Server客户端请求；E（仅实验导出）。写：按threadId+turnId更新运行设置；允许字段比turn/start少，生效边界／竞态未实测。

Params原说明：Experimental settings changes for one running turn, not future turns. Unsupported fields are rejected rather than silently ignored. Any live task kind may accept publication. Child sessions and consumers of frozen initial settings are unchanged.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `approvalsReviewer` | `ApprovalsReviewer \| null` | 否 | 未声明 | 未声明 | Changes the active turn's reviewer without changing future thread settings. Already captured steps and pending approvals retain their original reviewer. |
| `effort` | `ReasoningEffort \| null` | 否 | 未声明 | 未声明 | Omission or &#96;null&#96; leaves the effort unchanged. |
| `model` | `string \| null` | 否 | 未声明 | 未声明 | Omission or &#96;null&#96; leaves the model unchanged. |
| `serviceTier` | `string \| null` | 否 | 未声明 | 未声明 | &#96;null&#96; clears the requested tier; omission leaves it unchanged. |
| `summary` | `ReasoningSummary \| null` | 否 | 未声明 | 未声明 | Omission or &#96;null&#96; leaves the summary preference unchanged. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `turnId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`TurnSettingsUpdateResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `TurnSettingsUpdateStatus` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "status": "<TurnSettingsUpdateStatus>"
}
```

#### 7.3.60 `turn/steer`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写：给active turn追加input，expectedTurnId必须匹配；无active turn失败，无新turn/started；不接受model/cwd等turn/start覆盖字段。

实验导出新增根参数：`additionalContext`、`responsesapiClientMetadata`。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `additionalContext` | `{ [key: string]: AdditionalContextEntry; } \| null` | 否 | 未声明 | {"additionalProperties":{"$ref":"#/definitions/AdditionalContextEntry"}} | Optional client-provided context fragments keyed by an opaque source identifier. |
| `clientUserMessageId` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `expectedTurnId` | `string` | 是 | 未声明 | 未声明 | Required active turn id precondition. The request fails when it does not match the currently active turn. |
| `input` | `Array<UserInput>` | 是 | 未声明 | 未声明 | — |
| `responsesapiClientMetadata` | `{ [key: string]: string; } \| null` | 否 | 未声明 | {"additionalProperties":{"type":"string"}} | Optional metadata to enrich Codex's ResponsesAPI turn metadata.<br><br>Entries are flattened into the JSON string sent as &#96;client_metadata["x-codex-turn-metadata"]&#96; on ResponsesAPI HTTP and websocket requests.<br><br>They are not sent as top-level ResponsesAPI &#96;client_metadata&#96; keys, and reserved keys such as &#96;session_id&#96;, &#96;thread_id&#96;, &#96;turn_id&#96;, and &#96;window_id&#96; cannot be overridden. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`TurnSteerResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `turnId` | `string` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "turnId": "<string>"
}
```

#### 7.3.61 `turn/interrupt`

所属层：App Server客户端请求；S（方法存在于非实验导出）。写／中断：指定threadId+turnId发取消请求。成功最终turn.status=interrupted；RPC空响应不是所有外部副作用均已撤销。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `turnId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`TurnInterruptResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.62 `thread/realtime/start`

所属层：App Server客户端请求；E（仅实验导出）。实时会话写／执行：按该方法建立、追加audio/text/speech或停止realtime；realtime session、turn与peer handoff分开。本轮未调用，状态及事件按类型声明。

Params原说明：EXPERIMENTAL - start a thread-scoped realtime session.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `backendReasoningStatus` | `boolean` | 否 | 未声明 | 未声明 | Relays public reasoning summaries as quiet context for realtime V3 delegations. Defaults to false. |
| `clientManagedHandoffs` | `boolean \| null` | 否 | 未声明 | 未声明 | Leaves Codex response handoffs to the client's explicit append calls instead of forwarding them automatically. Defaults to false. |
| `codexResponseHandoffChannelPrefixes` | `{ [key: string]: Array<string>; } \| null` | 否 | 未声明 | {"additionalProperties":{"items":{"type":"string"},"type":"array"}} | Overrides BEM channel prefixes by &#96;analysis&#96;, &#96;commentary&#96;, or &#96;final&#96;. Omitted channels retain their default uppercase bracketed prefixes. |
| `codexResponseHandoffMode` | `CodexResponseHandoffMode \| null` | 否 | 未声明 | 未声明 | Selects how automatic Codex responses are routed in Frameless Bidi sessions. Omitted values default to &#96;thinking&#96;. Realtime V1 and V2 ignore this setting. |
| `codexResponseItemPrefix` | `string \| null` | 否 | 未声明 | 未声明 | Optional prefix added to automatic Codex response items when &#96;codexResponsesAsItems&#96; is true. |
| `codexResponsesAsItems` | `boolean \| null` | 否 | 未声明 | 未声明 | Sends automatic Codex responses as realtime conversation items instead of handoff appends. |
| `delegationAckFiller` | `boolean \| null` | 否 | 未声明 | 未声明 | Controls whether a realtime V3 delegation produces an acknowledgement filler. Omitted values preserve the Realtime API's default behavior. |
| `flushTranscriptTailOnSessionEnd` | `boolean \| null` | 否 | 未声明 | 未声明 | Routes any transcript tail remaining at session end through Codex. Defaults to false. TODO: Remove this rollout knob once transcript-tail flushing is always enabled. |
| `includeStartupContext` | `boolean \| null` | 否 | 未声明 | 未声明 | Set to false to start without Codex's startup context. Omitted or null includes it. |
| `initialItems` | `Array<ThreadRealtimeInitialItem> \| null` | 否 | 未声明 | 未声明 | Adds complete role-bearing text items to the initial Frameless Bidi session history. This is only supported by realtime V3 and is sent during session startup. Requests are limited to 128 items and 8,192 estimated text tokens in total. |
| `model` | `string \| null` | 否 | 未声明 | 未声明 | Overrides the configured realtime model for this session only. |
| `outputModality` | `RealtimeOutputModality` | 是 | 未声明 | 未声明 | Selects text or audio output for the realtime session. Transport and voice stay independent so clients can choose how they connect separately from what the model emits. |
| `prompt` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `realtimeEndInstructions` | `string \| null` | 否 | 未声明 | 未声明 | Developer instructions given to the backing Codex model when this realtime session ends. |
| `realtimeSessionId` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `realtimeStartInstructions` | `string \| null` | 否 | 未声明 | 未声明 | Developer instructions given to the backing Codex model when this realtime session starts. |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |
| `transport` | `ThreadRealtimeStartTransport \| null` | 否 | 未声明 | 未声明 | — |
| `version` | `RealtimeConversationVersion \| null` | 否 | 未声明 | 未声明 | Overrides the configured realtime protocol version for this session only. |
| `voice` | `RealtimeVoice \| null` | 否 | 未声明 | 未声明 | — |

成功返回类型：`ThreadRealtimeStartResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.63 `thread/realtime/appendAudio`

所属层：App Server客户端请求；E（仅实验导出）。实时会话写／执行：按该方法建立、追加audio/text/speech或停止realtime；realtime session、turn与peer handoff分开。本轮未调用，状态及事件按类型声明。

Params原说明：EXPERIMENTAL - append audio input to thread realtime.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `audio` | `ThreadRealtimeAudioChunk` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadRealtimeAppendAudioResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.64 `thread/realtime/appendText`

所属层：App Server客户端请求；E（仅实验导出）。实时会话写／执行：按该方法建立、追加audio/text/speech或停止realtime；realtime session、turn与peer handoff分开。本轮未调用，状态及事件按类型声明。

Params原说明：EXPERIMENTAL - append text input to thread realtime.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `role` | `ConversationTextRole` | 否 | `"user"` | 未声明 | — |
| `text` | `string` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadRealtimeAppendTextResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.65 `thread/realtime/appendSpeech`

所属层：App Server客户端请求；E（仅实验导出）。实时会话写／执行：按该方法建立、追加audio/text/speech或停止realtime；realtime session、turn与peer handoff分开。本轮未调用，状态及事件按类型声明。

Params原说明：EXPERIMENTAL - append speakable text to thread realtime.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadRealtimeAppendSpeechResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.66 `thread/realtime/stop`

所属层：App Server客户端请求；E（仅实验导出）。实时会话写／执行：按该方法建立、追加audio/text/speech或停止realtime；realtime session、turn与peer handoff分开。本轮未调用，状态及事件按类型声明。

Params原说明：EXPERIMENTAL - stop thread realtime.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadRealtimeStopResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.67 `thread/timeline/list`

所属层：App Server客户端请求；E（仅实验导出）。只读timeline分页。timeline item不是直接替代turn/item历史；变体按schema列出。

Params原说明：EXPERIMENTAL - list ordinary and realtime thread history in rollout order.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cursor` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `limit` | `integer \| null` | 否 | 未声明 | {"format":"uint32","minimum":0} | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ThreadTimelineListResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `activeRealtimeSessionAtPageStart` | `string \| null` | 否 | 未声明 | 未声明 | — |
| `data` | `Array<ThreadTimelineEntry>` | 是 | 未声明 | 未声明 | — |
| `nextCursor` | `string \| null` | 否 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "activeRealtimeSessionAtPageStart": "<string | null>",
  "data": "<Array<ThreadTimelineEntry>>",
  "nextCursor": "<string | null>"
}
```

#### 7.3.68 `thread/realtime/listVoices`

所属层：App Server客户端请求；E（仅实验导出）。只读：列realtime可用voice；不自动启动语音会话。

Params原说明：EXPERIMENTAL - list voices supported by thread realtime.

参数：schema未声明属性；类型为`{ [key: string]: unknown; }`。

成功返回类型：`ThreadRealtimeListVoicesResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `voices` | `RealtimeVoicesList` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "voices": "<RealtimeVoicesList>"
}
```

#### 7.3.69 `review/start`

所属层：App Server客户端请求；S（方法存在于非实验导出）。执行：对thread发起review，delivery和target为协议enum/union，返回reviewThreadId与Turn。不是普通peer消息。

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `delivery` | `ReviewDelivery \| null` | 否 | `null` | 未声明 | Where to run the review: inline (default) on the current thread or detached on a new thread (returned in &#96;reviewThreadId&#96;). Detached delivery is deprecated and emits &#96;deprecationNotice&#96;. Use &#96;thread/start&#96; followed by an inline review for a separate review thread. |
| `target` | `ReviewTarget` | 是 | 未声明 | 未声明 | — |
| `threadId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`ReviewStartResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `reviewThreadId` | `string` | 是 | 未声明 | 未声明 | Identifies the thread where the review runs.<br><br>For inline reviews, this is the original thread id. For detached reviews, this is the id of the new review thread. |
| `turn` | `Turn` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "reviewThreadId": "<string>",
  "turn": "<Turn>"
}
```

#### 7.3.70 `environment/add`

所属层：App Server客户端请求；E（仅实验导出）。写：按ID添加／替换远端environment，包含execServerUrl及可选凭据；本轮未发送凭据或连接新环境。

方法原说明：Adds or replaces a remote environment by id for later selection.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `authBearerToken` | `string \| null` | 否 | 未声明 | 未声明 | Optional raw bearer token for executor authentication, including reconnects. Requires a secure transport or a loopback destination. |
| `connectTimeoutMs` | `integer \| null` | 否 | 未声明 | {"format":"uint64","minimum":0} | Optional WebSocket connection timeout. The server default applies when omitted. |
| `environmentId` | `string` | 是 | 未声明 | 未声明 | — |
| `execServerUrl` | `string` | 是 | 未声明 | 未声明 | — |
| `skills` | `EnvironmentSkillsParams \| null` | 否 | 未声明 | 未声明 | Required skills supplied by this environment, checked before model inference. |
| `websocketRequestId` | `string \| null` | 否 | 未声明 | 未声明 | Optional X-Request-ID for the direct WebSocket upgrade, including reconnects. Requires a secure transport or a loopback destination. |

成功返回类型：`EnvironmentAddResponse`。

返回：schema未声明属性；类型为`{ [key: string]: unknown; }`。

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{}
```

#### 7.3.71 `environment/info`

所属层：App Server客户端请求；E（仅实验导出）。只读已配置environment信息；未知ID、连接或协议错误是请求错误。

方法原说明：Reads information from a configured execution environment.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `environmentId` | `string` | 是 | 未声明 | 未声明 | — |

成功返回类型：`EnvironmentInfoResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `cwd` | `PathUri \| null` | 否 | 未声明 | 未声明 | Default working directory reported by the environment, as a canonical file URI. |
| `shell` | `EnvironmentShellInfo` | 是 | 未声明 | 未声明 | — |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "cwd": "<PathUri | null>",
  "shell": "<EnvironmentShellInfo>"
}
```

#### 7.3.72 `environment/status`

所属层：App Server客户端请求；E（仅实验导出）。只读已配置environment状态；不推断其在线即可访问任意项目。

方法原说明：Reads the current status of a configured execution environment.

Params原说明：Parameters for reading the current status of one configured environment.

| 参数字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `environmentId` | `string` | 是 | 未声明 | 未声明 | Environment id to inspect. |

成功返回类型：`EnvironmentStatusResponse`。

| 返回字段 | 类型 | 必填 | 显式default | 格式／限制 | schema原说明 |
| --- | --- | --- | --- | --- | --- |
| `error` | `string \| null` | 否 | 未声明 | 未声明 | Human-readable detail for &#96;disconnected&#96; and &#96;unknown&#96;; omitted for other statuses. |
| `status` | `EnvironmentStatusKind` | 是 | 未声明 | 未声明 | Current status observed without starting or recovering the environment. |

返回结构示意（类型占位，未执行；可选字段也为展示而列出）：

```json
{
  "error": "<string | null>",
  "status": "<EnvironmentStatusKind>"
}
```
