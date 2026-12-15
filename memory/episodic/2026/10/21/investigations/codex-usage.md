---
type: Research Report
title: 2026-10-21 Codex 使用变化：并发增加的表现与原因
description: 对比 DT-Home 和 Fayu 的 Codex 会话，10月15日至21日有任务运行时，多条独立对话同时推进的时间占比从此前30天的 16.7% 升至 54.2%。少坤按完成提醒接手任务的工作方式最能解释这一变化，验收和整合也随之成为更突出的负担。
tags:
- codex
- personal-reflection
- concurrency
- workflow
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/investigations/codex-usage.md
  title: 2026-10-21 Codex 使用变化：并发增加的表现与原因（重写前全文）
- resource: "/episodic/2026/10/18/personal-review.md"
  title: "2026-10-18 周复盘：收获很多，仍然累，但压力在减轻"
- resource: "conversation://codex/01a15df2-0f9c-7423-854d-04130f4733c9"
  title: "2026-10-21 Codex 使用变化：并发增加的表现与原因 · current-request"
- resource: "file:///home/Shaokun.Tang/.codex/state_5.sqlite"
  title: "2026-10-21 Codex 使用变化：并发增加的表现与原因 · dt-home-records"
- resource: "ssh://fayu-dev-tsk/home/tsk/.codex/state_5.sqlite"
  title: "2026-10-21 Codex 使用变化：并发增加的表现与原因 · fayu-records"
- resource: "conversation://codex/01a13ec8-6b21-7bd2-bfdf-f22c84935ce1"
  title: "2026-10-21 Codex 使用变化：并发增加的表现与原因 · merge-rules"
- resource: "conversation://codex/01a1535e-1f30-7f60-9073-f6c1c544f204"
  title: "2026-10-21 Codex 使用变化：并发增加的表现与原因 · worktree-rules"
---

# 2026-10-21 Codex 使用变化：并发增加的表现与原因

少坤觉得最近一周自己更能同时推进多个 Codex 任务，想知道和此前一两个月相比变化有多大。我合并 DT-Home 和 Fayu 保留的会话，排除自动化、子智能体、试验及本次分析对话，去重后得到 567 个独立人工对话、3392 条用户消息。最近一周的消息全在 DT-Home，此前30天却有 511 条来自 Fayu，超过一半。

统计截至21日 18:11。最近7天为10月15—21日，此前30天和60天都截止10月14日，日均按有人工消息的日期计算。

| 指标 | 此前60天 | 此前30天 | 最近7天 |
|---|---:|---:|---:|
| 日均交互对话数 | 8.94 | 7.17 | 20.43 |
| 日均用户消息 | 50.04 | 38.17 | 98.57 |
| 发消息时另有任务运行 | 34.1% | 36.8% | 77.8% |
| 运行期间多对话重叠占比 | 17.9% | 16.7% | 54.2% |
| 运行期间平均并发对话数 | 1.22 | 1.19 | 2.02 |

运行时段包括工具执行和等待。即使每轮最多算前30分钟，最近一周和此前30天的重叠占比仍有 47.5% 和 15.4%。去掉尚未结束的21日，日均仍有 19.67 个对话。

少坤此前这样描述自己的做法：“分配任务下去 完成会提醒 优先处理完成的 如果同时出现了就先处理我觉得重要的”。20日下午六分钟里，他分别谈 persona 设计、发起版本显示排查、查找蓝藻 PDF、提出引用改进。四个对话交错推进，最忙的一个消息时点还有三条对话在运行。

我判断，标题整理、上下文恢复和工作树隔离让重新接手任务更容易。并发增多又促使少坤补齐合入 `develop`、检查占用后重启和清理工作树的规则。与此同时，已完成轮次时长中位数从 2.60 增至 5.62 分钟，使用时段也更密集，任务更容易重叠。

少坤说同时管四到六个对话挺累。21日又碰到模型替换是否生效、多个 PR 冲突和依赖的问题。要衡量效率，我会看同类任务验收通过量、返工、少坤投入的验收时间，以及多少已完成任务还没进入同一个可运行版本。

延伸阅读　[Codex 对话标题插件：标题格式、侧栏主题与运行维护](/semantic/entities/projects/codex-task-title-organizer.md) · [DARPA 前后端 PR 冲突、依赖与提交流程核查](/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-merge-audit.md) · [2026-10-16 本人复盘补充](/episodic/2026/10/16/days/reflection.md) · [DARPA 实践中的个人收获](/semantic/entities/projects/darpa/learning-and-reflection.md)

[《2026-10-21 Codex 使用变化：并发增加的表现与原因》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/investigations/codex-usage.md)
