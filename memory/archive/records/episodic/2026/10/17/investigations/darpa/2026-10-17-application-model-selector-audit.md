---
type: Research Record
title: "DARPA 应用／助手二级选择与 general 改名"
description: "研究记录：DARPA 应用／助手二级选择与 general 改名；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-17-application-model-selector-audit.md"
    author: project:lifekernel
  - id: composer-label-audit-20261020
    resource: "command://ssh/fayu-dev-tsk/2026-10-20-composer-assistant-label-audit"
    author: Jarvis
  - id: agent-hover-feedback-20261020
    resource: "git://darpa_fullstack/cad89a2c"
    author: Jarvis
  - id: agent-collapse-focus-20261020
    resource: "git://darpa_fullstack/78195e76"
    author: Jarvis
  - id: agent-interaction-pr-20261020
    resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/15"
    author: Jarvis
---

# DARPA 应用／助手二级选择与 general 改名

日期：2026-10-17，北京时间。任务来源：汤少坤要求排查 `test` 改名、`/agent` 的 application/model 二级选择，以及当前选择是否切换页面。

## 输入框显示应用与版本（2026-10-20）

汤少坤确认将 `/agent` 输入框的助手按钮改为“应用 · 版本”，当前代码显示“通用 · 专业版”或“对标镜鉴 · 专业版”。`frontend/components/agent-chat/composer-controls.tsx:34` 直接使用已选应用与助手的中文名称，展开菜单的应用／助手层级、业务 ID 与已有会话锁定规则保持原样。

在 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/composer-application-label/darpa_fullstack` 的 `dev/composer-application-label` 分支完成，提交 `b7fe175b` 已快进合入主工作区 `develop`。只修改按钮文字及现有真实集成测试的两处预期；后端源码为 `a92ee597`，本轮没有后端修改。

TypeScript、相关 ESLint 和差异检查通过。复用现有真实 FastAPI、独立 PostgreSQL、Redis、React/JSDOM 入口，10 个集成场景全部通过（Pytest 入口 1 项通过，125.58 秒），其中确认浏览另一个应用时保留当前选择、提交新助手后显示对应应用名称，以及草稿、附件和设置保留。没有执行浏览器视觉验收。

本人随后明确要求立即重启前端。通过 `service/frontend-build.sh && service/frontend-start.sh` 完成构建与更新，63 个静态页面生成成功；更新后运行 `develop@b7fe175b`，Build ID 为 `g5L9zcwO4BRBRcCemvQIY`，PID 为 `1219349`。端口 7000 的 `/login` 返回 200，通过 HTTP 读取实际服务的 JavaScript，确认按钮已组合应用名称、间隔点和助手名称。后端没有重启；主工作区保留原有 `.vscode/settings.json` 修改。任务工作树已回收，分支与提交保留。

修改前的只读核查：`develop@1c07a884` 的按钮只渲染助手名称，两个应用因此都显示“专业版”；该逻辑来自 2026-10-17 的 `7a820e6e`。端口 7000 实际提供的前端 JavaScript 与源码一致。展开菜单可见应用，历史条目已有“应用 · 助手”名称。

### 助手菜单与工具悬停优化（2026-10-20）

本人提供截图，要求优化菜单的 hover 体验，并检查工具悬停灰底、文字与图标高度不一致及共用组件的影响范围。核查确认：菜单缺少颜色过渡，悬停与当前项使用相同背景；工具灰底由 `.agent-disclosure-target` 同时控制单个工具、工具组和执行过程标题；紧凑资料引用使用 `align-bottom` 并带上下留白，工具图标另外使用固定上边距，混合了不同的行内定位规则。未测量帧率，以上证据用于解释交互反馈和排版问题。

当前实现：

- 助手菜单采用 150ms 颜色过渡，鼠标经过左列时预览右列，键盘焦点和点击也可以预览；点击右侧助手才更改实际选择。重新打开时定位到当前应用，触屏移入不触发悬停预览。
- 单个工具、工具组和执行过程标题通过共用样式使用文字加深与箭头反馈；工具摘要中的文件链接通过文字颜色和下划线提示可点击。焦点提示使用 `:focus-visible` 及其后代匹配；鼠标点击收起并移出区域后，普通焦点不维持悬停外观，键盘操作继续显示提示。
- 紧凑文件与来源引用使用共用的文字基线规则，文字自身负责省略显示，文件图标在引用内部居中；单个工具与工具组统一首行行高，类型图标、状态图标和耗时按该行高居中。正文文件链接继续使用可换行的行内结构。
- 知识库选项和记忆用量按钮补充相同的短过渡；本次新增过渡遵循减少动态效果设置。作用范围是对应 Agent 组件，没有修改全站字体、图标或背景色规则。

在 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/agent-hover-feedback/darpa_fullstack` 的 `dev/agent-hover-feedback` 分支完成，功能提交为 `cad89a2c`。整合主分支的工具展开定位修复 `a47915ac` 后，`3ef9a72a` 已快进合入 `develop`。

49 项相关前端回归检查、TypeScript 和相关 ESLint 通过；真实 FastAPI、独立 PostgreSQL、Redis、React/JSDOM 的 10 个场景全部通过（Pytest 入口 1 项通过，77.90 秒），包含鼠标、键盘、触屏、重新打开菜单、实际选择与输入保留。整合最新主分支后，13 项直接消费者检查、类型检查与相关 Lint 通过。

正式构建生成 63 个静态页面，前端已更新为 `develop@3ef9a72a`，Build ID 为 `DSyZUUR7OEPeOZKNV6VDk`，PID 为 `1336216`。登录入口和后端文档入口返回 200，实际提供的 JavaScript 包含新的基线布局，样式文件可正常读取。后端为 `2a5611f9`，本轮没有修改或重启后端。临时工作树已回收，分支与提交保留；主工作区原有 `.vscode/settings.json` 修改保留。浏览器里的视觉效果和实际帧率尚未验收。

本人随后反馈收起工具并移开鼠标后，箭头和文字加深仍然存在；源码确认共用样式的 `:focus-within` 会匹配鼠标点击后保留的焦点。`78195e76` 统一改用可见焦点条件，并按[执行段要求](/semantic/entities/projects/darpa/agent/architecture.md#执行段与后续交互2026-10-16)修正整轮收起后的工具范围。提交已合入开发机 `develop` 并完成正式构建、前端重启，Build ID 为 `YGk04WFq3juvKzHVVFmpi`，PID 为 `1462293`。23 项相关回归、TypeScript、ESLint 通过，前后端 HTTP 入口均返回 200。后端进程仍为 `1308452`，本轮未重启；验收时后端源码为 `c84d8b68`。尚未进行浏览器视觉验收。

2026-10-20 20:06 按本人要求创建 [fullstack PR #15：修复 Agent 应用选择与工具折叠交互](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/15)，从 `user/tangshaokun/20261020_fix_agent_interaction` 提交到 `main`，创建时状态为 `UNDER_REVIEW`。PR 以 `origin/main@ab435d12` 为基线，包含应用与版本标签、悬停与排版反馈、整轮折叠及焦点修复三项修改，对应提交为 `ae5f41d4`、`679bb945`、`5e425e8c`。独立 PR 分支的 23 项回归、TypeScript、相关 ESLint 与正式构建均通过，生成 63 个静态页面；助手菜单沿用上述真实集成验证结果，浏览器视觉效果与实际帧率尚未验收。

## 已确认实现

汤少坤查看可交互预览后明确要求“就是这个意思 开始改”。本次在 `fayu-dev-tsk` 的 `/home/tsk/projects/worktrees/darpa/assistant-display-name/darpa_fullstack` 及其独立后端工作树实施，两端分支均为 `dev/assistant-display-name`，合入目标均为主工作区 `develop`。

只有 `/agent` 显示二级选择：左列应用，右列助手；按本人后续命名要求，当前分别为“通用 → 专业版”和“对标镜鉴 → 专业版”。按钮位于发送按钮左侧，菜单向上展开并右侧对齐。其他页面继续固定助手，平行对话保留人物选择。

后端新增需登录的 `GET /api/agent/applications`，复用应用注册表和 `AssistantManager.list_active()`，返回应用名称、顶层助手 ID 与本地化名称，以及默认联网、知识库能力。仅公开启用通用入口的应用，persona 继续走专用入口；子智能体不进入目录。前端不需要了解具体 Agent 类型，也不需要随新增助手修改固定 ID 清单。新建请求按真实注册信息校验；未知 ID 与子助手 ID 返回 400，已有撤下助手的历史仍可读取。

应用目录与注册从 `test` 改为 `general`：主助手为 `general/default`，名称“专业版”；专属研究助手为 `general/researcher`。general 保留默认联网开启，benchmarking 默认联网关闭且不显示知识库选择。`default` 仅用作内部标识，二级菜单显示 `AssistantDefinition.name.zh`。

首次二级菜单实现时，选择更新 URL 和新会话配置，保持 `/agent`，通过稳定的组件实例保留草稿、附件、联网与知识库选择；不支持知识库的助手不会携带该 scope。已有会话固定助手。随后按本人要求改为下文的调试台交互，助手参数与历史筛选规则以该节为准。

### 历史数据与迁移

迁移 `20261017_0057` 精确更新 `agent_sessions_thread` 的 `assistant_id`、`subagent_type`、`config.assistant_id`、`runtime_config.config.assistant_id`、`runtime_config.subagent_id`，以及 `checkpoints.metadata.assistant_id`，并更新数据库默认值。只映射 `test/default` 和 `test/researcher`，支持 downgrade；消息正文、其他应用、父子关系、沙箱和 checkpoint ID 保留。

开发数据库迁移前为 `20261016_0056`：8 个旧主会话、2 个子会话，10 处 config、8 处 runtime_config 和 491 处 checkpoint metadata 使用 `test/default`；checkpoint 二进制内容没有旧 ID。更早遗留的 `default`、`persona` 标识保持本次范围之外。

真实独立 PostgreSQL 迁移测试通过，覆盖主子会话、已删除会话、恢复请求、正文与其他 metadata 保留、沙箱及父子关系和 downgrade。前端 97 项测试通过，其中真实后端入口包含 7 个场景；TypeScript、相关 ESLint 与差异检查通过。后端目录、注册与能力定向测试 28 项通过；正式提交门禁通过 48 项治理检查和 723 项业务测试，5 项 external 按规则排除，业务回归耗时 16 分 27 秒。

### 合入与开发环境验收

前端提交 `7a820e6eda3dec44941cd972539fadf19c1395ef`、后端提交 `e10dd55d4140632fd287c4b32d785704ff31de94` 已分别快进合入开发机主仓库 `develop`，已核对包含关系。两处任务工作树干净；主 fullstack 只保留原有 `.vscode/settings.json` 修改，主 backend 干净。

北京时间 22:25 停服前确认：其他 DARPA 活跃任务进行文案审核和原型设计，没有使用开发实例；业务库无 pending/running Agent、未完成评测、待处理操作或文档任务；4 个会话等待用户输入，执行 owner 为零，九个 Taskiq 队列 pending/lag 为零。相关测试已结束，service 无其他维护锁，主工作区无未交付运行代码。

通过 `service/run.sh stop` 停止前后端后，22:27 执行 Alembic 升级至 `20261017_0057`，随后使用 `service/frontend-build.sh` 和 `service/run.sh` 构建并启动。前端旧连接超过既有 45 秒收尾期限，由服务脚本核对进程身份后终止；后端正常收尾。迁移后只读盘点确认 8 个主会话、2 个子会话保留，所查结构与二进制字段已无 `test/default`、`test/researcher`，artifact 旧前缀数量为零。

正式构建通过，前端运行 `7a820e6e`，Build ID 为 `QZ3xKPbug5dAAauV1QOdC`，PID `1565301`；后端运行 `e10dd55d`，supervisor PID `1564076`，API、业务 worker、维护 worker和调度器均就绪。7000 登录页、7006 文档与 OpenAPI 返回 200。

使用短期、仅驻留内存的鉴权信息进行只读 HTTP 验收：7006 后端与 7000 前端代理均返回两组正确应用／助手名称和能力，匿名目录请求返回 401；8 个通用主会话全部可列出、助手可用且历史读取成功。旧链接的页面响应包含 Next.js `replace` 跳转指令，目标为 `general/default` 且保留原 `thread`。现有 `AuthGuard` 先渲染身份检查，因此该指令通过 Flight 响应交给客户端，原始 HTTP 状态为 200。此项确认了服务器返回的跳转指令，未进行浏览器执行后的视觉或交互复验。

没有调用真实模型进行新对话，也未推送中央远程。门禁、迁移与只读验收脚本保存在开发机任务后端工作树受忽略的 `.test-impact/`，未保存鉴权信息。

## 调试台历史筛选与简洁地址（2026-10-17 后续改造）

汤少坤确认开始实施内部 Agent 调试台方案，并要求触发上下文压缩时追加“· 可能需要几分钟”。在同一开发机工作树完成，功能提交 `45b88cfe`、扩展说明提交 `53c51e1b` 已快进合入 fullstack 主工作区 `develop`；后端沿用 `e10dd55d`，此次没有后端改动或数据库迁移。

当前行为：

- `/agent` 左侧标题为“Agent 调试台”，搜索下方增加应用、助手两个独立筛选控件，默认查询目录支持的全部应用会话。会话条目显示应用与助手的中文名称。对标镜鉴与平行对话页面继续使用原有固定范围侧栏。
- 输入框助手选择只决定新会话配置，保存在当前浏览器标签页的 sessionStorage；地址栏不再保存 `assistant`，保留 `thread` 等参数。旧 `test/default` 入口仍能识别并清除参数；已有会话按返回配置恢复实际助手。
- 历史筛选不改变当前会话、输入草稿或发送目标。筛选后当前会话即使不在列表中，名称、配置与消息仍可正常显示；跨应用删除使用目标会话的真实助手 ID，并更新列表总数。
- `AgentChatPage.components.Sidebar` 提供侧栏替换，`ChatSidebar` 提供 children 与 `threadDescription`；`historyScope` 控制查询范围，`conversationScope` 控制可打开的会话范围，`onThreadConfig` 恢复应用选择。未传入这些配置的页面继续使用当前助手和人物范围。调试台通过组件和配置组合这些能力，共用层无需检查 `/agent` 路径。
- 共用消息区在整理进行中显示“正在整理前面的对话 · 可能需要几分钟”，完成、失败和取消提示保持对应状态。

验证：96 项本地测试通过；10 项真实 FastAPI、PostgreSQL、Redis、React/JSDOM 场景通过，涵盖原有取消、编辑、回答与人物范围，以及独立筛选、迟到列表隔离、当前会话续聊、删除归属和侧栏差异。TypeScript、相关 ESLint 与差异检查通过。首次集成测试把刚受理、被测试数据库锁暂停的会话用于删除，等待超时；删除场景改用独立的已完成会话，保留真实 API 和持久化断言后全部通过。测试没有执行模型生成，也未进行浏览器视觉验收。

北京时间 23:25 停服前核对：另一个评测界面任务在独立工作树编辑与静态验证，共享主工作区只有原有 `.vscode/settings.json` 修改；没有并行构建、测试或服务维护锁。业务库没有 pending/running Agent、未完成评测、待处理操作或文档任务；4 个会话等待用户输入，执行 owner 为零，九个 Taskiq 队列 pending/lag 为零。

通过 `service/frontend-build.sh && service/frontend-start.sh` 完成正式构建与前端重启。首次构建遇到 Google 字体无扩展名 URL 的 Turbopack 解析错误，与 [Next.js 上游问题 #99114](https://github.com/vercel/next.js/issues/99114) 一致；同版本重试成功，63 个静态页面生成通过。前端运行版本 `53c51e1bbd16955842dd49359be819c24ba212de`，Build ID `mRhipoMHRuiEi1rjaYVS2`，PID `1705775`，端口 7000；后端仍为 `e10dd55d`，PID `1564076`，本轮未重启。

前端登录入口与后端文档入口返回 200，匿名 `/agent` 返回 307。通过短期、仅驻留内存的鉴权信息完成前端代理只读验收：目录正常；通用与对标历史总数分别为 8 和 54，联合查询总数 62，与分别筛选一致；一条实际历史的助手配置可读取；会话直达页、旧助手链接页、对标业务页均返回 200。地址栏清理的浏览器执行效果未单独进行真人浏览器验收，已由 URL 规则测试和源码核对覆盖。没有触发真实模型生成，未推送中央远程。验收脚本与测试日志保存在任务后端的受忽略 `.test-impact/`。

## 主助手统一命名为专业版

2026-10-17，汤少坤要求核查 `name` 与业务 ID 的用途；如果同名不会导致业务冲突，将两个顶层助手都命名为“专业版”。源码核查确认：

- `AssistantManager` 以 `assistant_id` 注册和查找定义，Application 注册表也按完整 ID 确定归属；Sessions 保存和恢复该 ID。
- 前端菜单的 key、选中比较、onChange、sessionStorage、创建请求和历史筛选均使用完整 ID；名称通过目录接口读取。历史条目继续显示应用与助手，例如“通用 · 专业版”。
- `name` 同时进入 `AgentSpec`、日志、智能体树的 `display_name` 和协作消息的 `sender_name`。协作消息仍携带实例 `agent_id`，改名会改变其中的文字称呼。
- 子智能体的 `spawn_agent(subagent_type)` 通过 `AssistantBundle.find_subagent_bundle()` 按名称选取角色，Manager 要求同一 Bundle 的子角色名称唯一。两个顶层助手未出现在子角色清单，本次同名不触发该限制。

核查入口：后端 `harness/assistants/{base,manager,bundle}.py`、`harness/tools/spawn_agent.py`、`harness/agent_control.py`、`applications/{api,registry}.py`、`sessions/{service,agent_control}.py`（均位于 `app/modules/agent/`）；前端 `composer-controls.tsx`、`agent-playground.tsx`、`agent-playground-sidebar.tsx`（均位于 `frontend/components/agent-chat/`）。

实现只修改 `GeneralAssistant.name`、`BenchmarkingAssistant.name` 及相应说明，业务 ID 保持 `general/default`、`benchmarking/default`，无需数据迁移。现有真实后端集成场景更新为相同中文名称，并验证选项回调仍分别得到两个 ID、历史归属展示正确；10 个场景全部通过。后端正式提交门禁通过，615 项业务测试通过，5 项 external 排除，业务回归耗时 15 分 1 秒。没有运行真实模型生成或浏览器视觉验收。

前端测试提交 `b8d1388b89342425a0fa19e7ad28a107baf5f953`、后端名称提交 `46603b42` 均已合入开发机主工作区 `develop`。后端主干同期新增知识库待办说明 `2d1a1125`，任务工作树整合该文档后快进合入，最终运行版本为 `7ec2966f95f3cc3f2bd63b4c8102334a37c830dc`；整合未修改已验证的运行代码。

北京时间 2026-10-18 00:04 重启前复查：其他 DARPA 任务分别整理 PR 和待办文档，没有使用同一实例执行业务或测试；主后端干净，主 fullstack 仅保留既有 `.vscode/settings.json` 修改。没有并行构建、测试或维护锁；业务库无 pending/running Agent、未完成评测、待处理操作或文档任务，4 个会话等待输入，执行 owner 为零，九个 Taskiq 队列 pending/lag 均为零。

通过 `service/backend-start.sh` 重启后端，supervisor PID 为 `1800814`，API、业务 worker、维护 worker 和调度器全部就绪；本轮前端只有测试变化，无需重新构建。前端登录页与后端文档均返回 200。通过前端代理的鉴权只读验收确认两个完整 ID 均返回“专业版”，通用 8 条、对标 54 条历史分别可查，联合总数 62；实际会话配置、历史直达页、旧助手链接页及对标业务页均正常。未推送中央远程。

## 实施前排查依据

以下记录对应改造前版本，用于说明本次改动的触发原因和核查依据。

## 核查位置与范围

- 开发主机：`fayu-dev-tsk`，登录用户 `tsk`，实际 hostname 为 `iZ2ze51uio4oupbxi7ln58Z`。
- 前端仓库：`/home/tsk/projects/darpa_fullstack`，`develop@4f8bd86cb28bec20a83e19d33f64ecc20e4d013b`。
- 后端仓库：`/home/tsk/projects/darpa_fullstack/darpa_backend`，`develop@9b35c638e2bbfa76069065ec18e3225235943cc1`。
- 实读上述仓库源码及运行中后端 `http://127.0.0.1:7006/openapi.json`。前端行为结论来自源码调用关系，未进行正常浏览器交互复验。
- 初次排查为只读操作；随后按本人要求修改 `BenchmarkingAssistant.name`。当时尚未实施 application ID 改名和前端二级菜单，业务数据保持原样。fullstack 原有 `.vscode/settings.json` 修改保留。

下文文件位置均相对于上述对应仓库；行号对应核查版本。

## 用户要求的语义

汤少坤希望一级选择 application，二级选择 model，后台可以对应不同 Agent 实现。`default` 是定义的内部标识，二级菜单展示对应 `AssistantDefinition.name` 的本地化名称；本人指定 `benchmarking/default` 的名称为“对标镜鉴专业助手”，所属 application 展示“对标镜鉴”。前端按公开选项显示和提交选择，无需了解具体 Agent 实现类型。初次排查时本人提出把 `test` 改为 `general` 或其他合适名称。

当前后端已具有以下关系：

| 对象 | 当前例子 | 含义 |
| --- | --- | --- |
| Application | `test`、`benchmarking`、`persona` | 应用场景、配置解析、业务上下文与准备流程 |
| 顶层 Assistant | `test/default` | 用户选择后实际执行的 Agent 定义；后缀可对应本人所说的 model |
| Assistant 显示名称 | `LocalizedText(zh="对标镜鉴专业助手")` | 二级菜单的可读名称，由对应定义提供 |
| 底层模型 | `deepseek/deepseek-flash` | `TestAssistant.model_id` 选择的 LLM；与 `default` 所处层次不同 |
| 子智能体 | `test/researcher`、`builtin/writer` | 由主助手委派，不能直接作为普通会话顶层选项 |

`AgentApplication.assistant_ids` 已使用 tuple；注册表逐个登记顶层助手归属，并要求 ID 以 application ID 为前缀。因此一个 application 可以在定义层拥有多个顶层助手，目前三个应用各自只注册 `default`。

证据：后端 `app/modules/agent/applications/contracts.py:18`、`registry.py:8`、`test/__init__.py:19`、`test/assistants/main/definition.py:8`。

## 当前选择为什么像切换页面

`frontend/components/agent-chat/agent-playground.tsx:12` 的选择处理依次执行：

1. 把 URL 的 `assistant` 改为选中 ID，删除 `thread` 参数。
2. 调用 `window.history.replaceState`，URL 路径仍为 `/agent`。
3. 更新 React selection 状态，携带未发送文字和已上传附件。
4. `AgentChatPage` 的 React `key` 使用 `application.assistantId`；ID 改变时，整个对话组件卸载后重新创建。

此次重新创建会切换应用名称、欢迎区、建议问题、默认联网状态、知识库选择能力，并重新读取所选 `assistant_id` 的历史列表。侧栏等组件内部状态也重新初始化。文字与附件经 `initialInput` 恢复；手动设置的联网状态与知识库选择没有纳入保存内容。

选择“对标镜鉴”后使用同一套 `BENCHMARKING_CHAT` 配置；独立对标页面也引用该配置，但选择器没有导航到独立对标页面。用户感受到的页面变化可以由上述组件重建解释。

已有会话、发送中、历史加载中和上传中禁用选择器。后端更新会话配置也拒绝改变 `assistant_id` 与 `persona_id`。因此当前语义是为新会话选择助手，已有会话沿用原选择。

证据：前端 `agent-playground.tsx:12`（位于 `frontend/components/agent-chat/`）、`frontend/components/agent-chat/agent-chat-page.tsx:46`、`:84`、`:203`，`frontend/hooks/use-agent-chat.ts:109`、`:147`、`:339`，`frontend/lib/agent/applications.ts`，`frontend/app/(demo)/simulator/blueteam/benchmarking/page.tsx`；后端 `app/modules/agent/sessions/service.py:647`。

## 扩展目前受到哪些限制

| 位置 | 已确认状态 | 对新增 model 的影响 |
| --- | --- | --- |
| 前端 `frontend/lib/agent/applications.ts` | `AgentChatApplication` 同时包含单个 `assistantId`、应用名称与页面配置；菜单数组只有通用助手、对标镜鉴 | application 与 model 两个层次混在同一项中 |
| 前端 `frontend/lib/agent/types.ts:10` | `AgentAssistantId` 是三个固定字符串的联合类型 | 新 ID 需要修改前端源码 |
| 后端 `app/modules/agent/sessions/common.py:92` | 请求配置的 `assistant_id` 使用三个固定值的 `Literal` | 仅注册新助手仍会被 HTTP 请求校验拒绝 |
| 后端 `common.py:37` 与 `repositories/agent_session_thread_repository.py:432`（均在 Sessions 目录） | 默认历史筛选使用固定顶层 ID 集合 | 新助手可能不进入默认历史列表 |
| 后端 `app/modules/agent/sessions/thread_title.py:60` | 标题生成资格使用固定 ID 集合 | 新助手不会自动得到相同标题行为 |
| 运行中 OpenAPI | `AgentSessionConfig.assistant_id` 枚举与源码一致；公开路由未提供 application/model 目录 | 前端目前无法从现有公开接口获取完整可选目录 |

`persona/default` 还需要有效的 `persona_id`。`/agent` 当前菜单没有它，人物由平行对话入口选择。若将平行对话加入通用选择器，需要配套人物选择。后端 `service.py:161` 和 `:598` 也直接匹配 `persona/default`，扩展人物应用的其他 model 时需要按 application 保持人物校验。

## 现有 Assistant 查询能力

后端已有 `AssistantManager.list_active()`，返回所有 `is_subagent=False` 的定义实例。每个实例已有稳定的 `assistant_id`、`LocalizedText` 类型的 `name` 与 `description`。这份内部注册信息可以用于生成可选目录；应用归属由现有 Application 注册表确定。

当前 HTTP 接口 `GET /api/agent/threads/{thread_id}/agents` 返回一个已有会话的主、子智能体树。服务按各实例的 `assistant_id` 查定义，再将 `assistant.name.zh` 放入 `display_name`。该入口需要会话 ID 和访问权限，内容是已经创建的智能体实例，不能直接提供新会话的完整可选助手目录。

实读运行中完整 OpenAPI，所有路由中均没有包含 `assistant` 或 `model` 的路径；Agent 路由也没有提供全局可选助手目录。已确认的是当前公开入口缺失，未取得证据说明历史上曾存在或删除过哪个同用途 HTTP 接口。

证据：后端 `app/modules/agent/harness/assistants/manager.py:98`、`base.py:23`，`app/modules/agent/sessions/api.py:142`、`service.py:325`；2026-10-17 运行中 OpenAPI。

## 改名建议与影响

建议 application ID 使用 `general`，界面继续显示“通用助手”。它表达当前的信息获取、知识加工和通用协作用途；名称不绑定某种底层 LLM。

完整改名涉及 `test/default` → `general/default`、`test/researcher` → `general/researcher`，以及应用目录、Python 导入、定义名称、上下文判断、默认配置、标题资格、测试和说明文件。前端名称已经是“通用助手”，仅改显示文字不会完成 application ID 改名。

会话表 `agent_sessions_thread` 同时保存独立 `assistant_id` 和 JSON `config`，并含有子智能体与 `runtime_config` 数据。历史查询按 ID 筛选，恢复与继续运行要求 ID 能解析为已注册助手。直接删除旧注册且只替换新建入口，会影响旧 ID 的历史访问或继续执行。实施时需要核查存量主子会话及恢复状态中实际保存的 ID，并使历史数据与新注册保持一致。本轮没有读取数据库存量，不能给出迁移数量或声称迁移已经完成。

证据：后端 `app/modules/agent/sessions/models/agent_sessions_thread_model.py:16`、`service.py:149`、`:592`；前端 `frontend/hooks/use-agent-chat.ts:339`。

## 建议的交互与职责

- 选择器一级展示 application 名称，二级直接展示 `AssistantDefinition.name`；例如“对标镜鉴 → 对标镜鉴专业助手”。输入框选择完成后显示助手名称，提交继续使用完整 `assistant_id`，例如 `benchmarking/default`。
- 后端通过现有应用注册信息提供可选目录、显示名称及创建会话所需的公开能力；API 按已注册顶层助手验证输入。前端负责通用菜单与配置控件，具体 Agent 实现保留在后端。
- `/agent` 保持统一对话界面。选择只更新新会话执行配置及确有变化的应用能力；保留文字、附件和仍适用的设置，去掉通过变更整个页面组件 `key` 完成选择的做法。
- 菜单选择与历史列表筛选分别表达；已有会话继续显示其实际使用的 application/model。当前固定会话助手的规则可以继续保留，切换在新会话进行。
- 对标镜鉴、平行对话的专属页面继续使用共同会话能力，并固定相应应用；人物入口保留人物选择要求。

以上为初次排查提出的交互与职责，实施结果见本文开头。未来 model 的具体算法、工具与 Agent 组织方式由后端独立决定。

## 助手显示名称修改

按本人要求，任务工作树 `/home/tsk/projects/worktrees/darpa/assistant-display-name/darpa_fullstack/darpa_backend` 的 `dev/assistant-display-name` 分支将 `BenchmarkingAssistant.name` 设为 `LocalizedText(zh="对标镜鉴专业助手")`，`assistant_id` 保持 `benchmarking/default`。

通过真实 `register_agent_applications()` 注册后调用 `AssistantManager.list_active()`，返回的对应名称为“对标镜鉴专业助手”；另外两项仍为“测试助手”和“人物顾问”。当前前端菜单名称来自本地 `applications.ts`，这次后端字段修改不直接改变该菜单；二级菜单需要接入后端目录。

后端提交 `6d55497de2d10e01be00fbad44d335503ce78769` 已从 `b00a4169` 快进合入开发机主仓库 `develop`。只有名称字段变化，主工作区干净。提交门禁的 48 项治理检查和 607 项业务测试通过；5 项 external 按规则排除。业务回归耗时约 14 分 49 秒，未新增名称字符串测试，也未运行真实模型评测。门禁日志位于上述任务工作树的 `.test-impact/assistant-display-name-commit.log`。

北京时间 10:29 重启前复查：业务库没有 pending/running Agent 回合，有 4 个等待用户输入的回合且 Redis 执行 owner 为零；评测运行均已完成，无待处理操作或文档任务，九个 Taskiq 队列的 pending/lag 均为零。另一项测试门禁任务已完成独立环境回归，进入结果记录；共享后端没有未提交代码，服务管理锁无并行维护占用。

10:30 通过主工作区 `service/backend-start.sh` 完成后端重启。新 supervisor PID 为 `4011072`，API、业务 worker、维护 worker、调度器均就绪；前端登录页、后端文档与 OpenAPI 均返回 HTTP 200。后端运行源码为 `6d55497d`，前端源码仍为 `4f8bd86c`，本次未重建或重启前端。没有推送中央远程；没有进行正常浏览器交互或鉴权后的实时名称接口复验。
