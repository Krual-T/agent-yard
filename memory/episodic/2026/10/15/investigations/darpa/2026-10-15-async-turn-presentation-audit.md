---
type: Research Record
title: DARPA 异步输入、Turn 生命周期与展示核查
description: DARPA 真实会话中，子任务只交付一次成果，却又发出 51 条空完成通知。排查定位到父子执行上下文串用和未确认输入被重复领取，修复后隔离真实模型协作通过，前后端已合入开发机并重启。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/15/investigations/darpa/2026-10-15-async-turn-presentation-audit.md
  title: DARPA 异步输入、Turn 生命周期与展示核查（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-15-async-turn-presentation-audit.md"
  title: "DARPA 异步输入、Turn 生命周期与展示核查 · original-research-record"
---

# DARPA 异步输入、Turn 生命周期与展示核查

最初检查异步输入时，我发现界面和重发逻辑仍假设一轮只有一条用户消息。同轮追加输入后编辑会被拒绝，系统启动的轮次里，后来补充的用户消息会被移到助手输出之前。空 Turn 在历史转换中消失，已取消的旧轮次又可能显示为完成。现有状态机可以保留，展示和恢复需要跟随 `turn_id + revision`、逐轮状态及有序消息。

### 真实会话为何反复完成

少坤提供的会话中，子线程有 52 轮完成、1 轮取消。第一条通知有成果，随后约 30 秒内出现 51 条空通知。第二条任务始终没进入 checkpoint，最终被取消。

`asyncio.create_task` 继承父任务的 LangChain 回调和 `metadata.run_id`。子事件进入父流，又被投影到一个从未创建的 Turn，触发外键错误。新执行写入 `configurable` 的 run_id 没有覆盖旧 metadata，LangGraph 把后续输入当成恢复已完成的图，跳过节点。收尾时未确认的初始输入又被解除关联，下一轮可以反复领取。

修复后每轮使用独立 `contextvars.Context()`，只向本线程真实 Turn 投影事件。领取输入后先同步持久化 checkpoint，再确认采用。未确认的初始输入保留原关联，正常结束时尚未采用的追加输入仍能进入下一轮。

### 用户怎样接续任务

普通发送固定排到本轮之后。“引导”沿用原输入 ID，在模型调用前采用，界面先显示“待查看”。活跃轮次中的引导输入不可撤回，终止且执行资源释放后可撤回未采用项。历史编辑按输入 ID 恢复，整轮重试复用 ID，沿 checkpoint 祖先链恢复实际采用顺序。协调器和 Harness 各自关闭持有的事件流。

整合后隔离真实模型协作 7 组检查全部通过，用时 59.32 秒，覆盖主子投递、持续 SSE、闲置唤醒、取消和资源释放。门禁通过治理测试 44 项、受影响测试 544 项，排除 5 项 external。前端 `7165d00e`、后端 `3ed569e8` 合入开发机 `develop`，20:15 完成构建重启，登录页和后端文档均返回 200。未推送中央远程，原异常会话保留。模型验收未接业务库或 Langfuse，独立轨迹展示仍待检验。

[《DARPA 异步输入、Turn 生命周期与展示核查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/15/investigations/darpa/2026-10-15-async-turn-presentation-audit.md)
