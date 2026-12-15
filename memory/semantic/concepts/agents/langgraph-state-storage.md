---
type: Research Record
title: "LangGraph State 与存储机制：DARPA 实查"
description: "研究记录：LangGraph State 与存储机制：DARPA 实查；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-15-langgraph-state-storage.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:15+08:00"
---

# LangGraph State 与存储机制：DARPA 实查

调研日期：2026-10-15。范围是解释框架机制及其对动态输入队列的影响，本轮没有修改 DARPA 业务实现、数据库或服务。

**State 可以作为会话级数据。接入 checkpointer 后，LangGraph 会为它保存执行版本；正在执行的图维护自己的状态进展，外部更新 checkpoint 不会自动注入这次执行。** 动态队列可以成为 State 字段，但收信、消费、撤回和并发调度仍需要应用实现。

## 1. 从一份运行数据理解 State

假设 Agent 正在研究一项 DARPA 项目，它可能需要保存已交流内容、检索结果、当前计划。State 是这些运行数据的结构；节点是处理它们的函数。节点接收当前 State，返回本次需要更新的字段。

以下是解释用的简化结构，`pending_inputs` 尚未加入 DARPA：

```python
state = {
    "messages": [...],       # 已进入 Agent 上下文的对话
    "task_board": [...],     # 当前任务安排
    "pending_inputs": [],   # 假设加入：尚未采用的输入
}
```

State 的字段由程序决定如何使用。字段存在，不代表它会自动发送给模型；数据库连接、运行配置、业务记录也不必都放入 State。

LangGraph 允许自行定义 State schema。LangChain 的 `AgentState` 是其 Agent 预先定义的一种 schema，包含 `messages` 等字段；DARPA 又扩展为 `AgentContextState`。声明 schema 只定义数据结构及更新规则，本身不会新建数据库表。

各字段的更新规则称为 reducer。普通字段默认以新值替换旧值；追加型 reducer 则合并新旧值。实际实验中：

| 字段 | 原值 | 本次更新 | 结果 |
| --- | --- | --- | --- |
| 普通 `pending_inputs` | `["A"]` | `[]` | `[]` |
| 使用 `operator.add` 的 `log` | `["tick", "tick"]` | `[]` | `["tick", "tick"]` |
| 未出现在更新中的 `count` | `2` | 无 | `2` |

因此动态队列不能随意采用“永远追加”的 reducer。`messages` 常用的 `add_messages` 还有按消息 ID 合并的语义，也不等同于普通列表追加。框架概念见 [Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api)。

## 2. 会话、执行和存档的关系

| 概念 | 负责什么 | DARPA 对应 |
| --- | --- | --- |
| `thread_id` | 标识要接续哪条状态历史；这里的 thread 是会话标识 | 主、子 Agent 各自的 Thread ID |
| 一次图执行 | 从输入或恢复位置开始，运行节点直到结束或中断 | 通常由一个 Turn/revision 启动；人工回答可以恢复未结束的 Turn |
| State | 当前执行的数据 | `messages`、`model_context`、`task_board` 等 |
| checkpoint | 某个执行边界的状态版本及恢复所需信息 | 同一 Thread 的一串存档，可有分支 |
| checkpointer | 保存、查询和恢复 checkpoint 的组件 | 基于 `AsyncPostgresSaver` 的实现 |
| PostgreSQL | 实际存放记录的数据库 | checkpoint 表与业务表分别保存不同数据 |
| Store | 在多个 Thread 之间保存、查询共享记忆 | 可用于用户偏好等；当前队列问题不要求引入它 |

```mermaid
flowchart LR
    A[同一 thread_id 发起下一轮] --> B[从 checkpoint 恢复状态]
    B --> C[合并本轮输入]
    C --> D[运行模型或工具节点]
    D --> E[合并节点返回的更新]
    E --> F[形成下一状态版本]
    F --> D
    F --> G[结束本轮，保留状态]
    F -. checkpointer 保存 .-> H[(PostgreSQL)]
    H -. 下次读取 .-> B
```

图为顺序流程的简化表示；并行节点可属于同一个 super-step，checkpoint 对齐的是 super-step 边界，不对应每个 token。

实测同一个计数图：配置 checkpointer 后，同一 `thread_id` 两次调用得到 `count=1`、`count=2`；另一 `thread_id` 得到 `1`。不配置 checkpointer 时，两次独立调用都得到 `1`。因此“跨轮会话变量”来自 Thread 身份与保存、恢复机制的配合。

官方把 thread 范围的记忆叫短期记忆，把跨 thread 的记忆称为长期记忆。这是可见范围的区别，不能由名称推断保存时长。[Memory overview](https://docs.langchain.com/oss/python/concepts/memory)

## 3. 为什么保存新 checkpoint

除了当前数据，恢复执行还需要知道运行到了哪里、后续节点是什么。保存版本让系统能够读取旧状态、在中断后继续，或从某个位置另开一条执行分支。会话作用域与版本保存可以同时成立。

`graph.get_state(config)` 读取保存的状态快照；带具体 `checkpoint_id` 时读取指定版本。`graph.update_state(config, values)` 对已有状态应用更新并创建新 checkpoint，原版本仍可读取。它会经过字段 reducer；`as_node` 还会影响恢复时的后继节点，不能仅按数据库 UPDATE 理解。[Checkpointers](https://docs.langchain.com/oss/python/langgraph/checkpointers)

本次实验中，外部清空 `pending_inputs` 后，当前值为 `[]`；按旧 checkpoint ID 查询仍是 `["A"]`。动态队列不负责展示历史输入，与执行存档保留过去状态，是两个不同层面的要求。

### 物理存储并非每步复制全部内容

检查开发机实际安装的 `langgraph-checkpoint-postgres==3.1.2` 源码：

| 表 | 主要内容 |
| --- | --- |
| `checkpoints` | checkpoint ID、父版本、元数据、通道版本信息及部分简单值 |
| `checkpoint_blobs` | 按通道及版本保存的复杂值；`aput` 通过 `new_versions` 选择需要写入的版本 |
| `checkpoint_writes` | 节点的输出写入记录；用于恢复，也参与 DeltaChannel 状态重建 |
| `checkpoint_migrations` | checkpointer 库管理的表结构版本 |

普通列表字段发生更新时，仍可能保存该字段的新完整值；未变化的复杂字段可以引用已有版本。DARPA 的 `messages` 已使用 `DeltaChannel`，保存增量写入并周期性保存完整快照，配置 `snapshot_frequency=50`。这一优化减少长消息列表的重复保存，但不会删除状态历史，也不意味着没有存储开销。

因此应纠正此前过粗的表述：新增 checkpoint 会增加版本记录，实际空间取决于字段大小、更新频率、channel 与 checkpointer 的实现。当前没有实测证据表明少量待处理输入会造成容量瓶颈，不能据此否定 State 方案。本次没有进行数据库容量基准测试。

### 保存时机与 Agent 异步协作分别控制

框架提供 `durability="sync"`、`"async"`、`"exit"`：分别为下一步前完成保存、保存与下一步重叠、退出时保存。它们影响落盘时机与故障恢复能力。主 Agent 是否等待子 Agent，由任务编排决定。[Durability modes](https://docs.langchain.com/oss/python/langgraph/checkpointers#durability-modes)

DARPA 的 `astream_events` 调用没有显式传入 `durability`；不能因为 checkpointer 类名含 `Async` 就断言选用了某个 durability 模式。

## 4. 实测：外部修改不会自动进入正在运行的图

实验运行于 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，使用正式虚拟环境中的真实 LangGraph 和官方 `InMemorySaver`。确定性节点不调用模型、不连接业务数据库。脚本存放于忽略目录 `.test-impact/langgraph-state-research-20261015/probe.py`，同内容归档为 [实验脚本](s3://lifekernel/data/wiki/darpa/research-202610/langgraph_state_storage_probe_20261015.py?versionId=682a7228-365e-4d5d-a66c-a5fbfb89bcf0)。

依赖版本：LangGraph `1.2.11`、checkpoint `4.2.0`、checkpoint-postgres `3.1.2`、LangChain `1.4.0`。实验显式使用 `durability="sync"`，排除异步保存尚未完成的干扰。

第二张图为 `START → hold → observe → END`。通过 `asyncio.Event` 让 `hold` 保持运行，然后执行外部 `aupdate_state`：

| 顺序 | 操作 | 实际结果 |
| --- | --- | --- |
| 1 | 启动图，初始 `pending_inputs=[]` | `hold` 开始等待 |
| 2 | 外部 `aupdate_state(..., {"pending_inputs": ["A"]}, as_node="hold")` | 创建新 checkpoint |
| 3 | 立即查询保存的最新 state | `["A"]` |
| 4 | 放行原来的 `hold`，运行 `observe` | `observe` 读到 `[]` |
| 5 | 原图完成后查询最新 state | `[]` |
| 6 | 指定第 2 步 checkpoint ID 查询 | 仍能读到 `["A"]` |

```mermaid
flowchart LR
    C0[初始版本：队列为空] --> U[外部 update_state：队列有 A]
    C0 --> C1[原执行完成 hold：队列为空]
    C1 --> C2[原执行完成 observe：队列为空]
```

原执行继续使用其运行状态，外部更新形成了另一条分支。外部写入的版本没有被删除，但未被原执行采用。即使原节点没有写 `pending_inputs`，也不会因此自动合并外部的新值。

实验说明 OSS 图执行层的状态行为；没有检验所有数据库后端或 Agent Server 的调度策略。DARPA 当前直接使用 LangGraph 执行与自己的 Sessions 协调器，不能假定 Agent Server 的排队规则自动适用。

## 5. 对动态输入队列的结论

**放进 AgentState 在数据表达上成立。仅添加字段，再由 HTTP 请求调用 `update_state`，不足以实现运行中收信。**

目前真正要解决的是：用户输入到达后，由谁持有它、何时写入正在运行的状态、何时认定已采用，以及撤回与采用同时发生时如何裁决。需要确保外部收信与图执行有明确的更新顺序。Reducer 只能合并交给它的更新，不能自动拉取另一条 checkpoint 分支。

可供后续设计比较的方向：

- 让执行协调器统一接收并串行应用输入，在安全边界更新图状态。若队列只以 AgentState 为持久副本，还需明确边界之前的输入保存与接收确认时机。
- 让业务层保存当前待处理输入，运行图在安全边界取出并采用。可以用现有表，也可以评估 Thread 的 JSONB 字段；不要求保留已消费的历史队列记录。

第二种方式与现有 DARPA 的消费边界接近，改造量预计较小；这是基于现有代码的判断，尚未形成新的实施方案。独立消息表不是框架强制要求。

按目标语义，闲置时可直接把输入作为新一轮 graph input，无需进入待处理队列。运行时 `after_current` 留待整轮结束；`immediate` 在下一次模型调用前的安全边界采用。等待人工回答应走已有恢复语义，不能只凭当前没有模型请求就判为闲置。

当前实现依然使用独立持久收件箱，闲置输入也先入箱再领取。用户提出的默认 `after_current`、输入框上方动态队列、再次编辑与引导操作尚未在本轮实施；队列名称 `pending_inputs` 仍为讨论用名。

## 6. 代码依据

开发机后端 `develop`，查阅结束时 HEAD 为 `52d0e50e`。本轮关心的机制来自以下实际文件：

- `app/modules/agent/harness/runtime_context/state.py`：`AgentContextState`、DeltaChannel 与快照频率。
- `app/modules/agent/harness/checkpointer.py:57`：Postgres saver 扩展与大内容外置；`:470` 初始化；`:617` 通过图读取状态；`:639` 通过图更新状态。
- `app/modules/agent/harness/orchestrator.py:185`：图执行入口；创建 Agent 时传入 state schema 与 checkpointer。
- `.venv/lib/python3.12/site-packages/langgraph/checkpoint/postgres/base.py`：表结构与按通道版本读取。
- `.venv/lib/python3.12/site-packages/langgraph/checkpoint/postgres/aio.py:229`：`aput` 的简单值、blob 与 `new_versions` 分流。
- `.venv/lib/python3.12/site-packages/langchain/agents/middleware/types.py:349`：LangChain `AgentState` 定义。

本轮执行了上述真实框架实验，断言全部通过；没有运行业务测试或改变开发机已有暂存内容。
