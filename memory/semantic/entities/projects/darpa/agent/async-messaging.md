---
type: Note
title: DARPA 异步子智能体与消息投递
description: DARPA 用持久收件箱支持主子智能体异步协作，消息投递、模型采用和任务完成分别处理。停止后的“继续”沿原轮次恢复已保存的进度，整轮重跑另走重试。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/async-messaging.md
  title: DARPA 异步子智能体与消息投递（重写前全文）
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/40"
  title: "DARPA 异步子智能体与消息投递 · original-turn-continuation-backend-pr-20261021"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/16"
  title: "DARPA 异步子智能体与消息投递 · original-turn-continuation-frontend-pr-20261021"
- resource: "conversation://codex/01a159a4-2167-7551-9c31-f197905f05fe"
  title: "DARPA 异步子智能体与消息投递 · owner-composer-button-clarification-20261020"
- resource: "conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1"
  title: "DARPA 异步子智能体与消息投递 · async-motivation-reflection-20261018"
- resource: "conversation://codex/01a143db-618c-77f1-a130-b801ee0f11fe"
  title: "DARPA 异步子智能体与消息投递 · agent-message-identity-intent-20261016"
- resource: "conversation://codex/01a13fe2-b83b-7881-9470-2711ae953fd4"
  title: "DARPA 异步子智能体与消息投递 · subagent-usage-intent-20261016"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA 异步子智能体与消息投递"
- resource: "conversation://codex/01a13d76-0931-7d12-acc7-503e434ec6c6/2026-10-15-ui"
  title: "DARPA 异步子智能体与消息投递"
- resource: "https://docs.langchain.com/oss/python/langgraph/checkpointers"
  title: "官方 checkpoint 说明"
- resource: "https://docs.langchain.com/oss/python/langgraph/interrupts"
  title: "interrupt 说明"
---

# DARPA 异步子智能体与消息投递

## 异步协作解决什么问题

少坤回忆，DATGS 用户常抱怨执行太久，他判断大量等待发生在同步子任务上。旧系统用户多，改动成本高，迁移到 DARPA 后便尝试异步协作，也想为模拟能力打基础。当时没有实测提速幅度。

主助手用 `spawn_agent` 委派，交代目标、背景、范围和交付要求，让子角色在独立上下文中阅读和分析。`send_message` 投递后发送方可继续执行，另用 `list_agents`、`wait_agent` 和 `cancel_agent` 查询、等待或取消。每轮结束释放执行资源，保留 Thread、checkpoint 和成果，闲置收信可启动新一轮。

判断是否真的委派，要看工具调用和子会话。“低功耗边缘 AI 存算技术调研”中，模型收到角色清单，也多次提到委派计划，实际 18 次工具调用都由主助手完成，没有调用 `spawn_agent`。

## 消息何时生效

运行中普通发送用 `after_current`。点“引导”将原消息改为 `immediate`，先显示“待查看”，下一次模型调用前按入队顺序领取，再由同 ID 正式消息替换。等待用户回答仍算活跃轮次，即时输入此时不可撤回。停止后尚未采用且没有公开卡片的输入留给用户编辑或重发。

协作消息用 XML 写明类型、角色名、UUID 和委派任务。完成或失败通知最多摘录 500 个字符，超长注明截断，共享工作区确有全文时附文件位置。发送时的说明随消息保存，历史重放沿用原内容。

## 停止后从哪里继续

输入框同一按钮有草稿时发送，运行中空稿时停止，取消完成后空稿时继续。继续只接受最新、已取消且未过执行期限的当前修订。沿用原 Thread、Turn、revision 和最新 checkpoint，换 `run_id`，不追加用户消息。首个 checkpoint 尚未写入时恢复完整原请求。

同次停止的子任务一起恢复，先前单独取消的保持取消。已完成步骤、原工具卡片、待答问题和已受理答案得以保留，未完成步骤可重跑，外部写入可能重复。历史编辑按消息 ID 回到对应分支，重试则重跑本轮完整输入。

原轮次恢复通过 18 组真实执行检查，已部署到 Fayu 开发环境。交付时后端 PR #40、前端 PR #16 待审阅。

延伸阅读　[DARPA 异步输入、Turn 生命周期与展示核查](/episodic/2026/10/15/investigations/darpa/2026-10-15-async-turn-presentation-audit.md) · [LangGraph State 与存储机制：DARPA 实查](/semantic/concepts/agents/langgraph-state-storage.md) · [Langfuse 部署、DARPA 轨迹观察与数据保留](/semantic/entities/infrastructure/fayu-langfuse-performance.md) · [Codex 子智能体交互与 DARPA 异步改造调研](/semantic/concepts/agents/async-subagents.md)

[《DARPA 异步子智能体与消息投递》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/async-messaging.md)
