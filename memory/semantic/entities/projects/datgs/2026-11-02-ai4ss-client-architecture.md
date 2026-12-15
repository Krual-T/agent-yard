---
type: Research Report
title: AI4SS 前端结构、重复实现与组件边界分析
description: AI4SS 第一阶段沿用 DATGS 的 Pages Router 和组件习惯，恢复 TypeScript 4.4.4，让新旧客户端共用 HTTP 与 SSE 分帧。会话控制器能否合并取决于订阅、恢复、上传和停止动作能否逐项兼容。
tags:
- datgs
- ai4ss
- frontend
- architecture
- components
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/2026-11-02-ai4ss-client-architecture.md
  title: AI4SS 前端结构、重复实现与组件边界分析（重写前全文）
---

# AI4SS 前端结构、重复实现与组件边界分析

少坤要求 AI4SS 保持现有界面和动画，底层相同逻辑共用，业务含义相同而协议不同的部分优先升级到 v2 或在原处兼容。分析 `develop@9b9caa41` 时，AI4SS 已有 Page 入口，主要问题是页面组合、研究业务和会话运行逻辑混在一起。

### 哪些状态能共用

一个当前会话只创建一次主控制器，消息、输入、子任务和文件刷新共享状态与动作。子组件各自调用 `useAgentChat` 会产生独立状态和订阅。空间、项目、任务和资源范围归研究业务，文案、URL、通知及澄清操作归应用。AI4SS 在同一项目切换对话时保留文件页签，DARPA 切线程会重置面板，项目工作区有理由保留自己的选择状态。

旧 DATGS 按 `thread/turn/revision` 订阅和保存游标，迁入路径按线程接收 `session_snapshot`，还要合并上下文用量、轮次和排队输入。旧页面停止用 revision `/cancel`，迁入的历史 v1 用 `/pause`，AI4SS v2 用线程 `/cancel`。替换旧路径还需承接创建会话前上传及重发的 `upload_session_id`、资源与模型配置、原 URL 和历史恢复。首条发送结果未知时要复用任务与消息 ID。

### PR #1339 的交付范围

首阶段提交 `f611aa8f` 已推送，创建 PR 时待评审，未合并部署。`AI4SSPage` 负责组合，研究请求和类型归入 `services/`、`types/`。两套客户端共用 HTTP 请求、错误处理和 SSE 分帧，旧流读入 EOF 尾帧，线程流丢弃未完成帧。两套主控制器在该提交仍并存。

按 AI4SS 迁入前 `77aec745` 的依赖声明恢复 TypeScript 4.4.4。核心 206 项、AI4SS 147 项、HTTP/SSE 25 项、真实阅读器 14 项及工作区测试通过，两种客户构建和全客户配置对照通过。相同浏览器、尺寸和模拟数据下，首页、项目页、文件预览像素差均为零。旧客户端 908 项中 23 项失败，均在原基线复现，写作专项 43 条诊断也与基线一致。未运行真实模型任务。

[仓库记录《首个AI4SS提交df4f1ffc的前一版本，package.json明确声明TypeScript 4.4.4》](git://datgs-frontend/77aec74536bd3a6bf8bc8d2bdea6d3ebe9120618) · [仓库记录《对照DARPA的AgentChatPage、useChatWorkspace与WorkspacePanel》](git://darpa_fullstack/f7f211ef8a2db8fb0342e98b4724b9a7d1286e23)

延伸阅读　[AI4SS 与共享对话能力的目标目录及迁移清单](/semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md) · [用户已确认的共享范围、DARPA独立维护和既有客户行为要求](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md)

[《AI4SS 前端结构、重复实现与组件边界分析》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/2026-11-02-ai4ss-client-architecture.md)
