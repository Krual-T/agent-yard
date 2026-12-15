---
type: Diagnostic
title: Yard 对话、侧栏与文件的原生对齐审查
description: 对照 Codex App 26.1013.40934 的隔离审查发现，Yard 的首条消息、会话产物、侧聊和文件布局有多处状态交接问题。审查还区分了真实复现、源码差异和原版自身的行为，为后续修复提供了判断依据。
tags:
- codex-yard
- ui
- rendering
- conversation
- sidebar
- files
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/ui-parity-audit-20261123.md
  title: Yard 对话、侧栏与文件的原生对齐审查（重写前全文）
- resource: "/semantic/entities/projects/codex-yard/thread-state-ownership.md"
  title: "Yard 状态归属与后端复用"
- resource: "conversation://codex/01a20442-0e33-7c43-b9bb-8e033dc84b7e"
  title: "要求审核对话、侧栏、文件与原生的差异，反馈首条消息、空侧聊、Summary、图标缩略图和放大布局问题，排除Changes"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/ui-parity-audit-20261123/report.md"
  title: "正式构建来源8a7e25e8与固定原生26.1013.40934的隔离浏览器及源码对照，含分区报告与证据"
---

# Yard 对话、侧栏与文件的原生对齐审查

少坤要求我审查 Yard 对话、侧栏、文件和渲染，排除 Changes。对照使用 Yard 正式构建来源 `8a7e25e8`、源码 `c7eed818` 和 Codex App `26.1013.40934` 原始 renderer。隔离环境用临时数据和模拟 daemon，未调用真实模型或改动正式会话。

## 消息和文件为什么会消失

首页发送成功后过早撤掉临时消息，新会话还没接到它。遇到空 `items` 回执，用户消息数从 1 变成 0，规范事件到达才恢复。应把临时消息和 `clientUserMessageId` 一起交给新会话，收到正式消息再去重。

Summary 的 Outputs 只扫描当前历史页。12 轮对话中，正文已经翻到首轮文件，Summary 仍然为空。它还会静默截断到 16 个文件、漏掉纯生成图片，遇到网络错误撤掉已发现文件。Sources 已缓存上传、Web 和 MCP 来源，首次打开缺全历史补全。两类内容都应按主机和会话归集，分别保留产物与来源的含义。

## 原版行为与少坤的选择

Yard 点开侧聊就持久化 fork，关闭刷新后仍有空记录。原版也会提前创建，但使用临时对话并清理空实例。少坤希望首次发送才创建，打开时可以先留本地草稿。

文件全宽时 Yard 隐藏主对话输入框，右栏开合采样 32 帧也只有起止宽度。已发送 Office 附件点击即下载，Summary 却已有预览入口。原版编辑器有 Office/PDF 缩略图，已发送卡片通常显示类型图标。

此外复现了 Plan、上下文压缩、对象型审批选项、错误与阻塞等待状态、分组成员及菜单缺失。Hook 和部分格式分派来自源码核对。首次审查遗漏了右侧保留目录、左侧打开正文及原版工具栏，后续补入 Item 45。手机真机、真实 CLI 网络策略和完整远端格式组合当时未验。

[对话《要求审核对话、侧栏、文件与原生的差异，反馈首条消息、空侧聊、Summary、图标缩略图和放大布局问题，排除Changes》](conversation://codex/01a20442-0e33-7c43-b9bb-8e033dc84b7e)

延伸阅读　[Yard 侧边对话与 Summary](/semantic/entities/projects/codex-yard/sidebar-thread-tree.md) · [Yard 原生对齐修复 Items](/semantic/entities/projects/codex-yard/ui-parity-items.md) · [Yard 对话与文件的 Markdown 渲染回归](/semantic/entities/projects/codex-yard/markdown-rendering.md) · [Yard 整体交互动效优化](/semantic/entities/projects/codex-yard/interaction-motion.md)

[《Yard 对话、侧栏与文件的原生对齐审查》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/ui-parity-audit-20261123.md)
