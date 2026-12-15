---
type: Technical Reference
title: App 工具逐项调用契约
description: 25项App工具的原声明、字段、返回和调用限制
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

# App 工具逐项调用契约

本页分拆自[研究概览](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，保留原研究的版本、时间和证据边界；2026-11-06 仅整理文档位置。

## 5. App 工具逐项契约

### 5.1 通用调用与错误约定

下列准确全名来自本轮实际工具目录。每段TypeScript保留**全部入参、嵌套类型、必填与可选标记、枚举和工具说明中的默认／约束**。`?`表示可省略；没有显式默认的参数统一记为**默认未声明**，不自动补false、空字符串、0或null。入参string/number并不自动带长度、整数或上界约束；业务说明单列。模型支持的推理强度、具体host枚举和工具可用性受本轮环境限制。

返回处理分三层：

1. 目录中的 `Promise<unknown>` 没有业务对象保证；`Promise<CallToolResult>`仅给MCP通用容器。
2. 已安装适配器从宿主取得 `{success:boolean,contentItems:(inputText|inputImage|inputAudio)[]}`，输出 `{content:ContentBlock[],isError:!success}`。inputText的text由宿主提供，可能是JSON文本；执行器还可能把这层容器解包成字符串。
3. 上述JSON文本再解析后的App业务对象，与App Server的result分开。第4节只有实际见过的字段；写工具没有结果样本时，不生成猜测成功对象。

适配器源码明确的错误包括Unknown Codex app tool、缺少executor提供的thread metadata（InvalidParams），native pipe响应可为 `{error:{code:number,message:string}}`；adapter的内容schema不替每个业务工具验证返回字段。MAX_FRAME_BYTES为8 MiB，是该适配器frame上限，不等于某个工具的分页或截断默认。

下面各工具都继承这些入口／传输错误；尚未观测的逐工具错误码、错误JSON、空结果及busy冲突字段列为缺口。授权说明区分模型执行规则与服务器是否强制检查；本次调研授权不包含调用它们修改用户会话。

### 5.2 `mcp__codex_app__create_thread`

所属层：App工具（MCP命名入口）。用途：新建用户可见的独立对话。project目标先list_projects；默认local，明确要求worktree且项目是Git仓库时才选worktree。startingState只使用用户指定的状态／分支；新分支onMissing需用户要求该确切名称。云端仅在用户明确要求ChatGPT Work cloud时使用。

全部参数声明：

```ts
declare const tools: { mcp__codex_app__create_thread(args: {
  // Codex threads only. Do not specify a model unless the user explicitly requests a specific model. Otherwise omit this field so the new thread uses the user's configured default model. Omit for ChatGPT Work cloud threads.
  model?: string;
  // Initial prompt for the new thread.
  prompt: string;
  // Where to create the thread.
  target: {
  // Where the project thread should run. Default to local to use the saved project on its configured host. Use worktree only when the user explicitly requests it and the project's isGitRepository is true.
  environment: { type: "local"; } | {
  // Only specify this when the user explicitly asks to start from a particular git state. Use working-tree to include the current checkout and uncommitted changes. Use branch for an existing branch or ref. To create a user-requested branch when it does not exist, set onMissing to "create-branch"; otherwise omission defaults to an error. Omit startingState to start from the project's default branch.
  startingState?: { type: "working-tree"; } | {
  // The branch or ref to start from. Never invent this value. It may name a new branch only when the user requested that exact name and onMissing is "create-branch".
  branchName: string;
  // What to do when branchName does not exist. Omission is equivalent to "error". Use "create-branch" only when the user explicitly requested a new branch with this exact name; the branch is created from the project default branch.
  onMissing?: "error" | "create-branch";
  type: "branch";
};
  type: "worktree";
};
  // Project id returned by list_projects.
  projectId: string;
  type: "project";
} | {
  // Optional projectless output directory name.
  directoryName?: string;
  type: "projectless";
} | {
  // Optional ChatGPT project id returned by list_projects. Omit for a projectless cloud task.
  projectId?: string;
  // Create a cloud ChatGPT Work task.
  type: "chatgptWorkCloud";
};
  // Optional Codex reasoning effort override. Must be supported by the selected model. Omit for ChatGPT Work cloud threads.
  thinking?: "none" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max" | "ultra";
  // Optional title applied when the thread is created, including while a worktree is pending. It is normalized like an automatically generated title.
  title?: string;
}): Promise<CallToolResult>; };
```

成功返回与示例：声明为CallToolResult。工具说明确认：就绪时提供threadId、hostId；准备中可只给clientThreadId。主控从已授权历史调用的App Server item投影恢复四次project/local就绪成功内容，其中本对话的content.text解析为threadId、hostId，原样见第4.2节。item.result中的structuredContent/_meta是投影字段，不认定为原工具完整外壳；clientThreadId准备分支未观测，不能将其传给要求threadId的工具。

状态、授权、副作用与错误边界：需要用户明确要求新对话；本研究未创建。非阻塞；创建成功与首轮完成分开。model仅用户明确指定才覆盖，cloud省略model/thinking。该工具可能创建检出、运行项目准备并启动新任务，具体失败回滚未核实。

### 5.3 `mcp__codex_app__fork_thread`

所属层：App工具（MCP命名入口）。用途：把Codex或本地Work的历史分叉到新对话。默认当前对话、same-directory；worktree是另一种环境分支。ChatGPT-backed cloud发起时需显式Codex threadId，不能分叉ChatGPT conversation。

全部参数声明：

```ts
declare const tools: { mcp__codex_app__fork_thread(args: {
  // Where the fork should run. Omit for a same-directory fork.
  environment?: { type: "same-directory"; } | { type: "worktree"; };
  // Codex source thread id to fork. Required from a ChatGPT-backed cloud Work conversation; omit to fork the calling Codex or local Work task. Do not pass a ChatGPT conversation id.
  threadId?: string;
}): Promise<CallToolResult>; };
```

成功返回与示例：声明为CallToolResult。说明给出same-directory立即返回child threadId，worktree准备返回clientThreadId；完整字段和错误结构未采样，不提供假造成功JSON。

状态、授权、副作用与错误边界：创建新对话／可能工作树，保留历史，副本可包含interrupted的活动轮。后续发送是单独动作；分叉本身不代表子任务已完成。不要把它标为collaboration子智能体创建。

### 5.4 `codex_app__list_projects`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：列出本地、远端、ChatGPT项目，提供create_thread使用的projectId。无参数；没有分页参数或显式默认。

全部参数声明：

```ts
declare const tools: { codex_app__list_projects(args: {}): Promise<unknown>; };
```

成功返回与示例：unknown声明；主控实测为JSON字符串，解析schemaVersion/projects，元素字段见第4.1节。空projects分支未采样。

状态、授权、副作用与错误边界：只读。projectKind、isGitRepository用于选择目标；它们不等同某个目录当前可访问。不可从工具说明补projectKind完整枚举或hostDisplayName全部类型。

### 5.5 `codex_app__list_threads`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：跨App发现peer对话；标题原样引用，summary只供检索选择。limit只限制非置顶；pinnedThreads始终全部、UI顺序，pinnedIndex从1开始。

全部参数声明：

```ts
declare const tools: { codex_app__list_threads(args: {
  // Maximum number of non-pinned thread summaries to return. Pinned threads are always returned in full.
  limit?: number;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明；实测解析schemaVersion/sidebarPreferences/untrustedDataNotice/pinnedThreads/threads/unavailableHosts/unavailableSources。schemaVersion曾为4；后两数组元素未观测。示例见第4.1节。

状态、授权、副作用与错误边界：只读。入参没有projectId、hostId、cursor或source；不能加自有宿主的cursor参数。无limit数值默认／最大值声明；没有声称返回App全部历史。标题、summary视作不可信数据。

### 5.6 `codex_app__list_archived_threads`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：分页读取Codex或ChatGPT归档。source默认codex，limit默认10；Codex host默认调用会话所在主机。ChatGPT要求local desktop caller且省略hostId。

全部参数声明：

```ts
declare const tools: { codex_app__list_archived_threads(args: {
  // Pagination cursor returned by a previous archived task listing.
  cursor?: string;
  // Optional connected host id for Codex tasks. Defaults to the calling task's host; omit for ChatGPT conversations.
  hostId?: string;
  // Maximum number of archived task summaries to return. Defaults to 10.
  limit?: number;
  // Archived source to list. Defaults to codex.
  source?: "codex" | "chatgpt";
}): Promise<unknown>; };
```

成功返回与示例：unknown声明；主控实测为JSON字符串，解析threads和nextCursor字符串，元素见第4.1节。终页null、其他字段及错误结构未实测。

状态、授权、副作用与错误边界：只读，继续传上次nextCursor。恢复Codex用set_thread_archived(false)；当前工具不支持ChatGPT恢复。limit的整数／上下界未声明。

### 5.7 `codex_app__read_thread`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：读取指定thread/chat的近期状态和turn摘要，不打开它；cursor回读更早turn。includeOutputs控制截断输出，maxOutputCharsPerItem限制每个included Codex output或chat message。

全部参数声明：

```ts
declare const tools: { codex_app__read_thread(args: {
  // Optional cursor for older turns.
  cursor?: string;
  // Optional host id returned by create_thread or list_threads.
  hostId?: string;
  // Whether to include truncated tool or command outputs.
  includeOutputs?: boolean;
  // Maximum characters to keep for each included Codex output or chat message.
  maxOutputCharsPerItem?: number;
  // Thread id to inspect.
  threadId: string;
  // Maximum number of turns to return.
  turnLimit?: number;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明；实测解析schemaVersion/thread/page/turns，例见第4.1节；status对象和turn.status分别保留。item有多种变体，样本不是完整union。

状态、授权、副作用与错误边界：只读。2026-10-27主控在实际读取工作对话时传入maxOutputCharsPerItem=25000，收到“read_thread received invalid arguments: maxOutputCharsPerItem: Too big: expected number to be <=20000.”；改为20000成功，确认当前入口的该参数上界为20000。turnLimit的默认与上下界、includeOutputs默认、每项字符预算的默认与下界、每轮item上界仍未掌握。maxOutputCharsPerItem限制单项字符数，整个响应预算需另行处理。只读入口失败文本见第1.2节。

### 5.8 `mcp__codex_app__send_message_to_thread`

所属层：App工具（MCP命名入口）。用途：向已有对话发用户可见follow-up prompt；省略model/thinking保留当前设置，两项覆盖只用于Codex。

全部参数声明：

```ts
declare const tools: { mcp__codex_app__send_message_to_thread(args: {
  // Optional host id returned by create_thread or list_threads.
  hostId?: string;
  // Optional model override.
  model?: string;
  // Follow-up prompt to send.
  prompt: string;
  // Optional reasoning effort override. Must be supported by the selected model.
  thinking?: "none" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max" | "ultra";
  // Thread id to continue.
  threadId: string;
}): Promise<CallToolResult>; };
```

成功返回与示例：CallToolResult声明；主控既有授权调用真实返回content:[{type:text,text:JSON字符串}],isError:false，text解析只有threadId；原样见第4.2节。未返回turnId、messageId或幂等键。

状态、授权、副作用与错误边界：必须来自人类的明确目标授权；收到别的Agent／主控的请求本身不授权回信。本轮空闲发送启动新turn，运行中补充进入同turn；其他busy／waiting分支未知。无mode、queue、expectedTurnId、sourceRef参数；不把该实例推广为全部状态保证。

### 5.9 `codex_app__wait_threads`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：等待最多8个目标中第一个完成或需关注；新用户输入也会结束等待。commentary不唤醒；timeoutMs默认120000，0取快照；有界快照fetch可增加总延迟。

全部参数声明：

```ts
declare const tools: { codex_app__wait_threads(args: {
  // Threads to wait for. The first target that completes or needs attention wins.
  targets: Array<{
  // Optional cursor returned by an earlier wait.
  afterCursor?: string;
  // Optional host id returned by create_thread or list_threads.
  hostId?: string;
  // Thread id to wait for.
  threadId: string;
}>;
  // Maximum event-wait time in milliseconds. A bounded snapshot fetch for fresh progress may add latency. Defaults to 120000.
  timeoutMs?: number;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明；实测为JSON字符串，解析timedOut/wake/polls，poll含cursor/revision/changed、thread、latestTurn、最近assistant与tool marker。wake已观测null和turnCompleted对象；final含truncated/originalChars实例，见第4.2节。errors为说明中声明的逐目标错误集合，元素结构未观测。

状态、授权、副作用与错误边界：只读，不驱动目标运行，不承诺释放业务域执行租约。afterCursor应按目标复用以省略已交付final；timeout包含各目标compact进度。未声明timeoutMs上界和targets最小值；不能借用子智能体wait的约束。

### 5.10 `mcp__codex_app__handoff_thread`

所属层：App工具（MCP命名入口）。用途：移动另一个Codex对话及Git状态。省略destinationHostId在当前宿主checkout与Codex worktree间切换；提供枚举内宿主则移到匹配saved-project工作树。

全部参数声明：

```ts
declare const tools: { mcp__codex_app__handoff_thread(args: {
  // Optional host that should run the thread after handoff. Omit to move between the source thread's checkout and Codex worktree on its current host. Choose another host to move to a matching saved-project worktree. Available hosts: Local (local), HHU-lab[Tsk] (remote-ssh-codex-managed:55ca44e2-e4ec-49f1-b02c-07fe8afdde06), DT-Home (remote-ssh-discovered:DT-Home), Fayu-Personal[Tsk] (remote-ssh-discovered:fayu-personal_tsk).
  destinationHostId?: "local" | "remote-ssh-codex-managed:55ca44e2-e4ec-49f1-b02c-07fe8afdde06" | "remote-ssh-discovered:DT-Home" | "remote-ssh-discovered:fayu-personal_tsk";
  // Optional prompt to send to the destination thread after handoff succeeds.
  followUpPrompt?: string;
  // Other thread id to hand off.
  threadId: string;
}): Promise<CallToolResult>; };
```

成功返回与示例：CallToolResult声明；说明确认快速返回operationId、revision，完整payload与错误对象未采样，不补成功JSON。之后get_handoff_status。

状态、授权、副作用与错误边界：当前调用对话不能移动自己，cloud不支持，运行目标先被interrupt。followUpPrompt会在成功后发到目标，属于额外发送副作用。不是复制历史；不能当作只读宿主路由或原子迁移承诺。

### 5.11 `codex_app__get_handoff_status`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：读取既有handoff operation。afterRevision配waitMs仅在revision增长或超时返回；建议30000–60000ms，进度不变时退避。

全部参数声明：

```ts
declare const tools: { codex_app__get_handoff_status(args: {
  // Optional last revision already seen. When provided with waitMs, wait until the operation revision is greater than this value or the timeout expires.
  afterRevision?: number;
  // operationId returned by handoff_thread.
  operationId: string;
  // Optional maximum milliseconds to wait for a status change, from 0 to 60000.
  waitMs?: number;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明；无本任务既有合法operationId样本。状态字段、终态union、错误和未知operationId响应均未掌握；没有示意成功对象。

状态、授权、副作用与错误边界：只读，不启动／继续handoff。waitMs允许0–60000，缺省值未声明；revision不变不能当完成。不要反复轮询并重复播报未变化内容。

### 5.12 `codex_app__set_thread_archived`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：归档／取消归档Codex或ChatGPT；source默认codex，threadId默认当前，hostId只用于Codex。

全部参数声明：

```ts
declare const tools: { codex_app__set_thread_archived(args: {
  // Whether the thread should be archived.
  archived: boolean;
  // Optional host id returned by create_thread, list_threads, or wait_threads.
  hostId?: string;
  // Backing kind returned by list_threads. Defaults to "codex"; use "chatgpt" for a ChatGPT conversation.
  source?: "codex" | "chatgpt";
  // Thread id to archive or unarchive. Omit to target the calling thread.
  threadId?: string;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明，未采样。不能把下层thread/archive的{}复制为本工具返回，也没有可凭的成功JSON。

状态、授权、副作用与错误边界：修改用户会话状态；ChatGPT恢复不支持（归档发现工具的明确限制）。忙碌目标如何处理、后代是否联动、原地幂等和失败结构未核实；下层协议的递归归档语义另列。

### 5.13 `codex_app__set_thread_title`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：改Codex或ChatGPT标题；source默认codex，threadId省略为当前。

全部参数声明：

```ts
declare const tools: { codex_app__set_thread_title(args: {
  // Backing kind returned by list_threads. Defaults to "codex"; use "chatgpt" for a ChatGPT conversation.
  source?: "codex" | "chatgpt";
  // Thread id to rename. Omit to target the calling thread.
  threadId?: string;
  // New thread title.
  title: string;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明，未采样；没有把自有四工具宿主的{threadId,title}结果套进来。

状态、授权、副作用与错误边界：修改可见标题。title长度、控制字符、标题归一化及忙碌处理未在本入口schema声明；项目图标偏好属于调用方规则。参数没有hostId。

### 5.14 `codex_app__set_thread_pinned`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：置顶／取消置顶Codex或ChatGPT；source默认codex，threadId与pinned必填。

全部参数声明：

```ts
declare const tools: { codex_app__set_thread_pinned(args: {
  // Whether the thread should be pinned.
  pinned: boolean;
  // Backing kind returned by list_threads. Defaults to "codex"; use "chatgpt" for a ChatGPT conversation.
  source?: "codex" | "chatgpt";
  // Thread id to pin or unpin.
  threadId: string;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明，未采样。侧边栏排序结果、成功字段、目标不存在错误均未知。

状态、授权、副作用与错误边界：修改侧边栏状态。入参没有hostId、顺序位置或revision；不能套用官网isPinned字段到本机底层metadata/update。

### 5.15 `codex_app__set_thread_read_state`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：标记Codex或ChatGPT已读／未读；source默认codex；read true=已读，false=未读。

全部参数声明：

```ts
declare const tools: { codex_app__set_thread_read_state(args: {
  // Codex host id, when known.
  hostId?: string;
  // True marks read; false marks unread.
  read: boolean;
  // Backing kind returned by list_threads. Defaults to "codex"; use "chatgpt" for a ChatGPT conversation.
  source?: "codex" | "chatgpt";
  // Thread or conversation id.
  threadId: string;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明，未采样。没有返回revision或readState的工具级保证；底层RPC另有expectedRevision。

状态、授权、副作用与错误边界：修改用户可见读态。hostId仅Codex；ChatGPT读态只在当前窗口保留，不跨App重启持久化。多客户端竞态如何封装未核实。

### 5.16 `codex_app__update_sidebar_preferences`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：更新分组或共享排序；省略字段保留。grouping.surface默认当前surface；sorting.chats与projects是别名，均给时必须一致。

全部参数声明：

```ts
declare const tools: { codex_app__update_sidebar_preferences(args: {
  // Update how the sidebar groups chats.
  grouping?: {
  // Organize chats by project, by remote connection, or in one list.
  mode: "project" | "connection" | "list";
  // Sidebar surface to update. Defaults to the active surface.
  surface?: "codex" | "work";
};
  // Sort orders shared across Codex and Work. manual uses saved order; updated_at uses most recently updated first.
  sorting?: {
  // Shared sort order for Recents and chats within projects.
  chats?: "manual" | "updated_at";
  // Sort order for pinned chats and projects.
  pinned?: "manual" | "updated_at";
  // Alias for chats. If both are provided, they must match.
  projects?: "manual" | "updated_at";
};
}): Promise<unknown>; };
```

成功返回与示例：unknown声明；说明说返回applied preferences，字段结构未采样。list_threads已观察到sidebarPreferences，不据此认定写返回外壳相同。

状态、授权、副作用与错误边界：修改App共享偏好；chats/pinned排序跨Codex与Work共享，grouping只用于所选surface。所有参数可省略不代表获授权试写读取；读取用list_threads。

### 5.17 `codex_app__list_artifacts`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：读取当前对话实际保存的PR、active/archived worktree等附件；提及别的对话附件不会出现在结果中。无参数。

全部参数声明：

```ts
declare const tools: { codex_app__list_artifacts(args: {}): Promise<unknown>; };
```

成功返回与示例：unknown声明；主控样本为JSON字符串，解析{artifacts:[]}。元素未知；说明仅确认支持type、identity、payload、created time等概念，不补字段名。

状态、授权、副作用与错误边界：只读。旧宿主可能只支持PR；必须从真实结果取得identityKey后再做工作树动作，不能把root参数当宽泛文件路径。

### 5.18 `codex_app__create_worktree`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：在本对话宿主创建并关联管理工作树，从ref detached开始；不复制未提交内容。先list_artifacts，优先复用合适已有工作树。allowAsync在本版必须为字面true。

全部参数声明：

```ts
declare const tools: { codex_app__create_worktree(args: {
  // Allow a pending result followed by get_worktree_creation_status. Required for this tool version.
  allowAsync: true;
  // Optional short name describing the work, such as worktree-lifecycle or composer-input. Use lowercase hyphenated names up to 64 characters. Hex-only names of 4+ characters and Windows device names are reserved. Omit for a random ID.
  name?: string;
  // Local Git revision to check out. Choose the task's base and fetch first if it's missing or needs a refresh.
  ref: string;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明；说明确认完成给paths，准备中给operationId；具体paths字段名与错误结构未掌握，无假造示例。用get_worktree_creation_status。

状态、授权、副作用与错误边界：真实文件／Git／任务附件写入，并可能改变后续cwd；成功后当轮显式使用返回workspace directory。name至多64字符、lowercase-hyphenated；4位及以上纯hex和Windows设备名保留。注册失败可attach_worktree重试；回收用archive_worktree。

### 5.19 `codex_app__attach_worktree`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：关联已存在的managed Git checkout或workspace绝对路径。重新关联同一工作树安全；不reset文件，也不运行setup。

全部参数声明：

```ts
declare const tools: { codex_app__attach_worktree(args: {
  // Absolute path to an existing managed worktree or its workspace directory.
  path: string;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明；说明确认完成给paths或operationId，具体结构未采样。

状态、授权、副作用与错误边界：修改附件和后续cwd；无主checkout必须已关联本任务或本App会话刚为本任务创建；别的对话拥有的不可接管。归档工作树用restore。子智能体附件出现在原始parent chat。

### 5.20 `codex_app__get_worktree_creation_status`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：读取create/attach的operationId，立即返回；preparing验证、creating检出、registering关联，终态completed/failed。Git阶段进度不是总体百分比或ETA。

全部参数声明：

```ts
declare const tools: { codex_app__get_worktree_creation_status(args: { operationId: string; }): Promise<unknown>; };
```

成功返回与示例：unknown声明；phase、percentage、error等概念不等同已观测字段名，完整对象未采样。

状态、授权、副作用与错误边界：只读；状态在完成后一小时、当前App会话保持打开时保留。无长轮询参数；独立工作间隔检查，不变时拉长间隔。

### 5.21 `codex_app__archive_worktree`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：根据当前对话list_artifacts的精确worktree identityKey回收管理工作树。保存local changes、unpushed commits、非忽略untracked的可恢复Git快照后移除检出。

全部参数声明：

```ts
declare const tools: { codex_app__archive_worktree(args: {
  // For archive only: attached PR identity keys belonging to this worktree. They are retained for restore; GitHub PRs are not changed.
  pullRequestIdentityKeys?: Array<string>;
  // Exact worktree identityKey returned by list_artifacts on this task.
  root: string;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明，未采样。快照标识、operation状态和错误对象未掌握。

状态、授权、副作用与错误边界：真实移除checkout；primary/pinned/shared、已初始化submodules或嵌入Git仓库不能归档。需要的ignored文件先另存。PR identity keys可保留供恢复，不修改GitHub PR，chat保持打开。

### 5.22 `codex_app__restore_worktree`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：根据当前对话归档附件的精确identityKey恢复，原路径、detached HEAD，保留提交历史和文件内容。

全部参数声明：

```ts
declare const tools: { codex_app__restore_worktree(args: {
  // Exact worktree identityKey returned by list_artifacts on this task.
  root: string;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明，未采样；完成返回workspace directory这一概念来自说明，字段名未知。

状态、授权、副作用与错误边界：创建检出。此前未提交内容在snapshot commit中，不恢复为staged/unstaged。以后用返回目录执行；路径冲突、丢失快照等错误分支未知。

### 5.23 `codex_app__open_in_codex`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：打开本窗口、本对话的文件／browser／terminal／review面板；需要给别的thread打开时必须有用户明确要求。隐藏目标返回queued，待该thread显示时打开，不导航过去。

全部参数声明：

```ts
declare const tools: { codex_app__open_in_codex(args: {
  placement?: "right" | "bottom";
  target: { line?: number; path: string; type: "file"; } | {
  tabId?: string;
  type: "browser";
  // Browser URL, or a codex://review PR link or codex://threads/<threadId>?view=review link to open a review panel in the selected thread. Other Codex deep links are unsupported; this tool does not navigate the app.
  url?: string;
} | { sessionId?: string; type: "terminal"; } | { path?: string; type: "review"; view?: "last-turn" | "branch" | "unstaged" | "staged"; } | {
  // Git revision to compare with HEAD. Must resolve locally to a commit. Selects branch view.
  baseBranch: string;
  path?: string;
  type: "review";
  view?: "branch";
};
  // Thread whose Codex panel should receive the tab. Defaults to the calling thread.
  threadId?: string;
}): Promise<unknown>; };
```

成功返回与示例：unknown声明；说明给queued语义，未提供其返回对象字段或所有状态；不能写成{status:queued}契约。

状态、授权、副作用与错误边界：改变UI面板；不读取／操作页面内容。terminal要求local thread；browser只支持说明中的review deep link，不支持任意Codex跳转。baseBranch须本地可解析commit；打开LaTeX不代表编译成功。

### 5.24 `codex_app__read_thread_terminal`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：只读取当前desktop thread的App终端输出。无参数，不提供其他thread选择器。

全部参数声明：

```ts
declare const tools: { codex_app__read_thread_terminal(args: {}): Promise<unknown>; };
```

成功返回与示例：unknown声明，未采样；文本外壳、空终端和截断行为未掌握。

状态、授权、副作用与错误边界：只读；没有授权执行命令，也不会因此获知其他终端会话。

### 5.25 `codex_app__attach_artifact`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：把当前任务产出的／正在评审更新的PR关联到任务。artifact_type唯一值pull_request，url必填。

全部参数声明：

```ts
declare const tools: { codex_app__attach_artifact(args: { artifact_type: "pull_request"; url: string; }): Promise<unknown>; };
```

成功返回与示例：unknown声明，未采样；不把list_artifacts元素结构当成功返回。

状态、授权、副作用与错误边界：修改任务附件；不创建PR。创建PR后必须调用；只是背景参考或依赖的PR不应关联。

### 5.26 `codex_app__remove_artifact`

所属层：App工具（当前动态目录命名入口；本轮可能返回迁移提示）。用途：解除当前任务的PR关联。artifact_type唯一值pull_request，url必填。

全部参数声明：

```ts
declare const tools: { codex_app__remove_artifact(args: { artifact_type: "pull_request"; url: string; }): Promise<unknown>; };
```

成功返回与示例：unknown声明，未采样；不存在关联时是空成功还是错误未掌握。

状态、授权、副作用与错误边界：修改任务附件，不关闭、不删除GitHub PR。用户要求解除或确实不再相关时才使用。
