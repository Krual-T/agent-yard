---
type: Research Report
title: DeepSeek Super-agent 设计与开源实现：Yard 的下一步
description: 少坤希望 Yard 首版具备 DeepSeek Super-agent 的模型 Router、并行 Worker、订阅直通、主动观察、引用式上下文和持久恢复，首批事件来自复盘时间与飞书交办。我验证了公开原型的六项领域行为，建议复用其核心并适配 Yard 的 Codex 后端。
tags:
- codex-yard
- superagent
- deepseek
- orchestration
- research
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/superagent.md
  title: DeepSeek Super-agent 设计与开源实现：Yard 的下一步（重写前全文）
- resource: "conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b"
  title: "本会话含lark-cli 1.0.98的任务事件与任务详情schema核验，未启动consume"
- resource: "https://x.com/DeepSeekHarness/status/2116857257245987236"
  title: "Exploring Super-agent Design — 官方英文设计长文，2026-11-01发布"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/tree/8c32a9dc5d72c033816c6a8110b37f40cf94fba4"
  title: "2026-10-31发布的研究原型，0.1.0，MIT"
- resource: "git://lifekernel/7968b9a4c1a7e570bb12ae642554f3892a934abe/projects/codex-yard"
  title: "本轮对照的Yard源码基线"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/README.md"
  title: "DeepSeek Super-agent 设计与开源实现：Yard 的下一步 · README"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/004-prompts.md"
  title: "角色与提示词"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/001-domain.md"
  title: "领域模型"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/intake.ts"
  title: "接收代码"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/tickets.ts"
  title: "任务生命周期代码"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/app/effects.ts"
  title: "DeepSeek Super-agent 设计与开源实现：Yard 的下一步 · Effects"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/app/outbox.ts"
  title: "DeepSeek Super-agent 设计与开源实现：Yard 的下一步 · Outbox"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/app/resources.ts"
  title: "资源读取接口"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/executor/dsh.ts#L171"
  title: "执行器"
- resource: "https://docs.temporal.io/encyclopedia/event-history"
  title: "DeepSeek Super-agent 设计与开源实现：Yard 的下一步 · Temporal Event History"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/002-authorization.md"
  title: "授权说明"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/engine.ts"
  title: "DeepSeek Super-agent 设计与开源实现：Yard 的下一步 · Engine"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/policy.ts"
  title: "DeepSeek Super-agent 设计与开源实现：Yard 的下一步 · Policy"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/assignments.ts"
  title: "DeepSeek Super-agent 设计与开源实现：Yard 的下一步 · Assignments"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/003-execution.md"
  title: "执行说明"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/app/runtime.ts"
  title: "DeepSeek Super-agent 设计与开源实现：Yard 的下一步 · Runtime"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/cordis.patch.yml"
  title: "DeepSeek Super-agent 设计与开源实现：Yard 的下一步 · preset"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/007-architecture.md"
  title: "架构与持久化说明"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/006-deployment.md"
  title: "部署说明"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/index.ts"
  title: "核心入口"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/ports.ts"
  title: "端口定义"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/index.ts"
  title: "插件入口"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/executor/dsh.ts"
  title: "DSH 执行器"
- resource: "https://learn.microsoft.com/en-us/azure/architecture/patterns/publisher-subscriber"
  title: "发布/订阅模式"
- resource: "https://open.feishu.cn/document/task-v2/task/get.md"
  title: "任务详情规范"
- resource: "https://open.feishu.cn/document/server-docs/event-subscription-guide/overview.md"
  title: "官方事件订阅说明"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/005-panel.md"
  title: "面板原则"
- resource: "https://github.com/vicfei/dsh-super-agent"
  title: "DeepSeek Super-agent 设计与开源实现：Yard 的下一步 · vicfei/dsh-super-agent"
- resource: "https://github.com/yingpengma/cc-super-agent"
  title: "DeepSeek Super-agent 设计与开源实现：Yard 的下一步 · yingpengma/cc-super-agent"
---

# DeepSeek Super-agent 设计与开源实现：Yard 的下一步

### 一个入口接续多项工作

少坤想要 DeepSeek 的 Super-agent 协作方式。用户从同一入口交办、补充和确认，Router 维持跨任务联系，多个 Worker 各自在隔离会话和工作目录里推进任务。复盘到点与飞书交办是首批事件来源，首版就包含模型研判和并行执行。

我对照了 DeepSeek Harness 的《Exploring Super-agent Design: Towards a More Autonomous Agent System》、MIT 原型 `dsh-superagent-prototype` 0.1.0 和当时的 Yard 源码。原型面向单个 GitHub 仓库，可选飞书，执行依赖本地 DSH。文章设想的通用远端执行层、独立 Watchdog Session 在所查实现中尚未找到，跨月记忆仍是开放问题。

### 任务如何持续、停止和恢复

事件先保存去重，代码检查来源、发送者和授权，Router 判断是否接单。Ticket 独立于一次 turn，能订阅多个 Thread，同一 Thread 也可关联多个 Ticket。人的后续消息命中订阅就直达原 Worker，超出授权的工作交回 Router。主动发现默认用 `observe` 记录拟接单判断，直接请求仍可处理。人工停止会撤销授权，后续评论不会自动重启原任务。`ready` 表示可评审，任务可能仍在等待 PR 等结束条件。

Engine 先提交状态，再由 Effects 执行动作，Outbox 保存投递回执并重试。输入投递、进入会话历史和产生报告分别确认。Yard 已有常驻服务、定时调度、主机选择和 Codex 会话能力，适配时尤其要保留 `uncertain`，启动结果未知就按 `clientUserMessageId` 查找结果，避免重复派工。

### 已验证的部分

我用 Node 24.16.0 加载原始 Engine 和 MemoryRepositories，替代端口下六项回放通过，覆盖事件去重、接单幂等、追问直达、停止通知、停止后重新研判和名单拒绝。DS 合成负载中，两级编排完成耗时 p50/p95 为 12.4/15.7 分钟，普通单会话委派为 20.4/29.5 分钟。直通节省约 27% 缓存读取 token，总成本仍需实测。

飞书 CLI 1.0.98 核实事件为 `task.task.update_user_access_v2`，按 `event_id` 去重，用 `task_guid` 取详情核对成员和角色。我建议先验证正式负责人交办，正文或评论中“@Jarvis”的身份和事件覆盖仍待确认。此次未接入信源或修改 Yard，真实模型、崩溃恢复及外部投递尚待集成验证。

[Exploring Super-agent Design — 官方英文设计长文，2026-11-01发布](https://x.com/DeepSeekHarness/status/2116857257245987236) · [对话《本会话工具记录含原始Engine与MemoryRepositories的隔离回放脚本及六项检查结果》](conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b)

延伸阅读　[Yard 的 DS Super-agent 适配架构](/semantic/entities/projects/codex-yard/superagent-architecture.md) · [Agent Yard](/semantic/entities/projects/agent-yard.md)

[《DeepSeek Super-agent 设计与开源实现：Yard 的下一步》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/superagent.md)
