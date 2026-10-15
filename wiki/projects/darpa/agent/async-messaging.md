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
  - id: async-turn-presentation-audit-20261015
    resource: ../../../../research/darpa/2026-10-15-async-turn-presentation-audit.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA 异步子智能体与消息投递

2026-10-15，本人要求调研 Codex 主子智能体交互、同步等待和 LangChain／LangGraph 的异步支持，明确目标系统为 DARPA，随后授权实施并合入开发机 develop。确认操作为 `spawn_agent`、`send_message`、`wait_agent`、`cancel_agent`、`list_agents`；主子智能体共用 `immediate`／`after_current`，闲置时收信启动新一轮。每轮结束释放执行资源，保留 Thread、checkpoint 和成果。实现复用现有运行协调器，使用持久收件箱和会话级持续事件流；前后端已合入开发机正式工作区的 `develop`，任务分支按本人要求改为 `dev/async-agent-messaging`。整合保留对话容量与整理事件，最终提交门禁和前端构建通过；完整真实模型协作验收仍受 Pro 零内容块超时阻塞。14:43 按本人要求完成 `0051` 结构迁移、正式前端构建和两端重启；登录页与 API 入口通过检查，新接口已注册，沿用重启前已有的 Taskiq。依据、提交和实际验证状态统一记录在[异步子智能体调研与实施记录](../../../../research/darpa/2026-10-15-async-subagents-research.md)。开发机原有两份 Prompt 修改及 `.gitignore` 删除保持暂存，未推送代码。进程意外退出后的自动续跑不在此次范围内。

2026-10-15，本人进一步提出异步消息交互要求：Agent 运行时发送默认使用 `after_current`，输入框上方显示待发送队列；队列项支持“再次编辑”，将内容返回输入框，以及“引导”，将消息改为立即投递。本人明确该队列是动态的，不负责保留用户历史输入，并认为 `messages` 不适合作为该队列的名称；具体新名称尚未确认。本人同时询问持久收件箱能否改存于 AgentState，以及运行中立即投递的生效时机。本轮只读核对发现现有前端默认 `immediate`，已有只读队列与投递记录，但没有再次编辑和引导操作；运行时在下一次模型调用前读取即时消息。上述新增交互尚未实施，AgentState 存储方式仍在讨论。

同日后续，按本人要求只读核对开发机实际依赖和代码，并用真实 LangGraph 小图实验：同一 Thread 可以跨轮接续 State；外部 `aupdate_state` 会创建独立版本，运行中的图不会自动采用该更新，继续运行后最新版本可不含这次外部输入。DARPA 的 `messages` 已使用 DeltaChannel 增量保存及周期快照，不能将新 checkpoint 等同于整份会话重复存储。动态队列放入 AgentState 在结构上可行，但收信与执行的同步仍需设计；本轮没有更换收件箱或修改业务实现。机制、实验脚本与适用边界见 [State 与存储调研](../../../../research/darpa/2026-10-15-langgraph-state-storage.md)。

同日，本人明确 `status` 指 DARPA 会话状态对象／接口，并要求核查展示层对用户消息的依赖及 Turn 生命周期。只读核查确认四组问题：同轮多用户输入导致编辑重发被后端拒绝；系统触发的 Turn 收到用户补充后，首条用户消息被移到已有助手内容之前；空 Turn 在前端转换中消失，运行指示仍依赖最后一个有内容的 Turn，自动启动也缺少公开状态通知；旧 Turn 被一律按完成处理，历史接口缺少逐轮状态。顺序变化与空 Turn 丢失已通过开发机真实前端函数复现，其余按调用链确认，未进行完整端到端验收。建议保留现有 Turn 状态机，统一公开状态与执行身份、按顺序展示 Cells，并分别定义队列撤回、历史编辑及执行重试；仅增加队列字段不足以修复这些问题。具体证据、适用边界与建议见[异步 Turn 展示核查](../../../../research/darpa/2026-10-15-async-turn-presentation-audit.md)。本轮未修改业务实现，队列存储和上述修法仍待确定。

同日，本人指出点击“引导”后继续留在队列容易让用户觉得没有反应，提出在当前步骤后乐观显示用户消息，或用不同样式区分排队与已发送消息，并明确选择“待查看”作为等待 Agent 接收时的展示文案。本轮建议点击后立即在当前执行步骤下方显示带“待查看”标记的用户气泡，当前步骤的输出继续在其上方完成；后端确认该输入已纳入下一次模型调用的上下文后，去掉标记。展示提前反馈，底层仍保留未采用输入，使用同一输入 ID 衔接正式 Cell，明确失败时恢复队列。本人另提出标记人类消息是否为 Turn 第一条信息；建议从完整 Cell 顺序推导首条位置，必要时用 Turn 的触发来源和关联输入区分启动与补充，Turn 状态仍独立维护。这些交互与模型调整尚未实施。
