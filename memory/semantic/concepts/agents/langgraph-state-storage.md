---
type: Research Record
title: LangGraph State 与存储机制：DARPA 实查
description: LangGraph State 可以保存会话级队列，但外部更新 checkpoint 会形成新版本，正在运行的图不会自动收到输入。DARPA 若要支持动态收信，需要协调器或业务收件箱明确安排接收、采用与撤回的顺序。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/langgraph-state-storage.md
  title: LangGraph State 与存储机制：DARPA 实查（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-15-langgraph-state-storage.md"
  title: "LangGraph State 与存储机制：DARPA 实查 · original-research-record"
- resource: "https://docs.langchain.com/oss/python/langgraph/graph-api"
  title: "LangGraph State 与存储机制：DARPA 实查 · Graph API"
- resource: "https://docs.langchain.com/oss/python/concepts/memory"
  title: "LangGraph State 与存储机制：DARPA 实查 · Memory overview"
- resource: "https://docs.langchain.com/oss/python/langgraph/checkpointers"
  title: "LangGraph State 与存储机制：DARPA 实查 · Checkpointers"
- resource: "https://docs.langchain.com/oss/python/langgraph/checkpointers#durability-modes"
  title: "LangGraph State 与存储机制：DARPA 实查 · Durability modes"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/langgraph_state_storage_probe_20261015.py?versionId=682a7228-365e-4d5d-a66c-a5fbfb89bcf0"
  title: "实验脚本"
---

# LangGraph State 与存储机制：DARPA 实查

LangGraph 的 State 保存节点运行所需的数据，程序决定哪些字段送给模型。`thread_id` 标识一条状态历史，checkpointer 在 super-step 之间保存状态和恢复位置。同一计数图接入 checkpointer 后，同一 Thread 两次调用得到 1、2，换 Thread 得到 1。无 checkpointer 时两次独立调用都得到 1。跨 Thread 共享记忆另有 Store。

字段如何更新由 reducer 决定。普通列表写入 `[]` 可以清空，使用 `operator.add` 时追加空列表会保留原值。`add_messages` 还会按消息 ID 合并。动态队列需要支持消费和撤回，单纯追加不够。

### 为什么运行中会收不到新输入

我用 LangGraph `1.2.11`、checkpoint `4.2.0` 和官方 `InMemorySaver` 做了同步持久化实验。图运行到 `hold` 时暂停，外部调用 `aupdate_state`，以 `as_node="hold"` 写入 `pending_inputs=["A"]`。立即读取最新存档能看到 A，放行后原图的 `observe` 却读到空列表。原图完成后最新状态也是空列表，指定外部更新生成的 checkpoint ID 仍能找到 A。两次执行沿不同分支推进，即使原节点没有修改队列，也不会自动合并。

DARPA 后端 `develop` 的 `52d0e50e` 使用基于 `AsyncPostgresSaver` 的实现。`checkpoint-postgres 3.1.2` 按通道版本复用未变化的复杂值，普通列表更新仍可能写入完整新值。`messages` 使用 `DeltaChannel`，快照频率为 50。实际容量未做基准测试。`Async` 类名也无法说明落盘时机，执行入口未显式指定 `durability`。

### 动态队列怎样接入

可以由协调器统一收信并串行更新运行状态，也可由业务层保存待处理输入，图在约定时点领取。后者更接近当时 DARPA 的独立持久收件箱，预计改动较小。两种方案都要规定何时确认收到、何时算采用，以及撤回与采用冲突时谁先发生。

设想中闲置输入可直接开新轮，运行时默认 `after_current` 等整轮结束，`immediate` 在下一次模型调用前采用，等待人工回答则恢复原轮。当时闲置输入也先入箱再领取。`pending_inputs`、输入框上方的动态队列、重新编辑和引导操作均未实施，实验未连接业务数据库。

[《LangGraph State 与存储机制：DARPA 实查》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/langgraph-state-storage.md)
