---
type: Product Idea
title: AGENTS Web 工作台
description: 启动提速暂缓；会话锁已查清，当前优先验证App与网页共用daemon，再按双端实际缺口补必要协调
tags: [agent, codex, task-dispatch, product-discovery]
status: draft
sources:
  - id: owner-idea-and-scope
    resource: conversation://codex/01a16172-42b5-7640-b643-e34ac114ad54
    author: human:tang-shaokun
  - id: recent-codex-use
    resource: ../research/codex-usage/2026-10-21/调研报告.md
    author: agent:jarvis
  - id: owner-reuse-running-codex
    resource: conversation://codex/01a16762-54eb-7061-a809-c109a3523f83
    author: human:tang-shaokun
  - id: owner-codex-parity
    resource: conversation://codex/01a16952-044b-7ca2-b29e-f5858a9dfde0
    author: human:tang-shaokun
  - id: owner-parity-mainline-2026-10-26
    resource: conversation://codex/01a175a5-e4af-7961-8466-cb0c0705c7ce
    author: human:tang-shaokun
  - id: owner-native-ui-reuse-and-side-chat
    resource: conversation://codex/01a175e2-3bb0-7552-a6ef-4f1ae0e8dd2f
    author: human:tang-shaokun
  - id: owner-module-migration-and-project-chat
    resource: conversation://codex/01a176b6-5d61-7612-8a4b-ebc06b0504ca
    author: human:tang-shaokun
  - id: implementation
    resource: ../../projects/agents-workbench/PARITY.md
    author: agent:jarvis
  - id: codex-app-server
    resource: https://learn.chatgpt.com/docs/app-server
    author: OpenAI
---

# AGENTS Web 工作台

当前主线是复刻 Codex App 的页面、功能和操作体验，按 [PARITY.md](../../projects/agents-workbench/PARITY.md) 的目标及真实差距继续开发。2026-10-26，原版编译界面跑通后，本人明确下一步开始将编译后的 JavaScript 逐模块转换为 React + TypeScript，先从项目内首条消息发送失败入手。正式源码随 LifeKernel 维护于 `projects/agents-workbench/`，本地交付分支为 `main`。

## 本人明确的目标与变化

| 时间 | 本人要求与来源 |
| --- | --- |
| 2026-10-22 | 直观看到哪些 Agent 工作；有生产者消费者任务分发界面；主界面帮助分配任务、理清需求。首版由新工作台启动和管理自己的 Codex 任务。[最初需求](codex://threads/01a16172-42b5-7640-b643-e34ac114ad54) |
| 2026-10-23 | 自己做一个 Codex App，先看 UI；重视性能，采用 Web，避免额外捆绑浏览器内核。随后决定优先复刻基本对话，再考虑任务 dashboard。[持续开发](codex://threads/01a16762-54eb-7061-a809-c109a3523f83) |
| 2026-10-23起 | 首要支持项目，默认可从用户主目录开始，再添加项目；接入运行中的 Codex、已有历史和官方宿主工具；由 Jarvis 持续推进，UI 不确定时参考 Codex App。[对齐主线](codex://threads/01a16952-044b-7ca2-b29e-f5858a9dfde0) |
| 2026-10-24 | 希望在 iPhone Safari 添加到主屏幕；历史向上滚动自动加载，侧栏只展示主动添加项目，项目可置顶。 |
| 2026-10-26 | 以 parity 文件的主要任务推进，技术栈明确为 React + TypeScript；cwd 已确认修复，后续不再调查。[续作](codex://threads/01a175a5-e4af-7961-8466-cb0c0705c7ce) |
| 2026-10-26 原版接入 | 指出图片未展示或模糊、目标计时、静止运行圈、输入 `/` 和 `$` 缺少候选说明、动画不流畅；侧边聊天明确为右侧另一段可输入对话，主对话留在原位。要求关闭8766、用8765启动、删除旧实现；先复用原版 JS，再考虑按模块用 TS 实现。[接入需求](codex://threads/01a175e2-3bb0-7552-a6ef-4f1ae0e8dd2f) |
| 2026-10-26 模块迁移 | 确认原版界面已基本跑通，开始逐模块迁移到 React + TypeScript；先修复截图中的 `Thread project membership is not supported by this host`。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26 启动入口 | 要求接管启动入口，查清具体配置及失败根因，优先接通完整依赖。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26 启动优化 | 要求继续解决启动慢，尝试压到2秒以内。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26 本地配置 | 要求先复制原版配置，下载 `ab.chatgpt.com/v1/initialize` 的返回并继续处理启动依赖。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26 会话锁 | 先放下启动提速，要求分析原生会话锁和此前网页在App运行时继续对话的机制。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26 方案重评 | 询问旧版是否绕路、是否有更好办法，以及接管 `clientCoordination` 的含义；明确是否需要排他不构成方案约束。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |

“减少切换、集中处理澄清与验收”是 Jarvis 根据[使用回顾](../research/codex-usage/2026-10-21/调研报告.md)提出的产品判断。多 worker、生产者消费者队列和集中 dashboard 保留为后续构想，部署人数与机器范围尚未确定。

## 当前成果：原版界面与 TypeScript 宿主

2026-10-26，本机 Codex App `26.1013.40934` 的 `webview/` 已复制：20,201 个文件、556,021,197 字节，包含编译后的 React JavaScript、CSS、字体与资源。安装包没有原始 TS/TSX 或 source map；完整原始类型与组件接口仍需重新建立。固定副本保存在被 Git 忽略的 `.local/renderer-26.1013.40934/`，后续桌面更新不会自动覆盖。

新增 TypeScript 宿主在 `src/native/`：浏览器适配原版 Electron bridge，WebSocket 转发真实 Codex RPC、事件和审批/提问回传；复用既有连接、权限依赖和官方 App Tools。配置与鉴权响应过滤凭据，私有工具 socket 留在服务端；连接中断后提示核对结果，写请求不自动重发。网页只管理自己的连接，daemon 与桌面 App 生命周期保持独立。

首个迁出模块为 `src/native/thread-projects.ts` 的项目归属服务。原版 React 在提交首条项目消息前调用宿主服务保存归属，缺失该服务会在会话已创建后中断发送。现已接入带类型的原版 RPC 接口，复用既有状态文件保存归属和无项目目录提示，持久化成功后通知已打开的页面。此模块属于 TypeScript 宿主逻辑，React 界面组件继续复用原版。源码提交 `bc693b4f` 经 `b642a74f` 普通合入本地 `main`，未推送。

自有 TypeScript 已进一步接管原版 index/app-main 的启动职责，补齐 `AppHost.services.httpFetch`。功能配置初始化从页面内缺失服务报错恢复为真实200；同时修复配置超出 localStorage 容量和刷新204无正文响应的处理，使用IndexedDB保留原版SDK缓存规则。原版React组件继续复用。完整根因、调用链、性能样本和证据统一见 [PARITY启动修复](../../projects/agents-workbench/PARITY.md#2026-10-26-启动入口与配置传输修复)。源码 `c1764c66`、`772f7bf5` 经 `9da31216` 合入本地main，未推送。

前一轮启动优化中，`statsig-startup.ts` 接管配置就绪：SDK校验且完整用户属性一致的缓存同步生效，再真实请求并应用新配置；当时首次进入和身份变化仍等待网络。连接层移除协议握手后的重复模型、账号及默认配置预加载，界面自行查询；提前下载主界面和中文资源。源码 `456a016c`、`05a8ef11` 经 `1dc4515a` 合入本地main。正式复测还发现网页进程缺少 `HTTPS_PROXY`，配置直连超时导致缓存一直为空，现已补齐代理环境，README的主启动命令也明确带上代理。随后 `afeef930` 经 `ab28789f` 合入，省去Web宿主未消费的约5.4MB配置副本同步。2秒目标尚未达成，计时口径、样本和剩余阻塞统一见 [PARITY缓存启动优化](../../projects/agents-workbench/PARITY.md#2026-10-26-缓存启动与连接就绪优化)。

随后按本人要求下载原版初始化200响应：5,443,438字节、926个功能开关、1,984项动态配置及323个实验层。原件与匿名抓取属性保留在正式运行数据目录的 `configuration-snapshot/`，已通过SDK引导接口接入首次访问。个人有效缓存优先；新浏览器在除随机设备ID外的匿名目标属性一致时，可先用本地快照，再真实更新配置。账号、plan、locale及界面版本变化继续获取对应配置。源码 `729b3797` 经 `d5c0489b` 合入main并运行；完整范围、原件位置及实测见 [PARITY本地配置引导](../../projects/agents-workbench/PARITY.md#2026-10-26-本地匿名配置引导)。

旧手写界面及其专用后端、构建与测试共222个文件已从当前源码移除，忽略目录中的旧前端构建产物也已清理。旧源码和未交付的 Markdown 迁移保存在本地提交 `d6699e8d`；此前八十多批过程在该提交的 PARITY 与本页历史中。旧项目登记和用户对话数据保留。源码 `ebff1f92`、固定工具 socket 修复 `5993edca` 已普通合入本地 `main` 的 `c6ba5986`，未推送。

正式8765已更新为包含本地配置引导的 TypeScript 网页进程 PID1002728，运行源码 `d5c0489b`，并为后台更新保留已有本机代理；前批网页进程为PID990830。旧网页、8766演示和旧Markdown夹具在前批已停止。daemon PID847336、桌面 App PID846832和常驻工具宿主 PID847944保持运行。切换沿用私有数据目录中的固定 `app-tools.sock`，旧官方适配器可在相同地址重新连接。

已验证的真实场景：

- 读取已有会话列表，独立新建对话、发送消息，真实模型回复 `NATIVE_BRIDGE_OK`，原版界面显示问题和回答。
- 打开自己的测试历史，刷新后恢复同一对话；中文草稿 `中文草稿测试。` 刷新恢复。
- 402px Chromium 内容宽度等于视口宽度，未捕获页面异常为空。
- 正式8765重新通过历史打开、刷新与中文草稿验收；HTTP与Tailscale HTTPS均返回固定界面版本与正常后端连接，8766已无监听。截图与实际字体检查已查看，原版字体样式生效。
- 22项自动检查覆盖静态资源、路由、Host/Origin端口、凭据隔离、预热、事件、审批回传、回执丢失不重发、空预热清理与草稿，并回归官方工具适配器；严格类型检查和构建通过。
- 本批共26项自动检查通过，新增项目首条消息、并发归属写入、无项目目录清理和持久化失败恢复。正式8765项目对话 `01a176c4-ad91-78a0-aeaf-9285d6e02059` 的归属已保存，首条消息仅发送一次，模型回复 `PROJECT_CHAT_OK`；刷新后问答恢复，页面未捕获异常。HTTP与Tailscale HTTPS状态正常，8766保持关闭。
- 缓存启动优化后49项检查、类型检查和构建通过，独立审阅未发现可落实的回归。真实浏览器挂住配置更新时仍可输入，926个功能开关可用，释放请求后新配置正常应用。隔离实例项目对话 `01a17725-c0f1-7f71-8396-5042fcbde9b7` 首条消息仅发送一次，模型回复 `PROJECT_CHAT_OK`，归属持久化和刷新恢复通过。
- 本地配置引导后62项检查、类型检查和构建通过。两个新浏览器均在外网配置挂起时可用，真实200更新及刷新缓存通过。正式HTTP首次界面5.65秒、两次刷新2.89/2.96秒；Tailscale HTTPS首次6.06秒。后台更新后的匿名ID与当前浏览器一致，中文草稿恢复及无页面异常通过，2秒目标仍未达到。全部计时及范围见PARITY。
- 前批提交 `2caab24e` 已验证原版主页、`/` 与 `$` 候选说明、键盘插入技能 mention，以及 Markdown 和 TypeScript 高亮。

桌面外部服务、原有远端插件和遥测仍有告警。上述结果覆盖已列场景；运行中控制、完整附件、可输入右侧对话和真实手机尚待验收。

前批 REA Evidence：`ev_2d3cc6b7317314de73c86d3ed92dca2d36358110bb89ef207d20f9e301ac4583`，confidence为derived，覆盖11个原样片段/模块。工作树忽略目录 `tmp/agents-round85-conversation-Bcur20/`、`tmp/native-current.json` 和截图保留实验记录；正式入口复验另存 `tmp/native-formal-current.json` 与同前缀截图。交互及渲染机制另见[Codex 对话体验拆解](../research/agents-workbench/2026-10-23-codex-chat.md)。

项目归属的静态依据为原版主进程两个模块的 REA Evidence `ev_0f8819fa792423e9e1f2ace3d10d4a16514d20b1635e2072a6fb58d3c1e07985`，confidence为derived，覆盖范围与限制见 PARITY。正式入口的操作结果、截图和压缩证据保存在主工作区的忽略目录 `tmp/agents-project-chat/`。

## 会话锁机制（2026-10-26）

本轮分析确认两层归属：后端以 `thread-writer-locks/<threadId>.lock` 的系统排他锁保留单个写入者；App界面通过owner/follower及 `clientCoordination` 转发操作和同步状态。停止一个turn后，对话运行实例仍可能保留写锁。旧网页的 `DesktopThreads` 使用原App的owner发现与follower命令代发消息，保留原锁，历史实现可从 `d6699e8d` 恢复。

切到原版界面后，Web宿主直接连接共享daemon，尚缺 `AppHost.services.clientCoordination`，RPC允许集合也缺 `thread/unsubscribe`。本轮只读探查实际确认：当前对话在managed daemon中运行；另一个空闲旧对话由独立进程持锁，在共享daemon中显示 `notLoaded`，通过App IPC可以找到原owner。两种拓扑需要分别处理。原版位置、REA及运行证据统一见 [PARITY会话锁调查](../../projects/agents-workbench/PARITY.md#2026-10-26-会话锁机制调查)。本轮未改变正式服务或会话归属。

本人随后要求重评旧方案，并明确是否需要排他不构成约束。Jarvis将“下一模块完整接管客户端协调”的建议修正为：先验收App与网页连接同一daemon、复用同一会话运行实例，再按队列、审批及状态同步的真实缺口补必要适配。旧owner转发用于独立进程持锁的兼容场景；所有旧App会话能否统一接入共享daemon尚待确认。“接管 `clientCoordination`”是实现原版React调用的客户端协调宿主接口，涉及归属、请求转发和广播，完整范围须由双端验收决定。当前属于Jarvis的方案建议，尚未实施。

## 继续开发与验收

2026-10-26，本人暂缓启动提速，先分析会话锁及App与网页共同对话的机制。当前机制调查已完成，下一模块建议和验证范围见上节。此前启动已接管有效配置缓存、消除连接层重复预加载并补齐代理，2秒目标仍未达到，恢复时继续减少原版首屏执行与React挂载。修复、正式计时及边界见 [PARITY缓存启动优化](../../projects/agents-workbench/PARITY.md#2026-10-26-缓存启动与连接就绪优化)。手机真机耗时仍待测量。

| 顺序 | 真实使用场景 |
| --- | --- |
| 1 | 优先验证App与网页共用daemon及同一会话运行实例，再按多端队列、审批和状态同步的真实缺口补必要协调 |
| 2 | 原版界面的运行中引导、排队、中断、继续、编辑和长历史；审批与提问通过完整 UI 操作 |
| 3 | 图片选择、发送、模型输出图片与刷新恢复；目标计时、动态运行圈、字体与动画 |
| 4 | 主对话保留，右侧创建或打开另一段可输入对话；两边草稿、执行状态和阅读位置独立 |
| 5 | iPhone 17、iPhone 15，iOS27，Safari及主屏幕；安全区、中文键盘反复开合、上翻加载、后台恢复和发送结果核对 |
| 6 | 按上述可达场景补齐项目操作、文件、终端和设置的宿主接口 |
| 7 | 本人恢复启动提速后，继续减少原版模块执行与React挂载，向实际可输入的2秒目标推进 |

Chromium 手机尺寸检查作为布局证据保留，两台 iPhone 真机尚未通过。Git 写入、分支与工作树管理、自动化、远程及多宿主管理为本阶段非目标。每次压缩恢复后重读 PARITY 中的目标、技术栈和真实验收状态。

逐模块替换已经从项目归属宿主服务开始；后续核实项目/侧栏、输入候选、对话渲染、右侧会话的稳定边界。每个自有 UI 模块使用 React + TypeScript，与原版按同场景验收后接管。

## 访问与数据

正式入口为 [本机8765](http://127.0.0.1:8765/) 与 [Tailscale HTTPS8765](https://shaokun.taildeb999.ts.net:8765/)。2026-10-26已切换，`/api/status` 返回 `rendererVersion:26.1013.40934`、`connected:true`。启动与配置见 [README](../../projects/agents-workbench/README.md)。

工作台只监听回环地址，沿用已有 Tailscale 转发。旧 `.local/projects.json` 恢复项目入口；新宿主状态存于 `.local/native-state.json`，无项目对话目录位于 `.local/workspaces/`；浏览器草稿使用当前来源的 localStorage，真实历史由 Codex 保存。服务更新保留用户数据、现有 daemon、桌面 App 和工具宿主。

任务工作树 `worktrees/agents-workbench/plugin-catalog` 保留供继续对齐和本地验收证据使用。独立的[三页 UI 原型](../../projects/agents-workbench-prototype/README.md)只保留为任务分发与 Agent 观察的早期构想，不代表实际调度已实现。
