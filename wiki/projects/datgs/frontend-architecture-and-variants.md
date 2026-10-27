---
type: Note
title: DATGS 前端架构、版本组织与 DARPA 复用边界
description: 2026-10-26 首批客户配置整理已实施；另提出以 AI4SS 接入 DARPA 前后端能力、App Router、新底层与跨对话功能
tags: [work, datgs, darpa, frontend, architecture]
status: stable
generated:
  by: agent:jarvis
sources:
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
  - resource: https://nextjs.org/docs/app/guides/upgrading/version-16
    title: Next.js 官方升级与破坏性变更说明
  - resource: conversation://codex/01a17873-0f4c-7972-a740-f805e902871a
    author: human:tang-shaokun
    title: 2026-10-26 明确将同时开发 AI4SS 前后端，提出 DARPA 增量迁移、App Router、新底层和跨对话调研方向
---

# DATGS 前端架构、版本组织与 DARPA 复用边界

2026-10-26，汤少坤希望了解两项目前端架构差异、DATGS 多版本的含义，以及换用 DARPA 前端的难度。下文保留当日源码核查与后续建议；同日已授权首批内部整理，实施情况单列如下。DARPA 展示替换与框架升级仍是后续候选。

现有客户的首批内部整理范围：汤少坤要求客户完全看不出改动，且后端无需修改接口，希望通过图和目录示意理解客户配置划分；随后明确要求动手实施，并要求有办法确认多个客户的结果一致。首批聚焦配置类型、现有预设解析归位及客户构建隔离，复用现有组件、样式、URL、请求和事件处理，以改造前后对照作为验收依据。客户号关系及完整建议目录见[客户配置调研报告](../../research/datgs/2026-10-26-customer-configuration/调研报告.md#客户号与建议目录2026-10-26-补充)。同日另提出下方 AI4SS 专项方向，允许讨论前后端共同演进；该专项的实施范围与架构仍在梳理。

## AI4SS 作为新应用入口的方向（2026-10-26）

汤少坤说明即将负责 AI4SS，并计划同时开发前后端；希望以 AI4SS 为新的应用入口，把 DARPA 已积累及后来新增的功能、UI 处理逻辑迁入 DATGS。此前的[AI4SS 接手调研](../../research/ai4ss/2026-10-22-handover/调研报告.md)提供产品背景，本次说明补充了本人承担前后端的范围。

本人点名的迁移内容包括异步子智能体、文件传输性能和历史对话分页，并要求补查此前评估之后的新增改动。迁移依据包括[10 月 22 日评估](../../research/darpa/2026-10-22-datgs-migration/调研报告.md)、[文件与历史读取优化](../../research/darpa/2026-10-22-file-loading-performance/调研报告.md)及本页前后端比较。完整候选、当前代码状态和移植依赖需在后续源码核查中收口。

本人希望 DATGS 也采用 DARPA 的 App Router 组织方式，考虑由 AI4SS 先使用；由于现有第一套底层耦合严重，提出可能需要第二套底层能力。这里记录为本人提出的方案方向，尚未确定采用同一 Next.js 工程内的新路由入口、独立前端应用，或具体的新旧运行机制边界。

本人另提出新增跨对话功能，要求先调研 Codex，再开发。跨对话包含哪些具体动作、作用于哪些独立对话，以及项目和用户权限范围，尚待调研与需求收口；不把它预先等同于父子智能体消息机制。

Jarvis 的当前建议是以 AI4SS 验证渐进式改造：应用层维护研究业务和界面，共享层逐项承接会话、事件、异步协作、文件与历史能力；新旧实现可以在迁移期并行，成熟能力逐步供其他应用复用。App Router 处理页面与布局组织，业务耦合还需通过实际状态、接口和应用装配边界解决。现有客户的行为兼容、框架依赖升级范围及旧数据兼容需要纳入后续方案。本次只核对理解并整理 AI4SS 方向，尚未修改该专项的产品代码。

2026-10-27，汤少坤明确计划当天调研跨对话并梳理迁移，10 月 28 日开始开发，要求一份能表达本人意图、便于阅读的开发同步计划。随后补充当天还要了解 AI4SS 当前状态，并核查共享 Sandbox 是否已实现；当前实现情况尚未确认。已据此更新[AI4SS 开发同步计划](ai4ss-development-plan.md)草稿；具体首批实现顺序与后续排期待当天调研收口。

2026-10-26 的 [React 最佳实践专项审阅](../../research/datgs/2026-10-26-react-architecture-review.md)判断当前前端部分符合：新版聊天已有运行 Hook、纯函数和界面注入点，应优先稳定 QueryClient 生命周期、修复已复现的大纲 Hook 顺序错误，再收紧流式 Context、容器职责和共享模块归属。审阅以 `develop@b8c97f35` 为基线，未修改 DATGS 源码；具体证据、验证范围和建议顺序保存在专项报告中。

## 比较范围

开发机为 `fayu-dev-tsk`。DATGS 的当前仓库位置见[当前开发目录](backend-layout-refactor.md#当前开发目录)，比较刷新后的 `origin/develop@b8c97f35`；DARPA 仓库是 `/home/tsk/projects/darpa_fullstack`，比较刷新后的 `origin/main@ddc38db5`，前端位于 `frontend/`。调查阶段通过 Git 引用读取，未运行构建、产品测试或试移植；后续首批实施的验证单列。各客户线上部署数量仍未核查。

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

汤少坤进一步要求细看客户配置，并明确表达希望改造、同时担心影响已有客户。已逐项检查注册配置及其消费链，完整客户差异、构建冲突、配置类型分叉和改造顺序见[客户配置调研报告](../../research/datgs/2026-10-26-customer-configuration/调研报告.md)。

Jarvis 建议保留客户独立声明，复用现有 UI 预设和聊天组件替换入口，将重复路由与权限项归到所属业务模块。首批已实施配置类型修正、原预设解析归位与新构建入口，重复菜单抽取及客户布局分支整理留待后续。线上客户入口、采用版本与后端实例的对应关系仍待核查。

### 首批实施与验证（2026-10-26）

开发机任务分支为 `user/tangshaokun/frontend-customer-config`，基线为 `origin/develop@b8c97f35`。配置对照工具提交 `30138dcb`，产品整理提交 `23884faf`，验证文档提交 `1a5ed251`。已推送并创建 [PR #1286](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1286)，目标 `develop`，当日收尾时待评审、未合并。开发期间使用 `/home/tsk/projects/worktrees/datgs/frontend-customer-config`，未改共享主检出的环境文件。

20 份客户文件的运行值原样保留，统一显式使用 `custom-config/types.ts` 中的 `CustomInfo`。`permissionConfig` 使用现有权限 key 枚举；补齐写作品牌字段。原 `resolveUiPreset` 和默认表迁入 `custom-config/ui-presets.ts`，原 Hook 调用它，写作品牌读取器保留自己的默认值。

新 `yarn build:customer <客户号>` 先检查全部客户配置，再将六个客户参数传给构建子进程，写入 `.next-customers/<客户号>`；`start:customer` 选取同一产物。原切客户命令、`.env` 写入和 `.next` 部署流程保留。IPAS 原导入语句被旧正则漏识别的问题一并修复，已作为有意构建行为变化单列。

`yarn check:customer-parity b8c97f35` 执行新旧源码，对全部 20 客户比较三种运行前缀和三种构建参数情况，配置、顺序、平台、写作品牌和默认入口对照通过。原有 119 项相关测试仍为 111 通过、8 项既有失败；新增 25 项隔离构建测试全通过。三种故意填写错误的配置均被类型检查拒绝。

白山根路径和南网 `/nwdec` 的真实生产构建、独立启动与 HTTP 检查均通过：登录页、各自 14 个 Next 页面资源和品牌图均返回 200，入口跳转符合各自前缀，四份环境文件字节不变；南网检查期间白山正在单独构建。构建仍报告原政策仿真页面的三个 Arco 图标缺失导出警告，详情和八项既有测试失败见 PR 内 `docs/customer-config-validation.md`。

浏览器像素、真实账号及登录后的完整业务操作仍属于预发布验收范围。本批没有合并 develop 或部署客户实例。临时服务已停止，确认无进程或容器占用后，开发机任务工作树已回收；远端主题分支和三个提交保留，主检出原有 `.env.local` 修改保持原样。

### 从 DARPA 复用的范围

本节保留后续复用候选与依赖分析；本轮内部整理采用上方最新范围，展示替换需要另行确定。

直接替换整站的范围较大。DATGS 的客户菜单和权限之外，写作有正文版本、批注改稿和阶段确认，审验有主稿定位、方案、材料和报告等专用状态与接口。这些业务需要逐项承接。证据为 `src/services/writeService.ts:82,153,539,596`、`src/services/agentSessionService.ts:40,80` 和 `src/types/agentSession.ts` 中的审验结构。

建议先以新版 `/chat/agent_chat` 为迁移范围，复用 DARPA 的消息、工具结果、引用与工作区呈现方式，接入 DATGS 现有客户配置、权限及会话服务。页面组件可以拆开复用；复制完整 `useAgentChat` 需要先适配其 API 依赖、快照和事件语义。是否同时升级 Next.js，应作为明确的范围选择。官方迁移指南支持 `pages/app` 并存和逐页迁移；实际引入 DARPA 源码仍需处理路由和依赖兼容。

工具展示和工作区也有后端依赖：DARPA Presenter 使用工具名和公开摘要字段，详情通过 Cell 分页接口读取；文件阅读、知识原件和摘要各有接口。工具扩展中的 `registryOverrides` 当前只替换 View，Presenter 仍取内置注册表。证据为 DARPA `components/agent-chat/tool-presentation.ts:27,33`、`tool-presenter.ts:76`、`workspace-panel.tsx:202`、`knowledge-source-preview.tsx:96,103`、`lib/agent/api.ts:317,454`。

容量与整理展示、运行中消息和异步子任务等能力需与后端一起接入。后端当前差异以[后端架构比较](backend-layout-refactor.md#darpa-后端架构比较2026-10-26)为准；本页只保存前端版本关系与复用边界。
