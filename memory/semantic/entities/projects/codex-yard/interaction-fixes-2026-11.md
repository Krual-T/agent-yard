---
type: Note
title: Codex Yard 11月交互与宿主修复
description: Codex Yard 的 React 工作区按原版交互补齐了消息发送、历史加载、文件预览、移动输入和宿主能力。正式 8765 在这批交付中更新至 `8a7e25e8`，随后解决首发后立即切走丢消息的 `94fe4d71` 只合入了本地 main。
tags:
- wiki-curation
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md
  title: Codex Yard 11月交互与宿主修复（重写前全文）
- resource: "/semantic/entities/projects/lifekernel-pre-question-judgments.md"
  title: "提问前判断记录"
---

# Codex Yard 11月交互与宿主修复

少坤要求 Yard 优先对齐原版 `26.1013.40934` 的功能和界面，提速时保留原有操作，Changes 暂缓。日程、设置、插件和技能迁入 React 后，切页保留聊天、草稿、流式回复和终端。Summary 各组超过 3 项默认收起，展开最多占半屏，记住手动选择。Side chats 共用短标题指令，只改当前子对话。异步提问、Canvas 评论与蒙版编辑也接回原发送流程。

### 发出消息和打开对话是两件事

点击发送就保存内容和活动位置，清空输入框，显示原文、图片缩略图和文件卡片。新消息紧跟上一轮，排在 Thinking 前，正式消息按客户端 ID 接替。追发留在当时的工作步骤旁，排队内容留在队列。明确失败可恢复重试，回执不明时等待确认。

旧版 Ctrl+Enter 会后台发送。少坤后来遇到的首发后立即切走则会漏发，创建回执到达时页面已切换，Yard 跳过 `turn/start`，只留下隐藏的空会话。`94fe4d71` 固定使用点击时的项目，切页只影响是否自动打开。真实 CLI `0.169.1` 三次首发各到测试模型一次，刷新可读，尚未部署到 ThinkPad 8765。

### 历史与长等待

普通进入定位最新消息，先取两轮 summary，展开原生 Work 才按轮补读并缓存。运行中主动补最近 98 项，必要时再取开头 2 项，避免遗漏进度。钢琴键导航至少需 4 项和 48 CSS px 左侧留白。查看期间两分钟无进展会提示等待。蓝藻会话含 18 份图片，压缩后请求约 23 MB，24 小时内出现 67 次 HTTP 超时，中转内部原因未查明。续接前先核对产物、停止原任务，再把最近五轮摘要中的请求、结果和文件路径带到同主机新对话，省去图片数据。

### 文件与设备

普通附件和 HTML 文件预览上限 64 MiB，剪贴板图片 10 MiB。大文件走 HTTP 原始字节及 SSH 二进制复制。纯文本按 JavaScript 字符串长度达到 5,000 时生成 `Pasted text.txt`，保留用户请求标记，25,000 以内可移回输入框。`8a7e25e8` 等项目就绪再恢复附件，桌面和 390px 窄屏均通过刷新验收。

右栏网页由访问设备渲染，localhost 指向该设备。本机会话的开发链接可经 Tailscale HTTPS 按需转发，空闲 45 分钟回收。触屏输入字号至少 16px，按 VisualViewport 和底部安全区避让键盘。Pad 6 实测安全区 32px，豆包已显示发送键，全幅键盘和 iPhone Safari 仍缺最终真机验收。

[仓库记录《日程、设置、插件和技能迁入React工作区，保留聊天与终端并使用应用内导航》](git://lifekernel/369c3a46/projects/codex-yard/src/workspace/entry.tsx) · [仓库记录《普通附件上限64 MiB，原始字节暂存和SSH二进制复制避开Base64消息限制》](git://lifekernel/38a85eeb/projects/codex-yard/src/native/files.ts)

延伸阅读　[Agent Yard](/semantic/entities/projects/agent-task-workbench.md) · [Yard 状态归属与后端复用](/semantic/entities/projects/codex-yard/thread-state-ownership.md) · [Yard 左侧边栏开合与过渡动画](/semantic/entities/projects/codex-yard/sidebar-toggle-performance.md) · [Codex 对话标题插件：标题格式、侧栏主题与运行维护](/semantic/entities/projects/codex-task-title-organizer.md)

[《Codex Yard 11月交互与宿主修复》的完整记录和引用](/archive/records/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md)
