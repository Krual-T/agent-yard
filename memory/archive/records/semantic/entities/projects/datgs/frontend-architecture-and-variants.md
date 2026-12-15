---
type: Note
title: DATGS 前端架构、版本组织与 DARPA 复用边界
description: AI4SS沿用既有Page与组件模式、原TypeScript版本和现有界面；相同逻辑复用，同语义异协议通过v2升级或原地兼容收敛
tags: [work, datgs, darpa, frontend, architecture]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:40:53+08:00"
sources:
  - resource: conversation://codex/01a19c40-083d-78b3-a1d2-2e9eaf1f76fe
    author: human:tang-shaokun
    title: 2026-11-02至03明确共享核心与必要协议差异，要求沿用Page和开发惯例、维持原TypeScript版本与现有界面、复用或兼容同语义能力
  - resource: /semantic/entities/projects/datgs/2026-11-02-ai4ss-client-architecture.md
    title: 对照DATGS两套客户端和DARPA组件入口的源码分析、结构建议及PR1339实施结果
  - resource: /semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md
    title: 11月3日的前后目录、迁移清单与最终实施；移除顶层agent-conversation并收敛共享运行能力
  - resource: conversation://codex/01a192a8-9faf-7fa3-a1e4-a85a0af17e4a
    author: human:tang-shaokun
    title: 2026-11-01 评审并授权修订后端PR933；md-bundle上传本地图片到OSS后下载Markdown，保留两个预览接口，表格和题注与DARPA对齐
  - resource: conversation://codex/01a182ca-8654-78b1-962f-33b630e1a27b
    author: human:tang-shaokun
    title: 2026-10-29 要求 AI4SS 暂不携带 Skill 和子智能体，不修改其他应用的三个共享角色提示词；明确通用 Prompt 应按 DARPA 放在 harness
  - resource: conversation://codex/01a18048-6c27-7bf3-b916-114a3fc66fdb
    author: human:tang-shaokun
    title: 2026-10-28 确认工具注册、版本化投影、消息装配、输入控制及历史恢复；明确无需 OSS 交付，并要求调研、协同 Skill 迁入 AI4SS 自己的 skills 目录
  - resource: git://datgs-backend/d229f33e3e234c3b254076e165f5dbd09274a4de
    title: 2026-10-28 核查工具、装配、投影、会话及文件能力；补查 AI4SS Prompt、Skill 白名单与文件路径规则
  - resource: conversation://codex/01a17d26-829d-7963-ad5a-447ffb75889e
    author: human:tang-shaokun
    title: 2026-10-27 确认 DATGS 内统一底层、DARPA 独立，要求复制原代码；讨论工具展示和 v2，进一步明确共享范围为通用 Agent 对话过程，AI4SS 独立组织产品 UI
  - resource: git://datgs-frontend/a48ac77e21aa3d2aeb9e7d394f443ec15f6c063e
    title: 2026-10-27 只读核查的 DATGS origin/develop
  - resource: git://datgs-backend/17ecc5e66716cd468dabeeea8f411d7410626dd5
    title: 2026-10-27 核查研究业务扩展和会话事件的 DATGS 后端
  - resource: git://darpa_backend/2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6
    title: 2026-10-27 核查执行、公开事件和文件归属；10 月 28 日补查消息装配、文件导出、公共 Prompt 与通用 Skill
  - resource: git://datgs-frontend/b8c97f35fc977e257de057d5cff84df4f7ad5b06
    title: 本次核查的 DATGS origin/develop
  - resource: git://darpa_fullstack/ddc38db5adb785e8b4d42171e45855124cad599c
    title: 本次核查的 DARPA origin/main，前端位于 frontend/
  - resource: command://ssh/fayu-dev-tsk/2026-10-26-datgs-darpa-frontend-comparison
    title: 两仓远端引用、源码入口与组件消费关系的只读核查
  - resource: https://nextjs.org/docs/13/app/building-your-application/upgrading/app-router-migration
    title: Next.js 官方 Pages Router 到 App Router 逐步迁移指南
  - resource: conversation://codex/01a17757-79b7-7033-912a-895806765051
    author: human:tang-shaokun
    title: 2026-10-26 明确多客户共享目标，并要求整理前端时保持客户可见行为和现有后端接口
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1286
    title: 统一客户配置类型并隔离多客户构建，含对照工具及验证记录
  - resource: https://react.dev/learn/reusing-logic-with-custom-hooks
    title: React 官方共享业务逻辑的自定义 Hook 说明
  - resource: https://nextjs.org/docs/app/guides/single-page-applications
    title: Next.js 官方单页应用指南
  - resource: https://www.sei.cmu.edu/library/software-product-lines-collection/
    title: CMU SEI 软件产品线的共享资产与产品差异说明
  - resource: https://sre.google/workbook/canarying-releases/
    title: Google SRE 小范围验证与逐步发布
  - resource: https://google.aip.dev/180
    title: Google API 向后兼容的接口、字段和行为约束
  - resource: https://google.aip.dev/185
    title: Google API 版本化与多版本共存指导
  - resource: https://nextjs.org/docs/app/guides/upgrading/version-16
    title: Next.js 官方升级与破坏性变更说明
  - resource: conversation://codex/01a17873-0f4c-7972-a740-f805e902871a
    author: human:tang-shaokun
    title: 2026-10-26 明确将同时开发 AI4SS 前后端，提出 DARPA 增量迁移、App Router、新底层和跨对话调研方向
---

# DATGS 前端架构、版本组织与 DARPA 复用边界

2026-11-03，汤少坤进一步明确此次整理的目标：新代码符合既有客户端的开发模式和习惯，采用组件设计模式，用Page组织页面，维持原TypeScript版本，保持现有界面样式；相同逻辑直接复用，语义相同而协议不同的能力通过升级v2或原地兼容收敛。前一天已确认AI4SS负责展示、底层共用一套尚未命名的核心，并强调区分协议升级必需变化和多余实现。

本轮落实为以下约束：

- 沿用Next.js Pages Router和既有Page、组件、Hook、services、types的职责划分。11月3日本人进一步明确：页面由组件组合而成，UI可按各客户端需求定制；客户端可复用默认UI、组合或替换视图，底层状态、动作及协议能力共用核心。页面与公共能力之间保持清晰依赖，UI定制能力也属于设计与验收目标。
- 现有AI4SS及其他受影响客户端的布局、配色、字体、间距、动画和可见交互保持原样；组件整理不得借机统一外观或替换UI风格。
- 本人回忆原TypeScript版本可能为4.4.5，并要求核实，随后强调依据应是AI4SS时间线开始前的源码版本。首个AI4SS提交的前一版本`77aec745`中`package.json`明确声明4.4.4，以此为兼容基线，锁文件只核对安装结果。声明的版本、锁文件中的版本及实际验证所用的编译器版本需要一致，版本沿革证据见[源码分析的版本核查](/semantic/entities/projects/datgs/2026-11-02-ai4ss-client-architecture.md#页面组织与typescript版本核查2026-11-03)。
- 相同逻辑复用现有实现；同语义异协议优先升级既有能力到v2或在原实现内兼容。快照、事件、队列等真实语义差异按需保留，现有两条运行路径只作为分步迁移的起点，是否继续保留由当前消费者和兼容需求决定。

此前10月27日已确认DATGS内统一底层、DARPA独立维护，并要求复制DARPA的现有会话实现。当前约束要求迁入代码适应DATGS既有工程模式。

11月3日PR1339第一阶段`f611aa8f`完成Page组合、部分services/types归位及HTTP/SSE共享，恢复TypeScript 4.4.4。当时仍保留顶层迁入目录和两条运行路径；这一阶段的证据见[原分析与实施记录](/semantic/entities/projects/datgs/2026-11-02-ai4ss-client-architecture.md#实施结果2026-11-03)。

同日本人追问`agent-conversation`为何仍在，并明确授权按最终目标修改。后续完整重构已移除顶层`src/agent-conversation/`，代码归入既有目录；AI4SS与普通DATGS共用`components/agent-chat/hooks/useAgentSessionRuntime.ts`，各自组合和定制UI，保留必要的revision/thread协议处理。普通客户端的`useChatSession`只承担业务适配和展示投影，不另存时间线。完整前后目录、迁移与验证见[目标目录及实施结果](/semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md)。本人随后授权合并和重启，PR1339已合入并部署5000，实际版本以[当前部署记录](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)为准；核心最终产品名未确定，也未新增独立核心包。

现有客户的首批内部整理范围：汤少坤要求客户完全看不出改动，且后端无需修改接口，希望通过图和目录示意理解客户配置划分；随后明确要求动手实施，并要求有办法确认多个客户的结果一致。首批聚焦配置类型、现有预设解析归位及客户构建隔离，复用现有组件、样式、URL、请求和事件处理，以改造前后对照作为验收依据。客户号关系及完整建议目录见[客户配置调研报告](/semantic/entities/projects/datgs/2026-10-26-customer-configuration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#客户号与建议目录2026-10-26-补充)。当时另提出下方 AI4SS 专项方向，允许讨论前后端共同演进；该专项的实施范围与架构仍在梳理。

## 统一底层、业务与界面边界（2026-10-27）

**本人已确认：DATGS 内各应用统一底层，DARPA 保持独立；复制 DARPA 的现有 Agent 会话实现，明确不要重写。AI4SS 的整体 UI 有较大差异，DARPA 提供其中与 AI 对话过程相关的通用基础设施。** 共享能力需要使用独立于 AI4SS 的名称。以下记录10月27日的命名和迁入方案；现有实现与11月2日的展示边界要求见本页开头。

Jarvis 建议能力域名称为 **Agent Conversation（Agent 会话）**，共享模块标识为 `agent-conversation`，名称尚待本人采纳。其内部包含会话运行逻辑及可组合的会话 UI，AI4SS、写作、审验等应用依赖并组合这些能力。公共模块消费会话身份、消息、运行状态、工具与资源等通用信息；AI4SS 的空间、项目、任务选择及研究页面由应用层组织，经现有业务服务提供已授权的会话上下文。后端沿用 `sessions` 和 `agent-sessions` 等现有领域名称，v2 表达接口版本。

| 职责 | 具体内容 | 现有复用位置 |
| --- | --- | --- |
| 共享运行逻辑 | 执行与取消、异步消息和子智能体、历史与事件恢复、文件传输；前端的请求、事件归并、分页与运行控制同属此层 | DARPA 后端 `harness/`、`sessions/` 及配套公开投影；前端 `hooks/use-agent-chat.ts`、`hooks/use-history-pagination.ts`、`lib/agent/` |
| 应用业务 | 空间、项目、任务归属；任务类型对应助手；资源和权限范围；研究运行限制；写作和审验业务流程 | DATGS `applications/ai4ss/session_extension.py`、类型目录，以及 write/review 的 runtime 与中间件装配 |
| 界面展示 | 消息、工具、文件及会话输入等可组合组件跨应用复用；AI4SS 自己组织首页、项目/任务页、导航和整体布局，决定组件样式与局部交互 | DARPA `components/agent-chat/`、`components/ui/`、`hooks/use-chat-workspace.ts` 提供可复用部分，样式变量从 `app/globals.css` 按需接入 |

按行为划分职责：点击发送后，应用业务先确定合法任务与资源，共享运行逻辑负责请求和状态更新，界面负责显示与按钮交互。Hooks 同样按职责分类；文件预览的网络读取与缓存属于公共能力，面板开关属于 UI，能否读取文件由后端权限判断。共享控制器由当前会话容器持有一次，子组件消费同一个状态和动作。

### 原代码迁入与必要接入

复制范围围绕通用 Agent 会话按实际导入和调用关系确定，包含运行逻辑、消息/工具/文件组件及所需基础组件、样式、依赖声明和验证用例。保留源版本和主体实现；迁入、必要适配、AI4SS 界面组合及配色分别明确改动范围，审阅时能看清每一处改动原因。DARPA 的整站布局、导航及专属业务页面由其自身应用维护。

已核查的前端入口是 `AgentChatPage`：它调用 `useAgentChat`，提供 Sidebar、MessageList、Composer 替换位置。工具展示沿用已有 Presenter/View 注册表及结构化对象引用；当前 `toolRegistryOverrides` 只替换 View。后端公开投影、历史与详情读取和前端消费者一并迁入。颜色已有 background、foreground、primary、border 等 CSS 变量，可以在应用主题范围覆盖，弹窗和菜单的 portal 容器同样需要继承主题。

2026-10-27 再次核对，DARPA 前端提交 `80ba74dd`、后端提交 `520e52c8` 的结构化工具引用已包含在本页固定的 `origin/main` 基线中。Skill 的名称和 `category: skill` 由后端 `presentation/skill_access.py` 根据实际挂载信息生成，前端 `tool-presenter.ts` 根据分类组合展示。通过既有 read/bash 等工具访问新增 Skill 时，前端无需增加该 Skill 名称的匹配；新增工具的展示继续按现有注册表复用 Presenter/View。公共对象字段及示例统一见[工具协议与展示示例](/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md)。

前后端必须共同承接 DARPA 的事件和历史语义。DARPA 前端还消费会话快照、轮次状态、运行中输入、上下文用量、工具详情和文件预览接口。路径与请求形态适配优先放在既有 `lib/agent/api.ts` 和后端 router；AI4SS 任务先经 DATGS Research 入口创建，再把返回的 thread_id 交给共享控制器。

后端保留 DATGS 的账户权限、ResearchSessionExtension.prepare/freeze、领域运行租约 refresh/finish，以及写作和审验中间件。按调用关系复制文件并在现有装配入口接入；DATGS 的 domain_id、upload_session_id、研究任务字段和已有暂停/恢复接口继续生效。合并模型时保留已有研究关系字段及数据约束，再引入迁入实现实际需要的字段和消息记录。完整迁移与旧数据验证属于实施前准备，本次没有执行数据库修改。

DATGS 已有 API 的请求、响应和错误语义，以及已有线程、Turn、Cell、附件绑定和历史身份持续有效。DARPA 新增消息与事件能力接入同一会话执行服务，已知协议差异在现有 API 和服务入口适配；旧请求所需字段根据现有记录补全。数据库变化沿 DATGS 现有迁移链新增，保留已有记录及研究关系。已核查的具体差异包括：DARPA ResendTurnRequest 必填 edited_from_message_id，DATGS 当前 resend 请求没有该字段，直接替换请求 schema 会使已有消费者收到 422。接口迁入需覆盖这种真实调用差异。

有一处已确认的具体接入差异：DARPA `sessions/run_coordinator.py:195,400` 使用 sandbox_id 作为事件流的根身份，`sessions/service.py:373,390,423` 按根线程订阅；DATGS `sessions/repositories/agent_session_thread_repository.py:46` 按 research_project_id 共享文件空间。迁入后事件必须使用真实根线程 ID，文件仍使用项目 sandbox ID，否则研究任务会订阅不到新事件。

### 新协议的 v2 接口边界

2026-10-27，汤少坤提出用 v2 接口隔离新后端协议；当时 Jarvis 建议会话路由组 `/v2/agent-sessions/...`，尚未实施或确认。10 月 28 日本人确认通过会话配置参数声明协议版本，具体约定见下节；URL 组织尚未决定。版本化范围覆盖 SSE、快照/历史、工具详情及发生不兼容变化的请求和文件接口；登录、研究业务及其权限继续复用 DATGS 服务，AI4SS 是新协议的首个消费者。

新旧入口共用会话执行服务、身份、权限和持久化事实，同一运行不因两个接口版本重复执行或写入业务结果。共享 Cell 持久化保留旧接口实际消费的已授权、已脱敏字段，并承载新结构化引用；迁入工具投影与存储序列化时一起处理这个边界。旧接口、v2 的字段筛选和摘要在各自输出边界完成，各版本的实时输出与历史读取保持一致。存量历史保留已有记录与身份，缺失的信息按已有事实展示，不补造名称或可点击引用。v2 隔离对外协议，共享运行、模型和数据库的变化仍须验证旧消费者。

静态审阅确认的具体依据：DATGS `harness/tools/registrants/sandbox_file_ops.py:71` 保留公开 `input.file_path`，DARPA `harness/tools/read.py:36` 改用结构化引用，`harness/presentation/cells.py:56` 在存储序列化时也会筛选输入字段。因此，旧字段与新引用的保存要在迁入时一并处理，HTTP 输出转换依赖保存的数据。

接入验收包含新协议的 Skill 展示、真实文件预览、流式与刷新结果一致、旧 resend 请求与旧历史读取，以及研究业务权限。当前已核查 DATGS 的路由装配、旧 Turn revision 事件入口及 Skill 摘要实现，尚未实施逐字段转换或运行兼容性验证。API 版本共存的一般依据见 [AIP-185](https://google.aip.dev/185)，已有字段与行为的兼容约束见 [AIP-180](https://google.aip.dev/180)。

### 工具注册与投影选择（2026-10-28）

**已决定，待开发与验收。** 本人在主控核查源码并说明注册方式、测试场景、版本参数和模块命名后，明确确认该模块已经敲定。本节记录已确认约定。

本人提出在 `applications/ai4ss/tools/` 增加同名 `spawn_agent`，并明确唯一性约束落在最终交给单个 Agent 的工具集合；同名冲突应成为工具装配测试用例。全局允许不同实现重名，各助手通过已注册工具对象引用选择。投影覆盖全部工具，使旧应用以后也能迭代协议版本；这项覆盖要求没有决定旧应用本轮启用哪些新增执行能力。

源码核查固定在 DATGS `d229f33e`、DARPA `2c2317f8`：两者 `harness/tools/manager.py` 都按名称保存 `ToolEntry`。DATGS 注册会覆盖同名项；DARPA 已保存原函数并用 `existing.function is inner_func` 识别重复注册，同时拒绝同名不同函数。两边装饰器返回 `BaseTool`，`tool_allowlist` 已直接引用该对象。开发机用现有环境执行小型对象验证：同一普通函数两次加入 set 后长度为 1，不同函数为 2；当前 `StructuredTool.__hash__` 为 `None`。

注册表按原函数身份保存 `ToolEntry`，保留已有工具对象引用方式；使用函数作为字典键携带注册信息。解析各 Agent 的实际工具集合时，同一对象重复引用去重，不同对象同名则报告装配冲突，并保留声明顺序。执行、投影、显示名称、独占及子任务标志跟随该 Agent 选中的注册项；主、子 Agent 分别解析，不能继续只按全局名称取注册项。已有消费者包括 `public_projection/projector.py`、`SubagentLimitMiddleware`、`ExclusiveToolCallRetryMiddleware` 及审验工具对 `get_projector` 的直接调用。

验收场景：不同 Agent 使用同名不同工具时分别调用各自实现；同一 Agent 装配同名不同工具时发现冲突；同一对象重复引用能够去重。投影验收另覆盖当前 Agent 的正确注册项、全部工具的新旧输出，以及流式、重连、历史和详情的一致性。当前记录场景，尚未新增仓库测试。

版本参数采用 `AgentSessionConfig.presentation_version: Literal["v1", "v2"]`，缺省 `v1`，AI4SS 创建会话时显式选择 `v2`，通过已有 JSON 配置保存。DATGS `sessions/bootstrap.py` 已有 `build_projector` 工厂，`AgentSessionRunCoordinator` 在运行、恢复和终结时创建投影器；`AgentRuntimeOrchestrator` 输出内部事件。沿已有 `AgentRuntimeRequest.session_config` 将版本交给协调器及投影选择入口，实时、重连、历史与详情输出读取同一选择，子会话继承。持久化保留双版本所需的公开事实，字段裁剪留在输出边界；存量会话未来切换版本时再确定升级范围与时机。

DATGS 将 `public_projection` 改为 `harness/presentation/`，采用单数，对齐 DARPA；事件入口对齐 `event_projector.py` / `EventProjector`。新旧协议共享状态处理和相同投影实现，差异按版本选择，覆盖通用工具和应用工具。该模块约定已确认并派发，实施及验收状态由[开发清单](/archive/records/semantic/entities/projects/datgs/ai4ss/design-2026-10-28.md#10-月-28-日先确定范围与前端约定)维护。

实施收口沿用 DARPA 现有会话前缀下的 `GET /threads/{thread_id}/cells/{cell_id}/details`，`offset=0`、`limit=20` 且上限 20，复用权限与分页合同，输出读取会话保存的版本。该项由主控按已确认迁入范围确定并告知 manager；若字段或可见范围影响旧模块行为，需回报具体差异。

### 消息盒子与中间件接入（2026-10-28）

**应用装配方向已决定，待开发与验收。** 本人要求消息盒子与异步子智能体一起接入，并提出沿用上下文构造器按应用提供不同构造方式的思路；在主控说明共用应用入口、保留各自执行时机后，明确确认该方向。运行中输入和停止恢复随后确认，见后两节。

DATGS `d229f33e` 已有扩展入口：`harness/application.py` 的 `RuntimeApplication.main_middlewares(bundle)` 返回主 Agent 中间件，`SubagentPreparation.middleware` 返回子 Agent 中间件；`harness/orchestrator.py:587` 和同步 `spawn_agent_tool.py:1050` 分别接入。写作和审验已有实际实现，AI4SS 当前使用默认 `RuntimeApplication`。接入可以复用这套应用装配，不需要另建通用中间件注册框架。

DARPA `2c2317f8` 的消息盒子分工明确：`sessions/models/agent_message_model.py` 与 repository 保存 `queued/delivered/cancelled` 消息，`sessions/agent_control.py` 实现发送、领取、确认和父子通知，协调器负责启动排队任务；`harness/agent_control.py` 定义运行接口，`harness/middleware/agent_mailbox.py` 在 `abefore_model` 领取消息并按消息 ID 去重，在模型调用包装层确认已加入运行状态的消息。bootstrap 为当前运行创建 `AgentSessionAgentControl` 并注入编排器，编排器在收到该依赖时加入消息中间件。

DARPA 的 `harness/runtime_context/context_builder.py` 定义 `ContextBuilder.build(context, assistant_id, tools) -> tuple[str, ...]`，`ModelContextFactory.build_system_prompt` 调用并校验其返回文本，再与角色 Prompt 组合；`AgentApplication.context_builder` 选择实现，bootstrap 显式注入。该策略在组装本次运行的业务提示词时使用，消息中间件在每次模型调用前消费新消息。两者都可由应用选择，分别保留文本构造和运行钩子的职责。

已确认的接入方向：整体迁入持久化消息盒子、运行控制接口及实现、消息中间件和协调器唤醒/收尾逻辑，复用 DATGS 的 `RuntimeApplication` 作为应用装配入口。迁入 `ContextBuilder` 时由该入口提供上下文策略；中间件继续用已有构造方法，为其补齐当前运行的 control 等所需依赖，由 AI4SS 应用选择消息中间件。`sessions/bootstrap.py` 将现有 `runtime_factory=AgentRuntimeOrchestrator` 改为显式工厂，为异步主子运行注入各自身份绑定的 control；中间件按每次运行创建。共享中间件放在 harness，通过接口访问消息；数据库和运行调度保留在 sessions。Harness 消费应用提供的策略与中间件，`presentation_version` 继续只选择输出投影。

DARPA 中空闲 Agent 由协调器启动后读取消息，子任务完成/失败通知走同一消息盒子。停止与继续按下文已确认合同接入。开发验收需覆盖主子消息隔离、投递时机、轮次结束与入队竞争，以及消息进入 checkpoint 和确认前后重启时的恢复与去重。本人随后授权每确认一项即派发，实施状态由[开发清单](/archive/records/semantic/entities/projects/datgs/ai4ss/design-2026-10-28.md#10-月-28-日先确定范围与前端约定)维护。

### 运行中输入与待发送队列（2026-10-28）

**已决定，待开发与验收。** 本人认可并选择沿用 DARPA 的输入交互：运行中普通发送默认排队到本轮结束，用户可主动点击“引导”；尚未进入执行的排队消息支持撤回和再次编辑。

前端普通发送显式传 `delivery="after_current"`；引导把对应消息切为 `immediate`，在下次模型调用前送入，等待当前模型和工具调用结束。再次编辑先撤回，成功后把文字和附件恢复到输入框，修改后使用新消息 ID 发送；已进入执行的消息不允许撤回。后端沿用 DARPA 的消息与待输入接口，`SendAgentMessageRequest` 默认 `immediate`，前端显式表达排队选择；`UpdatePendingInputRequest` 只改变投递方式，正文编辑复用撤回重填。

源码依据为 DARPA 后端 `sessions/schemas.py`、`sessions/api.py`、`sessions/service.py` 的 `update_pending_input` 和 `sessions/repositories/agent_message_repository.py`；前端 `hooks/use-agent-chat.ts:528`、`hooks/use-chat-input.ts`、`components/agent-chat/message-delivery.tsx`。确认后已向 backend manager 增量派发后端存储、投递控制和接口接入；前端组件由主控继续对接。直接向子 Agent 输入的权限另行讨论。

### 停止与继续（2026-10-28）

**已决定，待开发与验收。** 本人明确选择沿用 DARPA 的停止与继续行为：停止当前 Agent 及仍执行的后代，单独停止子 Agent 只影响该分支；保存历史、上下文和已生成文件，已完成子任务的结果保留。AI4SS 新链路沿用 `cancelled`，界面显示“已停止”并提供“继续”；DATGS 既有消费者的 `paused` 合同按兼容约定保留。

继续时按同次 `stop_scope` 恢复相应轮次及后代，复用已完成子任务结果。显式停止后，子任务完成通知不自动唤醒父任务。`after_current` 消息随停止取消，继续时不自动恢复；已绑定当前轮次、尚未公开投递的 `immediate` 用户输入保留，供继续、编辑或撤回。

源码依据为 DARPA `sessions/agent_control.py` 的 `cancel_agent`、`continue_tree` 和 `notify_parent_completion`，以及 `sessions/repositories/agent_message_repository.py` 的 `accept_continuation`、`cancel_queued`、`claim_next_turn`。该项已增量派发 backend manager，接入时一并处理 DATGS 业务终结钩子与 `ResearchDomainRunGuard` 的释放和重新获取；开发验收覆盖停止期间创建后代、通知到达、原轮继续和排队消息状态。

### 历史与恢复（2026-10-28）

**已决定，待开发与验收。** 本人确认整体沿用 DARPA 的历史分页、快照及事件恢复。按完整轮次分页，默认每页 3 轮、允许 1—10 轮；首次连接显式请求最近 3 轮快照，之后接收增量事件。断线携带游标续接；服务端报告 `stream_expired` 时，消费端清除游标并重新请求快照。刷新只读取已有结果，不触发 Agent 重新执行。

DARPA `2c2317f8` 的 `sessions/api.py` 历史接口、`service.py:365` 的 `subscribe_session_events`，以及前端 `lib/agent/api.ts`、`hooks/use-agent-chat.ts:320` 提供迁入依据。后端快照 `history_limit` 缺省 `None` 保留，调用方显式传 3；实时、快照、历史和详情读取已保存的 `presentation_version`，权限和项目归属接回 DATGS。Manager 已纳入 E 项，并核对 DATGS 已有相同轮次分页规则，应直接复用，重点接入会话级快照与事件续接。

实现与验收覆盖分页边界、运行中快照与增量衔接、事件流过期回退、新旧投影一致及旧消费者兼容。E 依赖版本化输出 B；队列/停止控制 D 的事件再接入 E，应用装配 C 独立推进。实施状态统一见[开发清单](/archive/records/semantic/entities/projects/datgs/ai4ss/design-2026-10-28.md#当前七项后端讨论范围)。

### 文件与无需 OSS 的交付（2026-10-28）

**当前要求已确认，F1 已通过 PR933 合入 develop，待应用部署与验收；F2 独立后置。** 本人此前明确要求“无需 OSS 交付复用 DARPA 的即可”。沿用 DATGS 项目共享 Sandbox 和现有授权，迁入 DARPA 的本地文件引用、按需读取、预览与下载；已可用的 OSS 发布和学术交付行为保留。上传额度、重名规则本轮不改，目录显示名称留待前端讨论。

DARPA `WorkspaceService.tool_file_reference` 从真实文件路径生成 `content.type=file`、`file_id`，outputs 下文件标记 `delivery=True`；写文件工具可显式包含交付标记。接入保留 DATGS 已有文件 ID 算法和写作应用的目录映射、可见性规则。文件身份由原始路径解析，不能从已经截短的展示标签反推。旧 `ArtifactModel.url` 为非空，新的本地文件交付直接使用文件引用，保留旧 URL 发布消费者，无需另建交付登记体系。

**Markdown 下载的当前要求（2026-11-01，本人明确）：** `format=md-bundle` 遇到本地图片时，将图片上传 OSS，并将 Markdown 中的图片地址替换为上传后的 URL，下载结果仍为 `.md`。旧记录中的自动返回 ZIP 方向已被本次说明替代。PR933已据此修订；本地文件读取与预览继续沿用Sandbox能力，DOCX/PDF使用经过授权的本地资源副本加载图片。

**预览与文档样式（2026-11-01，本人明确）：** 保留`preview`和`presentation-preview`，本轮无需统一接口；表格和题注与DARPA对齐。已合入的导出采用居中三线表，顶/底线1.5pt、表头下线0.75pt；图片及表格题注居中、零缩进、加粗、不斜体、9pt。PR933具体修订、旧客户端兼容范围和验证边界见[审查与修订结果](/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md#pr933旧客户端兼容审查2026-11-01)。

实施拆分为 F1 文件服务与预览下载、F2 工具与投影引用：F1 可独立推进；F2 依赖工具注册 A 和投影 B，解析器由 bootstrap 注入 projector。后续与 E/D 联合验证实时输出、刷新历史和异步任务产物。实施状态见[开发清单](/archive/records/semantic/entities/projects/datgs/ai4ss/design-2026-10-28.md#10-月-28-日先确定范围与前端约定)。

### 公共 Prompt 与通用 Skill（2026-10-28）

**当前决定（2026-10-29）：AI4SS 的 general/academic 两类主助手暂不携带任何 Skill 或子智能体；不修改其他应用的共享角色提示词。** 本人检查 G2 #932 对 Chat 研究、写作、复核三个专业角色的六份中英文提示词修改后，明确要求先撤销这些修改，并清空 AI4SS 自身挂载的 Skill 与子智能体。运行装配应移除相应工具和使用指引，实际能力解析需确认空白名单不回退为全部启用。G1 已合入的应用私有资源暂保留，当前不挂载；实施状态统一见[开发清单](/semantic/entities/projects/datgs/ai4ss-development-plan.md)。

同日核对 Prompt 目录：DARPA `2c2317f8` 将 `working_with_user.md` 放在 `app/modules/agent/harness/prompts/shared/zh/`，由 `harness/prompts/__init__.py` 的 `WORKING_WITH_USER_PROMPT` 常量供角色显式引用。DATGS AI4SS 原主助手定义使用 `Path(__file__).parents[3] / "prompts/{runtime_language}/working_with_user.md"`，实际指向 `applications/ai4ss/prompts/zh/working_with_user.md`，路径可正确读取。本人进一步指出问题是目录归属，通用 Prompt 应放 harness。当前按此修订：公共沟通、输出等规则归入 harness 并显式引用；AI4SS 项目共享、实际文件路径、澄清和交付等业务规则留在应用内。不改其他应用的角色模板或引用，也不自动给全部应用注入新增规则。

该范围已在 G2 `b09bb383` 实施并推送，#932 随后已合入 develop@d4578879：公共文件为 `harness/prompts/shared/zh/working_with_user.md`、`output_format.md`，经 `harness/prompts/__init__.py` 常量引用；业务规则直接合入两个主提示，应用内同名副本和上述 `parents[3]` 引用已移除。两类入口的 Skill、子智能体为空，没有创建/派发工具；AI4SS 八类学术任务不再传专家 ID，保留任务要求。Chat 产品目录与全局 bootstrap 相对目标净差异为零。具体来源、验证、量化表能力边界及新 manager 接续现场见[开发清单](/semantic/entities/projects/datgs/ai4ss-development-plan.md)。

**此前方案（2026-10-28，Skill/子智能体启用部分已由上述决定替代）：** 本人要求迁入 DARPA 的共享规则 Prompt，以及调研、智能体协同等通用 Skill，并认为当前 AI4SS Prompt 有问题。原方案按 DARPA `2c2317f8` 的公共用户沟通、输出格式、Skill 使用和子智能体使用规则组织公共部分，保留 AI4SS 项目上下文、学术澄清与交付收尾等业务约束。

本轮源码核对发现以下具体适配点：

- AI4SS general Prompt 仍要求通过 `publish_artifact` 获取 OSS URL 嵌图，和已确定的本地交付方向冲突；文件链接与图片说明随 F 一起调整。
- DARPA 公共规则写着不同会话工作区隔离，AI4SS 则按项目共享文件；迁入后明确同项目文件共享、会话历史分别保存及实际访问权限。
- DARPA 输出规则使用 `/任务资料/...`，DATGS 使用 `/assistant/...` 及既有输出映射；指令须按目标实际支持的路径生成。
- AI4SS general Prompt 提及 `get_search_results`，显式工具白名单中未列出；目标已有该工具实现，实施时核对最终解析后的工具集合，再决定装配或文字修正。
- 当前 general/academic Prompt 重复嵌入通用工具、Skill、协作与输出规则；迁入时合并原位置的重复或冲突说明，模型配置与有效业务约束保留。

完整迁入 `research@3.0.0`（调研分析，含事实查证与系统调研引用文档）和 `orchestrate-subagents@2.1.1`（子智能体协作）。已有 data-viz、diagram-design、document-reading-contract 先比较必要差异，兼顾旧角色的双语资源和稳定 Skill ID，不整体覆盖已有使用方。

本人随后明确，这两个 Skill 都迁入 **AI4SS 应用自己的 `skills` 目录**。Manager 按现有应用目录约定核对出的目标为 `app/modules/agent/applications/ai4ss/skills/research/` 与同级 `orchestrate-subagents/`。修订 G1 原 PR 来源时，同步把 `applications/ai4ss/skills` 接入现有 bootstrap 的 Skill 根列表，调整装配测试、共享 README 和 G2 引用，避免同一 Skill ID 在共享与应用目录重复注册。该目录修正已通知 manager，因开发协作方式切换先保留现场，尚未执行迁移；实施状态见开发清单。

G1 先迁入完整资源包及注册、清单、引用与运行目录复制验证，可独立推进。G2 在应用装配 C 后调整 AI4SS 定义及公共 Prompt 装配；文件说明随 F、异步工具说明与协同 Skill 启用随 D。各角色只收到其实际工具和 Skill 的说明，旧同步角色继续按原能力使用。验收检查最终渲染 Prompt、角色资源范围和代表任务行为；源码冲突与实际模型行为验证分别记录。

### 上下文用量与整理状态（2026-10-28）

**复用方向已定，待接入与验收。** 本人要求直接复用 DARPA，并提醒上下文压缩此前已同步 DATGS。本轮复核确认 DATGS 已有 `ContextCompactMiddleware`，包括原文保留、摘要校验及 running/completed/failed/cancelled 事件；已有压缩机制和目标模型配置继续使用。

本次补齐后端到前端的展示链：DATGS 的 `token_usage.py` 已记录模型用量，但尚未发布 `agent_context_usage`；当前 Projector 和公开合同尚未消费整理事件，持久化分发也未保存每线程容量。按 DARPA 接入真实用量发布、版本化投影、每线程用量/整理状态持久化，以及实时、历史和快照恢复；前端随后复用 DARPA 的用量与整理状态组件。主子线程分别统计，百分比按实际生效的整理阈值计算。

该增量已交给 manager，优先纳入既有投影 B 和恢复 E 的职责，避免重复实现；压缩算法、模型选择及现行预算适配不重新开发，本轮不扩展手动整理 API。阈值差异作为现有配置事实保留，不把本次复用决定记成重新确认了某个统一数值。源码依据为 DATGS `9b88a1b1` 的 `harness/middleware/context_compact.py:332`、`token_usage.py:130`、`public_projection/projector.py:78`、`events.py` 和 `sessions/public_event_dispatcher.py`，DARPA `2c2317f8` 的用量发布、presentation 和 sessions 恢复链。

### 迁入时的运行依赖、配色和并行顺序（2026-10-28历史方案）

以下记录迁入时的方案讨论。当前结构整理遵循本页开头的11月3日约束，沿用Pages Router与原TypeScript基线、保持已有界面；独立应用构建和重新配色不属于本轮目标。

固定源码版本中，DARPA 为 Next 16.0.8 / React 19.2.1 / Tailwind 4，DATGS 为 Next 13.2.4 / React 18.2.0 / Tailwind 3。依赖版本与构建隔离需结合实际复制范围确定；共享对象是 Agent 会话模块，AI4SS 的应用入口负责自身页面组合。若采用独立应用构建，需要单独管理依赖、锁文件、TypeScript/Tailwind 配置和构建产物，并处理 DATGS 根 tsconfig 全仓库通配的扫描范围。共享模块的目录、应用构建、登录和路由接入仍需实施清单与验证；部署安排和现有客户迁移时间尚未确定。

先明确源文件到目标文件的对应关系、接口差异和公共模块负责人，再并行迁入前端与后端。会话组件与应用的边界明确后，AI4SS 页面布局、业务交互和配色可以与通用会话迁入并行。完整迁入验收包含普通会话、Research 创建任务、流式与刷新恢复、异步子智能体、同项目文件复用、权限隔离及交付下载，并确认旧 DATGS resend 请求仍可用、已有 Research 任务的历史/归属/文件仍可访问；主题调整前后保持业务请求和运行行为一致。当前仅完成源码核查，未完成构建和运行验收。

## AI4SS 作为新应用入口的历史方向（2026-10-26）

汤少坤说明即将负责 AI4SS，并计划同时开发前后端；希望以 AI4SS 为新的应用入口，把 DARPA 已积累及后来新增的功能、UI 处理逻辑迁入 DATGS。此前的[AI4SS 接手调研](/semantic/entities/projects/datgs/ai4ss/2026-10-22-handover/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)提供产品背景，本次说明补充了本人承担前后端的范围。

本人点名的迁移内容包括异步子智能体、文件传输性能和历史对话分页，并要求补查此前评估之后的新增改动。迁移依据包括[10 月 22 日评估](/semantic/entities/projects/darpa/2026-10-22-datgs-migration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)、[文件与历史读取优化](/episodic/2026/10/22/investigations/darpa/2026-10-22-file-loading-performance/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)及本页前后端比较。完整候选、当前代码状态和移植依赖需在后续源码核查中收口。

本人当时希望DATGS采用DARPA的App Router组织方式，考虑由AI4SS先使用，并因原底层耦合提出第二套底层的可能方向。该方向在11月3日明确为沿用Page和既有工程习惯、共享核心；本段保留历史讨论，不再作为当前路由与底层组织要求。

本人另提出新增跨对话功能，要求先调研 Codex，再开发。跨对话包含哪些具体动作、作用于哪些独立对话，以及项目和用户权限范围，尚待调研与需求收口；不把它预先等同于父子智能体消息机制。

Jarvis当时建议以AI4SS验证可复用的Agent会话能力，再逐步向其他应用提供共享能力，并在迁移期保留必要的新旧实现。当前页面、依赖与兼容策略以本页开头的约束和关联源码分析为准。

2026-10-27，汤少坤明确计划当天调研跨对话并梳理迁移，10 月 28 日开始开发，要求一份能表达本人意图、便于阅读的开发同步计划。随后补充当天还要了解 AI4SS 当前状态，并核查共享 Sandbox 是否已实现；当前实现情况尚未确认。已据此更新[AI4SS 开发同步计划](/semantic/entities/projects/datgs/ai4ss-development-plan.md)草稿；具体首批实现顺序与后续排期待当天调研收口。

2026-10-26 的 [React 最佳实践专项审阅](/episodic/2026/10/26/reviews/datgs/2026-10-26-react-architecture-review.md)判断当前前端部分符合：新版聊天已有运行 Hook、纯函数和界面注入点，应优先稳定 QueryClient 生命周期、修复已复现的大纲 Hook 顺序错误，再收紧流式 Context、容器职责和共享模块归属。审阅以 `develop@b8c97f35` 为基线，未修改 DATGS 源码；具体证据、验证范围和建议顺序保存在专项报告中。

## 比较范围

开发机为 `fayu-dev-tsk`。DATGS 的当前仓库位置见[当前开发目录](/semantic/entities/projects/datgs/backend-layout-refactor.md#当前开发目录)，比较刷新后的 `origin/develop@b8c97f35`；DARPA 仓库是 `/home/tsk/projects/darpa_fullstack`，比较刷新后的 `origin/main@ddc38db5`，前端位于 `frontend/`。调查阶段通过 Git 引用读取，未运行构建、产品测试或试移植；后续首批实施的验证单列。各客户线上部署数量仍未核查。

下文 DATGS 源码位置相对于其仓库根目录，DARPA 源码位置相对于 `frontend/`。

## DATGS 的“多个版本”

DATGS 当前主线是一个 Next.js Pages Router 应用。客户配置、界面预设、助手模式和 Git 分支分别承担不同职责，数量不能相乘作为产品数量。

| 类别 | 当前源码中的含义 | 主要证据 |
| --- | --- | --- |
| 客户定制 | 注册 20 个客户号，包括 DATGS、箴研、国信、白山、南网等。构建命令设置 `NEXT_PUBLIC_CUSTOM`，选择品牌、菜单、权限、语言、资源等配置，共用应用和业务组件。配置中的 `version` 也有界面文案用途。20 是配置数量，实际部署另需核对。 | `src/custom-config/index.ts:22`；`write.js:11,126`；`src/pages/_app.tsx:251`。 |
| 界面预设与布局 | UI 预设有 `standard/showcase/sidepanel` 三种，影响首页、输入框、资源选择等；`layoutType` 独立选择侧栏、顶栏、增强侧栏等布局。DATGS 默认组合为 `standard` 预设加 `sidepanel` 布局。教学客户还有聊天样式覆盖。 | `src/hooks/use-custom-info.ts:157`；`src/pages/layout.tsx:19`；`src/components/agent-chat/Chat/hooks/useChatUiPreset.ts:35`；`src/custom-config/datgs.ts:36`。 |
| 极速、专业、学术及 VIP | 同一 `/chat/agent_chat` 页内的助手与权限模式。普通权限对应 `quick-insight`，当前通用文案为极速版；专业对应 `default`，学术对应 `academic`，并有 VIP 模式。共用聊天组件、状态及会话服务。 | `src/components/agent-chat/Chat/utils/assistantMode.ts:64,81`；`src/pages/chat/agent_chat/index.tsx:19`。 |
| 新旧业务实现 | 旧 `/chat/smart_chat` 使用 `components/Chat` 和旧 store；新 `/chat/agent_chat` 使用 `components/agent-chat` 及自己的 store。IPAS、中东客户仍将旧聊天列为菜单。`/autowrite/*` 与 `/chat/write` 也有各自业务容器。 | `src/pages/chat/smart_chat/index.tsx:14`；`src/pages/chat/agent_chat/index.tsx:19`；`src/custom-config/ipas.ts:134`、`middleEast.ts:136`；`src/pages/chat/write/index.tsx:3`。 |
| 审验 V1/V2 | 统一 `/intelligent-review` 页内注册论文、论文 V2、皮书、皮书 V2、专报、通用六种方案，分别选择助手和权限；V2 接动态方案流程，共用 `ReviewHomeContainer` 等组件与 Agent Session 服务。 | `src/components/intelligent-review/reviewDomain.ts:57,108,134`；`ReviewHomeContainer.tsx:8`。 |
| Git 代码线 | 存在 `main/develop/develop-custom/main-custom/prod-custom/main-old` 等引用。客户构建脚本选择配置，不切换 Git 分支。各历史分支对应哪些在用部署，本轮未核查。 | `write.js:123`；`src/routes.ts:26`；远端引用列表。 |

南网当前已纳入这套客户构建：客户号 `southnet`、接口平台号 `nanwang`、部署前缀 `/nwdec`，有独立登录页与菜单策略。政研、调研两个页面包装同一个 `AgentChatPage`。证据为 `src/custom-config/southnet.ts:10,55,58,162`、`src/pages/chat/policy_research/index.tsx:2`、`src/pages/chat/survey/index.tsx:2`。

`page-old.tsx`、`ChatNavbar.old.tsx` 未找到当前导入引用；与仍有客户菜单消费的旧聊天分别处理。

## 两边前端的实际差异

| 范围 | DATGS | DARPA | 迁移含义 |
| --- | --- | --- | --- |
| 框架与路由 | Next 13.2.4、React 18.2、Pages Router，`_app` 统一 Provider 和布局。 | Next 16.0.8、React 19.2.1、App Router，根布局和路由组组织 Provider、认证及页面外壳。 | 复制页面涉及路由 Hook、布局、Provider 和版本兼容。 |
| 组件与样式 | 主要使用 Arco Design、Less，并混用 Tailwind 等。 | 主要使用 Tailwind 4、Radix 及其组件体系。 | 页面同时依赖样式、图标、基础组件和主题，需要随消费关系适配。 |
| 聊天共享核心 | `ChatContainer` 拆出运行、导航、布局等 Hook，已有输入框、空白页和 `presentationAdapter` 等注入点；公开 Cells 再投影到原有消息模型。 | `AgentChatPage` 提供 Sidebar、MessageList、Composer 等替换接口，共用 `useAgentChat` 和 Cell/Turn 时间线。人物页单独组织页面，继续复用 Hook、消息和工作区。 | 两边均已有共享核心。可围绕现有页面逐步迁移，需处理状态和呈现模型。 |
| 会话协议 | 使用 `thread_id/turn_id/revision`、公开 Cells 与 SSE；当前类型和 reducer 消费 `cell_delta/cell_state/stream_end`。 | 同类身份和 Cell 基础上增加快照、轮次状态、容量、运行中输入事件和整理 Cell；Hook 直接导入 API 函数。 | 具有共同基础，完整运行逻辑仍需对齐接口与事件。DARPA Hook 当前没有传输注入入口。 |
| 登录与客户边界 | 本地 token、客户 `platform` 请求头、客户路由、权限及额度逻辑。 | DARPA token Cookie、Bearer 请求头、自己的用户接口、认证外壳和菜单。 | 整站替换必须承接 DATGS 的用户身份、客户与权限语义。 |

主要源码：两仓 `package.json`；DATGS `src/pages/_app.tsx`、`src/components/agent-chat/Chat/ChatContainer.tsx`、`types.ts`、`hooks/useAgentSessionRuntime.ts`、`runtime/publicCells.ts:257`、`src/types/agentSession.ts:397,478`、`src/services/apiRequest.ts`；DARPA `app/layout.tsx:32`、`app/providers.tsx:13`、`components/agent-chat/agent-chat-page.tsx:27`、`components/parallel-dialogue/persona-chat-page.tsx:29`、`hooks/use-agent-chat.ts:6,95,235`、`lib/agent/protocol.ts:115`、`lib/agent/api.ts:41,387,424`。

## 迁移判断与建议

### 多客户复用目标（2026-10-26 补充）

汤少坤明确说明：产品面向多个客户，希望共享底层逻辑，允许 UI 不一致，并有部分功能差异。这是已确认的目标；以下为整体组织建议，已实施范围以首批记录为准。

建议以共享业务核心、可组合的客户界面和明确的功能配置组织前端。品牌、颜色、文案和菜单等用配置；输入框、侧栏、首页及差异较大的工作区界面用独立组件组合；聊天、写作、审验按业务模块按需接入。客户专属业务流程在所属模块维护，已有可复用部分继续共享，避免在各处累积客户名称判断。前端选择功能和界面，实际业务权限由后端校验。

同一套源码可以按客户构建、独立部署；共享源码不要求客户共用运行实例或业务数据。本次未确定统一部署或独立部署方案。

SPA（Single Page Application，单页应用）描述浏览器主要通过切换界面和获取数据完成导航的方式，产品仍可包含多个页面和 URL。多客户复用与浏览器加载方式是独立的选择，Next.js 也能构建 SPA。现有 DATGS 已有客户配置和聊天组件注入点，当前建议优先沿既有 Next.js 整理共享边界；此前“从零建设时优先评估 React Router + Vite SPA”的建议适用于新建项目候选比较，现有项目前端不据此启动框架替换。

### 升级与客户发布建议（2026-10-26）

汤少坤追问版本如何升级、是否会牵动整个系统。以下是 Jarvis 对多客户升级的建议，尚未实施或核验当前发布流水线。

共享代码的变更影响与实际客户发布分别管理。客户专属菜单或界面调整主要验证该客户；共享会话、附件和历史逻辑调整覆盖使用它们的客户及业务；全局样式、根 Provider 或 React/Next.js 依赖升级覆盖所有在用客户构建和布局。共享核心保持清晰的状态、动作与接口边界，客户界面依照这些边界组合。

建议按小范围改动、受影响业务回归、客户构建、预发布验证、获准后的分批发布推进。兼容修复保留客户界面的原有调用方式；改变公开字段、参数、状态语义或必填项时，明确消费方迁移与必要的兼容期。框架大版本升级单独处理依赖和破坏性变更，客户专属需求继续在对应界面或业务模块维护。

采用客户独立部署时，每次发布记录源码提交、客户配置、依赖锁定信息、构建产物和兼容的后端版本，保留上一版产物，以便按客户升级与回退。客户可在有维护安排的期限内分批升级；共享代码合入后不会自动改变尚未部署的客户运行版本。统一运行实例则需要该实例支持相应发布隔离，不能直接假设客户可以独立回退。

前后端共用关系决定真实隔离范围。若后端先删除旧前端使用的字段或改变响应语义，未升级客户也可能受影响。共享后端升级应保留旧前端所需合同，确认消费者迁完后再收尾；前端产物回退仍依赖接口兼容，涉及数据结构和持久化变更时另行安排迁移与恢复。

### 客户配置专项核查（2026-10-26）

汤少坤进一步要求细看客户配置，并明确表达希望改造、同时担心影响已有客户。已逐项检查注册配置及其消费链，完整客户差异、构建冲突、配置类型分叉和改造顺序见[客户配置调研报告](/semantic/entities/projects/datgs/2026-10-26-customer-configuration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。

Jarvis 建议保留客户独立声明，复用现有 UI 预设和聊天组件替换入口，将重复路由与权限项归到所属业务模块。首批已实施配置类型修正、原预设解析归位与新构建入口，重复菜单抽取及客户布局分支整理留待后续。线上客户入口、采用版本与后端实例的对应关系仍待核查。

### 首批实施与验证（2026-10-26）

开发机任务分支为 `user/tangshaokun/frontend-customer-config`，基线为 `origin/develop@b8c97f35`。配置对照工具提交 `30138dcb`，产品整理提交 `23884faf`，验证文档提交 `1a5ed251`。已推送并创建 [PR #1286](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1286)，目标 `develop`，当日收尾时待评审、未合并。开发期间使用 `/home/tsk/projects/worktrees/datgs/frontend-customer-config`，未改共享主检出的环境文件。

20 份客户文件的运行值原样保留，统一显式使用 `custom-config/types.ts` 中的 `CustomInfo`。`permissionConfig` 使用现有权限 key 枚举；补齐写作品牌字段。原 `resolveUiPreset` 和默认表迁入 `custom-config/ui-presets.ts`，原 Hook 调用它，写作品牌读取器保留自己的默认值。

新 `yarn build:customer <客户号>` 先检查全部客户配置，再将六个客户参数传给构建子进程，写入 `.next-customers/<客户号>`；`start:customer` 选取同一产物。原切客户命令、`.env` 写入和 `.next` 部署流程保留。IPAS 原导入语句被旧正则漏识别的问题一并修复，已作为有意构建行为变化单列。

`yarn check:customer-parity b8c97f35` 执行新旧源码，对全部 20 客户比较三种运行前缀和三种构建参数情况，配置、顺序、平台、写作品牌和默认入口对照通过。原有 119 项相关测试仍为 111 通过、8 项既有失败；新增 25 项隔离构建测试全通过。三种故意填写错误的配置均被类型检查拒绝。

白山根路径和南网 `/nwdec` 的真实生产构建、独立启动与 HTTP 检查均通过：登录页、各自 14 个 Next 页面资源和品牌图均返回 200，入口跳转符合各自前缀，四份环境文件字节不变；南网检查期间白山正在单独构建。构建仍报告原政策仿真页面的三个 Arco 图标缺失导出警告，详情和八项既有测试失败见 PR 内 `docs/customer-config-validation.md`。

浏览器像素、真实账号及登录后的完整业务操作仍属于预发布验收范围。本批没有合入 develop 或部署客户实例。临时服务已停止，确认无进程或容器占用后，开发机任务工作树已回收；远端主题分支和三个提交保留，主检出原有 `.env.local` 修改保持原样。

### 从 DARPA 复用的范围

本节保留后续复用候选与依赖分析；本轮内部整理采用上方最新范围，展示替换需要另行确定。

直接替换整站的范围较大。DATGS 的客户菜单和权限之外，写作有正文版本、批注改稿和阶段确认，审验有主稿定位、方案、材料和报告等专用状态与接口。这些业务需要逐项承接。证据为 `src/services/writeService.ts:82,153,539,596`、`src/services/agentSessionService.ts:40,80` 和 `src/types/agentSession.ts` 中的审验结构。

建议先以新版 `/chat/agent_chat` 为迁移范围，复用 DARPA 的消息、工具结果、引用与工作区呈现方式，接入 DATGS 现有客户配置、权限及会话服务。页面组件可以拆开复用；复制完整 `useAgentChat` 需要先适配其 API 依赖、快照和事件语义。是否同时升级 Next.js，应作为明确的范围选择。官方迁移指南支持 `pages/app` 并存和逐页迁移；实际引入 DARPA 源码仍需处理路由和依赖兼容。

工具展示和工作区也有后端依赖：DARPA Presenter 使用工具名和公开摘要字段，详情通过 Cell 分页接口读取；文件阅读、知识原件和摘要各有接口。工具扩展中的 `registryOverrides` 当前只替换 View，Presenter 仍取内置注册表。证据为 DARPA `components/agent-chat/tool-presentation.ts:27,33`、`tool-presenter.ts:76`、`workspace-panel.tsx:202`、`knowledge-source-preview.tsx:96,103`、`lib/agent/api.ts:317,454`。

容量与整理展示、运行中消息和异步子任务等能力需与后端一起接入。后端当前差异以[后端架构比较](/semantic/entities/projects/datgs/backend-layout-refactor.md#darpa-后端架构比较2026-10-26)为准；本页只保存前端版本关系与复用边界。
