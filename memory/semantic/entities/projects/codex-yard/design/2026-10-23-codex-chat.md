---
type: Research Report
title: Codex 基本对话体验拆解与 AGENTS 实施顺序
description: 少坤确定先做日常可用的 Codex 对话，再设计任务面板。我从 Linux Codex 安装包和 CLI 协议中拆出了首版最重要的交互与性能机制，尤其是流式收尾、历史去重和阅读位置保持。
tags:
- codex
- agents-workbench
- reverse-engineering
- streaming
- ui
- performance
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/design/2026-10-23-codex-chat.md
  title: Codex 基本对话体验拆解与 AGENTS 实施顺序（重写前全文）
- resource: "conversation://codex/01a16172-42b5-7640-b643-e34ac114ad54"
  title: "Codex 基本对话体验拆解与 AGENTS 实施顺序 · owner-scope"
- resource: "s3://lifekernel/data/wiki/agents-workbench/2026-10-23/codex-chat-evidence.tar.gz?versionId=80b3d474-1feb-41de-abd2-eada6397d081"
  title: "Codex 基本对话体验拆解与 AGENTS 实施顺序 · installed-app-evidence"
- resource: "https://learn.chatgpt.com/docs/app-server"
  title: "Codex 基本对话体验拆解与 AGENTS 实施顺序 · app-server-docs"
---

# Codex 基本对话体验拆解与 AGENTS 实施顺序

## 对话状态怎样组织

研究以 Linux Codex `26.1013.40934`、build `20770` 和 CLI `0.163.0` 为基础。少坤希望使用已有浏览器，优先复用运行中的 Codex。工作台通过本地服务接入已有实例的 Unix WebSocket，浏览器负责输入和渲染，服务转发请求、事件及审批回执。

首版按 `thread/turn/item` 的稳定 ID 对齐本地提交、服务端回执与历史快照。Enter 发送要避开中文选词，Shift+Enter 换行，发送失败恢复草稿。运行中补充走 `turn/steer`，停止走 `turn/interrupt`，等待回执期间防止重复操作。提问与审批按请求 ID 单独展示，工具活动可展开查看参数和输出。完整队列编辑与多端同步留到基本往返稳定之后。

## 长对话为什么容易卡顿或丢字

原版按消息和目标字段合并每帧增量，定点更新正文。`item/completed` 先刷新尾部文字，`turn/completed` 先排空队列。验收应覆盖末段紧接完成、停止时还有缓存文字、页面转入后台后完成三种情况。

该版本的命令输出展示每 50 毫秒合批，默认保留末尾 20,000 字符并标明截断。长历史按回合分页和虚拟化，缓存实测高度。接近底部时跟随输出，上翻后保持阅读锚点，插入旧消息或展开工具也要稳住位置。Markdown 复用稳定前缀，活动尾部增量解析，代码接近视口才加载高亮。

这次静态拆解确定了实施顺序，真实客户端也已开始接入。实际性能仍需用同机、同浏览器、固定长历史和密集工具输出测量输入响应、长任务、内存与节点数，再决定刷新参数和进入任务调度的时机。

延伸阅读　[Codex Yard 10月部署与迁移历史](/semantic/entities/projects/codex-yard/deployment-history-2026-10.md) · [Agent Yard](/semantic/entities/projects/agent-yard.md)

[《Codex 基本对话体验拆解与 AGENTS 实施顺序》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/design/2026-10-23-codex-chat.md)
