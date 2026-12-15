---
type: Research Report
title: DATGS 前端 React 最佳实践审阅
description: develop@b8c97f35 部分符合 React 最佳实践；已复现大纲 Hook 顺序错误，优先修复缓存生命周期并收紧状态与模块边界
tags: [datgs, frontend, react, architecture, review]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: git://datgs-frontend/b8c97f35fc977e257de057d5cff84df4f7ad5b06
    title: 审阅时核实的远端 develop 提交
  - resource: command://ssh/fayu-dev-tsk/2026-10-26-datgs-react-architecture-review
    title: Git 源码读取、469 个文件的 Hooks 定向检查及 OutlinePreview 隔离复现
  - resource: https://react.dev/learn/thinking-in-react
    title: React 官方组件职责与最小状态原则
  - resource: https://react.dev/learn/choosing-the-state-structure
    title: React 官方状态组织原则
  - resource: https://react.dev/learn/reusing-logic-with-custom-hooks
    title: React 官方自定义 Hook 与逻辑复用
  - resource: https://react.dev/reference/rules/rules-of-hooks
    title: React 官方 Hooks 调用规则
  - resource: https://react.dev/reference/react/useContext
    title: React 官方 Context 更新与订阅传播语义
  - resource: https://react.dev/reference/react/useEffect
    title: React 官方 Effect 依赖与清理约定
  - resource: https://tanstack.com/query/latest/docs/eslint/stable-query-client
    title: TanStack Query 官方 QueryClient 生命周期约定
  - resource: https://nextjs.org/docs/pages/guides/lazy-loading
    title: Next.js Pages Router 按需加载说明
---

**结论：部分符合。** 新版聊天已形成可复用的运行 Hook、纯函数和界面替换入口；全局查询缓存、流式状态的订阅范围、容器职责和共享模块归属仍有明显缺口。Jarvis 建议沿现有架构逐项修复，保持客户现有页面、交互和后端接口。

审阅日期为 2026-10-26。代码来源是开发机 `fayu-dev-tsk` 的 `/home/tsk/projects/datgs/datgs-frontend`，通过固定提交读取，远端 `develop` 经 `git ls-remote` 核实为 `b8c97f35fc977e257de057d5cff84df4f7ad5b06`。以下源码位置均相对于这个仓库根目录。

应用使用 Next.js 13.2.4、React 18.2.0 和 Pages Router。本轮对照的是适用于 React 18 的组件、状态、Hook 与 Effect 原则；框架升级另行评估。已有客户配置主题分支尚未包含在本次主线基线中。

**应保留的基础。**

- `src/components/agent-chat/Chat/ChatContainer.tsx:20` 已将界面预设、工作区轮询、会话导航、运行逻辑与布局组织为独立 Hook，并使用 `ChatShell` 组织呈现。
- `src/components/agent-chat/Chat/types.ts:39` 提供 `ChatEmptyComponent`、`ChatInputComponent` 和 `presentationAdapter`，支持多客户共用业务逻辑、替换部分界面。这符合 [React 的逻辑复用方式](https://react.dev/learn/reusing-logic-with-custom-hooks)。
- `src/components/agent-chat/Chat/runtime/publicCells.ts:48` 等纯函数承担事件归并和展示投影；`useAgentSessionRuntime.ts:345` 并行读取历史与状态，订阅有 AbortController、代次和线程身份判断。
- 路由对聊天、侧栏和抽屉已有动态导入；Word、Excel、PDF 预览分别在使用时加载解析依赖。证据为 `src/pages/chat/agent_chat/index.tsx:19`、`WordDocumentPreview.tsx:30`、`SpreadsheetPreview.tsx:44` 和 `PresentationPreview.tsx:86`，后三者位于聊天的 `task-drawer/` 下。这符合 [Next.js 的按需加载方式](https://nextjs.org/docs/pages/guides/lazy-loading)。

**1. [P1] 根组件每次渲染都新建 QueryClient。**

位置：`src/pages/_app.tsx:49`、`:62`；Provider 消费位置为同文件 `:270`、`:277`。

`MyApp` 函数体直接执行 `new QueryClient()` 和 `new QueryClientV4()`。路由变化，以及语言、主题、写作标题等根状态更新，都可能让 Provider 收到新的客户端。缓存随客户端实例分开保存，跨页缓存复用、请求去重和缓存失效操作因此失去稳定的实例边界；已有观察者与新客户端的关系也更难维护。

建议分别改为 `useState(() => new QueryClient())` 等稳定初始化方式。先保持两套库的现有消费者；后续按实际调用逐步统一版本。`react-query` v3 与 `@tanstack/react-query` v5 并存本身属于迁移与维护成本，当前直接问题是两套实例都会重建。[TanStack 官方约定](https://tanstack.com/query/latest/docs/eslint/stable-query-client)要求 QueryClient 在应用生命周期内保持稳定。

**2. [P1] 大纲组件存在可触发的 Hook 顺序错误。**

位置：`src/components/Chat/OutlinePreview.tsx:698`、`:703`；删除根章节的状态更新在 `:556`，删除按钮在 `:321`。消费位置为 `src/components/Chat/ChatMessage.tsx:568`。

组件在 `localOutline` 为空时提前返回，后面的 `useMemo` 随之被跳过。删除最后一个根章节会把数组从非空变为空，使同一组件本轮调用的 Hook 数量减少。

已读取该提交的原组件，在 React 18.2.0、jsdom 20.0.3 中调用组件真实的删除回调复现，错误为 `Rendered fewer hooks than expected. This may be caused by an accidental early return statement.` 拖拽容器、样式和图标使用替身，React 状态更新与 Hook 检查使用真实运行时。

建议把全部 Hook 放在提前返回之前，或将非空大纲独立为子组件。补充删除最后一章、空大纲收到新内容这两条交互验证。[React Hooks 规则](https://react.dev/reference/rules/rules-of-hooks)明确要求 Hook 在提前返回之前保持相同调用顺序。

**3. [P2] 流式更新通过一个大型 Context 通知整组组件。**

位置：`src/components/agent-chat/Chat/hooks/useAgentSessionRuntime.ts:200`、`:437`；`src/pages/chat/agent_chat/index.tsx:1025`；状态结构在同目录 `store/index.state.ts:18`。

每条非终止事件都会执行 `renderCells`，重新投影消息并向 `HomeContext` 写入 `currentTasks`。这个 Context 同时承载会话列表、资源选择、文件树和抽屉状态。聊天侧栏、输入框和任务抽屉都直接订阅它，任务更新会触发这些消费者重新渲染；组件外层的 `memo` 无法阻止 Context 自身的更新传播。

```mermaid
flowchart LR
  E[SSE 事件] -->|renderCells| R[运行 Hook]
  R -->|更新 currentTasks| C[HomeContext]
  C -->|通知订阅者| B[聊天侧栏]
  C -->|通知订阅者| I[输入框]
  C -->|通知订阅者| D[任务抽屉]
```

图中展示当前订阅范围。输入框的订阅见 `src/components/agent-chat/Chat/ChatInputStandard.tsx:225`；任务抽屉见 `task-drawer/index.tsx:365`。这是源码可确定的更新传播关系，具体帧耗时和卡顿程度仍需 React Profiler 测量。

建议先按更新频率和使用范围拆开流式消息/任务、会话导航、资源选择与布局状态，让输入内容和拖拽等临时状态留在所属组件。可以复用已有状态工具提供按字段订阅，或使用较小的 Context。单独给整个 Provider 的 value 加 `useMemo`，仍会在 `currentTasks` 改变时通知所有消费者。[React 的 Context 语义](https://react.dev/reference/react/useContext)说明了这一传播机制。

**4. [P2] 写作和任务抽屉容器承担了过多独立职责。**

位置：`src/components/write/WriteContainer.tsx:533`、`:732`、`:848`、`:948`、`:1051`、`:1634`；`src/components/agent-chat/Chat/task-drawer/index.tsx:361`、`:1560`。

`WriteContainer.tsx` 共 1784 行，集中了路由恢复、快照轮询、任务创建、澄清与门禁响应、停止重试、下载和工作台呈现。任务抽屉共 3205 行，同时维护拖拽停靠、页签、文件加载、预览、下载和工具过程展示。问题在于这些职责拥有不同的状态和生命周期，却需要共同修改大容器；文件行数仅用于定位集中程度。

建议在现有文件体系中提取写作快照读取、任务命令，以及抽屉几何状态和文件预览控制。继续复用现有子组件和纯函数，容器负责组合状态与视图。每次围绕一种职责拆分，并验证原有交互。[React 的组件职责原则](https://react.dev/learn/thinking-in-react)支持这种分解。

**5. [P2] 共享会话逻辑归属在聊天组件和路由目录，形成反向依赖。**

位置：`src/services/agentSessionService.ts:10` 导入聊天组件目录的 `AgentSessionSseParser`；`src/components/write/useWriteConversation.ts:13` 复用聊天组件目录的 PublicCell 归并函数；`src/components/intelligent-review/ReviewHomeContainer.tsx:13` 复用聊天路由的初始状态。

这些代码已经由多个业务消费，目录归属仍把它们绑定到聊天界面或聊天路由。审验为复用资源抽屉，需要先构造整套聊天状态；调整聊天状态结构会牵动审验。它们属于已存在的维护耦合。

建议把已有 SSE 解析、PublicCell 状态归并和通用资源选择状态移到对应共享业务位置，保留原有函数与契约，让聊天、写作、审验都向共享逻辑依赖。此项是 Jarvis 对当前消费关系的架构判断；React 官方并未规定必须采用某一种目录树。

**6. [P2] 聊天页保留了没有消费者的尺寸状态和未清理的 Effect。**

位置：`src/pages/chat/agent_chat/index.tsx:222`、`:997`、`:1008`。

`chatWidth` 只有初始化和更新，页面没有读取它。ResizeObserver 每次尺寸变化仍会调用 setter，进而重新渲染页面并生成新的 Context value；Effect 没有返回 `observer.disconnect()`。scroll 监听在第一次滚动后自行移除，但组件卸载前尚未发生滚动时没有清理入口。

建议删除没有消费者的 `chatWidth` 与尺寸观察 Effect；确需保留的监听在 Effect 清理函数中成对注销。[React 的 Effect 生命周期](https://react.dev/reference/react/useEffect)要求在依赖变化和卸载时清理对应的外部订阅。

**7. [P2] React 正确性检查和构建错误检查被关闭。**

位置：`.eslintrc:45` 关闭 `react-hooks/rules-of-hooks`；`next.config.js:18`、`:37` 关闭 Strict Mode，`:95` 允许构建跳过 ESLint，`:98` 允许构建忽略 TypeScript 错误。`tsconfig.json:6` 的严格类型检查也未开启。

这使上述真实 Hook 顺序问题失去默认静态阻断，构建成功也不代表类型与 lint 检查通过。现有测试仍有价值；本轮没有核查团队 CI 或远端合入门禁是否另外执行这些检查。

建议先修正已确认问题并恢复 Hooks 规则，再对改动模块建立可执行的类型与 lint 检查，逐步收敛历史错误。Strict Mode 在开发环境分模块恢复，用于发现清理与重复执行问题。全仓严格类型检查可以单独安排迁移。

**验证范围与发现的计数。**

对基线中的 941 个 JS/TS 源文件做枚举，对其中 469 个检测到 Hook 调用的文件，使用仓库已安装的 ESLint 7.32.0、TypeScript parser 和 `react-hooks/rules-of-hooks` 做只读定向检查，共得到 48 条告警。检查读取固定提交的文本，不修改项目规则或源文件。

其中 4 条涉及三个组件中的条件式内置 Hook：`OutlinePreview.tsx:703`、`ChatbarHeader.tsx:36`、`:37` 和 `IdeaPanels.tsx:67`。本轮已复现的是 OutlinePreview 删除最后一章。其余 44 条来自 `useApiService`、`useCustomInfo` 的命名与调用约定：当前后者是纯配置解析，前者调用它组织请求方法，未使用 React 内置 Hook。建议按职责将普通工厂与配置函数正名，保留真实 Hook 的调用约束。48 是静态告警数量。

本轮未修改 DATGS 源码、运行全量产品测试或构建、启动业务服务、检查客户线上实例，也未测量首屏体积与真实页面帧耗时。现有动态加载、并行请求和取消处理已在相应源码中确认。

**建议的实施顺序。**

1. 稳定两套 QueryClient；修复大纲提前返回与 Hook 顺序；移除无用尺寸观察，补齐保留监听的清理。
2. 恢复 Hooks 正确性检查，明确改动模块的类型与 lint 验证入口。
3. 拆小聊天状态的订阅范围，用长会话、持续流式输出和工作区文件更新测量效果。
4. 按职责拆写作与抽屉控制逻辑，将已有共享会话与资源状态从页面目录移出。保持 URL、UI、请求与事件契约，逐项验证聊天发送/停止/恢复、文件预览下载、写作澄清门禁和审验恢复。

本报告列出的整改建议尚未实施或发布。多客户背景、已有配置整理的交付状态及行为保持要求见[项目架构记录](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md)。
