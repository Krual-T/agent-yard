---
type: Research Record
title: DARPA Agent 对话与工具展示改造记录
description: DARPA Agent 对话改造让用户能看懂工具处理了什么、打开相关文件或子会话，并分别控制工具组和整轮过程的折叠。少坤特别关注企业内部信息保护、非编程用户的阅读体验和长会话性能。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-15-agent-tool-display.md
  title: DARPA Agent 对话与工具展示改造记录（重写前全文）
- resource: "/episodic/2026/10/16/darpa-startup.md"
  title: "DARPA 统一启动、停止与沙箱依赖"
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-15-agent-tool-display.md"
  title: "DARPA Agent 对话与工具展示改造记录 · original-research-record"
- resource: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel#icon"
  title: "DARPA Agent 对话与工具展示改造记录 · MDN"
- resource: "https://react.dev/reference/react/lazy"
  title: "DARPA Agent 对话与工具展示改造记录 · React lazy"
---

# DARPA Agent 对话与工具展示改造记录

少坤最初发现，工具执行完了，界面却看不到结果。调查发现，前端漏掉了部分已有结果，后端也有些工具只公开状态或数量。要让用户看懂过程，需要两端共同解释业务结果，同时控制哪些内容可以进入普通客户端。

### 工具与智能体

这轮改造为当时各应用及角色涉及的 26 种工具分别实现了展示类。`ToolPresenter` 解释公开数据和业务结果，注册表绑定 `{ presenter, View }`，应用可以替换界面。实时事件和历史消息共用精简规则，完整委派提示词、内部通信正文和原始日志留在服务端。

文件引用显示后端处理过的名称。智能体引用、右上角概览和工作区共用真实 ID，同类型实例用稳定后缀区分，悬停显示任务简述，点击打开对应会话。当前状态取自 `agents`，避免旧时间线覆盖新任务。浏览器验收中，两位写作专家分别打开了“提出研究问题”和“记录证据”。

### 阅读过程与中途输入

连续工具最多 3 项直接显示，第 4 项出现时成组折叠。助手说明和紧随其后的工具构成执行段。前端 `e679b3be` 在整轮结束、正文显示完毕后自动收起过程一次，保留用户消息、最终答复、问答、最新任务板和交付入口。没有最终答复时保留最后一个完整执行段。整轮和工具组独立记住手动选择。

插话不触发整轮折叠。`after_current` 排入新轮，`immediate` 未被采用时显示“待查看”。停止后立即发送，须等同会话的停止请求完成，失败则恢复草稿和附件。

上滑暂停跟随，手动滑到底部自动恢复。子智能体和文件共用一排标签，目录靠右，切换后保留文件阅读位置。

### 交付与局限

改造已合入开发机 `develop`，未推送中央远程。页面分段挂载最近 20 轮，历史消息仍全量请求。来源展开后每页 20 条，网页最多显示 4 个站点图标，资料只列标题和数量。验收验证了图标加载失败时的通用图标，外站图标成功加载尚未实测。`image_reader` 缺少可靠用途字段，仍保留公开图片引用。未逐项实跑全部 26 种工具，也没有量化性能基准。

延伸阅读　[DARPA Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md) · [DARPA 异步子智能体与消息投递](/semantic/entities/projects/darpa/agent/async-messaging.md) · [DARPA 工具组摘要与新增工具适配](/semantic/entities/projects/darpa/2026-10-16-tool-group-summary-design.md) · [DARPA 应用／助手二级选择与 general 改名](/episodic/2026/10/17/investigations/darpa/2026-10-17-application-model-selector-audit.md)

[《DARPA Agent 对话与工具展示改造记录》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-15-agent-tool-display.md)
