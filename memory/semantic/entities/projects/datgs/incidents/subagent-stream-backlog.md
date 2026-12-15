---
type: Note
title: AI4SS、箴研子智能体流式积压与三种 Harness 的处理方式
description: DATGS 的子智能体文本交错时，原有合批可能完全失效，逐条公开事件的串行发布会延迟父模型继续执行。离线回放复现了这一机制，截图所称的 19.5 分钟积压仍缺少对应运行数据。
tags:
- datgs
- ai4ss
- subagent
- streaming
- harness
- performance
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/subagent-stream-backlog.md
  title: AI4SS、箴研子智能体流式积压与三种 Harness 的处理方式（重写前全文）
- resource: "https://github.com/badlogic/pi-mono/tree/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9"
  title: "AI4SS、箴研子智能体流式积压与三种 Harness 的处理方式"
- resource: "https://github.com/deepseek-ai/deepseek-harness/tree/da0d9842537f4ce472691d53ad9467eaa5a0b0a8"
  title: "AI4SS、箴研子智能体流式积压与三种 Harness 的处理方式"
- resource: "https://github.com/openai/codex/tree/0f2f1d2c848b00d98373915bbeed986f4df56438"
  title: "AI4SS、箴研子智能体流式积压与三种 Harness 的处理方式"
- resource: "https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/packages/coding-agent/examples/extensions/subagent/index.ts#L386-L476"
  title: "启动参数和父端过滤"
- resource: "https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/packages/coding-agent/examples/extensions/subagent/index.ts#L498-L537"
  title: "管道收尾"
- resource: "https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/packages/coding-agent/examples/extensions/subagent/index.ts#L797-L834"
  title: "并行 join"
- resource: "https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/packages/coding-agent/src/modes/print-mode.ts#L80-L95"
  title: "子进程逐条输出与背压"
- resource: "https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/packages/coding-agent/src/core/agent-session.ts#L1232-L1256"
  title: "标准会话的 message_end 持久化"
- resource: "https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/apps/p2/plugins/subagents/tools.ts#L147-L213"
  title: "按 submission 结算后给父发消息"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/core/agent-loop/src/agent.ts#L461-L565"
  title: "模型流和消息落库"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/llm/llm/src/assistant-stream.ts#L98-L126"
  title: "紧凑编码"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/session/session-persistence-jsonl/src/storage.ts#L271-L318"
  title: "默认 JSONL 批写"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/subagent/tool-subagent/src/index.ts#L350-L358"
  title: "spawn 回执"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/subagent/subagent/src/manager.ts#L1173-L1358"
  title: "终结与父通知"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/api/session-controller/src/web/controller.ts#L32-L76"
  title: "Web 按会话订阅"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/api/session-controller/src/history/listener.ts#L229-L275"
  title: "连接队列"
- resource: "https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/core/src/agent/control/spawn.rs#L945-L956"
  title: "独立子线程"
- resource: "https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/rollout/src/policy.rs#L234-L243"
  title: "持久策略排除 delta"
- resource: "https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/thread-store/src/local/live_writer.rs#L538-L554"
  title: "每线程过滤与入队"
- resource: "https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/rollout/src/recorder.rs#L1008-L1016"
  title: "256 项后台写队列"
- resource: "https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/app-server/src/bespoke_event_handling.rs#L1007-L1018"
  title: "客户端实时通知"
- resource: "https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/core/src/session/mod.rs#L832-L833"
  title: "独立事件队列"
- resource: "https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/core/src/tools/handlers/multi_agents_v2/wait.rs#L51-L105"
  title: "等待"
- resource: "https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/core/src/agent/control/completion.rs#L95-L130"
  title: "父通知的版本区分"
---

# AI4SS、箴研子智能体流式积压与三种 Harness 的处理方式

## 父模型为什么要等显示事件

DATGS `develop@805913cd` 的协调器逐条等待投影后的公开事件。子事件先查 Turn 是否活跃，再与父事件一样获取根会话 Redis 锁、锁定并更新 PostgreSQL 根行、查询活跃运行、向 Redis 追加事件。文本增量虽不写正式 Cell，仍承担这些开销，恢复用的长消息前缀还会反复拼接和编解码。`spawn_agent` 的终态回调要等协调器消费对应事件才释放，前面积压的文本因此能拖住父模型下一次调用。

AI4SS 研究与写作、箴研通用问答与智能撰写均可走这条路径。独立审验、批审和审验 Copilot 在 `zy-review-backend@66d1ddd5ee43` 有同类实现，需要单独修验。旧“深度智研”走另一套 Celery 工作流。

## 合批何时失效

原函数只合并同一模型 run 相邻的纯文本，达到 100 毫秒或 512 字符就发送，换 run 或遇到其他事件也会立即发送。离线重放 3 万条、每条 8 字符，单路连续输出合成 469 条，三路分段输出合成 471 条，三路严格轮转或单路带额外字段均留下 3 万条。

截图中的 107610 个输出 token 无法换算成公开事件数。即使假设每条耗时 10–15 毫秒，3 万条串行处理也只需 5–7.5 分钟。现场缺少 run、trace 和起止时间，实际尾部等待还受生成与消费重叠影响。

## 怎样验证改动

Pi 示例等子进程退出后汇总，DeepSeek Harness 用子会话完成通知，Codex 将展示增量排除在正式历史之外。可借鉴的做法是让父任务等待子终态可靠提交，显示进度独立推进。

先分段量出模型结束、发布、终态提交到父模型重启的耗时，再试按 run 缓存文本，核对跨 Cell 顺序、取消和版本切换。若必须保持全局顺序，可在有界批次内复用根锁并顺序追加。用交错流、慢客户端、重连及 Redis 恢复对照事务数、队列峰值、父任务等待的 p50/p95 和最终正文。此次尚未做业务压测或部署修复。

[《AI4SS、箴研子智能体流式积压与三种 Harness 的处理方式》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/subagent-stream-backlog.md)
