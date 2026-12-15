---
type: Technical Reference
title: App 工具返回样本与证据范围
description: 保留原只读实测、已有授权样本与返回编码边界
tags: [lifekernel, reference, curation]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
sources:
  - id: original-record
    resource: git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md
    author: project:lifekernel
---

# App 工具返回样本与证据范围

本页分拆自[研究概览](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，保留原研究的版本、时间和证据边界；2026-11-06 仅整理文档位置。

## 4. 实际返回样本及适用范围

### 4.1 六个 App 只读工具

以下是主控本轮转交的**实际返回的脱敏类型结构**，外层传输为 string，正文需 JSON.parse。为便于阅读，list/read/wait同时保留本对话此前已观测的schemaVersion和状态取值；字符串标记表示脱敏类型，不是服务器返回的字面值。示例没有声称完整schema，出现过的字段也没有被提升为必填。空数组和null保留原样，其他分支待查。

#### list_projects

```json
{
  "schemaVersion": "<number>",
  "projects": [
    {
      "projectId": "<string>",
      "projectKind": "<string>",
      "label": "<string>",
      "path": "<string>",
      "hostId": "<string>",
      "hostDisplayName": null,
      "isGitRepository": "<boolean>"
    }
  ]
}
```

#### list_threads

```json
{
  "schemaVersion": 4,
  "sidebarPreferences": {
    "grouping": {
      "mode": "project",
      "surface": "<string>"
    },
    "sorting": {
      "chats": "<string>",
      "pinned": "<string>",
      "projects": "<string>"
    }
  },
  "untrustedDataNotice": "<string>",
  "pinnedThreads": [
    {
      "id": "<string>",
      "kind": "codex",
      "projectId": null,
      "hostId": "<string>",
      "status": "idle",
      "cwd": "<string>",
      "updatedAt": "<number>",
      "title": "<string>",
      "summary": "<string>",
      "isUnread": false,
      "pinnedIndex": 1
    }
  ],
  "threads": [
    {
      "id": "<string>",
      "kind": "codex",
      "projectId": "<string>",
      "hostId": "<string>",
      "status": "active",
      "cwd": "<string>",
      "updatedAt": "<number>",
      "title": "<string>",
      "summary": "<string>",
      "isUnread": false
    }
  ],
  "unavailableHosts": [],
  "unavailableSources": []
}
```

#### list_archived_threads

```json
{
  "threads": [
    {
      "id": "<string>",
      "kind": "<string>",
      "projectId": null,
      "hostId": "<string>",
      "status": "<string>",
      "cwd": "<string>",
      "updatedAt": "<number>",
      "title": "<string>",
      "summary": "<string>"
    }
  ],
  "nextCursor": "<string>"
}
```

#### read_thread

```json
{
  "schemaVersion": 1,
  "thread": {
    "id": "<string>",
    "kind": "codex",
    "hostId": "<string>",
    "title": "<string>",
    "preview": "<string>",
    "status": {
      "type": "active",
      "activeFlags": []
    },
    "cwd": "<string>",
    "createdAt": "<number>",
    "updatedAt": "<number>"
  },
  "page": {
    "order": "newest_first",
    "limit": 1,
    "nextCursor": "<string>",
    "hasMore": true
  },
  "turns": [
    {
      "id": "<string>",
      "status": "inProgress",
      "error": null,
      "startedAt": "<number>",
      "completedAt": null,
      "durationMs": null,
      "items": [
        {
          "type": "<string>",
          "id": "<string>",
          "name": "<string>",
          "namespace": "<string>"
        }
      ]
    }
  ]
}
```

#### wait_threads

```json
{
  "timedOut": true,
  "wake": null,
  "polls": [
    {
      "schemaVersion": 1,
      "cursor": "<string>",
      "revision": 1,
      "changed": true,
      "thread": {
        "id": "<string>",
        "hostId": "<string>",
        "status": {
          "type": "active",
          "activeFlags": []
        }
      },
      "latestTurn": {
        "id": "<string>",
        "status": "inProgress",
        "error": null,
        "startedAt": "<number>",
        "completedAt": null,
        "durationMs": null
      },
      "latestAssistantMessageId": "<string>",
      "latestAssistantMessage": {
        "id": "<string>",
        "turnId": "<string>",
        "phase": "commentary",
        "text": "<string>"
      },
      "latestToolMarkerId": "<string>",
      "latestToolMarker": {
        "id": "<string>",
        "turnId": "<string>",
        "type": "<string>",
        "name": "<string>",
        "status": null
      }
    }
  ]
}
```

#### list_artifacts

```json
{
  "artifacts": []
}
```

主控提供的read样本存在nextCursor字符串；本对话此前实际样本为 `nextCursor:null, hasMore:false`，最新turn为 `interrupted`，completedAt和durationMs为数字。wait此前样本中的latestToolMarker.status为 `completed`，主控补充样本中的该字段为null。它们说明字段确实存在不同值；不会由此推断所有null分支、错误字段结构或全量item变体。

### 4.2 已授权发送的既有实例

主控本轮既有授权发送得到的**原始成功返回**如下，未增加采样发送：

```json
{"content":[{"type":"text","text":"{\"threadId\":\"01a17b49-3156-71c0-806e-452460e5b35b\"}"}],"isError":false}
```

text解析后只有 `threadId`。回执没有turnId或messageId。主控通过后续read/wait确认：目标空闲时首次发送启动了turn `01a17b69-019a-7132-846a-25e7334e7388`；在本轮运行中补充资料被同一turn接收，latestTurn.id保持不变，本对话已据此继续研究。这是**空闲发送启动新轮、该运行中实例继续接收补充**的实例证据；等待用户输入、审批、压缩、交接中和其他busy分支未采样。

主控随后还实际观测到一次**完成唤醒与截断**。targets同时包含本对话和架构对话，timeoutMs=45000的有界等待提前返回，以下摘录真实顶层的timedOut/wake字段，原返回还包含polls：

```json
{
  "timedOut": false,
  "wake": {
    "reason": "turnCompleted",
    "turnId": "01a17b6e-f492-7223-b1fc-5d5be3367e6f",
    "threadId": "01a17b49-fed4-7d30-8cb6-70f1285845fa",
    "hostId": "remote-ssh-discovered:fayu-personal_tsk"
  }
}
```

原返回的polls只含完成目标的一个poll。该poll.thread.status={type:"idle"}，latestTurn.status="completed"、error=null，startedAt=1793072232、completedAt=1793072759、durationMs=527881。latestAssistantMessage含id/turnId/phase:"final_answer"/text/**truncated:true/originalChars:3284**；latestToolMarker含id/turnId/type:"commandExecution"/name:"commandExecution"/status:"completed"。没有据此补齐其他wake.reason或error变体，没有把本次只有winner的结果外推为所有唤醒都只返回一个poll。

此外，主控的动态wait_threads入口在成功样本之后也返回过第1.2节的普通迁移提示。成功与后续不可用是不同时间的实际记录，互不覆盖。

主控通过本机0.163.0的thread/items/list回看自己初始轮 `01a17b42-d50a-7fc3-ad0e-c35c321b9cc4`，恢复四个已授权的 `mcpToolCall server=codex_app, tool=create_thread` 成功投影；均completed、error=null，都是project/local就绪分支。其中创建本对话的item id=`exec-6f486bbf-80c1-45ab-be76-617ca685d78e`、durationMs=11962，**item.result原样**为：

```json
{
  "content": [
    {
      "type": "text",
      "text": "{\"threadId\":\"01a17b49-3156-71c0-806e-452460e5b35b\",\"hostId\":\"remote-ssh-discovered:DT-Home\"}"
    }
  ],
  "structuredContent": null,
  "_meta": null
}
```

这是历史调用经App Server item投影恢复的成功内容，structuredContent/_meta不据此规定为原App工具返回外壳。没有新建对话，也没有clientThreadId排队分支样本。

### 4.3 当前 daemon 的只读实测

本研究仅连接现有control socket，完成initialize后读取当前thread；未resume、订阅会话或启动turn，随后关闭本研究自己的连接。initialize.userAgent确认 `codex-tui/0.163.0`。其下层返回为JSON-RPC result对象，和上面的App工具摘要分开：

| RPC及入参 | 真实返回要点（脱敏） |
| --- | --- |
| `thread/read {threadId:当前ID, includeTurns:false}` | `{thread:{id,…,historyMode:"paginated",cliVersion:"0.163.0",status:{type:"active",activeFlags:[]},canAcceptDirectInput:true,turns:[]},readState:null}`；thread同时包含sessionId、environments、section、projectId、source、forkedFromId、parentThreadId、path、gitInfo等schema字段 |
| `thread/turns/list {threadId:当前ID,limit:1,itemsView:"notLoaded"}` | `{data:[{id,rootTurnId,items:[],itemsView,status:"inProgress",error:null,startedAt,completedAt:null,durationMs:null}],nextCursor:字符串,backwardsCursor:字符串}` |
| `thread/queue/list {threadId:当前ID,limit:1}` | `{data:[],nextCursor:null}`；仅证明当时队列为空 |

`items:[]` 在 `notLoaded` 请求下表示没有装载items，不能理解为该轮没有内容。thread.readState:null也不直接等同“所有用户、所有窗口都已读”。

### 4.4 当前子智能体树实测

`collaboration.list_agents({})` 的真实返回为：

```json
{"agents":[{"agent_name":"/root","agent_status":"running"}]}
```

`collaboration.list_agents({path_prefix:"/root/codex_contract_probe"})` 的真实返回为：

```json
{"agents":[]}
```

这两次都是只读调用，没有创建名为codex_contract_probe的Agent。其他修改型工具没有在本轮为采样执行。
