---
type: Continuity Handoff
title: DATGS prod 历史思考耗时误显示小于一秒
description: 恢复历史 Agent Session 耗时为零、前端误显示小于一秒的生产排查结论与修复边界
tags: [continuity, work, datgs, production, agent-session, duration, frontend]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-02T16:03:03+08:00
sources:
  - id: datgs-prod-duration-inspection
    resource: command://ssh/datgs-backend-prod/2026-09-02-historical-duration-zero
    author: system:remote
  - id: datgs-prod-duration-frontend-bundle
    resource: https://datgsdev.com/_next/static/chunks/388-405e3d243c19adff.js
    author: project:datgs-frontend
  - id: datgs-develop-duration-frontend
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-frontend?ref=develop
    author: project:datgs-frontend
  - id: datgs-agent-chat-duration-incident
    resource: https://datgsdev.com/chat/agent_chat?id=61023a32-a0c6-4903-a05b-6147566f3d2a
    author: human:tang-shaokun
---

# DATGS prod 历史思考耗时误显示小于一秒

## 已确认根因

- 2026-09-02 只读核对 prod 会话 `61023a32-a0c6-4903-a05b-6147566f3d2a`。截图对应 Turn `14a9358e-4790-4fbf-9324-dbd82408ad2e`，用户消息和最终助手消息均与截图精确匹配。
- 该 Turn 实际发生于 2026-08-08 09:55:33 至 10:05:51，墙钟约 618.7 秒；主线程 checkpoint、子线程 checkpoint、Cell 创建与更新时间及 `llm_usage_log` 均证明它是真实的约十分钟运行，不是小于一秒的执行，也不是瞬时批量回放。
- 数据库 `agent_sessions_public_turn.duration_ms` 和该 Turn 的全部 Cell `duration_ms` 均为 `0`。耗时追踪由后端提交 `175996a4` 在 2026-08-14 才加入；迁移 `20260814_0001_add_public_turn_cell_timing.py` 给既有行增加 `NOT NULL DEFAULT 0`，没有为历史运行反算耗时。因此这里的 `0` 表达的是“历史耗时未知”，不是“真实耗时为零”。
- 前端历史链路把 Turn 的 `duration_ms` 原样放进聚合 Assistant 消息，并用 `formatDurationMs()` 展示；当前合同把任意 `0..999 ms` 格式化为中文 `<1秒`。因此历史未知值 `0` 被误解释为真实小于一秒。
- 截图的“41 项”也与数据精确一致：主 Turn 有 15 个工具 Cell，`spawn_agent` 输出报告子智能体执行了 26 个工具调用；前端 `countProcessToolItems()` 按 `15 + 26` 显示 41 项。

## 生产证据

- Turn：`turn_seq=20898`，`create_time=2026-08-08 09:55:33.261225`，`update_time=2026-08-08 10:05:51.946454`，`duration_ms=0`。
- `spawn_agent` Cell：09:56:28.301438 至 10:03:25.286089，墙钟约 417.0 秒，`duration_ms=0`，`output.tool_call_count=26`。
- `llm_usage_log` 在该窗口有 38 次调用，其中主 Agent 12 次、子 Agent 26 次；响应延迟合计约 536.1 秒。该字段只能佐证真实长运行，不应替代 active duration。
- Langfuse 当前按该 Session 只查到 2026-08-28 的三条 Trace 和 2026-09-02 的一条 Trace，没有 2026-08-08 的 Trace；可能当时未采集或已经不保留。因此本事件的直接时间证据以 prod 业务数据库和 checkpoint 为准。
- 当前实时计时链路正常：同一线程 2026-08-28 的三个新 Turn 已记录 `138339`、`88100`、`114016` ms，2026-09-02 的最新 Turn记录 `790530` ms。

## 建议修复

1. 数据合同应区分“未知”与真实零值。优先让历史不可用耗时返回 `null` 或显式 `timing_available=false`，前端只在耗时可用时展示。
2. 若暂时只改前端，可以把已完成且 `duration_ms===0` 的历史记录隐藏耗时，但这只是针对现有合同的兼容修复；真实不足一毫秒的完成事件也会被隐藏，不过对 Agent Turn 基本没有实际损失。
3. 不建议把 Turn `create_time/update_time` 差值直接写回 `duration_ms`。它是墙钟近似值，可能包含等待输入、排队或停顿，不能冒充 2026-08-14 后定义的 active execution duration。若产品希望显示历史墙钟耗时，应使用独立字段和明确标签。
4. 历史公开投影脚本 `scripts/public_projection_backfill.py` 同样未写 `duration_ms`，仍会把未知耗时落成默认 `0`；修复数据合同后应同步调整该脚本和对应回归测试。

## 现场边界

- 本次只读取 prod 数据库、checkpoint、Langfuse、代码与生产前端静态 Bundle；未修改 prod 代码、数据、配置、文件、进程或运行状态。
- 尚未实施修复或创建前后端提交。若继续处理，应先确定兼容方案是前端隐藏零值，还是后端正式引入可空／可用性字段，再分别补充历史与实时回归。
