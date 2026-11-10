---
type: Project
title: 专报系列撰写智能体 Team
description: 专报撰写 Team 的四类范围、旧 Dify prompt 整理要求与本轮材料入口
tags: [work, 专报, writing-agent, dify, prompt]
status: stable
generated:
  by: process:codex
  at: "2026-11-10T16:55:52+08:00"
sources:
  - id: owner-request-20261110
    resource: conversation://codex/01a1c499-93cd-7290-973a-29e385dff364
    author: human:tang-shaokun
  - id: prompt-extraction-20261110
    resource: conversation://codex/01a1c499-93cd-7290-973a-29e385dff364
    author: process:codex
---

# 专报系列撰写智能体 Team

2026-11-10，汤少坤提出开发专报系列的撰写智能体 team。本轮先整理旧 Dify 撰写模块的 prompt，范围为对策建议、比较分析、形势研判（可能旧称事件影响）、产业研究。要求按四个主题建立文件夹，每个文件夹包含标题思路、大纲、撰写三个文件；文件内按“智能体 → 对应 prompt”组织。[^owner-request-20261110]

本人提供的三个来源附件为《【自动撰写】一键生成标题和思路 (1).yml》《【自动撰写】大纲智能体 (1).yml》和《【自动撰写】垂类专家撰写.yml》。原件保留在本次会话附件中。

本轮按本人要求直接保留文件夹和 12 份 Markdown，已删除 ZIP 压缩包。[^owner-request-20261110] 当前本机成果目录为 `/home/Shaokun.Tang/Projects/LifeKernel/tmp/专报系列撰写智能体Prompts-20261110/`。这些是可从原附件重新提取的本地交付文件。[^prompt-extraction-20261110]

提取覆盖每类 13 个 LLM 节点：标题思路 3 个、大纲 4 个、撰写 6 个。按照导出配置的有效 Jinja2 字段保留 prompt 原文、消息装配、变量绑定及输出 Schema。三个阶段中 `situation_analysis` 分别命中“形势研判”“事件影响”“形势研判”；撰写阶段的 `comparative_analysis` 模板原名为“对比分析”。另有宏观信息深度解析和专项调研两类外部工具封装的智能体，本次附件仅含调用配置，内部 prompt 尚缺。[^prompt-extraction-20261110]

本轮完成 prompt 资产整理；新 Team 的运行编排、接入和验证尚待后续开发。

[^owner-request-20261110]: 汤少坤在本次会话中的直接要求。
[^prompt-extraction-20261110]: Jarvis 对本次附件的本地解析及交付文件核对结果。
