---
type: Research Report
title: AI4SS 前端结构、重复实现与组件边界分析
description: 只读核查两套会话客户端、共享组件入口及研究业务归属，建议基于现有迁入代码统一核心并让AI4SS组合展示
tags: [datgs, ai4ss, frontend, architecture, components]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a19c40-083d-78b3-a1d2-2e9eaf1f76fe
    author: human:tang-shaokun
    title: 要求分析AI4SS与现有客户端的设计差异和重复实现，明确采用组件设计模式、AI4SS负责展示、底层共享一套尚未命名的核心
  - resource: git://datgs-frontend/9b9caa41e20ea133c1d43d2d5eed540e8384160c
    title: Fayu开发机共享检出的已提交源码，本轮分析基线
  - resource: git://darpa_fullstack/f7f211ef8a2db8fb0342e98b4724b9a7d1286e23
    title: 对照DARPA的AgentChatPage、useChatWorkspace与WorkspacePanel
  - resource: ../../projects/datgs/frontend-architecture-and-variants.md
    title: 用户已确认的共享范围、DARPA独立维护和既有客户行为要求
  - resource: https://react.dev/learn/reusing-logic-with-custom-hooks
    title: React官方关于Hook逻辑复用与独立状态实例的说明
  - resource: https://martinfowler.com/eaaDev/SeparatedPresentation.html
    title: 展示逻辑与领域逻辑分离及依赖方向
---

# AI4SS 前端结构、重复实现与组件边界分析

当前代码已经具备可复用的会话与文件能力，但普通DATGS和AI4SS分别使用两套会话客户端。AI4SS依赖的共享入口又包含研究文案和固定页面组合，组件公开边界尚不完整。建议以已经迁入的代码为基础统一会话能力，将研究业务与界面组合分开维护，让AI4SS展示目录负责布局、主题和交互呈现。

2026年11月2日，用户明确要求采用组件设计模式，AI4SS负责展示，底层共用一套核心；核心名称尚未确定。本报告中的模块组织和调整方案是Jarvis的建议，尚未实施。

## 核查范围

源码从开发机`fayu-dev-tsk`只读取得：

- DATGS：`/home/tsk/projects/datgs/datgs-frontend`，`develop@9b9caa41e20ea133c1d43d2d5eed540e8384160c`。
- DARPA：`/home/tsk/projects/darpa_fullstack`，`f7f211ef8a2db8fb0342e98b4724b9a7d1286e23`，前端位于`frontend/`。

DATGS本机远端跟踪引用为`origin/develop@930875a954a41e8b386562b8e68e01e8f5730f5c`，与共享检出的差异位于登录、审验及其测试等文件，本轮分析的AI4SS与会话客户端文件无差异。没有联网刷新远端引用，不将该引用描述为服务器最新版本。共享检出的`.env.local`有既有修改，本轮未读取或修改其内容。

检查覆盖AI4SS页面、研究创建与管理、项目文件工作区、共享会话控制器、HTTP/SSE、身份和公开组件，以及旧DATGS和DARPA的对应入口。没有运行产品测试、构建或真实研究任务；下列结论来自源码调用关系。

后文`src/`路径相对DATGS仓库；`frontend/`路径相对DARPA仓库。行号对应上述基线。

## 当前代码怎样运行

```mermaid
flowchart TB
  OldUI[普通DATGS聊天界面] -->|调用| OldRuntime[useAgentSessionRuntime]
  OldRuntime -->|请求与订阅| OldAPI[agentSessionService / apiRequest]
  App[AI4SSApp] -->|业务操作| Research[useResearchSpace / research.ts]
  App -->|挂载| Panel[ConversationPanel]
  Panel -->|创建一次| Runtime[useAgentChat / useChatInput]
  Runtime -->|请求与订阅| API[agent-conversation/lib/agent/api]
  Research -->|创建空间项目任务| Backend[现有后端]
  Research -->|首条消息复用| API
  App -->|组合| Files[ProjectWorkspace]
  Files -->|复用树、路径解析和Reader| API
  OldAPI -->|HTTP和SSE| Backend
  API -->|HTTP和SSE| Backend
```

图中两条会话运行链同时存在；AI4SS的项目、对话、文件之间已经有实际复用。

AI4SS入口为`src/pages/ai4ss/index.tsx:4`，挂载`AI4SSApp`和Toaster。`AI4SSApp.tsx:28`按身份代次重建页面；`:33`创建稳定、随身份隔离的QueryClient；`:40`组合研究业务、文件工作区和两个动画场景。

发起研究时，`useResearchSpace.ts:319`校验空间和任务类别，依次创建或复用项目、任务，再于`:402`调用共享`sendAgentMessage`。成功后选择返回的任务ID并进入项目。当前对话通过`AI4SSApp.tsx:294`传给`ConversationPanel`，由`conversation-panel.tsx:42`创建会话控制器；消息、输入、历史和子任务共用这次创建的状态。

项目文件通过`ProjectWorkspace.tsx:14`组合核心的目录、路径查找、下载和`WorkspaceFileReader`。控制器维护按项目保存的已打开文件和目录状态。AI4SS与DARPA的工作区生命周期确有差异：DARPA的`use-chat-workspace.ts:17`在切换线程时重置面板，AI4SS要求同一项目切换对话时保留文件。因此AI4SS保留独立的项目工作区视图和项目选择状态有明确用途。

## 重复实现与已有复用

| 对象 | 源码依据 | 判断与处理建议 |
| --- | --- | --- |
| 两套会话运行控制器 | `components/agent-chat/Chat/hooks/useAgentSessionRuntime.ts:142`与`agent-conversation/hooks/use-agent-chat.ts:75`；旧`ChatContainer.tsx:214`和新`conversation-panel.tsx:42`分别调用 | 两边独立处理历史、订阅、发送和恢复，构成长期重复维护。以迁入模块承接统一能力，旧页面保留自己的展示投影和客户规则 |
| 两套HTTP请求及错误类型 | `services/apiRequest.ts:20,73,90`与`agent-conversation/lib/agent/api.ts:30,51,71` | 相同的基础职责有两份实现。沿现有`apiRequest`合并基础请求与错误读取，保留新增的身份检查、Retry-After、校验错误、FormData和下载要求；按业务协议保留各自的响应解包 |
| 两套SSE帧解析器 | `components/agent-chat/Chat/runtime/agentSessionSse.ts:28`与`agent-conversation/lib/agent/protocol.ts:44` | 字段与帧解析重复，行为已经有差异：旧`finish`会处理末尾未以空行结束的内容，新`finish`清理未完成帧。合并需要覆盖已有消费者和结束语义；事件版本解码继续按协议处理 |
| 文件读取、下载与路径解析 | `components/ai4ss/project-workspace/ProjectWorkspace.tsx:2`至`:30`直接使用共享实现 | 已经复用。项目文件页签和连体侧栏属于实际界面需求，保留其展示逻辑 |
| 身份与请求头 | `components/ai4ss/useAuthSession.ts:2`包装`agent-conversation/lib/auth.ts`；后者`:1,82`使用`buildAgentSessionRequestHeaders` | 已经共用身份；token与platform请求头也复用DATGS既有入口。身份观察模块属于宿主公共能力，建议整理其公开归属，继续保留当前身份隔离机制 |
| 项目文件类型 | `project-workspace/state.ts:3`与`agent-conversation/lib/agent/types.ts:311`重复声明相同文件字段 | 可以用共享类型限定`type: 'file'`，减少字段维护。项目页签状态继续归项目工作区 |
| 研究空间和任务管理 | `components/ai4ss/research.ts:103`与`useResearchSpace.ts:20,319` | 这部分承载真实研究业务，包括版本检查、创建结果未知和资源范围。应独立于视图目录维护，继续复用现有实现 |

两套基础组件和阅读器也存在于旧DATGS与迁入模块中。当前有Arco/Less和Radix/Tailwind两种界面体系，阅读器的资源来源也有差别；本轮不据此要求全面替换旧组件。统一会话、身份和资源接口后，分别按实际格式支持和调用者合并实现。

## 组件边界具体缺在哪里

**共享入口主要暴露整块面板。** `agent-conversation/index.ts:1`至`:17`导出`ConversationPanel`、文件Reader、类型及资源函数，内部已有的`useAgentChat`、`useChatInput`、`MessageList`、`ConversationInput`、`SubagentPanel`和工具展示扩展接口未成为公开组合入口。应用因此依赖深层路径，例如`ProjectWorkspace.tsx:2`、`SpaceDocumentPreview.tsx:3`和`useResearchSpace.ts:5`。

DARPA的`frontend/components/agent-chat/agent-chat-page.tsx:27`已提供Sidebar、MessageList、Composer及工具展示替换接口。DATGS旧`ChatContainer.tsx:67`也支持输入、空白页和`presentationAdapter`。迁入代码保留了内部组件，新的`ConversationPanel`主要提供文件和状态回调、输入附加控制，公开组合能力有所收缩。

**共享模块混入应用文案、客户判断和通知。** `conversation-panel.tsx:55,100,112,137`固定“研究助手”“研究对话”“开始研究”等呈现；`conversation-input.tsx:40`直接按`NEXT_PUBLIC_CUSTOM === "ai4ss"`决定澄清面板是否提供停止操作；`use-agent-chat.ts:4,69`和`use-history-pagination.ts:67`直接调用Sonner。应用切换文案、澄清操作或错误呈现方式时需要修改共享模块。

展示组件负责应用文案；澄清停止动作通过可选回调传入，AI4SS保持当前不传入的行为，其他消费者按现状传入。主Hook和历史分页Hook的原通知出口统一通过应用提供的`onError({ threadId, message })`报告，继续核对发起身份及会话归属；应用调用现有Sonner或Arco。现有`commandError`保留输入区错误用途。主Hook返回的`error`目前仅来自该字段（`:966`），加载、订阅和上传的部分失败依赖通知回报，因此移动通知代码时必须覆盖这些出口。

**页面在同步会话派生状态。** `AI4SSApp.tsx:56`至`:57`维护`workspaceVersions`和`threadStates`，通过`:151`至`:159`接收面板回调；项目文件和会话导航再消费它们。这些副本各有用途：文件代次按项目保留，线程状态用于任务列表。当前仍然只有一个会话控制器。调整时让当前会话状态直接来自同一控制器，项目保留策略和其他线程的摘要缓存继续由对应模块维护。

## 建议采用的组件组织

“AI4SS负责展示”可以落实为：AI4SS视图目录组合共享组件并维护局部交互；研究模块负责空间、项目、任务和资源范围；共享会话模块负责Agent运行、事件、历史和文件接口。研究业务仍有自己的职责归属，应用无关的会话核心保持通用。

```mermaid
flowchart TB
  AI[AI4SS展示：布局、主题、动画] -->|组合| UI[共享消息、输入、工具和阅读组件]
  Legacy[既有DATGS组件与展示投影] -->|读取公共状态、调用动作| C[共享会话控制器]
  AI -->|发起研究与管理资源| R[研究业务模块]
  UI -->|读取状态、调用动作| C
  R -->|创建任务后发送首条消息| CAPI[共享会话API]
  C -->|执行请求与恢复| CAPI
  CAPI -->|使用| H[宿主身份与HTTP服务]
  R -->|使用| H
```

图表示目标依赖方向；既有DATGS接入是建议，当前仍运行原控制器并保留自己的组件。两个展示界面使用相同运行实现，各自当前会话拥有独立运行实例。

组件设计采用已有Hook控制状态、视图组件接收状态与动作、应用组合视图的方式。共享运行逻辑保持单一实现，每个当前会话容器只创建一次控制器。消息、输入、子任务、文件刷新使用同一份状态和动作。React官方说明每次调用自定义Hook都会创建独立状态与Effect，因此多个子组件各自调用`useAgentChat`会分别创建运行状态和订阅。[React说明](https://react.dev/learn/reusing-logic-with-custom-hooks)

当前主要消费者能在同一个应用容器中直接组合，公开现有Hook、类型和组件即可完成状态传递。深层组件确需跨层共享时再使用Context；本次建议不新增状态容器、注册框架或独立包。展示对领域保持单向依赖，与[Separated Presentation](https://martinfowler.com/eaaDev/SeparatedPresentation.html)的原则一致。

### 沿现有对象调整

| 现有对象 | 调整后的归属与用法 |
| --- | --- |
| `src/agent-conversation/` | 继续作为已存在的共享会话模块；核心最终命名由用户决定，本报告不发起目录或包重命名 |
| `useAgentChat`、`useChatInput`、协议与历史纯函数 | 保留主体实现，公开受控会话用法与必要类型；接收应用组装的配置和上传上下文，提供明确的暂停与取消操作；主Hook和历史Hook通过应用错误回调报告原通知，应用负责URL和通知组件 |
| `MessageList`、`ConversationInput`、工具与子任务组件 | 公开现有组件和实际需要的展示扩展接口，应用直接组合；组合面板实际使用的`ConversationViewport`、`ToolDisplayProvider`、`SubagentWorkspace`、目录选择器与相关类型一并提供公开入口 |
| `ConversationPanel` | 其中的研究文案、应用布局与任务面板组合进入AI4SS展示目录；使用上层创建的共享控制器，保持一次实例 |
| `research.ts`、`useResearchSpace.ts`、`space-knowledge.ts` | 从视图目录归入研究业务位置，例如`src/applications/ai4ss/`；保留接口、版本控制、创建和缓存行为 |
| `AI4SSApp` | 保留布局、动画和视图选择；当前会话的状态与动作从公开Hook取得，项目及任务操作来自研究模块 |
| `ProjectWorkspaceController`与`state.ts` | 保留按项目管理文件页签的用途；继续调用共享资源函数，复用共享文件类型；界面选择和目录展开状态保留在工作区 |
| 旧DATGS运行Hook与服务 | 将重复的通用能力接至同一共享实现；现有配置、上传会话、路由helper和展示投影继续复用；`agentSessionService`中的审验、报告下载等业务接口及其消费者继续保留 |

### 旧DATGS接入必须承接的行为

现有迁入Hook具备公共运行的主体能力，旧客户端接入还需要以下具体参数与动作。它们均由当前正常用法触发，实施时应直接纳入公共操作和应用组合。

| 已有差异及依据 | 归属与处理 |
| --- | --- |
| `runtime/agentSessionRuntime.helpers.ts:30`构造`kb_list`、`qt_list`、`dataset_ids`、`external_agent_ids`、`model_profile`；迁入Hook`:597`主要构造`assistant_id`、`persona_id`、`use_search`和`knowledge_scope` | 应用复用现有helper构造配置快照，公共控制器接收并发送该快照；共享配置类型覆盖两类当前字段。助手、客户和资源选择规则由业务模块维护 |
| 旧helper`:59,90`在首次发送和重发携带`upload_session_id`，`agentSessionAttachmentService.ts:466,486`支持会话创建前上传；迁入Hook`:514`要求先有线程，其API`:165,212`未声明上传会话字段 | 复用旧上传会话服务，公共发送及重发操作接收附件和`upload_session_id`。AI4SS继续使用已创建研究任务后的上传流程 |
| 旧运行Hook`:910`使用revision的`/cancel`；迁入Hook`:774`对v1使用`/pause`、对v2使用线程`/cancel` | 公共控制器提供含义明确的取消和暂停动作，复用API`:238`已有的revision`cancelTurn`。旧停止入口保持revision取消，迁入历史v1保持轮次暂停，AI4SS v2保持线程取消 |
| 旧`chatRuntime.helpers.ts:47`写入`?id=`并处理`new`和特定客户的`assistant_id`；迁入Hook`:409,507,627,932`直接读写`?thread=` | URL读取与更新归应用容器；公共控制器接收线程选择并返回当前线程。旧页面根据返回的线程ID继续调用已有路由helper，AI4SS继续使用自己的选择状态 |

Research首条发送当前由`useResearchSpace`调用同一`sendAgentMessage`，已经复用网络能力。保留这个业务流程：它在会话面板挂载之前取得项目和任务，保存消息ID并处理创建结果未知；不为统一入口额外创建临时会话控制器。

统一实现后，旧界面仍需要从公共Cell/Turn状态生成原消息与工具展示。转换使用已有`publicCells`、展示投影及`presentationAdapter`中适用的函数；转换只消费公共状态，避免另起一条事件订阅。投影及旧界面不再成为共享服务的导入来源。

### 重要行为和验收条件

本次整理的完成条件包括：

1. AI4SS、既有聊天展示依赖同一个会话客户端实现；单个会话容器只创建一个主控制器。必要的子智能体历史订阅仍由既有子任务模块负责。
2. 当前会话保留流式、断线游标恢复、历史分页、暂停继续、队列、定点重发、附件及身份切换行为；展示组件不直接解析SSE或自行重试命令。
3. 研究创建继续显式选择v2；历史会话按保存的版本运行。旧DATGS停止入口保持revision`/cancel`；迁入历史v1保持`/pause`与原继续语义；AI4SS v2保持线程取消、继续和重试。消息ID及revision语义保持可回归验证。
4. 首条发送结果未知时继续复用原任务与消息ID；项目或任务创建结果未知时保留输入并查询列表。界面切换和迟到失败继续遵守原会话归属。
5. 同项目切换对话保留已打开文件；不同项目及身份隔离；文件目录、相对链接、中文显示路径与真实路径、下载格式沿用已有资源逻辑。
6. 旧客户的首次创建和历史恢复继续使用原URL；知识库、量化、数据集、外部Agent及模型配置按原载荷发送；会话创建前附件及重发保留原上传会话。输入和空白页替换、权限和额度、澄清及文件预览下载保持当前行为。共享依赖继续适配React18与Next13，框架升级独立处理。
7. 主Hook与历史分页的原通知出口经应用错误回调显示；加载、订阅、上传、分页及运行命令失败都有对应反馈，身份和会话切换继续阻止旧操作影响当前界面。

实施顺序按依赖确定：公开现有核心与组件接口，分离AI4SS业务和呈现，再合并HTTP/SSE公共实现并接入旧展示。每次验证针对实际接入的消费者；最终交付以两个展示入口共用核心、上述行为通过为准。

## 审阅与状态

本报告为只读分析及结构建议，没有修改DATGS或DARPA应用源码，没有创建产品PR或变更服务。独立审阅已实读固定基线；修订后的旧客户端配置、上传、停止、URL、错误出口及目标依赖图，经原审阅者复核第90—162行后通过。通过范围为结构分析和建议文档；运行时兼容性仍需在实际实施时验证。
