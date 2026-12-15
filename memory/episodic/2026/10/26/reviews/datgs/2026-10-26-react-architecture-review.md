---
type: Research Report
title: DATGS 前端 React 最佳实践审阅
description: DATGS 前端 develop@b8c97f35 的新版聊天已有可复用的运行逻辑和界面替换机制，但查询缓存生命周期和大纲 Hook 顺序存在优先修复的问题。我复现了删除最后一章引发的 React 错误，并提出保持客户现有交互和接口的分步整改方案。
tags:
- datgs
- frontend
- react
- architecture
- review
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/26/reviews/datgs/2026-10-26-react-architecture-review.md
  title: DATGS 前端 React 最佳实践审阅（重写前全文）
- resource: "git://datgs-frontend/b8c97f35fc977e257de057d5cff84df4f7ad5b06"
  title: "审阅时核实的远端 develop 提交"
- resource: "https://react.dev/learn/thinking-in-react"
  title: "React 官方组件职责与最小状态原则"
- resource: "https://react.dev/learn/choosing-the-state-structure"
  title: "React 官方状态组织原则"
- resource: "https://react.dev/learn/reusing-logic-with-custom-hooks"
  title: "React 官方自定义 Hook 与逻辑复用"
- resource: "https://react.dev/reference/rules/rules-of-hooks"
  title: "React 官方 Hooks 调用规则"
- resource: "https://react.dev/reference/react/useContext"
  title: "React 官方 Context 更新与订阅传播语义"
- resource: "https://react.dev/reference/react/useEffect"
  title: "React 官方 Effect 依赖与清理约定"
- resource: "https://tanstack.com/query/latest/docs/eslint/stable-query-client"
  title: "TanStack Query 官方 QueryClient 生命周期约定"
- resource: "https://nextjs.org/docs/pages/guides/lazy-loading"
  title: "Next.js Pages Router 按需加载说明"
---

# DATGS 前端 React 最佳实践审阅

这次审阅固定在 DATGS 远端 `develop@b8c97f35`，应用使用 Next.js 13.2.4、React 18.2.0 和 Pages Router，尚未包含客户配置主题分支。我判断它部分符合 React 最佳实践，值得沿现有架构继续改。

新版聊天已经把会话导航、工作区轮询、运行逻辑与布局拆成独立 Hook，客户可以替换输入框、空白页及展示适配器。事件归并和消息投影有纯函数，历史与状态并行读取，订阅具备取消、代次与线程身份检查。聊天路由和文档解析依赖也已按需加载。

### 两个优先修复的问题

`_app.tsx` 每次渲染都会重建两套 QueryClient。路由、语言或主题变化都可能换掉缓存实例，影响跨页复用、请求去重与失效操作。建议先用 `useState` 惰性初始化稳定两套实例，再逐步处理 react-query v3 与 TanStack Query v5 并存的问题。

`OutlinePreview` 在大纲为空时提前返回，跳过后面的 `useMemo`。我用原组件真实删除回调，在 React 18.2.0、jsdom 20.0.3 中复现了删除最后一个根章节后的 `Rendered fewer hooks than expected.`。应将 Hook 移到提前返回之前或拆出非空子组件，并验证删除末章及空大纲重新收到内容两种交互。

### 流式状态与共享逻辑

每条非终止 SSE 事件都会重新投影消息并更新 `HomeContext.currentTasks`，侧栏、输入框和任务抽屉都会收到更新。外层 `memo` 挡不住 Context 传播。建议按更新频率拆分订阅，再用长会话和持续输出测量帧耗时。写作容器 1784 行、任务抽屉 3205 行，可分别抽出快照、任务命令、几何状态和预览控制。聊天、写作、审验共同使用的 SSE 解析、PublicCell 归并和资源选择也应移出聊天页面目录。

941 个 JS/TS 文件中有 469 个进入 Hooks 定向检查。48 条告警里，4 条涉及 `OutlinePreview`、`ChatbarHeader`、`IdeaPanels` 的条件式内置 Hook，其余 44 条源于普通函数沿用 `use` 命名。项目关闭了 Hooks 规则和 Strict Mode，构建还跳过 lint 与类型错误。建议先修已确认的问题，移除无人读取的 `chatWidth` 和尺寸观察，补齐监听清理，再恢复检查、逐项拆分并验证原有交互。此次未改源码、构建或发布，实际页面性能和团队 CI 的额外检查仍未核实。

[TanStack Query 官方 QueryClient 生命周期约定](https://tanstack.com/query/latest/docs/eslint/stable-query-client) · [Next.js Pages Router 按需加载说明](https://nextjs.org/docs/pages/guides/lazy-loading)

延伸阅读　[DATGS 前端架构、版本组织与 DARPA 复用边界](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md)

[《DATGS 前端 React 最佳实践审阅》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/26/reviews/datgs/2026-10-26-react-architecture-review.md)
