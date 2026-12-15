---
type: Technical Reference
title: 研究环境与宿主接入历史
description: 少坤希望在 Windows Codex App、Yard 和 Linux App 之间稳定续聊。我查明工具能力取决于线程已加载的 MCP 配置及宿主连接，随后将十二项原版基础对话工具部署到 DT-Home 的常驻宿主，保留原共享 daemon。
tags:
- lifekernel
- reference
- curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/27/experiments/codex-tools/environment-and-history.md
  title: 研究环境与宿主接入历史（重写前全文）
- resource: "git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md"
  title: "研究环境与宿主接入历史 · original-record"
- resource: "https://learn.chatgpt.com/docs/app-server"
  title: "研究环境与宿主接入历史 · App Server"
- resource: "https://learn.chatgpt.com/docs/agent-configuration/subagents"
  title: "研究环境与宿主接入历史 · Subagents"
- resource: "conversation://codex/01a1819d-e588-7e93-bb2c-bf4e3405e861"
  title: "本次排查"
- resource: "https://learn.chatgpt.com/docs/extend/mcp#plugin-provided-mcp-servers"
  title: "插件提供的 MCP 服务说明"
- resource: "https://developers.openai.com/plugins/build/plugins"
  title: "OpenAI 插件打包文档"
- resource: "https://github.com/Krual-T/codex-yard/commit/b041c8f4"
  title: "研究环境与宿主接入历史 · `b041c8f4`"
- resource: "https://github.com/openai/codex/pull/55270"
  title: "按线程卸载延迟"
- resource: "https://github.com/Krual-T/codex-yard/blob/user/tangshaokun/native-app-tools/docs/native-app-tools.md"
  title: "研究环境与宿主接入历史 · `docs/native-app-tools.md`"
- resource: "https://learn.chatgpt.com/docs/extend/mcp"
  title: "研究环境与宿主接入历史 · OpenAI MCP"
- resource: "https://learn.chatgpt.com/docs/config-file/config-basic#configuration-precedence"
  title: "配置优先级"
- resource: "https://modelcontextprotocol.io/specification/2025-11-25/basic/transports"
  title: "MCP 传输生命周期"
- resource: "https://github.com/Krual-T/codex-yard/pull/4"
  title: "研究环境与宿主接入历史 · PR #4"
- resource: "https://github.com/Krual-T/codex-yard/pull/5"
  title: "研究环境与宿主接入历史 · PR #5"
- resource: "https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/codex-mcp/src/catalog.rs"
  title: "官方注册源码"
---

# 研究环境与宿主接入历史

研究开始时，DT-Home 的实际 daemon 为 0.163.0，PATH 中的 CLI 和代理为 0.164.0。我分别生成协议进行对照。研究会话的六个动态工具一度只返回迁移提示，主控却能取回 JSON。后来少坤指出多个旧会话缺少工具，我按线程查询 `mcpServerStatus/list`，发现他指定的 AI4SS 会话等三个线程均为 `disabled`，另外两个已连接线程也只有 Yard 提供的四项工具。

### 为什么换入口仍会丢工具

CLI 的 app-server 管理线程、轮次、执行与存储。内置插件 `codex-app-tools` 0.1.6 的 `server.mjs` 通过私有管道把目录和调用交给宿主。相同的 `codex_app` 注册名可以接到不同实现。Windows App 26.1023.6123.0 的默认／完整目录为 32／44 项，Linux App 26.1013.40934 为 30／41 项。单独复制适配器仍需宿主提供业务能力。

在真实 CLI 0.164.0 中，已加载线程经另一客户端 resume 或全局刷新后仍保留原显式挂载，禁用状态也会延续。全部订阅方退出、线程实际卸载后，冷恢复才接受新宿主。多个运行实例即便共用历史数据库，活动轮次和写入权也分别管理。

### 从七项候选到十二项上线

独立注册 `codex_yard` 的七工具候选已推送但暂停启用。少坤希望优先复用原版实现，随后确认十二项基础能力够用。我从 Linux App 提取对话工具逻辑，保留官方适配器，覆盖项目与会话列表、创建、分叉、归档列表、读取、等待、发送、置顶、归档、标题和已读状态。发送采用原子 `turn/start`，写入结果不明时不自动重试。

两版 App 的远程分支都会在执行主机显式配置 `mcp_servers.codex_app` 时跳过原生注入。经少坤批准，PR #4、#5 合入并部署至 `bf1ac091`，由 Yard Node 常驻承载同名服务。注册脚本取消全量刷新，避免旧 HTTP 挂载与新 stdio 字段混合。Windows 经 SSH、Yard 经控制 socket、本机 Linux App 经共享 WebSocket 接入同一 daemon。

严格类型检查、154 项测试及真实 CLI 集成验证通过。线上验证了三客户端订阅、跨端恢复和关页后调用，原 AI4SS 会话冷恢复后获得十二项。Windows GUI 续聊、旧挂载迁移及跨端置顶同步仍有缺口。另一个云连接器服务 `codex_apps` 当时发现失败，代理下未登录请求返回 451，需另查后台代理与登录状态。

延伸阅读　[Codex 跨对话与子智能体工具全景及调用契约](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《研究环境与宿主接入历史》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/27/experiments/codex-tools/environment-and-history.md)
