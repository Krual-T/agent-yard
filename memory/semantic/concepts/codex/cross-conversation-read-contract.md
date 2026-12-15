---
type: ResearchReport
title: Codex 三个跨对话只读工具与 AI4SS 最小合同
description: 2026-10-28 实测当前工作台的发现与历史读取，区分声明、实际接线、官方 App 和 0.163.0 原生协议，并提出待讨论的 AI4SS 合同
tags: [Codex, AI4SS, 跨对话, 只读工具, API契约]
status: stable
sources:
  - id: current-session
    resource: codex:/threads/01a18129-e8a1-7f03-8f26-ad96df3ddc88
    title: 本轮工具声明、只读实测及主控委派
  - id: previous-report
    resource: /semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    title: 2026-10-27 跨对话与子智能体工具调查
  - id: workspace-source
    resource: /home/Shaokun.Tang/Projects/codex-yard/src/native/server.ts
    title: Codex Yard 8fd428bf 的工作台接线与工具宿主
  - id: backend-source
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/worktrees/datgs-backend/application-runtime-assembly
    title: DATGS 后端 9b88a1b1 的研究项目、任务与公开历史服务
  - id: native-schema
    resource: /tmp/codex-thread-contracts.8mYvEr/daemon-experimental/v2/ThreadItemsListResponse.json
    title: 匹配本机 daemon 0.163.0 的可重建协议
  - id: official-app-server
    resource: https://learn.chatgpt.com/docs/app-server
    title: OpenAI Codex App Server 官方文档
generated:
  by: agent:jarvis
  at: "2026-12-15T20:32:25+08:00"
---

# Codex 三个跨对话只读工具与 AI4SS 最小合同

调研日：2026-10-28，Asia/Shanghai。范围是 `list_projects`、`list_threads`、`read_thread`。AI4SS 功能已后置，本轮交付调研与合同建议，只读产品源码。

## 1. 已查明的结果

**完整历史可以包含用户消息、助手过程消息与最终答复、工具调用参数、工具结果、状态和附件引用。** 本轮实测覆盖消息、工具和状态；附件引用依据原生 `UserInput` schema，本轮未采样附件实例。具体入口选择了什么视图、执行了什么裁剪，需要分别核对。

当前工作台有一处已经实测的接线问题：`read_thread` 声明支持分页与输出预算，服务端实际只发送 `thread/read {threadId, includeTurns:true}`。`cursor`、`turnLimit`、`includeOutputs`、`maxOutputCharsPerItem` 都没有进入读取逻辑。两次相邻快照的脱敏请求与结果如下；目标执行中，第二次多了一项记录。长度按 `JSON.stringify(业务对象).length` 计为 JavaScript UTF-16 code unit。[^workspace]

| 请求，均带同一 `threadId` | 轮次 / item 数 | 完整 JSON 长度 | 预算反例 |
| --- | --- | --- | --- |
| `{"threadId":"<thread-id>","turnLimit":1,"includeOutputs":false}` | 18 / 745 | 3,052,038 | 仍有 12,656 字符的 `aggregatedOutput` |
| `{"threadId":"<thread-id>","turnLimit":1,"includeOutputs":true,"maxOutputCharsPerItem":128}` | 18 / 746 | 3,052,196 | 仍有 26,054 字符的 `aggregatedOutput` |

AI4SS 已有研究项目、项目内任务、Turn 与公开 Cell 的读取服务。建议围绕这些现有服务封装三个工具，明确默认内容、总预算、分页与精确补读。当前工作台的声明可以帮助列问题；其实际全量读取方式需要修正后再作为使用范例。

## 2. 版本、层次与证据

| 对象 | 本轮来源 | 本报告使用方式 |
| --- | --- | --- |
| 当前模型可调用工具 | `mcp__codex_app__list_projects/list_threads/read_thread` 的当前声明；实际调用成功 | 当前可用入口，以本轮声明为准 |
| 当前工作台 | `/home/Shaokun.Tang/Projects/codex-yard`，`main@8fd428bfadb8af107ad6ea27bc1d90d8b2d0a766`；运行进程 cwd 也指向这里 | 自有工具目录、接线、MCP 宿主；源码与实测互证 |
| 官方 App 工具历史样本 | [2026-10-27 报告](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，第 4.1、5.4、5.5、5.7 节 | 上一日桌面 App 入口的声明与主控转交实测，保留历史适用日期 |
| 官方 MCP 适配器 | 当前工作台使用的 `vendor/codex-app/26.1013.40934/codex-app-tools/server.mjs`；上次调查的安装包为 `codex-app-tools/0.1.6` | 适配器负责转发宿主工具目录与内容外壳；业务实现由宿主提供 |
| 实际 daemon | PID 847336；二进制 `/home/Shaokun.Tang/.codex/packages/app-server-daemon/releases/local-5709e443bbea01852a7e5419d3ec6c167fc386fd5c150bfc1cbe84c888d172eb-x86_64-unknown-linux-musl/bin/codex`；`--version` 与本轮 `initialize.userAgent` 都为 **0.163.0** | 本轮原生只读调用的服务版本 |
| PATH 中 CLI | `codex-cli 0.164.0` | 与运行 daemon 分开记录；五个相关 Params 的属性名与 0.163.0 导出一致 |
| 原生协议 | 上次由上述精确二进制生成，目录 `/tmp/codex-thread-contracts.8mYvEr/{daemon-stable,daemon-experimental,cli-experimental}/` | 本轮直接读取 schema；可按末尾命令重建 |
| AI4SS 后端 | `fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/application-runtime-assembly`，`user/tangshaokun/application-runtime-assembly@9b88a1b1797588369aad45dd43de4fbb7b216f0e` | 只读核对现有复用入口；已确认所引用文件相对此提交无变化 |

证据标记：**声明**是当前工具目录或 schema；**实测**是本轮真实调用；**源码**是固定版本实现；**建议**是后续 AI4SS 方案，等待产品与工程确认。桌面 App 的旧样本、当前工作台和原生 RPC 分别保留自己的字段与边界。

## 3. 当前工作台：参数声明和实际接线

### 3.1 模型看到的完整入参

```ts
list_projects(args: {}): Promise<CallToolResult>

list_threads(args: {
  cursor?: string;
  limit?: number;
}): Promise<CallToolResult>

read_thread(args: {
  cursor?: string;
  hostId?: "local";
  includeOutputs?: boolean;
  maxOutputCharsPerItem?: number;
  threadId: string;
  turnLimit?: number;
}): Promise<CallToolResult>
```

源码 `lib/host-tools.ts:35–60` 还给出下面的参数校验：

| 参数 | 声明或 schema 约束 | 当前执行效果 |
| --- | --- | --- |
| `list_threads.limit` | 整数 1–100；未声明数字默认值 | 传给原生 `thread/list`；本轮 `limit:2` 返回两条记录 |
| `list_threads.cursor` | 字符串 | 传给 `thread/list`；返回下一页游标 |
| `read_thread.threadId` | 必填、非空字符串 | 唯一进入历史读取逻辑的业务入参 |
| `hostId` | 只能省略或为 `local` | 当前 callback 使用本地 control 连接；没有远端分发 |
| `turnLimit` | 整数 1–20；工具说明写“默认最新 10 轮” | 校验通过后被 callback 丢弃 |
| `includeOutputs` | 布尔；schema 默认 `false` | 校验通过后被 callback 丢弃；`false` 仍返回输出 |
| `maxOutputCharsPerItem` | 整数 0–20,000；未声明数字默认值 | 校验通过后被 callback 丢弃；20,001 在调用前被拒绝 |
| `read_thread.cursor` | 字符串；工具说明写较早内容有游标 | callback 丢弃；实际 `read_thread` 响应没有分页字段 |
| 每轮 item 数 | 工具说明写“最新 60 项” | callback 没有落实；实测存在一轮 74 项 |

两个工具的实际接线如下，出处是 `src/native/server.ts:171–172`：

```ts
listThreads: params => control.request("thread/list", {
  ...params, archived: false
})
readThread: params => control.request("thread/read", {
  threadId: params.threadId, includeTurns: true
})
```

`lib/host-tools.ts` 的 handler 会把合法参数交给 callback；已有 handler 单测覆盖这一步。上述 server callback 的取参方式决定了实际预算行为。2026-10-27 报告第 8 节已记录该源码差异，本轮增加运行证据。

### 3.2 成功外壳和错误外壳

三个工具本轮都返回 MCP 外壳，业务对象编码在文本中：

```json
{
  "content": [{ "type": "text", "text": "<业务对象的 JSON 字符串>" }],
  "isError": false
}
```

消费者先检查 `isError`，再解析 `content[].text`。工具声明的 `CallToolResult` 没有承诺某个完整业务 `outputSchema`。本轮越界请求的完整错误外壳为：

```json
{
  "content": [{
    "type": "text",
    "text": "{\"error\":\"参数无效：maxOutputCharsPerItem\",\"uncertain\":false}"
  }],
  "isError": true
}
```

宿主 `lib/app-tools.ts` 有 8 MiB frame 上限，超限分支关闭连接。这个传输上限没有提供内容裁剪或补读合同；遇到更大的历史，调用可能以连接失败结束。

### 3.3 `list_projects` 返回什么

本轮实测为下列结构。用户名、目录和项目名已替换：

```json
{
  "projects": [{ "path": "/home/<user>/Projects/<project>", "name": "<project>" }],
  "workspace": "/home/<user>"
}
```

它读取当前 Web 工作台已添加项目的内存配置。没有分页、`projectId`、研究域、远端主机聚合或 ChatGPT 项目字段。返回目录是工作台的项目设置，业务授权需要单独判断。

### 3.4 `list_threads` 返回什么

实测业务顶层为 `{data, readStates, nextCursor, backwardsCursor}`。`data` 直接沿用原生 Thread，每个条目包含：

| 字段组 | 本轮出现的字段 |
| --- | --- |
| 身份与关系 | `id, sessionId, forkedFromId, parentThreadId, projectId` |
| 执行环境 | `environments[{environmentId,cwd,runtimeWorkspaceRoots}], cwd, path, cliVersion, originator, source, threadSource` |
| 展示与时间 | `name, preview, createdAt, updatedAt, recencyAt, section, sectionEnteredAt` |
| 运行与配置 | `status, historyMode, modelProvider, model, reasoningEffort, ephemeral, canAcceptDirectInput` |
| 其他投影 | `agentNickname, agentRole, gitInfo, extra, daybreakEnabled, turns`；列表中的 `turns` 是空数组 |

`readStates` 是以 thread ID 为键的本地回执，出现过 `{firstUnread:{type:"turn",turnId},revision}`。它表达已读位置；可见性与权限需走各自的机制。

当前 callback 固定 `archived:false`，其余使用原生默认：按创建时间降序，默认交互式来源，通常为 `cli` 与 `vscode`。工具入参没有项目、研究域、搜索、排序或子树筛选。没有“全部置顶项始终返回”的特殊规则。

本轮连续读取两页、每页两条，下一页仍出现第一页的 thread ID，而且第二页两行 ID 相同、rollout `path` 不同。游标继续前进。这里保留实测现象，重复行的底层成因未在本轮追查。后续消费者需要按 thread ID 处理重复记录；AI4SS 自己的合同应明确唯一性与稳定排序。

### 3.5 `read_thread` 返回什么

本轮顶层为 `{thread, readState}`；历史位于 **`thread.turns`**，顺序从较早到较新。没有桌面 App 摘要的 `schemaVersion/page/turns` 顶层，也没有 `nextCursor`。

下面是实际响应的**脱敏字段摘录**：只保留同一轮中的用户消息和一项命令，原响应其余字段、项和轮次已省略。尖括号字符串替换了原内容。

```json
{
  "thread": {
    "id": "<thread-id>",
    "status": { "type": "active", "activeFlags": [] },
    "turns": [{
      "id": "<turn-id>",
      "status": "completed",
      "itemsView": "full",
      "items": [
        {
          "type": "userMessage", "id": "<message-id>",
          "content": [{ "type": "text", "text": "<用户消息>", "text_elements": [] }]
        },
        {
          "type": "commandExecution", "id": "<item-id>",
          "command": "<命令参数>", "status": "completed",
          "aggregatedOutput": "<工具输出>", "exitCode": 0
        }
      ]
    }]
  }
}
```

第二个快照 746 项的类型计数为：`userMessage` 24、`agentMessage` 73、`commandExecution` 297、`reasoning` 256、`mcpToolCall` 25、`subAgentActivity` 26、`webSearch` 9、`fileChange` 30、`hookPrompt` 1、`contextCompaction` 5。这里只保存类型与数量，原始消息、推理文本和工具输出均未落盘。

其中可以直接回答用户关心的问题：

| 内容 | 当前实测字段 |
| --- | --- |
| 用户输入 | `userMessage.content`；一轮可以存在多次用户输入 |
| 助手回复 | `agentMessage.text/phase`；包含过程消息与最终答复 |
| 命令调用与结果 | `commandExecution.command/cwd/status/aggregatedOutput/exitCode/durationMs` |
| MCP 调用与结果 | `mcpToolCall.server/tool/arguments/status/result/error/durationMs`；`result` 内有 `content/structuredContent/_meta` |
| 文件修改 | `fileChange.changes[{path,kind,diff}]/status` |
| 子智能体活动 | `subAgentActivity.kind/agentThreadId/agentPath/model/reasoningEffort`；活动引用与子线程正文分别读取 |
| 其他记录 | 网页检索、压缩标记、Hook 提示，以及协议导出的 `reasoning.summary/content` 字段 |

本轮最后一轮为 `inProgress`，仍带已经持久化的 item。读取可以发生在目标执行中；历史快照只覆盖读取时已有记录，后续内容需要重新读取。原生协议的 `full` 也只承诺持久化历史中可用的项。

### 3.6 项目、子智能体与权限范围

当前工具说明写“交互式主对话”，`list_threads` 使用默认来源过滤，确实没有发现子 Agent。但本轮通过父线程 `subAgentActivity.agentThreadId` 读取了本研究子线程，成功得到 `parentThreadId`、`threadSource:"subagent"` 和一个进行中的轮次。因此，**发现列表的过滤条件和直接读取的约束目前不一致**；超出声明的行为应作为实现问题处理。

源码只校验调用元数据、参数、当前调用线程存在，以及目标能被本机 daemon 读取。没有用工作台项目列表过滤目标，也没有验证目标属于调用方项目。Unix socket 目录要求当前系统用户拥有且为 0700，socket 为私有访问。它体现本机单用户宿主边界，AI4SS 需要沿自己的用户与领域访问规则校验目标。[^workspace]

## 4. 官方桌面 App 工具：保留已验证的范围

本轮当前目录提供的是工作台实现，未提供可独立调用的桌面 App 业务入口。以下依据上一日已经成功的桌面 App 样本，详细证据见[前次报告](/episodic/2026/10/27/experiments/codex-tools/response-samples.md#4-实际返回样本及适用范围)。

| 工具 | 2026-10-27 的准确入参 | 已实测字段；范围按当时声明 |
| --- | --- | --- |
| `list_projects` | `{}` | `{schemaVersion,projects}`；项目有 `projectId,projectKind,label,path,hostId,hostDisplayName,isGitRepository`；可聚合本地、远端及 ChatGPT 项目 |
| `list_threads` | `{limit?:number}` | `{schemaVersion,sidebarPreferences,untrustedDataNotice,pinnedThreads,threads,unavailableHosts,unavailableSources}`；`limit` 只限制非置顶项；置顶项全量返回；没有当前工作台的 `cursor` 参数 |
| `read_thread` | `{threadId,hostId?,cursor?,turnLimit?,includeOutputs?,maxOutputCharsPerItem?}` | `{schemaVersion,thread,page,turns}`；`page` 出现 `order:"newest_first",limit,nextCursor,hasMore`；thread 与 turn 分别有状态 |

桌面 App 的 `read_thread` 声明读取近期状态与轮次摘要，`includeOutputs` 控制是否包含裁剪后的工具或命令输出；`maxOutputCharsPerItem` 针对每项 Codex output 或 chat message。上一日 25,000 被拒绝、20,000 成功，确认该入口上界是 20,000。

该入口的 `turnLimit` 默认与上下界、`includeOutputs` 默认、字符预算默认与下界、每轮 item 上限，前次证据仍没有给出。原样本只展示部分 item 标记字段，**工具参数具体保留多少、嵌套结果怎样裁剪、单项超出上限后是否能精确补读，仍需桌面 App 的直接实例**。工作台写在说明里的“10 轮 / 60 项”不用于补齐这些缺口。

桌面 App 返回可引用的 `hostId`；当前工作台只接受 `local`；原生单服务 RPC 没有这层跨主机定位参数。选择了相同工具名，仍需核对实际宿主。

## 5. 原生 CLI / App Server：历史由三个读取 RPC 分工

OpenAI 官方文档把元数据、轮次分页和 item 分页分别交给 `thread/read`、`thread/turns/list` 与 `thread/items/list`，这些读取都可以在不恢复会话的情况下完成。[官方说明](https://learn.chatgpt.com/docs/app-server#read-a-stored-thread-without-resuming)

下表的详细字段依据本机 **0.163.0 生成 schema**。0.164.0 对应五种 Params 的属性名与本表一致。官网还出现 `isPinned`，这两个本机版本的 `ThreadListParams` 均没有该字段，调用以实际服务 schema 为准。

| RPC | 本机参数 | 返回与预算 |
| --- | --- | --- |
| `project/list` | `cursor?,limit?,sortKey?,sortDirection?`；experimental | `{data:Project[],nextCursor?}`；项目与自有工作台 `{path,name}` 配置属于不同对象 |
| `thread/list` | `cursor?,limit?,sortKey?,sortDirection?,archived?,cwd?,modelProviders?,sourceKinds?,searchTerm?,parentThreadId?,ancestorThreadId?,projectId?,sectionId?,excludedThreadIds?,originators?,useStateDbOnly?` | `{data:Thread[],readStates?,nextCursor?,backwardsCursor?}`；过滤发生在分页前 |
| `thread/read` | 必填 `threadId`；可选 `includeTurns` | `{thread,readState?}`；默认元数据；`includeTurns:true` 加载历史，没有轮次或字符预算 |
| `thread/turns/list` | 必填 `threadId`；可选 `cursor,limit,sortDirection,itemsView` | `{data:Turn[],nextCursor?,backwardsCursor?}`；默认最新轮次在前；`itemsView` 默认 `summary` |
| `thread/items/list` | 必填 `threadId`；可选 `turnId,cursor,limit,sortDirection` | `{data:ThreadItemEntry[],nextCursor?,backwardsCursor?}`；默认 item 从早到晚；entry 有 `turnId,item,startedAtMs?,completedAtMs?` |

本机 schema 将 paginated 历史的 `includeTurns:true` 全量加载标为弃用路径，建议使用元数据读取与两类分页。当前工作台 callback 正在使用该全量路径。

原生 `Project` 字段为 `id,name,roots,metadata,position,createdAt,updatedAt,recencyAt?`。本轮只核对该 schema，没有实测原生项目记录与工作台配置的对应关系。

`thread/list` 中 `cwd` 是精确路径筛选，可为单个路径或路径数组；默认来源筛选为交互式。`parentThreadId` 与 `ancestorThreadId` 互斥，后者取各深度后代且排除祖先自身。显式 `sourceKinds` 可以选择 `subAgent` 等来源。`projectId` 省略表示全部项目，`null` 表示未分配项目，字符串表示指定项目。当前三个工作台工具没有暴露这些筛选参数。

### 5.1 `summary` 与 `full` 的真实差异

本轮只连接现有 control socket，完成 initialize 后执行只读 RPC；没有 resume、订阅、发送或启动 Turn，结束时关闭本研究自己的连接。对同一进行中轮次的结果为：

| `itemsView` | 实际 item 数 | 实际内容 |
| --- | --- | --- |
| `notLoaded` | 0 | `items` 有意留空，轮次状态仍为 `inProgress` |
| `summary` | 1 | 一个 `userMessage` |
| `full` | 43 | 用户、助手、命令、网页、子智能体活动及其他协议项 |

另一个已完成轮次的 `summary` 为 2 项：`userMessage` 与 `phase:"final_answer"` 的 `agentMessage`。这是本轮实例；schema 的通用承诺为“显示摘要”，没有承诺覆盖每项工具执行。

因此，按“看最终进展”选择 `summary` 很合适；需要恢复工具参数、工具结果和执行过程时，应使用 `full` 或 `thread/items/list`。`includeOutputs` 是上层工具参数，原生这三个读取 RPC 都没有同名参数。

### 5.2 完整 item 协议与附件

本机 `ThreadItem` union 有 19 类：`userMessage,hookPrompt,agentMessage,functionCallOutput,plan,reasoning,commandExecution,fileChange,mcpToolCall,dynamicToolCall,collabAgentToolCall,subAgentActivity,webSearch,imageView,sleep,imageGeneration,enteredReviewMode,exitedReviewMode,contextCompaction`。

| 关注内容 | 本机 schema 的表达 |
| --- | --- |
| 用户输入 | `userMessage.content:UserInput[]`；支持 `text,image,localImage,audio,localAudio,skill,mention` |
| 图片 / 音频 | URL、`fileId` 或本地 `path`；文本元素还有 UI 定义的 span 引用 |
| 助手消息 | `agentMessage.text,phase`，以及可选的引用、交付、提问字段 |
| 通用函数结果 | `functionCallOutput.name,namespace,output` |
| MCP / 动态工具 | `arguments` 与 `result` 或 `contentItems` 分开保存，并有 status / error / success 等字段 |
| 子智能体 | 活动引用、协作工具参数与状态、`parentThreadId/source` 等线程关系 |
| 图片工具 | `imageView.path`；`imageGeneration.result/savedPath/status` 等 |

附件引用与文件内容分开理解：协议字段能定位附件，不承诺当前工具把每个文件作为二进制返回。若 URL 本身是内联 data URL，则文本也可能很大。桌面 App 的任务关联成果 / PR 又由 `list_artifacts` 等工具管理，不属于这三个读取入口的统一附件清单。

### 5.3 续读与运行中的变化

原生 Turn 页默认降序，`nextCursor` 取更早页；`backwardsCursor` 配相反方向可重读锚点，便于取得更新。item 页默认升序，也支持不透明游标，或 `{type:"item",itemId}` 锚点。item 锚点要求非空 `turnId`，返回锚点之后或之前的项。实际调用的 item 页含两项、下一页与反向游标，并带记录到的开始 / 完成毫秒时间。

**翻页和逐字段补读是两项能力。** 原生分页让调用方取到更多 item；它没有 `maxOutputCharsPerItem` 或任意输出字符串的 offset 参数。上层把一个结果字符串裁短以后，单靠历史页的 `nextCursor` 无法取回剩余字符。当前工作台又没有落实其历史分页，因此两类续读都缺少有效的工具合同。

读取结果是一个时间点的记录。Thread 状态可为 `notLoaded/idle/systemError/active`；Turn 状态为 `completed/interrupted/failed/inProgress`。`thread/read` 的读取动作不把线程加载成活跃会话；`notLoaded` 仍可能拥有历史。读取过程里看到 `inProgress` 与部分 item 是合法状态，不能用缺少最终答复来判定失败。

## 6. AI4SS 已有基础和真正需要补的部分

以下对应固定后端提交 `9b88a1b1`，源码只读，没有运行业务写入或修改服务。需求入口仍为[开发计划](/semantic/entities/projects/datgs/ai4ss/scope-2026-10-27.md#首批跨对话工具)与 [API 清单](/semantic/entities/projects/datgs/ai4ss-page-api-inventory.md)。

| 目标 | 现有入口 / 实现 | 后续封装需要处理 |
| --- | --- | --- |
| 发现项目 | `ResearchService.list_projects`，按 `domain_id`、访问范围、页码 / 页大小、归档条件查询 | 从运行上下文补操作者；确定工具可选的业务范围与返回摘要 |
| 发现项目内主任务 | `ResearchService.list_tasks`；仓储按领域、项目、`parent_thread_id IS NULL`、未删除过滤；按 `update_time DESC,id` 排序 | 直接复用项目任务链，明确分页与返回唯一性 |
| 历史读取 | `GET /agent-sessions/threads/{id}/turns`；`cursor?`；`limit` 默认 3、范围 1–10 | 新工具的内容投影、单项 / 总预算和较长单轮内的继续读取 |
| 用户 / 助手 / 工具 | `PublicCell` 已有 `message` 和 `tool_execution`；后者含 `tool_name,input,output,child_thread_id,attempts` | 保留工具标记与状态；按预算提供输入输出内容 |
| 附件 | 用户消息已有 `attachments[{attachment_id,name,mime_type,size_bytes,status}]` | 返回可定位元数据，文件内容沿已有附件 / Workspace 服务读取 |
| 状态与实时事件 | PG 保存当前修订 Turn / Cell，Redis 提供 segment / stream；现有状态与 SSE 服务可复用 | 明确本工具读持久化快照，还是还需合并流式未落定正文 |

`get_turn_history` 先解析操作者可见用户范围，再读线程及当前 revision 的公开 Cell。游标绑定 `thread_id` 与 `before_turn_seq`；借用另一线程的游标会返回 `invalid_cursor`。每页选最新若干 Turn，响应中按 Turn 序号正序，Cell 按 position 正序。当前响应只有 Turn ID、序号、revision、时长与 Cells，没有逐轮 `status` 字段。[^backend]

现有 Turn 历史查询直接读取数据库当前修订 Cell，没有合并 Redis 正在增长的文本 segment。它可以包含已持久化的运行中工具 Cell；尚在流中的助手正文能读到什么，需要沿现有 SSE / dispatcher 语义另行确定。本轮没有为该问题启动新模型任务。

现有服务具备逐线程、逐当前修订 Cell 的内部读取方法 `get_current_thread_cell`，可作为同一工具精确补读的复用入口。内部 LangChain Message、运行配置、Hook、Prompt 和推理记录的公开边界，应继续经过 `harness/public_projection/`，不把整个 checkpoint 直接返回给跨对话工具。

## 7. 建议的 AI4SS 最小合同

本节是建议，便于后续一次讨论收敛。保留三个工具名，复用现有业务与公开历史服务；操作者与权限范围从运行上下文注入。筛选条件负责选择对象，现有访问服务负责判断能否读取。跨研究域 / 跨项目的开放政策留待用户决定。

| 工具 | 最小请求建议 | 最小返回建议 |
| --- | --- | --- |
| `list_projects` | `domain_id?`、`page=1`、`page_size=20`；范围省略时使用已确定的运行上下文；归档筛选可按现有服务提供 | `{items:[{project_id,domain_id,title,status}],total,page,page_size}` |
| `list_threads` | `project_id?`、`page=1`、`page_size=20`；首批按现有主任务查询 | `{items:[{thread_id,project_id,name,state,updated_at,parent_thread_id}],total,page,page_size}` |
| `read_thread` | 必填 `thread_id`；`cursor?`、`turn_limit=3`、`include_outputs=false`、`max_chars_per_item=2000` | `{thread,turns,page:{next_cursor,has_more},truncated}`；每项保留稳定 ID、顺序、revision、状态与内容种类 |

列表先沿已有页码合同，可以直接复用现有服务；历史沿已有不透明游标。若后续列表在频繁更新下出现跨页遗漏，再按证据调整分页方式。`hostId` 在 AI4SS 当前业务模型中没有对应职责，首批建议省略。

建议 `read_thread` 默认提供：用户消息、助手已公开消息、工具名称 / 状态 / 输入摘要、子线程引用和附件元数据。`include_outputs:true` 再带工具结果正文。工具失败、取消、等待用户输入的状态应始终可见；省略结果正文时返回 `output_included:false`，避免与真实的 `output:null` 混淆。

预算需要覆盖用户 / 助手正文、工具输入和结果。建议保留 1–10 轮、每页最多 60 项、每项默认 2,000 字符、可提高到 20,000 字符，并另设 **32,000 字符的总内容预算**。这些数字是待验证的工程起点，字符计数建议统一为 Unicode code point，实际序列化后的传输大小另受服务上限约束。预算触发时显式返回 `truncated` 和继续入口；停止条件可以发生在单轮内部。

为保留精确补读能力，同一个 `read_thread.cursor` 可以接受服务生成的两种不透明游标：历史继续位置，或某项某字段的继续位置。后者绑定线程、Turn、Cell、revision、字段与文本偏移。响应中的长文本采用下面的读取投影，原 JSON 输入 / 输出按文本序列化，并明确 `format`；调用方无需解析被截断的 JSON 片段：

```json
{
  "text": "<本次片段>",
  "format": "json_text",
  "truncated": true,
  "original_chars": 12000,
  "next_cursor": "<同一 read_thread 可使用的不透明内容游标>"
}
```

该结构是**建议样例**，与当前 Codex 返回分开。字符截断与历史分页各自给继续入口；内容发生 revision 变化时返回 `cursor_stale` 并指明重新读取，避免拼接两次执行的结果。游标本身不授予权限，每次读取仍核对当前操作者。

首批实时语义建议采用“当前持久化公开快照”：返回 Thread / Turn 状态和 revision，允许尚未结束的记录；读一次即返回，继续进展由下一次读取获得。需要逐 token 实时正文时，再复用既有 SSE 链增加能力。这样可以直接使用 PG 当前修订，公开历史和界面恢复保持同一来源。

错误采用稳定代码，例如 `invalid_arguments/invalid_cursor/cursor_stale/thread_unavailable`，并附可读说明；“不存在”与“不可访问”如何对外合并，沿产品已确定的数据披露政策。跨对话历史按数据处理，返回的用户文本或工具结果不会获得新的指令优先级。

## 8. 后续需要用户决定的取舍

| 真实取舍 | 建议起点 | 选择影响 |
| --- | --- | --- |
| 默认读到什么 | 用户 + 助手公开消息 + 工具标记 / 输入摘要；结果正文显式启用 | 直接决定模型能否恢复操作过程，以及默认上下文成本 |
| 工具输出只做有限预览，还是支持完整补读 | 保留同一 `read_thread` 的逐字段内容游标 | 完整补读需要处理长结果、内容变更与片段位置；只预览时必须明确该限制 |
| 执行中能看多少 | 先提供持久化公开快照、状态、revision | 合并 Redis 实时 segment 可看到更及时正文，也增加一致性处理 |
| 子智能体如何发现和读取 | 先沿现有主任务列表；子线程通过显式关联定位 | 子线程列表范围、能否直接读和输入资格需要分别规定 |
| 研究域 / 项目间怎样开放 | 沿现有 actor 权限校验，产品另定可选范围 | 决定工具是当前项目内检索，还是允许发现其他已授权项目；本轮不预先决定跨空间政策 |

20,000 字符上界、3 轮默认等具体数值可以由工程在既定内容目标下验证；用户主要决定上述内容、范围与时效目标。

## 9. 本轮验证记录与复查入口

已完成：当前三个工具的目录核对；项目 / 两页线程列表实测；两组历史参数对照；20,001 字符参数拒绝；按 ID 读取本研究子线程；原生 `notLoaded/summary/full` 同轮对照；已完成轮次摘要；原生 item 分页；DATGS 当前服务只读核对。整个过程没有创建产品对话、发送业务消息、修改配置、安装包或重启服务。

完整主对话、原始工具输出和附件均未写入文件或 Git。本报告只保留调用参数、计数、字段和必要的脱敏摘录。实验响应没有作为永久材料保存。

本机 schema 的复现入口如下，输出到新临时目录即可。`<daemon-binary>` 替换为版本表中的实际二进制；不要用 PATH 中的 CLI 代替运行中的 daemon。

```bash
<daemon-binary> app-server generate-json-schema --out <临时目录>/daemon-stable
<daemon-binary> app-server generate-json-schema --experimental --out <临时目录>/daemon-experimental
codex app-server generate-json-schema --experimental --out <临时目录>/cli-experimental
```

原生只读请求的脱敏样例：

```json
{"method":"thread/turns/list","params":{"threadId":"<thread-id>","limit":1,"itemsView":"full"}}
{"method":"thread/items/list","params":{"threadId":"<thread-id>","turnId":"<turn-id>","limit":2,"sortDirection":"desc"}}
```

未解决项有三类：桌面 App 的精确输出投影与截断默认；当前工作台声明与实际接线的修复（本轮仅记录）；AI4SS 的内容 / 可见范围 / 实时性产品取舍。原生 schema 的存在只说明指定版本能序列化该协议，具体宿主是否暴露入口仍以当前工具声明为准。

[^workspace]: 固定源码 `codex-yard@8fd428bfadb8af107ad6ea27bc1d90d8b2d0a766`：`lib/host-tools.ts:35–118`，`src/native/server.ts:168–174`，`lib/app-tools.ts:12–13,35–38,62–70,102–113`；本轮工作台实测见 `sources.current-session`。行号按该提交记录。
[^backend]: 固定源码 `datgs-backend@9b88a1b1797588369aad45dd43de4fbb7b216f0e`：`applications/ai4ss/service.py:106,203`；`applications/ai4ss/repositories/research_repository.py:367`；`sessions/agent_session_api.py:504`；`sessions/agent_session_schemas.py:94`；`sessions/agent_session_service.py:1424,2173`；`sessions/repositories/agent_session_repository.py:754,787`；`harness/public_projection/cells.py:15`。上述相对路径均以 `app/modules/agent/` 为根。
