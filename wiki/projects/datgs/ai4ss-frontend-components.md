---
type: Design Draft
title: AI4SS 前端页面与组件约定
description: 本人决定停止 Figma 浏览器排查，改为提供导出原型；收到后据此校准页面、配色及组件包含关系
tags: [work, datgs, ai4ss, frontend, components]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a18048-6c27-7bf3-b916-114a3fc66fdb
    author: human:tang-shaokun
    title: 2026-10-28 跨对话工具后置调研，开始敲定前端，要求先搭页面并约定组件术语及包含关系
  - resource: ../../research/ai4ss/2026-10-27-product-logic/调研报告.md
    title: 白色 UI、10 月 27 日晚间会议及两种页面布局的来源核查
  - resource: frontend-architecture-and-variants.md
    title: DATGS 共用 Agent 会话与 AI4SS 应用界面的已确认边界
  - resource: https://www.figma.com/design/uIJn7NrVkd3WoHdadQ8bHW/2026%E5%8E%9F%E5%9E%8B%E5%9B%BE?node-id=24-109
    title: 2026-10-28 本人指定的原型基准，要求复制到自己的账号后调整配色并展示
  - resource: https://www.figma.com/design/Z1eJ6gUvgpMthyzPnCQ8FZ/2026%E5%8E%9F%E5%9E%8B%E5%9B%BE--Copy-?node-id=24-109
    title: 2026-10-28 本人已复制完成并提供的账号内副本；后续改用本人导出文件作为视觉依据
  - resource: https://react.dev/learn/thinking-in-react
    title: React 官方建议先拆组件层级、构建静态版本，再接入交互状态
---

# AI4SS 前端页面与组件约定

2026-10-28，本人明确开始敲定前端：先把页面初步建立，配色沿用，每个组件都要有方便交流的名称，并明确组件之间的包含关系。主控直接与本人讨论，后端 manager 继续已确认的接入。本文承接这些要求；以下具体组件名称、层级与面板组合是 Jarvis 的第一版建议，尚未逐项确认，也尚未构建产品页面。

## 首版反馈与本轮依据

2026-10-28，本人查看可点击组件示例后表示“不太像我想要的”，提供上述 Figma，要求复制到自己的账号，在副本调整配色并展示。后续布局应对照源稿校准；下文首版组件树和共享内容面板均保留为待修订建议，不能当作已确认设计。

本人再次指定重点阅读[设计师参与的 9 月 15 日会议](https://lawftech.feishu.cn/minutes/obcn2i69bl8i5x7ob1q2em4a)及[与陈泽的 10 月 27 日会议](https://lawftech.feishu.cn/minutes/obcnu9xb2p4c3j37ye365xak)。本轮重新取得两场逐字稿。前者在 00:15:06—00:18:26、01:12:20—01:15:27 明确区分空间资源底座与上层项目交互：空间资料打开时，上层面板收拢，露出资料预览；点击项目则切换项目。项目成果是项目交互中的临时查看层。首版将空间资料和项目成果都放进同一内容面板切换，遗漏了这一层级关系。后者在 00:11:12—00:13:16 确认滚动对话、旁侧子 Agent 任务视窗和两种文件视图，具体入口及像素位置仍须核对 Figma。

本人已复制完成并提供了[账号内副本](https://www.figma.com/design/Z1eJ6gUvgpMthyzPnCQ8FZ/2026%E5%8E%9F%E5%9E%8B%E5%9B%BE--Copy-?node-id=24-109)。浏览器访问过程中，代理与临时软件 WebGL 曾使文件工具栏加载，但尚未完成画布内容核对或修改配色；随后桌面退出，内置浏览器连接不可用，无界面 Chrome 请求又被站点拒绝。

2026-10-28，本人明确决定“别用这个 figma 了，我导出给你”。已停止浏览器排查并关闭本轮临时软件 WebGL 进程，未改动持久启动配置。后续以本人提供的导出原型和两场会议记录校准页面示例、配色及组件命名，不再将桌面登录或 Figma 登录作为继续讨论的前置条件。导出文件尚未收到；后端 manager 继续已确认的开发。

## 已确认依据

- 白色 UI 是此前确认的方向；本人本轮要求调整配色，后续按本人提供的导出原型呈现，具体色值和效果待看稿确认。首版临时色值未获确认。
- 空间首页进入项目工作页；项目内可以切换具体对话，五类研究任务首期共用交互，独立撰写后置。
- 项目共享 Sandbox；空间资料视图和项目文件视图各有职责。
- 项目页保留可展开的空间资源树，右侧按研究类别组织项目内对话；旁侧任务视窗承载子 Agent 执行。
- 会话运行和可组合的会话 UI 复用 DARPA，AI4SS 负责空间、项目、研究类别与整体页面布局。

来源及早晚方案差异见[白色 UI 使用导览](../../research/ai4ss/2026-10-27-product-logic/调研报告.md#页面切换后左右两侧分别是什么)；后端交互约定见[会话复用边界](frontend-architecture-and-variants.md#统一底层业务与界面边界2026-10-27)。

## 讨论与初建顺序

1. 先定两张页面的大区：应用框架、空间首页、项目工作页，以及主要区域的展开关系。
2. 用相同配色搭静态页面，接入代表性演示数据，让双方能指着具体区域讨论。
3. 顺着组件树逐层定名称、职责和交互；每项确认后在页面中落实，空态、运行中、停止和失败态随对应组件补齐。
4. 按后端已完成的接口逐项接入真实数据与运行行为。构建、登录、路由和依赖承载在产品代码落地前核对。

这种先拆组件层级、再做静态版本和交互的顺序与 [React 官方方法](https://react.dev/learn/thinking-in-react)一致。页面骨架提供共同参照，组件词汇随讨论维护在本页。

## 第一版包含关系

下图表达组件的归属；空间首页和项目工作页随路由切换，内容面板按需打开。

```text
应用框架 AI4SSAppShell
├─ 全局导航 GlobalNav
├─ 空间资源栏 SpaceResourcePanel
│  ├─ 空间切换器 SpaceSwitcher
│  └─ 空间资源树 SpaceResourceTree
└─ 页面主体
   ├─ 空间首页 SpaceHome
   │  ├─ 空间页头 SpaceHeader
   │  ├─ 研究概览 ResearchOverview
   │  ├─ 项目列表 ProjectList
   │  └─ 研究发起区 ProjectLauncher
   └─ 项目工作页 ProjectWorkspace
      ├─ 项目页头 ProjectHeader
      ├─ 主工作区 ProjectWorkArea
      │  ├─ 会话面板 ConversationPanel
      │  │  ├─ 消息流 MessageTimeline
      │  │  ├─ 待发送队列 PendingInputQueue
      │  │  ├─ 输入区 MessageComposer
      │  │  └─ 上下文用量 ContextUsageIndicator
      │  └─ 内容面板 ContentPanel
      │     ├─ 项目文件视图 ProjectFileView
      │     ├─ 文件预览 FilePreview
      │     └─ 任务视窗 AgentTaskPanel
      └─ 对话导航栏 ConversationNavigator
         ├─ 研究类别分组 ResearchCategoryGroup
         └─ 对话条目 ConversationItem
```

`ContentPanel` 的三个子视图建议共用一个可收起的区域，按当前查看对象切换；具体能否并排、打开后的宽度及小屏折叠顺序在布局确认时决定。研究概览里的知识网络、推荐内容等仅按已确认首期能力制作，名称不构成新增后端功能承诺。

## 交流名称与职责

| 交流名称 | 代码名（建议） | 父组件 | 包含什么、负责什么 |
| --- | --- | --- | --- |
| 应用框架 | `AI4SSAppShell` | 应用入口 | 全局导航、空间资源栏和当前页面；维持整体布局 |
| 空间资源栏 | `SpaceResourcePanel` | 应用框架 | 空间切换器、空间资源树；查看空间资料并进入项目 |
| 空间首页 | `SpaceHome` | 应用框架的页面主体 | 空间页头、研究概览、项目列表、研究发起区 |
| 研究发起区 | `ProjectLauncher` | 空间首页 | 研究类别、需求输入及附件选择；发起项目的具体时机待细化 |
| 项目工作页 | `ProjectWorkspace` | 应用框架的页面主体 | 项目页头、主工作区、右侧对话导航栏 |
| 会话面板 | `ConversationPanel` | 主工作区 | 消息流、待发送队列、输入区和用量展示；组合通用会话能力 |
| 消息流 | `MessageTimeline` | 会话面板 | 用户消息、Agent 回复、工具摘要、引用、交付及运行过程 |
| 输入区 | `MessageComposer` | 会话面板 | 编辑正文、选择附件和发送；运行中沿用已确认排队与引导行为 |
| 内容面板 | `ContentPanel` | 主工作区 | 承载当前打开的项目文件、预览或任务详情 |
| 项目文件视图 | `ProjectFileView` | 内容面板 | 当前项目的共享文件；目录中文名称另行确认 |
| 任务视窗 | `AgentTaskPanel` | 内容面板 | 子 Agent 的状态、过程和结果；直接输入权限仍待决定 |
| 对话导航栏 | `ConversationNavigator` | 项目工作页 | 按五类研究任务组织当前项目对话，选择和新建对话 |

“对话导航栏”负责找到一段研究对话；“任务视窗”负责查看这段对话启动的子 Agent。“空间资源树”和“项目文件视图”按各自归属展示资料。交流时优先使用这些完整名称。

表中代码名用于建立一一对应的词汇。接入已有共享组件时优先保留已有实现，在应用组合处对应本表；无需为每个交流名称额外新建包装组件。

## 首版布局建议，待源稿校准

建议项目工作页保留三个大区：左侧可收起的空间资源栏、中间主工作区、右侧对话导航栏。主工作区始终保留会话面板，查看文件或子任务时按需展开内容面板。这样能保持白色稿中项目对话列表的位置，并把新增文件与异步任务能力放进明确的查看区域。

收到本人导出的原型后，依据实际页面呈现调整稿，逐层确认组件名称、包含关系及展开行为。空间资料预览与项目成果查看的层级需要分别表达，原共享内容面板建议随源稿重新判断。按钮级文案、目录名、文件/任务是否并排以及细部样式随后按区域逐项讨论。
