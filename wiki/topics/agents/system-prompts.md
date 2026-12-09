---
type: Research Record
title: "Claude Code 与 Pi Coding Agent 系统提示词产物"
description: "研究记录：Claude Code 与 Pi Coding Agent 系统提示词产物；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/system-prompts/2026-09-05/README.md"
    author: project:lifekernel
---

# Claude Code 与 Pi Coding Agent 系统提示词产物

日期：2026-09-05（Asia/Shanghai）

## 先说明“完整”的边界

这份产物把用户所说的 Claude 与 pi 解释为同一类别的两个编码智能体：

- Claude：Claude Code
- pi：Pi Coding Agent（Earendil Works，原 badlogic/pi-mono 项目），不是 Inflection AI 的陪伴聊天产品 Pi

两者都不存在跨版本、跨项目、跨工具配置恒定不变的单一系统提示词。运行时输入由基础提示、工具定义、项目说明、用户配置、模式、扩展和会话状态拼装。因此本目录交付的是两份**固定版本、固定范围的语义完整重建稿**：

1. [claude-code-v2.1.261-system-prompt.cleanroom.md](s3://lifekernel/data/wiki/system-prompts/2026-09-05/claude-code-v2.1.261-system-prompt.cleanroom.md?versionId=9f745647-bf66-4d55-9a03-5cc02b428f1f)
2. [pi-v0.85.0-system-prompt.cleanroom.md](s3://lifekernel/data/wiki/system-prompts/2026-09-05/pi-v0.85.0-system-prompt.cleanroom.md?versionId=1bdf6707-83eb-4237-a8e3-66a76d4c4a7b)

它们覆盖相应默认主智能体在正常编码会话中承担的全部主要约束，但不是厂商原文逐字转载。若研究目标是逐字比较，应直接查看下列原始来源；若研究目标是改造 LifeKernel/Jarvis，这两份重建稿更适合做结构分析和实验。

## 版本与快照条件

### Claude Code

- 客户端版本：`2.1.261`
- 发布时间：2026-09-04
- 范围：默认交互式软件工程主智能体
- 不包含：Plan、Learning、Coordinator、Auto、远程代理等条件模式；用户或项目 `CLAUDE.md`；记忆；插件；MCP；Hooks；自定义 Output Style；模型服务端未公开注入
- 注意：第三方提取仓库保存的是大量条件片段，不保存一次真实请求的最终拼装顺序。严格的字节级完整快照只能在固定环境中截获出站 Messages API 请求。

### Pi Coding Agent

- 稳定版本：`0.85.0`
- tag commit：`107d79f11072bbc8a3a757ed7fd69596bee7d68c`
- 范围：默认四工具 `read`、`bash`、`edit`、`write`
- 固定条件：无 `SYSTEM.md`、无 `APPEND_SYSTEM.md`、无项目上下文、无 Skills、无 Extensions、固定工作目录占位符
- 注意：工具完整 description/schema 通过模型 API 的 `tools` 参数传入，不属于 system prompt 字符串。

## 原始来源

### Claude Code

- Anthropic CLI 文档：`https://docs.anthropic.com/en/docs/claude-code/cli-reference`
- Anthropic Agent SDK system prompt 文档：`https://docs.anthropic.com/en/docs/claude-code/sdk/modifying-system-prompts`
- Piebald 提取仓库：`https://github.com/Piebald-AI/claude-code-system-prompts`
- v2.1.261 结构化提取数据：`https://github.com/Piebald-AI/tweakcc/blob/main/data/prompts/prompts-2.1.261.json`

### Pi Coding Agent

- 默认 prompt builder：`https://github.com/earendil-works/pi/blob/v0.85.0/packages/coding-agent/src/core/system-prompt.ts`
- session 拼装：`https://github.com/earendil-works/pi/blob/v0.85.0/packages/coding-agent/src/core/agent-session.ts`
- 资源加载：`https://github.com/earendil-works/pi/blob/v0.85.0/packages/coding-agent/src/core/resource-loader.ts`
- Skills 注入：`https://github.com/earendil-works/pi/blob/v0.85.0/packages/coding-agent/src/core/skills.ts`
- Extensions 链：`https://github.com/earendil-works/pi/blob/v0.85.0/packages/coding-agent/src/core/extensions/runner.ts`

## 结论

Claude Code 的优势不在某一段神奇提示词，而在大量条件片段、工具契约、权限系统、模式切换和辅助模型调用形成的复杂 harness。Pi 的基础提示词极短，把能力和策略留给工具、项目说明、Skills 与 Extensions。对 LifeKernel 更值得借鉴的是这种**分层和装配边界**，而不是复制任何一份厂商措辞。
