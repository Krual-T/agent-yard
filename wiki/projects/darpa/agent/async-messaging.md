---
type: Note
title: "DARPA 异步子智能体与消息投递"
description: "主子智能体异步协作、待处理输入与 Turn 展示和编辑规则"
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
  - id: async-turn-presentation-audit-20261015
    resource: ../../../../research/darpa/2026-10-15-async-turn-presentation-audit.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA 异步子智能体与消息投递

2026-10-15，本人要求调研 Codex 主子智能体交互、同步等待和 LangChain／LangGraph 的异步支持，明确目标系统为 DARPA，随后授权实施并合入开发机 develop。确认操作为 `spawn_agent`、`send_message`、`wait_agent`、`cancel_agent`、`list_agents`；主子智能体共用 `immediate`／`after_current`，闲置时收信启动新一轮。每轮结束释放执行资源，保留 Thread、checkpoint 和成果。实现复用现有运行协调器，使用持久收件箱和会话级持续事件流；任务分支按本人要求改为 `dev/async-agent-messaging`。基础功能于当天合入开发机前后端 `develop`，14:43 按本人要求完成 `0051` 结构迁移、正式前端构建和两端重启；登录页与 API 入口通过检查，新接口已注册，沿用已有 Taskiq。初次部署依据见[异步子智能体调研与实施记录](../../../../research/darpa/2026-10-15-async-subagents-research.md)；后续交互及事故修复见下文。进程意外退出后的自动续跑不在此次范围内。

2026-10-15，本人进一步确认异步输入交互，并授权实施。运行时普通发送统一使用 `after_current`，本人明确要求去掉输入框右下角的发送方式选择下拉框；输入框上方显示动态待处理队列，不负责历史输入存档。队列使用 `status.pending_inputs`，其中 `status` 明确指 DARPA 会话状态对象／接口。再次编辑需等待服务端成功撤回，再将正文及附件返回输入框，同时保留已有草稿。引导修改同一输入为 `immediate`，立即在当前步骤下方显示用户气泡，标记本人选择的文案“待查看”；当前步骤后续输出继续显示在上方。输入进入下一次模型调用上下文后，同 ID 正式 Cell 替换该气泡。

本人澄清：Turn 活跃时 `immediate` 不可再次编辑；Turn 结束、执行资源释放且输入尚未采用时，允许撤回编辑。`waiting_for_input` 属于活跃 Turn。已采用输入使用历史消息编辑并重新执行；闲置发送会直接创建 Turn，显示初始用户消息，不进入前端待发送队列。停止执行后保留没有公开 Cell 的未采用即时用户输入，等待用户编辑或重发，不自动重启；已有公开初始消息使用历史编辑或整轮重试。

存储调研使用开发机真实 LangGraph 小图确认：同一 Thread 可以跨轮接续 State；外部 `aupdate_state` 会创建独立版本，运行中的图不会自动采用该更新。DARPA 的 `messages` 使用 DeltaChannel 增量保存及周期快照，新 checkpoint 不等于整份会话重复存储。动态队列可以存入 AgentState，但仍需处理收信与执行的同步。本次实现复用已有持久消息表，经 status 提供动态投影，没有更换存储方式或新增数据库迁移。机制、实验脚本与适用边界见 [State 与存储调研](../../../../research/darpa/2026-10-15-langgraph-state-storage.md)。

Turn 展示与修订使用独立 Turn 元数据、逐轮状态和有序 Cells，保留空 Turn；通过 `turn_id + revision` 确认当前执行，旧 revision 的待处理输入继续留在队列。历史编辑按消息 ID 定位 checkpoint，保留目标之前的用户及内部输入与上下文；独立重试使用本轮完整输入，保留原输入 ID，重新确认采用状态。输入顺序沿当前 checkpoint 分支恢复，不用入队时间替代；摘要删除的输入也纳入恢复。checkpoint 恢复不撤销文件写入或其他外部工具副作用。四组原始问题及复现证据见[异步 Turn 展示核查](../../../../research/darpa/2026-10-15-async-turn-presentation-audit.md)。

同日排查本人提供的异常会话，确认两个相互关联的问题：后台 Task 继承父运行 Context，导致子事件进入父流、错误投影到不存在的 Turn，同时旧 metadata.run_id 使新输入被 LangGraph 误认为恢复已经完成的执行；未采用的初始输入在收尾重新入队，又放大为重复完成通知。修复使用独立 Context、真实 Thread/Turn 投影和初始输入防重领，并在消费异常或取消时显式关闭图流。原始会话、日志与 Langfuse 证据保存在上述核查记录中，业务会话数据未清理。

本次改动已在 `fayu-dev-tsk` 完成验证并快进合入两个正式仓库的 `develop`：`/home/tsk/projects/darpa_fullstack@7165d00e`，后端独立仓库 `darpa_backend@3ed569e8`（实现提交 `b007ff3b`）。最终门禁治理 44 项、受影响测试 544 项通过；5 项 external 排除，另行运行的真实模型协作 7 组检查全部通过。前端 14 项协议测试、类型检查、定向 ESLint 通过。本人随后授权重启，20:15（北京时间）已完成正式前端重新构建及两端重启；前端 7000 登录页、后端 7006 文档入口返回 200，OpenAPI 已包含输入引导、撤回和 Turn 重试接口。没有新增迁移或推送中央远程，原异常会话数据保留。
