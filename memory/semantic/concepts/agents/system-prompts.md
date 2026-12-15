---
type: Research Record
title: Claude Code 与 Pi Coding Agent 系统提示词产物
description: Claude Code 2.1.261 和 Pi Coding Agent 0.85.0 的默认主智能体提示词已分别完成语义重建。对 LifeKernel 最有价值的是理解基础提示、工具契约、权限、模式和项目上下文如何分层装配。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/agents/system-prompts.md
  title: Claude Code 与 Pi Coding Agent 系统提示词产物（重写前全文）
---

# Claude Code 与 Pi Coding Agent 系统提示词产物

编码智能体实际收到的说明会随版本、工具、项目配置和会话状态变化。研究 LifeKernel 如何组织提示词时，我把 Claude 和 pi 分别对应到 Claude Code 与 Earendil Works 的 Pi Coding Agent，交付了两份固定条件下的默认主智能体语义重建稿。

**Claude Code 2.1.261** 的重建范围是默认交互式软件工程会话，排除了 Plan、Learning、Coordinator、Auto、远程代理等条件模式，以及 `CLAUDE.md`、记忆、插件、MCP、Hooks、自定义输出风格和未公开的服务端注入。第三方提取数据保存了大量条件片段，缺少真实请求的最终拼装顺序。逐字比较需要在固定环境捕获出站 Messages API 请求。

**Pi Coding Agent 0.85.0** 采用默认的 `read`、`bash`、`edit`、`write` 四个工具，工作目录使用占位符，排除 `SYSTEM.md`、`APPEND_SYSTEM.md`、项目上下文、Skills 和 Extensions。完整工具描述和 schema 通过 API 的 `tools` 参数传入。

Claude Code 用大量条件片段、权限系统、工具契约、模式切换和辅助模型调用共同控制行为。Pi 的基础提示很短，更多策略由工具、项目说明和扩展承接。两份重建稿适合比较职责分配和做装配实验，逐字引用仍需取对应版本原文。

[《Claude Code 与 Pi Coding Agent 系统提示词产物》的完整记录和引用](/archive/records/semantic/concepts/agents/system-prompts.md)
