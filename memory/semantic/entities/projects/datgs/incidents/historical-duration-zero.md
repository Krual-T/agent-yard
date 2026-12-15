---
type: Note
title: DATGS prod 历史思考耗时误显示小于一秒
description: DATGS 一轮实际运行约十分钟的历史问答显示“<1秒”，原因是旧数据缺少耗时，迁移填入的默认值 0 被前端当成了实测值。修复时需要区分未知耗时、实际执行耗时和墙钟耗时。
tags:
- work
- datgs
- production
- agent-session
- duration
- frontend
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/historical-duration-zero.md
  title: DATGS prod 历史思考耗时误显示小于一秒（重写前全文）
- resource: "https://datgsdev.com/_next/static/chunks/388-405e3d243c19adff.js"
  title: "DATGS prod 历史思考耗时误显示小于一秒 · datgs-prod-duration-frontend-bundle"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs-frontend?ref=develop"
  title: "DATGS prod 历史思考耗时误显示小于一秒 · datgs-develop-duration-frontend"
- resource: "https://datgsdev.com/chat/agent_chat?id=61023a32-a0c6-4903-a05b-6147566f3d2a"
  title: "DATGS prod 历史思考耗时误显示小于一秒 · datgs-agent-chat-duration-incident"
---

# DATGS prod 历史思考耗时误显示小于一秒

少坤截图中的 41 项操作对应生产会话 `61023a32-a0c6-4903-a05b-6147566f3d2a` 的第 20898 轮。主 Agent 有 15 个工具 Cell，`spawn_agent` 又报告了 26 次子智能体工具调用，前端将两者相加。该轮从 2026 年 8 月 8 日 09:55:33 持续到 10:05:51，墙钟约 618.7 秒，其中子任务就占了约 417 秒。主子线程的 checkpoint 与 38 次模型调用相互印证。

这轮运行早于后端提交 `175996a4` 引入耗时追踪的时间。迁移给既有 Turn 和 Cell 的 `duration_ms` 填了默认值 `0`，没有反算历史耗时。前端 `formatDurationMs()` 将 0 至 999 毫秒统一显示为 `<1秒`。同线程后来几轮已正常记录 88100 至 790530 毫秒。

建议接口用 `null` 或 `timing_available=false` 表示未知，同步调整 `public_projection_backfill.py` 和历史、实时回归。临时可以隐藏已完成历史记录的零值，代价是也会隐藏不足一毫秒的真实执行。创建到更新的时间差可能包含排队、等待输入和停顿，若产品需要展示，应单列墙钟耗时。模型响应延迟合计约 536.1 秒，也不适合回填实际执行耗时。这次排查结束时尚未提交修复。

[《DATGS prod 历史思考耗时误显示小于一秒》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/historical-duration-zero.md)
