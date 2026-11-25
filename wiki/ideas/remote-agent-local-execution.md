---
type: Product Idea
title: 远程 Agent 与本机执行
description: 将 Agent 任务外包给 Worker，命令执行仍留在本机，以缓解本机运行更多 Agent 时的内存压力
tags: [agent, worker, local-execution]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-25T14:46:16+08:00
sources:
  - id: remote-agent-local-execution-request-20261125
    resource: conversation://codex/01a2116d-f459-7242-8f85-918fde1c080d
    author: human:tang-shaokun
    title: 本人提出外包更多 Agent 任务，并明确命令执行仍在本机
---

2026-11-25，汤少坤说明这台电脑有时内存不够，希望把更多 Agent 任务分配到 Worker 上，使用体验接近在本机执行。

本人随后明确执行边界：任务外包出去，命令执行仍在本机。后续讨论按这个边界继续；具体接入方式和内存收益尚未确定。
