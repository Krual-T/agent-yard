---
type: Technical Design
title: AI4SS 与共享对话能力的目标目录及迁移清单
description: 对照AI4SS引入前与迁入后的目录，记录PR1339移除顶层agent-conversation的情况，以及共享运行能力和定制客户端UI的最终实现
tags: [datgs, ai4ss, frontend, architecture, components]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:27:20+08:00"
sources:
  - resource: conversation://codex/01a19c40-083d-78b3-a1d2-2e9eaf1f76fe
    author: human:tang-shaokun
    title: 11月3日要求解释agent-conversation为何仍在，提供前后目录树、既有开发习惯及AI4SS和底层能力的具体改动清单
  - resource: git://datgs-frontend/77aec74536bd3a6bf8bc8d2bdea6d3ebe9120618
    title: AI4SS开始前的源码、工程组织及TypeScript 4.4.4声明
  - resource: git://datgs-frontend/f611aa8fa2682f4efab0ef51c3e9a60925056cd6
    title: PR1339第一阶段；当时仍保留顶层agent-conversation及两条运行路径
  - resource: git://datgs-frontend/8dbd958d1cfba16a49ce81c209a906b45c48317d
    title: 最终运行结构及复核修正；补齐跨客户端澄清恢复、普通Chat身份生命周期、晚到操作和原错误恢复
  - resource: git://datgs-frontend/2eb56827073a98202cad8f6ab558ba0058dbb042
    title: PR1339最终交付来源；更新最终验证及旧测试断言
  - resource: git://datgs-frontend/0c27bc41dad92995091eea283ccf68f1a4326837
    title: 11月3日按本人授权普通merge合入develop，并用于5000最新AI4SS构建和部署
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1339
    title: AI4SS与共享对话能力按既有Page及组件模式收敛的交付PR
  - resource: /semantic/entities/projects/datgs/2026-11-02-ai4ss-client-architecture.md
    title: 协议与业务差异、PR1339实施和验证结果
  - resource: /semantic/entities/projects/datgs/frontend-architecture-and-variants.md
    title: 本人明确的Page、组件组合、客户端UI定制、版本和复用约束
---

# AI4SS 与共享对话能力的目标目录及迁移清单

本文记录前后结构与最终实现。PR1339第一阶段`f611aa8f`只做职责整理；本人随后明确授权按最终目标修改，`9df0bda9`完成目录与主控制器收敛，`d3a37d4a`及`8dbd958d`补齐独立复核发现的旧契约。顶层`src/agent-conversation/`已删除，产品交付仍使用原PR1339。

目标是移除顶层`src/agent-conversation/`，把可用代码按项目既有的`pages`、`components`、组件内`hooks/runtime`、`services`、`types`、`utils`归位。AI4SS用Page组合自己的界面，普通DATGS保留自己的界面；两者共用对话状态与动作，必要协议差异由原有能力升级或兼容承接。共享核心是这些能力的合称，目前不新增核心产品名、独立包或一套顶层目录。

## 源码范围与项目原有习惯

设计时只读核查开发机`fayu-dev-tsk:/home/tsk/projects/datgs/datgs-frontend`的Git对象，对照AI4SS前`77aec745`、PR前`a7eb2884`及第一阶段`f611aa8f`。实施位于同机独立工作树`/home/tsk/projects/datgs/worktrees/datgs-frontend/ai4ss-client-architecture`、分支`user/tangshaokun/ai4ss-client-architecture`。共享检出的`.env.local`已有修改，未读取或改动。

项目原本采用Pages Router。`pages/chat/project_workspace/index.tsx`的`ProjectWorkspacePage`组合就近的`ProjectOverview`及`useProjectOverview`，请求和公共类型分别来自`services`及`types`。组件业务Hook可就近维护，共用Hook也可放在已有`components/agent-chat/hooks/`，无需把所有Hook强制迁到`src/hooks/`。

原会话组件已经提供定制方式：`ChatContainer.tsx`接收输入、空白页和`presentationAdapter`，`ChatShell.tsx`组合消息、输入和导航，`ChatComposerSlot.tsx`接收`ChatInputComponent`。此次沿用这种组件替换及状态/动作传递方式。

以下目录树均只列相关部分；省略项不表示删除。

## 1. AI4SS引入前：77aec745

```text
src/
├── pages/chat/
│   ├── agent_chat/index.tsx
│   └── project_workspace/
│       ├── index.tsx
│       ├── ProjectOverview.tsx
│       └── useProjectOverview.ts
├── components/agent-chat/
│   ├── Chat/
│   │   ├── ChatContainer.tsx
│   │   ├── ChatInputStandard.tsx、ChatInputCustom.tsx、…
│   │   ├── ChatMessage.tsx
│   │   ├── presentation.ts
│   │   ├── components/ChatShell.tsx、ChatComposerSlot.tsx、ChatMessageList.tsx
│   │   ├── hooks/useAgentSessionRuntime.ts
│   │   └── runtime/publicCells.ts、agentSessionSse.ts、agentSessionRuntime.helpers.ts、…
│   └── hooks/useHomeContext.ts
├── services/
│   ├── agentSessionService.ts
│   ├── agentSessionAttachmentService.ts
│   ├── projectApiService.ts
│   └── apiRequest.ts
├── types/agentSession.ts、project.ts、…
└── utils/…
```

服务、公共类型按工程层次组织；组件自己的Hook、状态和展示辅助函数就近组织。此时没有`src/agent-conversation/`，也没有AI4SS业务组件。

## 2. AI4SS此前怎样加入：a7eb2884

10月28日`df4f1ffc`先增加很小的`pages/ai4ss/index.tsx`，当时就使用`AI4SSPage`。同日`29fdd8d3`成套迁入共享Agent会话实现，形成顶层`agent-conversation`。后续加入研究空间、项目文件、界面及身份隔离等功能，PR1339之前的相关结构为：

```text
src/
├── pages/ai4ss/index.tsx                 # 挂载AI4SSApp与Toaster
├── components/
│   ├── agent-chat/…                     # 原客户端及原运行Hook继续使用
│   └── ai4ss/
│       ├── AI4SSApp.tsx                 # 页面状态、布局、动画和组合
│       ├── SpaceHome.tsx、SpaceWorkspace.tsx、ResearchLauncher.tsx、…
│       ├── useResearchSpace.ts
│       ├── research.ts                  # 研究请求及类型也放在组件目录
│       ├── space-knowledge.ts           # 知识库请求
│       ├── project-workspace/…
│       └── ai4ss.module.css
├── agent-conversation/                 # 成套迁入，内部自带各个工程层次
│   ├── conversation-panel.tsx           # 研究对话布局和文案
│   ├── components/
│   │   ├── agent-chat/…                 # MessageList、输入、工具、子任务、文件Reader
│   │   ├── document-reader/…
│   │   └── ui/…
│   ├── hooks/use-agent-chat.ts、use-chat-input.ts、…
│   ├── lib/
│   │   ├── agent/api.ts、types.ts、protocol.ts、history.ts、…
│   │   └── auth.ts、api.ts、utils.ts、uuid.ts、…
│   ├── index.ts
│   └── __tests__/…、vitest.config.ts
├── services/agentSessionService.ts、apiRequest.ts、…
└── types/agentSession.ts、…
```

由此出现两条运行链：普通DATGS调用原`useAgentSessionRuntime → agentSessionService`，AI4SS调用`useAgentChat → agent-conversation/lib/agent/api`。其中既有必要的快照、队列、事件与命令升级，也有重复HTTP、SSE、类型和工程入口。迁入现有实现本身有复用价值，接入后的组织方式还需要适应宿主。

## 3. PR1339第一阶段：f611aa8f

| 已有文件 | PR1339的实际结果 |
| --- | --- |
| `components/ai4ss/AI4SSApp.tsx` | 删除该入口文件，页面组合进入`pages/ai4ss/index.tsx`的`AI4SSPage` |
| `agent-conversation/conversation-panel.tsx` | 移为`components/ai4ss/ResearchConversation.tsx`，组合公开Hook和组件 |
| `components/ai4ss/research.ts`、`space-knowledge.ts` | 网络操作进入`services/ai4ssResearchService.ts`、`ai4ssKnowledgeService.ts`，研究类型进入`types/ai4ss.ts` |
| 新旧HTTP及SSE | 共用`services/apiRequest.ts`和`utils/sse.ts`，保留原契约的响应解包与EOF行为 |
| `agent-conversation`内其他组件、Hook、API、类型 | 大部分仍在原目录；增加公开导出，没有完成按宿主目录归位 |
| 两个运行Hook | 两者仍独立运行；没有完成共同状态和动作的接管 |

该提交属于阶段性整理，结果见原分析报告。后续最终实现另以`9df0bda9`和`d3a37d4a`及本轮验证为依据。

## 4. 最终目录：已落实

下面给出确定的职责去向。新增的具体文件名用于落实迁移；原业务文件和样式继续使用。

```text
src/
├── pages/
│   ├── ai4ss/index.tsx                         # AI4SSPage：组合AI4SS页面
│   └── chat/agent_chat/index.tsx               # 原客户端页面
├── components/
│   ├── ai4ss/                                 # AI4SS独有展示和研究业务组合
│   │   ├── ResearchConversation.tsx            # 持有一次共享控制器，组合对话UI
│   │   ├── SpaceHome.tsx、SpaceWorkspace.tsx
│   │   ├── ResearchLauncher.tsx、ResearchSearchControl.tsx
│   │   ├── SpaceKnowledge.tsx、SpaceDocumentPreview.tsx
│   │   ├── SpaceSelector.tsx、ProjectSelector.tsx、ConversationNavigator.tsx、…
│   │   ├── useResearchSpace.ts                 # 研究创建、选择、缓存等业务流程
│   │   ├── project-workspace/…                 # 按项目保留文件页签及界面状态
│   │   └── ai4ss.module.css                    # 保留原样式及动画效果
│   ├── agent-chat/
│   │   ├── Chat/                              # 原客户端UI，保留外观及展示投影
│   │   │   ├── ChatContainer.tsx               # 组合共享运行能力与原客户业务
│   │   │   ├── ChatMessage.tsx、ChatInputStandard.tsx、…
│   │   │   ├── components/ChatShell.tsx、ChatComposerSlot.tsx、…
│   │   │   ├── hooks/useChatSession.ts         # 原客户配置、路由、通知与业务适配
│   │   │   ├── runtime/publicCells.ts         # 原消息展示投影，不持有时间线
│   │   │   └── presentation.ts、chatRuntime.helpers.ts、…
│   │   ├── Conversation/                      # 迁入的可组合UI，保留当前AI4SS外观
│   │   │   ├── MessageList.tsx、ConversationInput.tsx、ChatComposer.tsx
│   │   │   ├── ConversationViewport.tsx、ClarificationCard.tsx、MessageDelivery.tsx
│   │   │   ├── SubagentPanel.tsx、WorkspaceFileReader.tsx、…
│   │   │   └── ToolDisplayContext.tsx、toolPresentation.ts、toolPresenter.ts、…
│   │   ├── hooks/                             # 既有目录，提升为两类UI共用
│   │   │   ├── useAgentSessionRuntime.ts       # 一个公共会话状态/动作入口
│   │   │   ├── useChatInput.ts
│   │   │   ├── useHistoryPagination.ts、useSubagentHistory.ts
│   │   │   └── useConversationScroll.ts、…
│   │   └── runtime/                           # 按契约归并原、新运行纯函数
│   │       ├── agentSessionEvents.ts          # 事件归并、快照、必要协议分支
│   │       ├── agentSessionHistory.ts         # 历史与实时结果合并
│   │       ├── eventRecovery.ts、agentDirectory.ts、…
│   ├── document-reader/…                      # 迁入阅读组件，保持资源契约
│   ├── ui/…                                   # 迁入的Radix视图，保留当前样式
│   └── knowledge/…                            # 按展示职责归入既有知识组件目录
├── services/
│   ├── apiRequest.ts                          # 共用HTTP、错误和鉴权请求头
│   ├── agentSessionService.ts                 # 扩展既有会话API，保留原导出契约
│   ├── agentSessionAttachmentService.ts       # 原上传会话+已建线程附件能力
│   ├── agentWorkspaceService.ts               # 归入目录、文件内容、预览及下载API
│   ├── chatApiService.ts                      # 旧文件导出调用共同实现，保留原约定
│   ├── ai4ssResearchService.ts                # 研究空间、项目、任务请求
│   └── ai4ssKnowledgeService.ts               # AI4SS资料请求
├── types/
│   ├── agentSession.ts                        # 公共会话状态、配置、动作与版本事件
│   ├── agentWorkspace.ts                      # 文件资源类型
│   ├── knowledgeDocument.ts                   # 原知识资料展示类型
│   └── ai4ss.ts                               # 研究业务类型
├── utils/
│   ├── sse.ts                                 # 一份SSE分帧
│   ├── agentSessionAuth.ts                    # 归入身份观察/代次检查的纯工具
│   ├── workspaceLinks.ts                      # 文件路径及相对链接解析
│   └── cn.ts、…                               # 复用既有工具
└── hooks/useAuthIdentity.ts                    # 从身份模块分离现有React Hook
```

迁入阅读器、Radix视图与原Arco/Less组件有实际外观和资源契约差异，因此本轮保留各自视图。`lib/api.ts`当前主要定义知识资料展示类型，不另造网络层：类型归入既有知识类型或`types/ai4ss.ts`的对应部分；通用知识展示组件归入`components/knowledge/`。推理块、图标及其纯展示辅助函数分别随对话或阅读组件归位，缓存随所属资源服务归位。测试随组件/Hook或既有`tests/`入口移动，清除旧目录、别名、测试配置和脚本中的引用。

## 5. 具体迁移、升级和删除

| 当前来源 | 目标位置及处理 |
| --- | --- |
| `agent-conversation/components/agent-chat/` | 迁入`components/agent-chat/Conversation/`，保持DOM、样式、动画与默认交互；公开组件及其Props，便于应用组合和替换 |
| `agent-conversation/hooks/use-agent-chat.ts`与`Chat/hooks/useAgentSessionRuntime.ts` | 复用两者适用代码，形成`components/agent-chat/hooks/useAgentSessionRuntime.ts`。原Hook中的路由、客户配置选择、homeDispatch及通知回到原`ChatContainer`和已有helper，运行状态和订阅统一持有 |
| 迁入的输入、分页、子任务及滚动Hook | 按原职责迁入`components/agent-chat/hooks/`；滚动和输入草稿是视图状态，不与运行状态强行合并 |
| `lib/agent/protocol.ts`、`history.ts`与原`Chat/runtime/publicCells.ts`等 | 事件及历史处理归并到共享`runtime`；复用相同的Cell标识、修订及历史处理，保留必要版本分支。保留审验、写作调用者的签名、`source_thread_id`及多线程历史语义，同步更新导入。原UI的`projectPublicCellsToMessages`等展示转换继续就近维护和复用，只读取公共状态，不另存运行时间线 |
| `lib/agent/api.ts` | 会话API扩展`agentSessionService.ts`；附件扩展`agentSessionAttachmentService.ts`；文件API进入`agentWorkspaceService.ts`。相同请求及错误处理复用`apiRequest.ts`，去掉迁入的重复请求入口 |
| `services/chatApiService.ts`中的`getWorkspaceFile`、`downloadWorkspaceFile`、`getWorkspaceTree` | 相同资源操作调用`agentWorkspaceService`共同实现，保留既有导出、空值/布尔返回、取消信号、格式参数和通知方式。迁入Reader所需身份检查、版本缓存、Content-Disposition及内容读取继续有效；不同约定的读取保留明确边界 |
| `lib/agent/types.ts`、`lib/api.ts`等 | 按会话、文件、研究/知识职责进入`types/`。字段和行为相同者复用同一类型，不兼容的网络载荷使用明确的版本类型并转换到公共状态，保留原消费者契约 |
| `lib/auth.ts` | 纯身份能力进入`utils/agentSessionAuth.ts`；现有React身份Hook进入`hooks/useAuthIdentity.ts`；请求头的处理继续使用已有`apiRequest`能力 |
| `lib/utils.ts`、`uuid.ts`、文件缓存和路径工具 | `cn`对照复用既有`utils/cn.ts`，UUID复用项目已有`uuid`依赖；文件缓存进入所属服务，路径工具进入`utils/workspaceLinks.ts`。先核对行为，再删重复实现 |
| `pages/ai4ss/index.tsx`、`ResearchConversation.tsx`、原`ChatContainer.tsx` | 两个客户端都调用同一公共运行入口；各自选择UI、文案、路由和业务配置，不在核心内按客户号判断布局 |
| `agent-conversation/index.ts`及顶层目录 | 所有调用者改到上述实际模块入口；归位、能力接管及回归完成后删除，避免留下同名空壳继续维护两套工程层次 |

实施先验证目录归位后的行为，再完成运行能力和调用者收敛，以最终来源提交为交付依据。最终只保留一个公共主控制器，真实协议的不同处理继续存在。原运行Hook承载的配置、上传、取消及恢复语义由公共能力与应用适配共同承接。

## 6. v1/v2与客户端UI分别怎样演进

**运行层承接协议，组件层决定外观。** `presentation_version`保存在会话配置中；事件订阅范围还受接口契约影响，不能简单把原目录认定为v1、迁入目录认定为v2。迁入`useAgentChat`本身也支持v1。

| 变化 | 修改位置与保留行为 |
| --- | --- |
| 增加`context_usage`、`turn_state`、`inputs_changed`与线程快照 | 扩展`types/agentSession.ts`、`agentSessionService.ts`、共享`runtime`和主Hook。保留线程快照、轮次状态、输入队列和实时/历史一致性 |
| 轮次流与线程流 | 应用组合向公共Hook显式传入现有订阅方式`revision`或`thread`；会话保存的`presentation_version`继续决定对应载荷及版本行为。服务及共享运行逻辑据此处理订阅范围、游标和恢复；旧thread/turn/revision过滤不能直接用于线程快照流 |
| 发送、重发和停止 | 原配置快照保留`kb_list`、`qt_list`、数据集、外部Agent、模型等字段；原附件保留`upload_session_id`。公共控制器提供revision取消、revision暂停和线程取消等含义明确的动作；原`ChatContainer`绑定revision取消，`ResearchConversation`对历史v1绑定暂停、对v2绑定线程取消，并保留各自继续/重试行为 |
| 新增客户端或改AI4SS外观 | 新增/修改对应Page和客户端组件，调用共享Hook，选择默认视图或传入替换组件。核心无需加入客户布局分支 |
| 改输入、澄清或消息样式 | 复用已有Composer及工具View替换方式，补齐消息视图、澄清面板、输入队列的实际替换边界；替换组件接收现成状态和动作，不承担订阅与命令重试 |
| 新工具展示 | 沿用已有Presenter/View注册及View覆盖入口；解析与结构化语义共用，客户按需替换View，不增加第二套注册框架 |

原`ChatContainer`继续复用现有配置helper、URL helper和展示投影。它接收公共控制器的状态，按原格式投影成消息，向既有`ChatShell`传递状态与动作；其中不再另建主订阅或维护第二份运行时间线。AI4SS的`ResearchConversation`也只创建一次公共控制器，把它传给所组合的消息、输入和工具组件。

原`publicCells`还有`useReviewTaskRuntime`、`useReviewCopilot`、`ReviewAgentProcess`及`write/adapters/articleAnchor`等调用者，分别消费事件归并、子线程历史及`RuntimePublicCell`。归并时保留线程来源和revision语义，不能用单线程时间线直接替换多线程历史。审验业务Hook继续承担自身工作流，本次不强制接管其业务状态。

AI4SS首条消息的业务顺序仍为：`ResearchLauncher → useResearchSpace → ai4ssResearchService`先取得项目和任务，再调用共同`agentSessionService`发送；获得线程后挂载对话组件并订阅。发送结果未知时复用原消息ID查询/重试，不为了统一Hook而在创建流程中新增临时控制器。

运行Hook只持有会话运行事实及命令进行状态；会话列表选择、URL同步、客户配置选择、通知方式及AI4SS项目状态由应用拥有。服务复用原身份检查，身份或会话切换后的迟到结果不得回写新会话；子Agent历史按既有行为独立读取，不等同于重复创建根会话控制器。

## 7. 完成条件

1. `src/agent-conversation/`及其运行时、别名和测试入口引用清零；迁入能力均能在项目既有目录找到。
2. AI4SS和原DATGS各有自己的Page及UI，共同使用一个主会话状态/动作入口；使用各自UI时不复制事件归并、历史恢复或发送逻辑。通过两个实际消费者验证该路径。
3. v1历史、旧轮次订阅与取消、v2快照与队列、配置和会话创建前附件均通过受影响行为回归。订阅、游标、恢复与动作能够等价替代后，再移除原分支；原URL、消息ID、revision和未知结果恢复保持原语义。审验、写作的公共事件/历史调用及原文件读取、轮询、下载也完成对应回归。
4. 允许应用替换消息、输入和工具展示，替换UI后仍由同一控制器执行动作；应用A定制界面不会改变应用B的默认界面。默认组件原DOM和视觉行为保持，并做同尺寸截图对照。
5. 使用AI4SS开始前确认的TypeScript 4.4.4；沿用Pages Router、React18与Next13。现有依赖声明兼容处理保留，构建、专项类型、组件及协议回归通过；存量基线失败单独报告。

目录归位及运行归并后已重新验证，并按最终来源更新PR1339；第一阶段测试与截图不自动覆盖后续修改。随后本人授权合入并重启5000，已完成，实际运行版本及环境核验以[当前部署记录](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)为准。

## 独立审阅

2026年11月3日，独立技术设计审阅者先核对设计的三个固定源码版本，补齐订阅方式与停止动作、审验/写作消费者和旧文件API接入后通过方案复审。实施复核针对`9df0bda9`发现等待澄清退出后的历史恢复、普通Chat换身份后的生命周期两项遗漏，以及一处说明承诺过宽；`d3a37d4a`修复并补充行为回归。后续`8dbd958d`隔离旧发送、澄清、停止和分组保存的晚到副作用，修正共享`AgentApiError`在旧适配层的提示及历史恢复，完成定向复审，结论为通过。审阅只读代码和测试源码，不替代产品测试、PR评审或部署验收。

## 最终验证与交付边界

- 公共会话及旧文件接口兼容：20个测试文件、223项通过。实际原Chat与AI4SS消费者覆盖配置、上传会话、旧URL、revision取消/重发、未知提交结果重试、跨身份在途响应及组件替换；`revision_conflict`通过真实共享服务与旧适配层验证提示及重新读取历史。
- AI4SS页面147项、Reader组件14项通过；TypeScript 4.4.4的AI4SS与客户配置检查通过。原版本依据`77aec745:package.json`确认，未用当前lock推断。
- 独立复核修正后的AI4SS、DATGS两套生产构建均通过；共享能力测试与类型检查针对同一最终代码，最后一次提交仅更新说明及旧源码匹配测试中的依赖数组断言。
- 22个客户配置与`develop@a7eb2884`一致；CSS、Less和主题文件没有改动。在浏览器、数据和交互相同、截图尺寸均为1694×828的条件下，首页、项目、文件预览、工具/澄清四场景像素差异均为0；该界面对照来源为`9df0bda9`，后续修正仅涉及原客户端兼容及说明。
- 扩大旧客户端、审验及写作回归：1570项中1521项通过、49项失败；基线1567项中1517项通过、50项失败，当前失败均已存在于基线。写作专项43条类型诊断与基线一致。Next沿用跳过全仓类型检查的既有构建配置，专项通过不代表全仓类型检查通过。

最终交付来源为`2eb56827073a98202cad8f6ab558ba0058dbb042`，目标为`develop@a7eb2884b001a5e06435e3291d6c0fa583092018`。随后本人授权合入，普通merge产生`0c27bc41dad92995091eea283ccf68f1a4326837`，合并树与最终来源一致，云效确认PR1339为`MERGED`。5000已按最新develop重新构建并重启，详情见[当前部署](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。测试及界面对照使用HTTP/SSE fixture，真实模型和后端长任务不在本次验收范围。

## 11月3日合入与环境清理

本人同时授权用yx清理远端`user/tangshaokun/`分支和开发机闲置worktree。逐项核对分支头、长期分支包含关系、保护标记与开放PR后，通过yx删除已交付的前端29个、后端56个分支；回查前端该前缀为0、后端保留19个。后端这19个尚未被develop、main或现有长期客户分支包含，保留原引用，不将其自动视为废弃。

回收了已进入develop的前端`nanwang-direct-writing`和本轮`ai4ss-architecture-release`两个工作树，并清理前者绑定的三个已退出前端/构建容器；未删除卷，Git本地分支和提交保留。其余注册工作树如下：

| 保留工作树（相对`datgs/worktrees/`） | 原因 |
| --- | --- |
| `datgs-frontend/agent-conversation-page-flow` | 含未进入长期分支的提交，4178夹具进程仍运行 |
| `datgs-backend/agent-input-control` | 含未确认交付的本地提交 |
| `datgs-backend/agent-runtime-todos` | 含未确认交付的本地提交 |
| `datgs-backend/nanwang-direct-writing` | 未合入的来源、运行配置与沙箱数据仍保留，并有运行中容器绑定 |

逐分支操作清单、保留原因和最终回查保存在开发机本轮部署目录的`branch-cleanup.json`、`worktree-cleanup.json`、`cleanup-verified.json`，部署目录由[当前部署记录](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)统一维护。本轮未修改或重启5006。
