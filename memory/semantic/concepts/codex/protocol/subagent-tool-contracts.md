---
type: Technical Reference
title: Collaboration 子智能体工具契约
description: Codex 的 collaboration 工具管理当前 Agent 树。给空闲子智能体追加工作用 followup_task，普通 send_message 只投递消息，wait_agent 返回更新摘要，正文由宿主另行送达。
tags:
- lifekernel
- reference
- curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/subagent-tool-contracts.md
  title: Collaboration 子智能体工具契约（重写前全文）
- resource: "git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md"
  title: "Collaboration 子智能体工具契约 · original-record"
---

# Collaboration 子智能体工具契约

研究时的 `collaboration` 命名空间提供六个入口。运行环境共有 4 个并发槽位，包含 root，所有 Agent 共享文件系统。只有用户、适用的 AGENTS 指令或技能要求委派时才创建子智能体。涉及写文件时，要划清各自负责的文件并保留其他协作者的修改。

- `spawn_agent` 用 `task_name` 和 `message` 建立子任务，名称限小写字母、数字和下划线。`fork_turns` 默认 `all`，继承历史、模型和推理强度。指定不同模型或推理强度需要明确要求，并设为 `none`。父 Agent 通过返回的 ID 或完整任务路径联系子 Agent，最终答复交给父 Agent。
- `followup_task` 给已有非 root 目标追加任务。空闲时启动新一轮，运行中则在消息处理点或在途工具完成后送达。`send_message` 只排入消息，适合补充信息。
- `interrupt_agent` 打断当前轮并返回此前状态，目标仍可接收消息和后续任务。
- `list_agents` 列出当前树的存活成员，可传末尾不带斜杠的 `path_prefix`。实测根节点为 `/root`、状态为 `running`，前缀未命中时返回空数组。
- `wait_agent` 等待树中任一成员的消息或最终状态，新用户输入也会提前结束等待。默认 30000 毫秒，范围 10000–3600000 毫秒，无目标或游标参数。

这次只实测了列表。历史协议中的 `resumeAgent`、`closeAgent` 等枚举用于描述过往调用，当时没有对应的独立工具入口。

延伸阅读　[Codex 跨对话与子智能体工具全景及调用契约](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《Collaboration 子智能体工具契约》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/codex/protocol/subagent-tool-contracts.md)
