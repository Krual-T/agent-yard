---
type: Note
title: DATGS prod Workspace Tree 同名草稿目录
description: DATGS 工作区里两个同名“草稿”对应两个真实目录，旧版后端把空的 `drafts` 也翻译成了“草稿”。开发分支已保留业务目录原名，历史空目录仍需另行处理。
tags:
- work
- datgs
- production
- workspace-tree
- sandbox
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/workspace-tree-collision.md
  title: DATGS prod Workspace Tree 同名草稿目录（重写前全文）
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=develop"
  title: "DATGS prod Workspace Tree 同名草稿目录 · datgs-develop-workspace-projection"
- resource: "https://datgsdev.com/chat/agent_chat?id=e333d1be-0fe1-44bf-a203-d65fa764804c"
  title: "DATGS prod Workspace Tree 同名草稿目录 · datgs-agent-chat-workspace-collision"
---

# DATGS prod Workspace Tree 同名草稿目录

生产会话 `e333d1be-0fe1-44bf-a203-d65fa764804c` 的父 Agent 在交接单里要求写入 `草稿/`。写作子智能体误读成指定 `drafts/`，执行了 `mkdir -p /assistant/workspace/drafts`。它读过的 `neican-report-writing` Skill 没有这项要求，Sandbox 初始化也只创建上传、工作区和输出三个协议根目录。

当时 Bash 路径检查发生在命令执行后，只报告违规，留下了空英文目录。后续文件写入受中文命名规则约束，正文最终落在 `workspace/草稿/`。生产版 `31a30356` 按原始路径生成两个目录节点，又把 `drafts` 的展示名和展示路径译成“草稿”。前端逐项渲染 API 返回的节点，于是两个目录看起来完全一样。

开发分支提交 `47950f77` 已将翻译限定在协议层目录，中文运行提示使用 `草稿/`，英文仍使用 `drafts/`。`127279bf` 又把统一智能撰写正文固定到 `草稿/文章.md`。部署包含这些改动的版本后，该会话会分别显示空的 `drafts` 和有正文的“草稿”。

若界面只需保留一个目录，可另行清理已确认的历史空目录，或由 API 隐藏空业务目录。按展示名合并会破坏读取、下载和归档所需的路径身份。自动清理也应限定为本次新建且仍为空的违规目录。此次没有改动生产目录或部署代码。

[《DATGS prod Workspace Tree 同名草稿目录》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/workspace-tree-collision.md)
