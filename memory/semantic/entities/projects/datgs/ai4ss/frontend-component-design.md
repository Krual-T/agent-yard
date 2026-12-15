---
type: Note
title: AI4SS 前端组件设计依据
description: AI4SS 将空间资料与项目成果分层管理，左侧预览与常驻对话并列，右侧保留研究对话导航和知识素材。共享会话组件通过 Presenter 注册表扩展工具展示，空间与对话共用身份判断，避免切换账号后丢失会话归属。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/frontend-component-design.md
  title: AI4SS 前端组件设计依据（重写前全文）
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-frontend-components.md"
  title: "AI4SS 前端组件设计依据 · original-record-1"
- resource: "https://lawftech.feishu.cn/minutes/obcn2i69bl8i5x7ob1q2em4a"
  title: "设计师参与的 9 月 15 日会议"
- resource: "https://lawftech.feishu.cn/minutes/obcnu9xb2p4c3j37ye365xak"
  title: "与陈泽的 10 月 27 日会议"
- resource: "https://www.figma.com/design/Z1eJ6gUvgpMthyzPnCQ8FZ/2026%E5%8E%9F%E5%9E%8B%E5%9B%BE--Copy-?node-id=24-109"
  title: "账号内副本"
- resource: "https://react.dev/learn/thinking-in-react"
  title: "React 官方方法"
- resource: "https://jupyterlab.readthedocs.io/en/stable/user/interface.html"
  title: "AI4SS 前端组件设计依据 · JupyterLab"
- resource: "https://obsidian.md/help/tabs"
  title: "AI4SS 前端组件设计依据 · Obsidian"
- resource: "https://www.zotero.org/support/pdf_reader"
  title: "AI4SS 前端组件设计依据 · Zotero"
---

# AI4SS 前端组件设计依据

## 空间与项目各自保留工作状态

我最初把空间资料和项目成果放进同一个切换面板，漏掉了两者的层级。少坤让我重读设计师参与的会议和与陈泽的讨论，又提供首页、项目运行态、成果展开态三份导出稿。黑稿用来校准布局，实际界面采用浅灰画布、白色卡片和红色强调。

空间工作区包含资源树、空间资料预览和 Dashboard。进入项目时，空间导航留在原位，灰色画布向左扩张覆盖导航，上沿下移露出 AI4SS 入口。点入口后画布反向收缩，主动画 0.5 秒。项目页左箭头返回当前空间首页，双向箭头切换项目。

项目内所有对话共享一个 Sandbox。左侧竖向文件页签默认显示图标，悬停展开名称。目录或成果卡片打开对应页签，关闭页签只关闭视图。两类工作区的预览都向右推开主画布，对话始终可见。目录从竖栏顶部浮出是我提出的方案，当时尚未定稿。

右侧按五类研究任务组织对话，保留知识素材。子智能体任务视窗用于查看单段对话派生的任务，直接输入权限未定。首版五类任务共用会话交互，撰写保留禁用占位，知识网络后置。早期原型采用自然整页滚动，后续长对话验收改为消息区独立滚动。

## 共享组件如何扩展和隔离身份

`ConversationPanel` 组合消息流、待发送队列、输入区和上下文用量。纯 TypeScript 的 `ToolPresenter` 组织摘要、详情和动作，注册表选择 Presenter 与 View，未知工具走通用展示。请求、流恢复和会话状态留在控制器或 Hook。

跨标签快速从账号 A 切到 B 再回 A 时，空间层曾只看最终凭据，对话层却已更新身份版本，页面因而停在“选择研究对话”。PR #1297 让两层共用 `useAuthIdentity` 和 `isAuthIdentityCurrent`。组合测试保留真实空间页与对话逻辑，验证旧请求中止、原对话重载及迟到结果隔离。同标签仍靠 250 毫秒轮询，极快切换可能漏检。PR #1309 又在协议入口补齐 v1 缺失的 `pending_inputs` 等字段，旧线程沿用原版本，新任务显式使用 v2。

延伸阅读　[AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md) · [AI4SS 产品逻辑与白色 UI 使用导览](/semantic/entities/projects/datgs/ai4ss/2026-10-27-product-logic/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [DATGS 前端架构、版本组织与 DARPA 复用边界](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md)

[《AI4SS 前端组件设计依据》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/frontend-component-design.md)
