---
type: Research Report
title: AI4SS 前端结构、重复实现与组件边界分析
description: 按既有Page与组件惯例收敛AI4SS，保留界面及原TypeScript基线；相同逻辑复用，同语义协议差异升级或原地兼容
tags: [datgs, ai4ss, frontend, architecture, components]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a19c40-083d-78b3-a1d2-2e9eaf1f76fe
    author: human:tang-shaokun
    title: 要求分析AI4SS结构与必要协议差异；11月3日明确沿用Page和既有开发习惯、原TypeScript版本及现有界面，通过复用、v2升级或原地兼容收敛
  - resource: git://datgs-frontend/9b9caa41e20ea133c1d43d2d5eed540e8384160c
    title: Fayu开发机共享检出的已提交源码，本轮分析基线
  - resource: git://datgs-frontend/77aec74536bd3a6bf8bc8d2bdea6d3ebe9120618
    title: 首个AI4SS提交df4f1ffc的前一版本，package.json明确声明TypeScript 4.4.4
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1339
    title: 11月3日按Page与组件模式整理AI4SS并共享HTTP及SSE，包含完整验证和基线问题说明
  - resource: git://datgs-frontend/8a9d12f25d4d293c2ba7d1d583d39f2bf32ee55f
    title: 10月30日动画提交将package.json及yarn.lock中TypeScript从4.4.4改为4.9.5
  - resource: git://datgs-frontend/4380d40e42cee4fcc85b616b9770e13fdc9d0541
    title: 10月29日将迁入时升级的TypeScript恢复至4.4.4并适配依赖
  - resource: git://darpa_fullstack/f7f211ef8a2db8fb0342e98b4724b9a7d1286e23
    title: 对照DARPA的AgentChatPage、useChatWorkspace与WorkspacePanel
  - resource: /semantic/entities/projects/datgs/frontend-architecture-and-variants.md
    title: 用户已确认的共享范围、DARPA独立维护和既有客户行为要求
  - resource: https://react.dev/learn/reusing-logic-with-custom-hooks
    title: React官方关于Hook逻辑复用与独立状态实例的说明
  - resource: https://martinfowler.com/eaaDev/SeparatedPresentation.html
    title: 展示逻辑与领域逻辑分离及依赖方向
  - resource: https://html.spec.whatwg.org/multipage/server-sent-events.html#parsing-an-event-stream
    title: WHATWG定义SSE分帧规则，业务事件载荷在其上解释
---

# AI4SS 前端结构、重复实现与组件边界分析

分析基线中，普通DATGS和AI4SS分别使用两套会话客户端，其中混合了必要的协议升级、业务差异和可合并的通用实现。应先按契约和状态语义判断每部分的必要性；共享核心承载必要的版本实现和公共能力，AI4SS组合展示。已有组件入口中的研究文案、客户判断和固定页面组合需要回到应用边界。11月3日PR1339完成第一阶段整理，结果见文末；完整目录归位、主会话能力收敛及客户端UI替换目标另见[前后目录与迁移清单](/semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md)，尚未实施。

2026年11月2日，用户明确要求采用组件设计模式，AI4SS负责展示，底层共用一套核心；核心名称尚未确定。随后强调区分两套实现的必要性，例如v1事件升级到v2事件需要的改动应予保留。下文据此修正初版将两套控制器整体归为重复维护、直接要求归并的判断，并保留分析阶段的源码依据和建议。

11月3日补充的当前约束见[架构约定](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md)：沿用既有Page与组件开发模式、原TypeScript版本和现有界面；相同逻辑复用，同语义异协议通过v2升级或原地兼容收敛。下文将这些约束落实到对象归属与验收条件。

## 核查范围（分析阶段）

源码从开发机`fayu-dev-tsk`只读取得：

- DATGS：`/home/tsk/projects/datgs/datgs-frontend`，`develop@9b9caa41e20ea133c1d43d2d5eed540e8384160c`。
- DARPA：`/home/tsk/projects/darpa_fullstack`，`f7f211ef8a2db8fb0342e98b4724b9a7d1286e23`，前端位于`frontend/`。

DATGS本机远端跟踪引用为`origin/develop@930875a954a41e8b386562b8e68e01e8f5730f5c`，与共享检出的差异位于登录、审验及其测试等文件，本轮分析的AI4SS与会话客户端文件无差异。没有联网刷新远端引用，不将该引用描述为服务器最新版本。共享检出的`.env.local`有既有修改，本轮未读取或修改其内容。

检查覆盖AI4SS页面、研究创建与管理、项目文件工作区、共享会话控制器、HTTP/SSE、身份和公开组件，以及旧DATGS和DARPA的对应入口。分析阶段没有运行产品测试、构建或真实研究任务；下列结论来自源码调用关系，后续实施验证另列。

后文`src/`路径相对DATGS仓库；`frontend/`路径相对DARPA仓库。行号对应上述基线。

## 页面组织与TypeScript版本核查（2026-11-03）

在相同DATGS基线复查，`src/pages/ai4ss/index.tsx:4`已经是Pages Router入口`AI4SSPage`，内部挂载`components/ai4ss/AI4SSApp.tsx`。本次要整理的是页面内部职责：由Page组织页面，视图组件保留在组件目录，业务Hook、服务和类型按宿主既有惯例归属。已有`pages/chat/project_workspace/index.tsx`组合`ProjectOverview`与`useProjectOverview`，后者使用`services/projectApiService`、`agentSessionService`及`types/project`，可作为组织参照。

版本依据取自AI4SS开始前的源码声明。首个AI4SS前端提交为2026年10月28日的`df4f1ffc`，其前一版本`77aec745`的`package.json`明确声明`"typescript": "4.4.4"`；2026年5月26日的`8dcaf9ae`也声明同一版本。因此原版本为**4.4.4**，不以当前锁文件推断。迁入依赖提交`c6e77916`将其升至5.7.3，`4380d40e`恢复4.4.4；动画提交`8a9d12f2`又将其升至4.9.5。

锁文件仅核对安装结果：分析基线的`package.json:169`与`yarn.lock:12754`均为4.9.5，`package-lock.json:150,24554`仍记录4.4.4。仓库`Dockerfile:20`及`README.md:9`采用Yarn安装。部署实例使用的编译器不从这些文件外推。

按维持原版本的要求，以4.4.4进行兼容整理，并同步依赖声明、实际采用的Yarn锁文件及验证编译器，核对仓库保留的npm锁文件版本一致。恢复版本连同迁入源码和依赖声明文件一起验证；动画与样式保持现状，不以删减展示效果解决编译兼容问题。实际恢复和验证结果见文末。

## 基线代码怎样运行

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

## 先判断协议升级与实现差异的必要性

判断单位是具体职责、输入输出和状态变化。相同逻辑直接复用；业务语义相同但协议不同的能力，优先在既有实现上升级v2或原地兼容。新增快照、输入队列和不同取消动作等实际语义差异按需保留。迁移期间两条运行路径并存具有兼容价值，后续逐项收敛到共享能力，不能仅凭目录不同决定长期保留两套实现。

| 已核实的变化 | 必要性与边界 |
| --- | --- |
| 旧`agentSessionService.ts:455`订阅指定`thread/turn/revision`，旧运行Hook`:369,438`按该地址保存游标并过滤事件；迁入`api.ts:535,565`订阅线程并接收`session_snapshot` | 订阅范围、恢复起点和快照处理有真实契约差异，保留对应运行逻辑。不能只替换URL或共用旧的按轮次过滤规则 |
| 旧`types/agentSession.ts:479,521`声明三类事件；迁入`lib/agent/types.ts:250,255,265`增加`context_usage`、`turn_state`、`inputs_changed`，Hook`:314`至`:341`处理轮次、输入和线程状态 | 新事件及其状态归并属于迁入协议能力所需实现。旧状态模型未覆盖这些职责，不能以复用为由删除新处理 |
| 迁入Hook`:178`读取`presentation_version`，`:583`对v2发送排队消息，`:783`按版本取消或暂停，`:824`按状态继续或重试 | 这些版本分支承载实际发送和运行语义，应保留。迁入Hook本身也支持v1，故“旧目录=v1、新目录=v2”不能作为全目录裁决依据 |
| 原始SSE的`id/event/data`、换行和空行分帧 | 两个parser都处理这项传输职责，与业务载荷的版本相分离，可复用同一实现；保留版本事件解码、快照处理及游标归属的差异 |

SSE分帧由[WHATWG规范](https://html.spec.whatwg.org/multipage/server-sent-events.html#parsing-an-event-stream)定义。源码显示两条路径均消费该格式，因此分帧是可共享部分；线程快照、事件载荷及恢复策略继续遵循各自契约。这是根据规范与源码作出的职责划分。

当前结论是沿既有工程结构整理组件与公共能力，同语义的协议差异优先通过v2升级或原地兼容收敛。两个运行Hook按职责分步归并，旧客户的正常、取消与恢复行为及历史数据兼容均需成立；整条旧路径在相关能力完成接管前保持有效。必要差异留在原协议和状态处理位置，避免另造协议注册框架。

## 可共享部分、必要差异与已有复用

| 对象 | 源码依据 | 判断与处理建议 |
| --- | --- | --- |
| 两套会话运行控制器 | `components/agent-chat/Chat/hooks/useAgentSessionRuntime.ts:142`与`agent-conversation/hooks/use-agent-chat.ts:75`；旧`ChatContainer.tsx:214`和新`conversation-panel.tsx:42`分别调用 | 两者包含上节列出的必要协议差异。逐项复用相同逻辑，同语义能力通过v2升级或原地兼容收敛；旧页面业务组合和未完成接管的运行路径继续有效 |
| 两套HTTP请求及错误类型 | `services/apiRequest.ts:20,73,90`与`agent-conversation/lib/agent/api.ts:30,51,71` | 相同的基础职责有两份实现。沿现有`apiRequest`合并基础请求与错误读取，保留新增的身份检查、Retry-After、校验错误、FormData和下载要求；按业务协议保留各自的响应解包 |
| 两套SSE帧解析器 | `components/agent-chat/Chat/runtime/agentSessionSse.ts:28`与`agent-conversation/lib/agent/protocol.ts:44` | 原始字段与分帧职责重复，适合复用；旧`finish`处理末尾未空行结束的内容，新`finish`清理未完成帧。按标准与真实服务端契约确定结束行为并回归两个消费者；业务事件解码与归并保持必要差异 |
| 文件读取、下载与路径解析 | `components/ai4ss/project-workspace/ProjectWorkspace.tsx:2`至`:30`直接使用共享实现 | 已经复用。项目文件页签和连体侧栏属于实际界面需求，保留其展示逻辑 |
| 身份与请求头 | `components/ai4ss/useAuthSession.ts:2`包装`agent-conversation/lib/auth.ts`；后者`:1,82`使用`buildAgentSessionRequestHeaders` | 已经共用身份；token与platform请求头也复用DATGS既有入口。身份观察模块属于宿主公共能力，建议整理其公开归属，继续保留当前身份隔离机制 |
| 项目文件类型 | `project-workspace/state.ts:3`与`agent-conversation/lib/agent/types.ts:311`重复声明相同文件字段 | 可以用共享类型限定`type: 'file'`，减少字段维护。项目页签状态继续归项目工作区 |
| 研究空间和任务管理 | `components/ai4ss/research.ts:103`与`useResearchSpace.ts:20,319` | 这部分承载真实研究业务，包括版本检查、创建结果未知和资源范围。应独立于视图目录维护，继续复用现有实现 |

两套基础组件和阅读器也存在于旧DATGS与迁入模块中。当前有Arco/Less和Radix/Tailwind两种界面体系，阅读器的资源来源也有差别；按实际消费者保留必要差异，只对相同契约的组件和资源操作合并实现。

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
  AI[AI4SSPage：现有布局、主题、动画] -->|组合| UI[共享消息、输入、工具和阅读组件]
  Legacy[既有DATGS组件与展示投影] -->|读取状态、调用动作| Old[旧应用运行组合：含现有轮次协议路径]
  AI -->|发起研究与管理资源| R[研究业务模块]
  UI -->|读取状态、调用动作| New[迁入运行路径与版本分支]
  subgraph Core[共享核心：保留必要协议差异]
    New
    H[宿主身份、HTTP与原始SSE分帧]
    New -->|按新契约请求与订阅| H
  end
  Old -->|按原契约请求与订阅| H
  R -->|创建任务后发送首条消息| API[既有共享会话API]
  API -->|使用| H
```

图表示分析时确定的分步收敛方向；原始SSE与HTTP归并已在11月3日实施。共享核心承载迁入的运行实现及按职责归并的公共能力，协议不同的同语义能力继续通过升级或原地兼容接入。旧应用运行组合位于应用边界，迁移完成前保留现有轮次订阅、游标和恢复行为；客户配置、URL、展示投影及业务通知继续由旧页面维护。图中的两条运行路径是迁移起点，核心内部仅保留实际需要的版本差异。

组件设计采用已有Hook控制状态、视图组件接收状态与动作、应用组合视图的方式。每个当前会话容器只创建一次所选运行路径的控制器，消息、输入、子任务、文件刷新使用同一份状态和动作。React官方说明每次调用自定义Hook都会创建独立状态与Effect，因此多个子组件各自调用`useAgentChat`会分别创建运行状态和订阅。[React说明](https://react.dev/learn/reusing-logic-with-custom-hooks)

当前主要消费者能在同一个应用容器中直接组合，公开现有Hook、类型和组件即可完成状态传递。深层组件确需跨层共享时再使用Context；本次建议不新增状态容器、注册框架或独立包。展示对领域保持单向依赖，与[Separated Presentation](https://martinfowler.com/eaaDev/SeparatedPresentation.html)的原则一致。

### 沿现有对象调整

| 现有对象 | 调整后的归属与用法 |
| --- | --- |
| `src/agent-conversation/` | 复用其中已有实现，按宿主的组件、Hook、服务和类型惯例整理公开边界；核心是共享职责，最终名称尚未确定，当前目录名不构成必须沿用的新开发范式 |
| `useAgentChat`、`useChatInput`、协议与历史纯函数 | 保留主体实现及必要版本分支，公开受控会话用法与必要类型；主Hook和历史Hook通过应用错误回调报告原通知，应用负责URL和通知组件。后续实际接入旧消费者时，再承接其完整配置、上传上下文及取消语义 |
| `MessageList`、`ConversationInput`、工具与子任务组件 | 公开现有组件和实际需要的展示扩展接口，应用直接组合；组合面板实际使用的`ConversationViewport`、`ToolDisplayProvider`、`SubagentWorkspace`、目录选择器与相关类型一并提供公开入口 |
| `ConversationPanel` | 其中的研究文案、应用布局与任务面板组合进入AI4SS展示目录；使用上层创建的共享控制器，保持一次实例 |
| `research.ts`、`useResearchSpace.ts`、`space-knowledge.ts` | 沿既有`services/`与`types/`职责放置网络操作和公共类型，页面业务Hook按现有页面或组件就近组织；保留接口、版本控制、创建和缓存行为 |
| `pages/ai4ss/index.tsx`与`AI4SSApp` | 由`AI4SSPage`承接页面组合，复用`components/ai4ss/`中的视图组件；当前会话状态与动作从公开Hook取得，项目及任务操作来自研究模块。保持现有布局、样式、动画、身份切换及QueryClient生命周期 |
| `ProjectWorkspaceController`与`state.ts` | 保留按项目管理文件页签的用途；继续调用共享资源函数，复用共享文件类型；界面选择和目录展开状态保留在工作区 |
| 旧DATGS运行Hook与服务 | 保留旧页面业务组合；相同逻辑接至共享实现，同语义的协议差异按v2升级或原地兼容处理，满足下节条件后替换对应旧路径。配置、上传会话、路由helper和展示投影按原职责复用；审验、报告下载等业务接口及消费者继续保留 |

### 协议升级、原地兼容与旧路径归并条件

同语义能力的v2升级或原地兼容，必须承接前述订阅、快照、游标与状态语义，以及以下配置和动作。可以等价接管且后端支持的部分升级v2，历史会话及仍需旧语义的消费者在原能力中保留必要版本分支。按能力分步完成后再移除被替代路径，旧页面的业务组合继续保留；仅扩充参数和改换展示投影不足以证明整条旧路径可替换。

| 已有差异及依据 | 归属与处理 |
| --- | --- |
| `runtime/agentSessionRuntime.helpers.ts:30`构造`kb_list`、`qt_list`、`dataset_ids`、`external_agent_ids`、`model_profile`；迁入Hook`:597`主要构造`assistant_id`、`persona_id`、`use_search`和`knowledge_scope` | 应用复用现有helper构造配置快照，公共控制器接收并发送该快照；共享配置类型覆盖两类当前字段。助手、客户和资源选择规则由业务模块维护 |
| 旧helper`:59,90`在首次发送和重发携带`upload_session_id`，`agentSessionAttachmentService.ts:466,486`支持会话创建前上传；迁入Hook`:514`要求先有线程，其API`:165,212`未声明上传会话字段 | 复用旧上传会话服务，公共发送及重发操作接收附件和`upload_session_id`。AI4SS继续使用已创建研究任务后的上传流程 |
| 旧运行Hook`:910`使用revision的`/cancel`；迁入Hook`:774`对v1使用`/pause`、对v2使用线程`/cancel` | 公共控制器提供含义明确的取消和暂停动作，复用API`:238`已有的revision`cancelTurn`。旧停止入口保持revision取消，迁入历史v1保持轮次暂停，AI4SS v2保持线程取消 |
| 旧`chatRuntime.helpers.ts:47`写入`?id=`并处理`new`和特定客户的`assistant_id`；迁入Hook`:409,507,627,932`直接读写`?thread=` | URL读取与更新归应用容器；公共控制器接收线程选择并返回当前线程。旧页面根据返回的线程ID继续调用已有路由helper，AI4SS继续使用自己的选择状态 |

Research首条发送当前由`useResearchSpace`调用同一`sendAgentMessage`，已经复用网络能力。保留这个业务流程：它在会话面板挂载之前取得项目和任务，保存消息ID并处理创建结果未知；不为统一入口额外创建临时会话控制器。

后续若使用公共运行状态承接旧界面，转换应复用已有`publicCells`、展示投影及`presentationAdapter`中适用的函数；转换只消费状态，避免另起一条事件订阅。组件整理期间继续保留原投影和订阅路径。

### 重要行为和验收条件

本次整理的完成条件包括：

1. 共享核心按职责公开能力，相同逻辑由实际消费者共同复用，同语义能力按上述条件升级v2或原地兼容，必要版本实现继续有效。单个会话容器只创建一个主控制器，必要的子智能体历史订阅仍由既有子任务模块负责。
2. 当前会话保留流式、断线游标恢复、历史分页、暂停继续、队列、定点重发、附件及身份切换行为；展示组件不直接解析SSE或自行重试命令。
3. 研究创建继续显式选择v2；历史会话按保存的版本运行。旧DATGS停止入口保持revision`/cancel`；迁入历史v1保持`/pause`与原继续语义；AI4SS v2保持线程取消、继续和重试。消息ID及revision语义保持可回归验证。
4. 首条发送结果未知时继续复用原任务与消息ID；项目或任务创建结果未知时保留输入并查询列表。界面切换和迟到失败继续遵守原会话归属。
5. 同项目切换对话保留已打开文件；不同项目及身份隔离；文件目录、相对链接、中文显示路径与真实路径、下载格式沿用已有资源逻辑。
6. 旧客户的首次创建和历史恢复继续使用原URL；知识库、量化、数据集、外部Agent及模型配置按原载荷发送；会话创建前附件及重发保留原上传会话。输入和空白页替换、权限和额度、澄清及文件预览下载保持当前行为。共享依赖继续适配React18与Next13，框架升级独立处理。
7. 主Hook与历史分页的原通知出口经应用错误回调显示；加载、订阅、上传、分页及运行命令失败都有对应反馈，身份和会话切换继续阻止旧操作影响当前界面。
8. AI4SS沿用Pages Router和Page组合方式；修改后的职责与现有组件、Hook、services和types惯例一致。AI4SS及受影响旧客户端的布局、配色、字体、间距、动画和交互以改造前为基线核对。依赖声明与实际采用的锁文件一致，受影响范围使用TypeScript 4.4.4完成类型和构建验证，兼容处理保留现有展示效果。

实施顺序按依赖确定：固定现有界面与TypeScript基线，按Page和组件职责整理AI4SS，复用相同逻辑，对同语义协议差异逐项升级v2或原地兼容。共享能力完成接管及消费者验证后再移除对应重复路径。每次验证覆盖实际受影响的消费者和版本，确保已有界面、必要行为及工程版本约束成立。

## 分析阶段审阅

分析阶段只读源码并形成结构建议，没有修改DATGS或DARPA应用源码、创建产品PR或变更服务。上一版的配置、上传、停止、URL和错误出口曾通过独立复核；重写的必要性判断、依赖图和归并条件也经原审阅者核查固定源码，并在调整旧应用组合归属后通过定向复审。该次通过范围为文档分析与建议。

11月3日新增Page与工程惯例、界面保持、TypeScript历史核查及同语义协议收敛约束，经独立审阅并补齐Yarn安装入口和锁文件证据后通过定向复核。该次通过范围为文档及结构建议；之后按本人“开始改吧”进入实施。

## 实施结果（2026-11-03）

以下记录第一阶段`f611aa8f`。本人随后授权按最终目标继续修改，目录归位、两个客户端共用主控制器及新一轮验证记录在[目标目录与最终实施](/semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md)，最新状态以该页为准。

已在开发机独立分支`user/tangshaokun/ai4ss-client-architecture`完成并推送`f611aa8fa2682f4efab0ef51c3e9a60925056cd6`，创建[PR #1339](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1339)。创建时目标为`develop@a7eb2884b001a5e06435e3291d6c0fa583092018`，来源领先1提交、落后0提交，状态为待评审；未合并或部署，共享检出及其环境文件未修改。

- `AI4SSApp`移入既有`pages/ai4ss/index.tsx`，由`AI4SSPage`组织页面；`ResearchConversation`留在AI4SS组件目录，通过核心公开入口组合现有Hook、消息、输入、工具及子智能体组件，保持一次主控制器。
- 研究与知识库请求进入`services/ai4ssResearchService.ts`、`ai4ssKnowledgeService.ts`，公共类型进入`types/ai4ss.ts`；项目文件类型复用`WorkspaceNode`。核心的研究文案、客户判断和Sonner通知回到应用层，主会话及子会话分页错误通过回调报告。
- 新旧客户端共同使用`services/apiRequest.ts`的JSON请求、错误读取和Retry-After，以及`utils/sse.ts`的SSE分帧。旧流保留EOF末尾帧读取，线程流保持丢弃未完成帧。配置、上传会话、轮次或线程命令及事件归并继续遵守原契约，未以目录统一替换旧控制器。
- 依据AI4SS开始前的`package.json`恢复TypeScript 4.4.4，声明、Yarn锁、npm锁和实测编译器一致。运行依赖版本不变；安装后仅转换依赖声明的新类型语法，移除三份重复手工声明，保留既有rehype类型兼容。重复转换的幂等性及Motion数值、layout类型约束已验证。

核心206项、AI4SS147项、HTTP/SSE25项和真实阅读器14项通过；项目文件工作区测试通过。4.4.4的AI4SS与客户配置类型检查、AI4SS和DATGS客户构建、全客户配置对照均通过。在同浏览器、尺寸及模拟数据下，首页、项目页、文件预览的改前后截图像素差异均为0；截图与比较结果保存在本任务的可视化产物目录。

扩大旧客户端回归的908项中885项通过、23项失败；失败集合在原始`a7eb2884`全部复现。写作专项的43条源码诊断与该基线用4.4.4时逐条一致，原基线4.9.5下也未通过。这些存量问题未通过删减断言或跳过检查处理。真实模型任务未运行，构建通过不代表全仓类型检查通过。具体命令和职责说明保存在产品仓库`docs/ai4ss-frontend-foundation.md`及PR描述。

独立审阅者对固定文档快照、实际源码、类型版本历史及验证产物完成复核，通过本次文档与实施边界，无阻断项。该结论不替代PR评审或真实模型任务验收。
