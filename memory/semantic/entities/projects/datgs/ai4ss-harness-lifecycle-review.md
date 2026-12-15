---
type: Technical Design
title: DATGS 会话结束流程与客户端版本兼容
description: 'DATGS 后端 PR #935 统一了运行收尾流程，将最终状态与运行写入权的撤销放进同一个 PostgreSQL 事务。少坤要求保留普通客户端的接续体验，因此 v1 沿用旧准入规则，v2 在确认上一轮完整退出后接续。'
tags:
- datgs
- ai4ss
- harness
- architecture
- lifecycle
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/ai4ss-harness-lifecycle-review.md
  title: DATGS 会话结束流程与客户端版本兼容（重写前全文）
---

# DATGS 会话结束流程与客户端版本兼容

### 为什么已经完成的会话还会卡住

旧协调器先把 Turn 写成 `completed` 并发送 `stream_end`，随后才清理后台任务和释放 Redis 租约。这段时间里，取消接口仍可能给旧运行 R1 写入取消标记。一旦 Redis 执行段丢失，等待逻辑就只接受 `cancelled`，连已经完成并确认停止的 R1 也会挡住下一条消息。普通运行即可复现这场竞争。

### 怎样确认一轮真正结束

协调器先把真实的取消或失败异常传入事件流，再等待 `aclose()`、内部 `finally` 和受管子任务退出。直接关闭生成器可能让计费按成功结算。主执行已经返回有效结果时保留该结果，取消先被处理时按取消收尾。

取消监听默认每 0.5 秒检查一次，结果确定后即可停止。执行租约为 120 秒，默认每 10 秒续租，持续保护应用清理、最终 Cell 写入和数据库提交。必需清理失败时保留原运行资格重试，失去所有权时停止正常提交。

PostgreSQL 在一次事务里写入最终状态和时长，清空根 Turn 及同一 run 子孙的 `active_run_id`，独立子运行自行结束。暂停和等待输入保留 checkpoint。随后投递终态事件，按旧身份清理 Redis。进程在提交前崩溃时，恢复需要确认执行器已停止并完成应用清理，租约过期本身不足以放行。

### 两代客户端如何接续

会话创建时固定 `presentation_version`，缺失按 v1。v1 保留旧 Segment、等待输入 Cell、取消和静止确认规则。v2 在锁内复核允许接续的状态及空 `active_run_id`，`pending` 即使 ID 为空也须等待。两版写入都核对 run、revision 和最新 Turn。同一 revision 恢复时，旧订阅遇到新的 `_segment_init` 即停止读取。

PR #935 已合入。普通 DATGS 在隔离实例通过真实模型追问、重生成和刷新验证。FE4 与 E/D 临时集成在 5000/5006 完成 v2 双队列、撤回、暂停继续、刷新恢复和定点重发验收。整分支回归未完整重跑，两版真实 SSE 的完整录制与回放仍待完成。

[对话《2026-10-31授权FE4与E/D临时集成部署5000/5006，已执行v2真实UI验收》](conversation://codex/01a18cd8-071e-7262-b81b-4521322d3f89) · [对话《2026-10-30 确认按事件版本保留旧客户端接续行为，优先验证普通DATGS，v2及真实SSE录制回放延期》](conversation://codex/01a18c26-4a34-7150-9f6e-99f3ed3ab2dc)

延伸阅读　[AI4SS 10月前端部署与验收历史](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md) · [AI4SS 10月31日集成与续验记录](/semantic/entities/projects/datgs/ai4ss/acceptance-2026-10-31.md)

[《DATGS 会话结束流程与客户端版本兼容》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/ai4ss-harness-lifecycle-review.md)
