---
type: Note
title: "DARPA 异步子智能体与消息投递"
description: "已部署的主子协作接口和仍待实施的发送队列交互"
status: stable
generated:
  by: process:codex
sources:
  - id: langgraph-state-storage-20261015
    resource: ../../../../research/darpa/2026-10-15-langgraph-state-storage.md
    author: system:jarvis
  - id: async-subagents-research-20261015
    resource: ../../../../research/darpa/2026-10-15-async-subagents-research.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA 异步子智能体与消息投递

2026-10-15，本人要求调研 Codex 主子智能体交互、同步等待和 LangChain／LangGraph 的异步支持，明确目标系统为 DARPA，随后授权实施并合入开发机 develop。确认操作为 `spawn_agent`、`send_message`、`wait_agent`、`cancel_agent`、`list_agents`；主子智能体共用 `immediate`／`after_current`，闲置时收信启动新一轮。每轮结束释放执行资源，保留 Thread、checkpoint 和成果。实现复用现有运行协调器，使用持久收件箱和会话级持续事件流；前后端已合入开发机正式工作区的 `develop`，任务分支按本人要求改为 `dev/async-agent-messaging`。整合保留对话容量与整理事件，最终提交门禁和前端构建通过；完整真实模型协作验收仍受 Pro 零内容块超时阻塞。14:43 按本人要求完成 `0051` 结构迁移、正式前端构建和两端重启；登录页与 API 入口通过检查，新接口已注册，沿用重启前已有的 Taskiq。依据、提交和实际验证状态统一记录在[异步子智能体调研与实施记录](../../../../research/darpa/2026-10-15-async-subagents-research.md)。开发机原有两份 Prompt 修改及 `.gitignore` 删除保持暂存，未推送代码。进程意外退出后的自动续跑不在此次范围内。

2026-10-15，本人进一步提出异步消息交互要求：Agent 运行时发送默认使用 `after_current`，输入框上方显示待发送队列；队列项支持“再次编辑”，将内容返回输入框，以及“引导”，将消息改为立即投递。本人明确该队列是动态的，不负责保留用户历史输入，并认为 `messages` 不适合作为该队列的名称；具体新名称尚未确认。本人同时询问持久收件箱能否改存于 AgentState，以及运行中立即投递的生效时机。本轮只读核对发现现有前端默认 `immediate`，已有只读队列与投递记录，但没有再次编辑和引导操作；运行时在下一次模型调用前读取即时消息。上述新增交互尚未实施，AgentState 存储方式仍在讨论。

同日后续，按本人要求只读核对开发机实际依赖和代码，并用真实 LangGraph 小图实验：同一 Thread 可以跨轮接续 State；外部 `aupdate_state` 会创建独立版本，运行中的图不会自动采用该更新，继续运行后最新版本可不含这次外部输入。DARPA 的 `messages` 已使用 DeltaChannel 增量保存及周期快照，不能将新 checkpoint 等同于整份会话重复存储。动态队列放入 AgentState 在结构上可行，但收信与执行的同步仍需设计；本轮没有更换收件箱或修改业务实现。机制、实验脚本与适用边界见 [State 与存储调研](../../../../research/darpa/2026-10-15-langgraph-state-storage.md)。
