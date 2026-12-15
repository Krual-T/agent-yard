---
type: Technical Reference
title: 研究环境与宿主接入历史
description: 2026年10月研究环境、接入试验与当时的交付边界
tags: [lifekernel, reference, curation]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-06T10:13:55+08:00
sources:
  - id: original-record
    resource: git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md
    author: project:lifekernel
---

# 研究环境与宿主接入历史

本页分拆自[研究概览](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，保留原研究的版本、时间和证据边界；2026-11-06 仅整理文档位置。

### 1.1 当前环境和可复查来源

| 对象 | 实际来源与范围 |
| --- | --- |
| 研究主机 | DT-Home，Linux，仓库 `/home/Shaokun.Tang/Projects/LifeKernel`；研究基线 `main@452e29490bf2f9b3a5bccf8640537a2f3adebd45` |
| 文档工作树 | `worktrees/lifekernel/codex-thread-contracts`，`user/tangshaokun/codex-thread-contracts`；只负责本报告及 Wiki 生成索引 |
| 实际 daemon | 现有进程 PID 847336 的 executable 为 `/home/Shaokun.Tang/.codex/packages/app-server-daemon/releases/local-5709e443bbea01852a7e5419d3ec6c167fc386fd5c150bfc1cbe84c888d172eb-x86_64-unknown-linux-musl/bin/codex`；`--version` 和现有 socket 的 initialize 均给出 `0.163.0`。release 目录名是现有标识，未据此认定上游源码提交 |
| PATH 中 CLI／proxy | `/home/Shaokun.Tang/.local/bin/codex` → npm `@openai/codex`；`codex-cli 0.164.0`。现有 proxy 进程使用这份 CLI，后端实际 daemon 仍为0.163.0 |
| 生成协议 | `/tmp/codex-thread-contracts.8mYvEr/daemon-stable/`、`daemon-experimental/`、`cli-experimental/`；均由上述二进制离线生成，没有启动新服务 |
| 主控已有协议 | `projects/agents-workbench/.local/ai4ss-permission-schema.bWdMPE/`，主控确认由0.164.0生成；58个thread/turn方法与本研究重新生成的0.164.0方法集一致，用于对照，不冒充当前daemon |
| 官方 MCP 适配器 | `/home/Shaokun.Tang/.codex/plugins/cache/openai-bundled/codex-app-tools/0.1.6/server.mjs`，重点24763–24919行；静态 shell 阅读，无 REA 引擎输出，无包安装 |
| 自有宿主源码 | `projects/agents-workbench/lib/host-tools.ts`、`lib/app-tools.ts`、`lib/codex.ts`、`src/native/server.ts`、`src/native/protocol.ts`；这份宿主的四工具目录与桌面 App 全目录分别记录 |
| 官方文档 | [App Server](https://learn.chatgpt.com/docs/app-server)、[Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)，当天实际打开；官网当前内容可能领先已安装版本 |

协议可重建，不把生成 JSON 或原始用户会话转储提交进 Git。复现命令如下，`CODEX_DAEMON_BINARY` 应替换为上表实际 executable 的绝对路径：

```bash
"$CODEX_DAEMON_BINARY" app-server generate-json-schema --out /tmp/<新目录>/daemon-stable
"$CODEX_DAEMON_BINARY" app-server generate-json-schema --experimental --out /tmp/<新目录>/daemon-experimental
codex app-server generate-json-schema --experimental --out /tmp/<新目录>/cli-experimental
```

### 1.2 本会话入口失败与主控入口成功

本轮在本会话调用 `codex_app__list_projects`、`list_threads`、`list_artifacts`、`read_thread`、`wait_threads`、`list_archived_threads`，六项均返回同一段**普通文本**：

> This app tool is no longer available through dynamic tools. Use the codex_app MCP server. If that server is unavailable on this host, task delegation is unavailable.

这不是空列表、成功 JSON 或某个会话不存在。当前 `ALL_TOOLS` 仍有这些动态入口的声明；`tools.mcp__codex_app__list_threads` 和 `read_thread` 在本会话编排环境为 undefined。本机 `codex mcp get codex_app --json` 的结果还显示该配置项 `enabled:false`；这个静态配置事实不能覆盖 App 对具体会话注入工具的状态，本次没有修改它。

主控对话随后明确转交六个成功只读调用：`list_projects`、`list_threads`、`list_archived_threads`、`read_thread`、`wait_threads`、`list_artifacts`。它们的传输结果均为 **JSON 字符串**；解析后的脱敏结构见第4节。本对话较早阶段也曾成功读取 list/read/wait，实际样本已保留于本次会话上下文，供状态差异比较。**入口是否可调用依赖会话、宿主及工具注册；全局目录名称不构成可用性保证。**

### 1.3 2026-10-28：旧会话禁用状态与 Yard 工具目录差异

2026-10-28 16:34（Asia/Shanghai），本人反馈多个会话缺少对话工具，并指定「🤔 AI4SS｜DATGS｜方案与推进｜前端组件约定与 DARPA 接入」为排查对象。Jarvis 在 DT-Home 连接现有 control socket，通过 `mcpServerStatus/list` 的 `threadId`、`serverName: "codex_app"` 和 `detail: "toolsAndAuthOnly"` 读取各会话的实际连接与工具目录。后端 `initialize` 返回版本为 `0.164.0`；旧会话记录中的创建版本 `0.163.0` 与当前后端版本分别保留。

| 会话 | threadId | codex_app 运行态 | 工具数 |
| --- | --- | --- | --- |
| 本人指定的 AI4SS 会话 | `01a18048-6c27-7bf3-b916-114a3fc66fdb` | `disabled` | 0 |
| Yard React + TS 迁移主控 | `01a17fef-5850-7900-a2d8-6e7d3dd2179a` | `disabled` | 0 |
| DATGS 路由重构冲突修复 | `01a18115-bf1c-7c30-909d-2cd058c35604` | `disabled` | 0 |
| 本次 MCP 排查会话 | `01a1819d-e588-7e93-bb2c-bf4e3405e861` | `connected` | 4 |
| 「ry 刚刚给我发出了求助请求」会话 | `01a18192-5ec8-7c41-86b5-563e58facaff` | `connected` | 4 |

两个已连接会话实际取得的工具均为 `list_projects`、`list_threads`、`read_thread`、`set_thread_title`。其声明与正在运行的 `/home/Shaokun.Tang/Projects/codex-yard/lib/host-tools.ts` 的四项目录一致。Yard 当前目录尚未实现 `create_thread`、`send_message_to_thread`、`wait_threads`；挂载成功后的能力范围仍受这份目录限制。

Yard 的 `src/native/server.ts` 在本地 `thread/start`、`thread/fork` 时合入 `hostTools.config`，在 `thread/resume` 时先查 `thread/loaded/list`，仅为尚未加载的会话合入配置。`lib/app-tools.ts` 注入的配置包含适配器路径、私有 Unix socket、`enabled: true` 与 `required: true`。本人指定的 AI4SS 会话已在 daemon 中加载且仍运行；16:33 的生命周期日志也记录了对运行中会话的 resume。由此判断：从 App 或 Yard 再次打开已加载会话，会继续使用其既有运行态，Yard 的这条路径跳过了重新挂载。此次未追溯到该会话最初形成禁用状态的完整请求参数。

另有独立的 `codex_apps` 故障：AI4SS 会话返回指向 `https://chatgpt.com/backend-api/ps/mcp` 的握手／发现请求失败，本次排查会话也返回初始化传输断开。该服务的名称、错误和连接均与提供对话工具的 `codex_app` 分别核对。全量 MCP 状态读取两次超时，限定 `serverName` 并使用 `toolsAndAuthOnly` 后立即获得上述会话级结果。

截至 16:34，旧会话重载和跨对话工具实现均待处理。协议的 `thread/settings/update` 没有任意 MCP 配置更新字段，`config/mcpServer/reload` 也没有会话级配置入参。当时仅排查并保存结论，没有修改 MCP 配置、启停共享服务、重新加载或中断用户会话。之后的修复与重载实验见下一节。来源：[本次排查](conversation://codex/01a1819d-e588-7e93-bb2c-bf4e3405e861)。

### 1.4 2026-10-28：共享 MCP 修复与激活边界

本节为此前已完成、尚未启用的候选实现；后续本人对原生工具完整体验的要求及方向讨论见第 1.7 节。

本人随后明确要求 Codex App 和 Yard 均可使用，并在切换、同时接入时保持会话行为稳定。Jarvis 在 DT-Home 的独立工作树 `/home/Shaokun.Tang/Projects/codex-yard/worktrees/codex-yard/shared-session-tools` 实施，分支 `user/tangshaokun/shared-session-tools`，基线 `origin/main@8fd428bf`，成果提交 `3a8117c5` 已推送。

安装包 `app.asar` 中 `.vite/build/main-CLu1A25j.js` 的 `bc`、`Cc` 与 `buildMcpCodexConfig` 表明：原生 App 管理自身的 `codex_app` 定义与私有 pipe，pipe 缺失时可禁用该服务。Yard 使用同一名称注入另一份配置，加载先后会影响会话工具。REA 的整包语义分析超时，以上判断来自直接定位目标文件中的函数与配置键，未将超时结果当作完整语义分析。

修复新增独立的用户级 `codex_yard` MCP，由 Codex 管理 stdio 进程；复用已有 `CodexConnection`、`createAppTools` 与固定适配器。Yard 删除 start/fork/resume 时的 `codex_app` 注入，原有 pipe 保留给已加载旧会话。共享目录有 `list_projects`、`list_threads`、`read_thread`、`set_thread_title`、`create_thread`、`send_message_to_thread`、`wait_threads` 共七项。项目列表使用 Codex 原生 `project/list`，与 Yard 收藏目录分开。

真实后端验证暴露并修正了两个调用问题：空对话尚未产生 rollout 时可能无法由另一客户端恢复，因此创建工具要求首条消息并直接提交首轮；向已有对话发送时使用一次 `turn/start`，由 daemon 原子决定新建或补充到活动轮次，避免读取状态后再分支的竞态。不确定写入不重试，后续失败仍返回已创建身份。

干净 Git 导出版本在 bubblewrap 中屏蔽 `/usr/lib/chatgpt`，隔离外网并使用独立 npm 缓存后，通过严格类型检查、150 项测试及 `scripts/verify-shared-mcp.ts`。实际版本为 CLI **0.164.0**、Node **24.16.0**、固定适配器 **26.1013.40934**。真实 CLI 使用临时 Codex home 与本地脚本化 Responses 服务，确认活动轮次中重载不会中断任务、下一轮模型可见七项工具并真实调用成功、两个客户端双向续接与同时接入、活动轮身份保留、原生 MCP 共存，以及关闭真实 Yard HTTP 服务后共享工具仍可调用。客户端模拟不等同桌面 GUI 双开验收。

审批同样需要配置：`approval_policy = "never"` 会拒绝需要 prompt 的 MCP 操作。仓库说明将读取和当前标题设为逐工具 `approve`，创建与跨会话发送保留默认 `prompt`；要在 never 策略下使用后两项，需要另行明确批准其逐工具配置，不能直接沿用旧 pipe 的全量 approve。

截至 17:23，源码已提交并推送，尚未合并、部署或注册真实用户 MCP，也未重载或中断用户会话。GitHub CLI 报当前凭据无效，浏览器运行时无可用连接，PR 尚未创建；源码可从提交链接审阅。实际激活需按根 AGENTS 的持久化改造要求，在证据、具体配置和回滚命令齐备后取得批准。`codex_apps` 云连接错误仍为独立问题，不由本修复覆盖。

### 1.5 2026-10-28：codex_apps 的代理链路复查

19:41（Asia/Shanghai），本人询问 `codex_apps` 的用途并提出用 `proxy` 连接。该服务使用 `https://chatgpt.com/backend-api/ps/mcp`，承载云端应用连接器的发现与调用；官方 App Server 文档将应用的安装、启用与可调用状态分别呈现，不能从名称推断连接成功。

最小网络对照结果：对该地址直连 3 秒超时；通过现有 `proxy`（`http://127.0.0.1:7897`）能够收到 HTTP 响应，未携带登录信息的 MCP `initialize` POST 返回 **451**，正文为 `{"message":"no_biscuit_no_service"}`。该错误未提供足够细节解释 biscuit 的具体要求，后续应通过正常 Codex 登录通道验证握手。

通过 Unix socket 的实际监听者核对，共享 daemon 是 PID `1870678`；其环境没有 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及对应小写变量。在 shell 中执行 `proxy <命令>` 只改变该命令的环境，不会补入已经运行的 daemon。现有会话的 `codex_apps` 仍为 `starting`、工具数为 0，并返回 HTTP discover 请求失败。该 daemon 的 `account/read` 当时未返回 ChatGPT account，`app/installed` 返回空列表；这份观测不代表其他桌面客户端的全局登录情况。

本次未更改登录信息、代理配置或服务状态。后续需要给实际负责 HTTP 连接的后台进程配置代理，再使用有效的 ChatGPT 会话完成正常握手，并以工具发现结果验收；用户已有任务运行时不为测试重启共享后台。

### 1.6 2026-10-28：CLI、App 与工具宿主的职责及双向续接实测

19:55（Asia/Shanghai），本人进一步询问 `codex_app` 是 CLI 还是 App 提供、能否复制该 MCP，以及两个入口续接同一会话时为何工具不同。这里的 CLI／daemon 提供会话执行、MCP 连接与 Thread/Turn API；官方 `codex-app-tools/server.mjs` 适配器将 `tools/list` 与 `tools/call` 通过私有 pipe 转交工具宿主。原生 App 提供原生业务实现，Yard 则已经复用相同适配器并连接自己的四项实现。同一个注册名可以连接不同宿主，工具目录取决于实际宿主。

适配器源码的 `createCodexAppToolsMcpServer` 中，`listTools` 调用 `requestHost("tools/list", ...)`，工具执行调用 `requestHost("tools/call", ...)`；底部从 `CODEX_APP_TOOLS_PIPE_PATH` 建立 `NativePipeClient`。因此可直接复用适配器文件；完整原生能力还依赖 App 内的实现与状态。仅复制适配器不会将窗口、侧边栏等 App 能力一并移到 CLI。

为核对已加载会话的 MCP 配置是否会被 resume 改写，在主题工作树的忽略目录创建 `.local/verify-mcp-resume-overrides.ts`。探针使用独立临时 Codex home、真实 CLI **0.164.0**、本地脚本化模型服务、两个独立客户端和分别只提供 `native_app_probe`／`yard_probe` 的真实 MCP pipe。没有调用用户会话或修改共享服务。结果如下：

| 已加载会话原始配置 | 另一客户端的 resume 配置 | resume 后实际工具 |
| --- | --- | --- |
| `codex_app` 禁用 | 显式传入 App 模拟宿主配置 | 仍为 `disabled`，0 项 |
| Yard 模拟宿主 | 显式传入 App 模拟宿主配置 | 仍为 `yard_probe` |
| App 模拟宿主 | 不传工具覆盖配置 | 仍为 `native_app_probe` |
| App 模拟宿主 | 显式传入 Yard 模拟宿主配置 | 仍为 `native_app_probe` |

这说明在当前版本中，客户端重连已加载线程会保留该线程已有的 MCP 连接，即便 resume 请求携带另一份配置。该实验未使用完整桌面 GUI，也未验证后台卸载后的重载分支；后者按 Yard 当前源码会在未加载时注入自己的配置。App 创建的会话由 Yard 续聊，可以继续使用已有原生工具连接，条件是该会话仍加载且 App 工具宿主仍可连接。创建入口不是永久归属，线程加载状态、有效配置和工具宿主的存活共同决定实际能力。

### 1.7 2026-10-28：优先完整原生工具体验及 Yard 同名兼容讨论

本人明确希望使用能力更全的原生 `codex_app`，说明正在使用小新 Windows 设备上的 Codex App；随后询问 Windows App、Linux App、Yard 是否分别提供各自的工具，以及 Yard 能否沿用 `codex_app` 名称并完整复刻，强调重视使用体验。独立七工具方案因此暂停启用；这些陈述没有批准此前候选的用户配置、合并或部署。

工具宿主与会话执行主机可以不同：Windows App 提供的工具能够管理其已连接的 Linux 会话。`codex_app` 是注册名与工具命名空间，实际行为由所连宿主实现；Yard 目前本就使用该名称，但只提供四项工具。此前盘点的 25 项原生跨对话／项目／工作树工具是功能兼容的已有依据，尚未核对本轮 Windows App 的当前完整目录或逐项副作用。

Jarvis 的建议是保留 Yard 的 `codex_app` 接口名称，以固定原生版本的参数、返回、状态变化和实际操作体验为兼容目标，并明确处理两端同名配置的覆盖及已加载会话的重绑。除 Thread/Turn API 外，侧边栏、面板、工作树、跨宿主交接等还需接入 Yard 自己的宿主能力。完整兼容需逐项实现和验收，当前四项实现及此前七项候选均未完成这项验收。

本轮 DT-Home 只发现 Yard 的工具 socket，没有发现原生 `codex-app-tools` 监听端点；一次通过既有 `XiaoXin` SSH 别名的只读检查返回 `The system cannot find the path specified.`，未取得 Windows 端工具目录。本人进一步讨论 Yard 自有同名实现后，跨机器接入 Windows App 的尝试暂停。未启动或停止 App、修改 MCP 配置、重载或写入其他用户会话。来源：[本次讨论](conversation://codex/01a1819d-e588-7e93-bb2c-bf4e3405e861)。

### 1.8 2026-10-28：优先复制原代码及内置插件结构核对

本人进一步明确倾向直接复制原有代码、没有必要手写，并询问该 MCP 是否以内置插件方式加载。此实现偏好补充第 1.7 节的完整原生体验目标；后续优先验证现成实现及其依赖的提取与复用，不继续扩写七工具候选。

本机实际目录 `~/.codex/plugins/cache/openai-bundled/codex-app-tools/0.1.6/` 包含 `.codex-plugin/plugin.json`、`.mcp.json` 和 `server.mjs`。清单声明插件名 `codex-app-tools`、版本 `0.1.6`、`mcpServers: "./.mcp.json"`、`license: "Proprietary"`；MCP 定义的服务名为 `codex_app`，由启动脚本运行 `./server.mjs`，基础定义为 `enabled: false`，通过允许转发的 `CODEX_APP_TOOLS_PIPE_PATH` 等环境变量接入工具宿主。App 的配置构造会为其会话启用并接通相应宿主。官方 [插件提供的 MCP 服务说明](https://learn.chatgpt.com/docs/extend/mcp#plugin-provided-mcp-servers) 同样区分插件清单加载与用户级工具策略配置。

插件结构与实际执行位置分别确认：`server.mjs` 把目录与调用请求转发到私有 pipe；App 安装包的 `callDynamicAppTool` 再调用宿主实现或 `Sve`，后者依赖主窗口、已就绪 App 视图、宿主 App Server managers 和消息处理器。完整能力的复制范围因此包括对应的 App 端实现及实际依赖。当前完成的是这些加载与执行位置的核对，尚未将整套原生工具提取为 Yard 独立运行模块，也未核实其独立运行及复制分发许可。未提交原生代码或更改用户 MCP 配置。来源：[本次讨论](conversation://codex/01a1819d-e588-7e93-bb2c-bf4e3405e861)。

本人继续询问能否下载、打包并加载此插件。随后用同一份本机原版 `server.mjs` 启动两个短时 stdio 子进程，仅发送 MCP `initialize`、`notifications/initialized` 与 `tools/list`：未提供宿主 pipe 时返回 `Codex did not provide CODEX_APP_TOOLS_PIPE_PATH to the app tools MCP.`；连接现有 Yard pipe 时成功返回 `set_thread_title`、`list_projects`、`list_threads`、`read_thread` 四项。两个探针进程均已关闭，没有调用业务工具、安装插件或更改配置。Yard 当前直接复用原版服务入口；正常插件加载则由清单引用 `.mcp.json` 再启动其命令，两条路径都需要接通工具宿主。本轮未实测 Windows App 的完整目录。插件打包与启动机制参考已实际打开的 [OpenAI 插件打包文档](https://developers.openai.com/plugins/build/plugins)。

### 1.9 2026-10-28：原版基础对话工具阶段实现及 Windows 目录实测

本人在前述复制原版实现的讨论后明确要求“开始改吧”。本轮在 DT-Home 的 Codex Yard 独立工作树 `worktrees/codex-yard/native-app-tools`、分支 `user/tangshaokun/native-app-tools`，基于 `origin/main@8fd428bf` 实施并形成提交 [`b041c8f4`](https://github.com/Krual-T/codex-yard/commit/b041c8f4)。该分支已推送，尚未合并、切换共享实例或修改用户 MCP 配置。此前独立 `codex_yard` 七工具方案仍保持暂停。

实现保留官方 `server.mjs` 适配器，通过生成器从 App `26.1013.40934` 的编译文件提取十二项对话工具的目录、严格参数校验、历史投影、被动等待、Markdown 格式化、模型校验、祖先关系与委派输入构造。闭包单独存放于 `vendor/native-app-tools/`；常驻 Node 宿主只适配既有 CodexConnection 和 Yard 状态 I/O，不依赖浏览器页面或整个 renderer。原版 HTML 命名实体解码器的 DOM 端口改用 `entities.decodeHTMLStrict`。提取代码继续保留上游条款与声明，未将其重新授权为 MIT。

十二项为：`list_projects`、`create_thread`、`fork_thread`、`list_threads`、`list_archived_threads`、`read_thread`、`wait_threads`、`send_message_to_thread`、`set_thread_pinned`、`set_thread_archived`、`set_thread_title`、`set_thread_read_state`。新建、分叉及冷恢复的本地线程带稳定宿主配置；已加载且健康的 App 连接保持原配置。按原业务 callId 去重；发送保留目的线程设置和真实 rootTurnId，采用原版委派输入，并使用原子 turn/start；读取与等待保持被动，取消等待不打断目的线程。本地单线程操作避免等待无关离线 SSH，回退时重连已断主机；显式 host 写入不跨机重定向。

验证结果：类型检查与 154 项完整测试通过；从干净检出离线安装依赖，在 mount namespace 中隐藏整个桌面安装目录后，再次通过类型检查、全部测试及真实 CLI `0.164.0` 探针。探针只使用临时 Codex home 和本机合成 Responses 服务，经官方适配器执行全部十二项，验证模型自主调用时的真实 caller 元数据、App 协议客户端继续 Yard 创建的对话、全部 Yard 页面关闭后仍执行工具、健康原生挂载保留。运行中发送的测试暂停目的模型响应，同时让两个客户端接入，再发送补充输入；同一 turn 继续保持 inProgress，释放响应后正常 completed。独立设计复审通过此本地十二项阶段。

旧挂载恢复边界已进一步实测：全局 `config/mcpServer/reload` 及已加载线程 resume 的 MCP 覆盖均保留原运行实例的显式配置；disabled 仍为 disabled。对原保留 60 秒的已加载线程通过 resume 改为 0，也未立即改变其保留行为。全部订阅方退出、运行实例实际卸载后，冷 resume 成功采用新宿主；隔离测试使用 0 秒保留值加快这一边界，未更改生产设置。当前协议未提供受保护的即时 unload RPC，既有失效挂载需要协调空闲窗口迁移，不能以刷新配置声称已经修复。官方变更依据：[按线程卸载延迟](https://github.com/openai/codex/pull/55270)。

Windows 端只读检查已接通：通过 `XiaoXin` SSH 显式启动系统 cmd/无 profile PowerShell 后，确认运行中的 App 为 `26.1023.6123.0`，找到原生工具 named pipe。向其发送带 `threadStartKind` 的 `tools/list`，default 返回 **32 项**，all 返回 **44 项**；涵盖工作树、附件、自动化、终端、交接、侧栏偏好及其他桌面能力。未执行 Windows 端业务工具、修改 App 配置或重启 App。该版本比本轮复制来源更新，目录读取不等同 Windows UI 续聊验收。

本阶段覆盖基础对话工具，完整原生体验仍有明确未完成项：managed worktree 和 ChatGPT Work 分支、其他桌面／云服务、远端稳定注入、已加载旧挂载迁移，以及 Windows App 实际交互验收。置顶目前保存于 Yard 实例，未同步 Windows 侧偏好。完整边界及回滚说明位于分支中的 [`docs/native-app-tools.md`](https://github.com/Krual-T/codex-yard/blob/user/tangshaokun/native-app-tools/docs/native-app-tools.md)。来源：[本次实现与验证](conversation://codex/01a1819d-e588-7e93-bb2c-bf4e3405e861)。

### 1.10 2026-10-28：完整工具清单、当前交付状态及常驻服务建议

本人进一步要求逐项说明工具和完成情况，反馈 Windows 创建的对话在连接断开后失去原生工具，并询问长期解决办法。本轮再次通过小新的原生 named pipe 只读执行 `tools/list`：App **26.1023.6123.0** 的 `threadStartKind: "default"` 返回 **32 项**，`"all"` 返回 **44 项**，均处于 `codex_app` 命名空间。`all` 是目录枚举范围；各工具仍有相应调用场景、宿主服务和登录状态前提。本轮没有执行这些业务工具。

Yard 现网仍暴露四项；`user/tangshaokun/native-app-tools` 分支完成十二项基础对话工具的本地宿主适配，**未合并、未部署**。这十二项的 ChatGPT Work、managed worktree、Windows 置顶同步及远端注入限制继续按第 1.9 节记载。

| 能力 | 原版工具 | Yard 当前状态 |
| --- | --- | --- |
| 项目列表 | `list_projects` | 现网四项之一；分支改用原版目录与契约 |
| 对话列表、历史、标题 | `list_threads`、`read_thread`、`set_thread_title` | 现网另外三项；现网改名仅限当前对话，分支扩展为原版基础契约 |
| 新建、分叉 | `create_thread`、`fork_thread` | 十二项分支已实现本地基础分支，未上线 |
| 归档列表 | `list_archived_threads` | 十二项分支已实现本地基础分支，未上线 |
| 等待、跨对话发送 | `wait_threads`、`send_message_to_thread` | 十二项分支已实现本地基础分支，未上线 |
| 置顶、归档、已读 | `set_thread_pinned`、`set_thread_archived`、`set_thread_read_state` | 十二项分支已实现本地基础分支，未上线 |

默认目录中另外 **20 项尚未在 Yard 实现**：

| 能力 | 原版工具 |
| --- | --- |
| 工作树创建、接入、进度、归档和恢复（5） | `create_worktree`、`attach_worktree`、`get_worktree_creation_status`、`archive_worktree`、`restore_worktree` |
| 对话附件（3） | `attach_artifact`、`remove_artifact`、`list_artifacts` |
| 定时自动化（1） | `automation_update` |
| LaTeX 项目和编译（2） | `create_latex_project`、`compile_latex_document` |
| 对话及 Git 工作状态交接（2） | `handoff_thread`、`get_handoff_status` |
| 侧栏排序与项目归属（2） | `update_sidebar_preferences`、`move_thread_to_project` |
| App 面板、导航、终端、更新与依赖运行时（5） | `open_in_codex`、`navigate_to_codex_page`、`read_thread_terminal`、`check_app_update`、`load_workspace_dependencies` |

完整目录额外 **12 项也尚未在 Yard 实现**：

| 能力 | 原版工具 |
| --- | --- |
| PR 检查诊断（1） | `read_pull_request_check_diagnostics` |
| 环境配置交互与完成（2） | `request_environment_input`、`finalize_environment` |
| 屏幕上下文、庆祝效果、语音结束与转接（4） | `capture_screen_context`、`fire_confetti`、`end_realtime_voice_call`、`transfer_voice_call` |
| 新手引导（5） | `complete_conversational_onboarding_task`、`complete_sidebar_onboarding_checklist_task`、`request_option_picker`、`request_onboarding_input`、`setup_codex_step` |

本轮在 DT-Home 还发现正在运行的原版 Linux App，读取其安装包 `package.json` 得到 **26.1013.40934**；对其监听中的原生 socket 枚举得到默认 **30 项**、完整 **41 项**。相对小新目录，本机缺少 `attach_artifact`、`remove_artifact`、`read_pull_request_check_diagnostics`、`capture_screen_context`，本机另有 `record_private_review`。这是两个实际版本的目录差异，没有将其外推为永久平台差异。本轮未启动、关闭或修改两台设备的 App。直接转发本机原版 App 是可研究的复用路线；完整业务调用、无人值守常驻和窗口依赖尚未验证。

连接生命周期沿用第 1.6、1.9 节的实际 CLI 实验：**对话当前加载的 MCP 配置选择工具宿主，宿主进程和链路提供实际可用性**。Windows App 退出或宿主链路断开会使其工具连接失效；关闭一个窗口是否终止宿主取决于该 App 进程是否仍运行。Yard 页签退出后，仍运行的 Yard Node 后端可以继续提供工具。切换入口不会立即替换已加载对话的显式 MCP 定义；创建入口也不是永久归属标签。

Jarvis 对长期方向的建议更新如下；以下是建议，尚未作为新的部署决策执行：

1. 公共工具和持久状态由 DT-Home 的常驻后台服务承载，两端都挂载这项服务，并对同一执行主机复用同一个 Codex daemon。保留现有原版代码提取路线，继续补齐各工具依赖和实际行为；十二项完成情况不代表完整目录完成。
2. 当时建议共享服务使用独立、固定的 MCP 注册名，以避开显式原生挂载。第 1.4 节已验证独立名称能够通过 reload 加入现有对话，并与原生 MCP 共存；该证据覆盖当时的七项实现。**2026-10-29 进一步实读 Windows App 的远程配置选择分支后，这项建议的适用范围收窄**：连接 DT-Home 这类远程主机时，远端用户配置中显式存在 `mcp_servers.codex_app` 会让 App 跳过自己的注入，可以用同名常驻宿主接替；具体条件和仍待验收范围见第 1.12 节。独立名称仍可用于共存或已经加载旧挂载时的增量接入，不再将其视为远程场景的必要条件。
3. 共享服务的开机启动、异常恢复及客户端重连与前台窗口分离；已加载的过期原生连接在任务空闲后清理。无法确定结果的写操作继续禁止自动重试，以免跨端重连重复创建或发送。
4. 桌面交互按实际设备处理。Windows 屏幕、Windows 面板及正在进行的 Windows 语音需要相应设备和服务在线；公共对话能力应独立运行。以 App 创建后由 Yard 续聊、反向续聊、同时接入、Windows 工具宿主断开、关闭全部 Yard 页面及后台重连为实际验收场景，分别报告已通过和仍未验证部分。

官方文档支持 STDIO 与 Streamable HTTP MCP、用户级配置共享；原版 App 注入及线程保留行为使用本报告的安装包和实际 CLI 证据判断。参考：[OpenAI MCP](https://learn.chatgpt.com/docs/extend/mcp)、[配置优先级](https://learn.chatgpt.com/docs/config-file/config-basic#configuration-precedence)、[MCP 传输生命周期](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)。来源：[本轮逐项核对与方案讨论](conversation://codex/01a1819d-e588-7e93-bb2c-bf4e3405e861)。

### 1.11 2026-10-29：当前范围收敛十二项及三端运行结构

本人表示“目前看起来这12个就够了”，并要求理解 Codex daemon、CLI、界面端和运行端的关系，以及 Windows App、Yard、本地 Linux App 的当前与目标结构。本轮因此以十二项对话工具的稳定跨端使用为当前范围；第 1.10 节其余工具继续作为目录参考，完整目录补齐不再作为当前默认目标。

CLI 在这里指安装的 `codex` 命令程序：交互命令提供终端界面，`app-server` 提供运行协议与执行后台，`app-server proxy` 转发客户端连接。daemon 是 app-server 常驻运行的形态，负责线程与轮次、模型请求、工具调用和会话存储，属于运行端。“原版工具实现”指参考桌面 App 的既有实现；桌面 App 同时包含界面、Electron 后台和工具宿主。已经提取的十二项不需要原版 App 窗口或完整桌面安装才能运行，验证范围见第 1.9 节。

本轮从进程、Unix socket 的已建立连接与打开文件重新核对 DT-Home：共享 daemon PID `1870678` 以 `app-server --listen unix://` 常驻；Yard PID `1880439` 和 SSH proxy PID `2718868` 均与该 daemon 建立连接。本地 Linux App PID `3231873` 则另行启动 PID `3233858` 的 stdio app-server，该进程没有接入上述共享 daemon 的 socket，且直接打开同一 `~/.codex/state_5.sqlite`。分别执行两个实际进程的 `/proc/<pid>/exe --version`，均返回 **codex-cli 0.164.0**。Linux App 当前的 SSH 子连接仅见 Fayu 和实验室主机，未见 DT-Home 回环连接。两个运行实例读写同一份磁盘历史时，活动轮次和写入所有权仍分别管理；同一 CLI 程序可以启动多个独立运行实例。此前回环 SSH 和写入所有权实验的背景见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。这些进程编号只标识本轮观察，不作为固定服务入口。

针对 DT-Home 上的同一个项目，建议目标为：Windows App 通过 DT-Home SSH、Yard 通过 Node 接入层、本地 Linux App 通过 DT-Home 回环 SSH，汇入同一个 daemon；公共十二项工具由常驻后台承载。当时建议独立注册入口与原生工具共存；第 1.12 节补充了远程入口可以沿用 `codex_app` 同名接替的代码证据。工具宿主可以继续由 Yard Node 后台承载，不必为界面退出而停止；后台进程自身仍是该宿主的可用性前提。新旧会话挂载迁移、公共入口配置及三端 GUI 验收尚未完成。

多个界面订阅同一运行实例的同一 thread 时，读取共同的事件与轮次；同时发送的实际排队或追加方式还受各界面的发送策略影响。不同 thread 可以并行，共用项目文件仍需遵循现有工作树隔离约定。标题、历史等 daemon 数据与草稿、窗口布局、各端侧栏偏好分别存放；十二项分支的置顶目前保存在 Yard，Windows App 置顶显示同步尚未完成。

本轮制作了可切换当前／目标结构及断开场景的交互图，所示断开为概念模拟，未对既有 App 或服务执行断开测试。目标图以 DT-Home 项目为范围；Windows 本地磁盘项目有其所在主机的运行后台，不能据此认为所有设备项目自动归入 DT-Home。来源：[本轮范围与结构说明](conversation://codex/01a1819d-e588-7e93-bb2c-bf4e3405e861)。

### 1.12 2026-10-29：远程 App 可以跳过原生 MCP 注入

本人追问能否保留 Windows App 界面、关闭它自带的 `codex_app` MCP，并用我们的实现接替。本轮先暂停公共入口改动，未修改 App、用户配置或共享服务。

通过已授权的小新只读 SSH，从 Windows App **26.1023.6123.0** 的 `app.asar` 读取 `.vite/build/main-CP9z2iYn.js`，定位 `buildMcpCodexConfig`。其远程分支先读取目标连接的用户保存配置，使用路径存在判断检查 `mcp_servers.codex_app`；显式存在时返回 `null`，跳过向该对话注入 Windows 原生 MCP。DT-Home Linux App **26.1013.40934** 的 `.vite/build/main-CLu1A25j.js` 中存在同样的远程判断。这个条件以所连接执行主机的配置为准，不能将 Windows 本地配置写入等同于修改 DT-Home 配置。

从小新实际读取的完整方法中选取远程分支，在独立 JavaScript VM 中替换主机连接、版本能力和配置读取依赖，保留原始方法体，验证三种输入：没有显式服务时注入 Windows 原生配置；显式配置 `{enabled:false}` 时跳过；显式配置我们的常驻服务时也跳过。路径存在辅助函数的源码使用 `hasOwnProperty` 逐路径判断，测试桩采用相同语义。这是实际安装包代码加隔离选择分支的证据，尚未进行 Windows GUI 建会话或真实配置切换验收。

据此，针对当前 DT-Home 项目，Jarvis 将优先方案修正为：在 DT-Home 的用户级配置中显式将 **`codex_app` 指向常驻十二项宿主**，Windows App、Yard 和 Linux App 的 DT-Home 回环 SSH 入口共用它。无需为了该远程路径改写 Windows App 安装包，也可以避免同时暴露两套对话工具名称。这是实现建议；当前尚未激活。原版更多工具会在这条连接上由十二项范围接替，其余目录不因此获得实现。

已有加载线程的显式挂载仍遵循第 1.9 节已验证的保留规则：改远端用户配置不会立刻替换其旧连接，需协调空闲后卸载／恢复。Windows 本地项目及 Linux 本地 stdio 入口不走上述远程分支；这两种入口的本地插件启用逻辑另有 App 注入，不能直接外推远程结论。来源：[本轮追问与只读核验](conversation://codex/01a1819d-e588-7e93-bb2c-bf4e3405e861)。

### 1.13 2026-10-29：同名注册合并部署与三端共享验证

汤少坤先后确认开始修改、合并及部署。[PR #4](https://github.com/Krual-T/codex-yard/pull/4) 以 merge commit `2b9ad737` 合入 `main`，部署中发现的配置刷新问题通过 [PR #5](https://github.com/Krual-T/codex-yard/pull/5) 修复，以 `bf1ac091` 合入。两项 PR 的 GitHub CI 均通过。DT-Home 已运行十二项宿主，并在用户级配置中显式将 `mcp_servers.codex_app` 指向独立原版适配器和常驻宿主 socket。

新增的 `npm run tools:configure` 默认只读取宿主目录和 daemon 配置并展示计划；追加 `--apply` 时要求十二项宿主就绪，拒绝覆盖不同的显式条目，保存权限为 `0600` 的私有配置备份，再使用 `config/batchWrite` 的版本条件写入。新建及卸载后恢复的会话直接读取保存配置；命令保留已加载线程的挂载，不执行全量 MCP reload。写入结果不确定时报告现场供检查。

部署第一次写入成功后，CLI **0.164.0** 的全量刷新曾返回 `url is not supported for stdio`：已加载会话保留的 HTTP `url` 与新默认服务的 stdio 字段被合并。实际新建会话随即获得全部十二项，确认保存配置有效。PR #5 去掉这次注册中多余的全量刷新，并在真实 CLI 集成验证中加入已连接的 Streamable HTTP 旧挂载：注册成功后旧工具保持连接，新会话获得十二项。线上再次执行注册，返回相同定义、宿主就绪和成功，没有重复写入或重新备份。

原版适配器完整复制到 `vendor/native-app-tools/26.1013.40934/server.mjs`，与固定上游文件逐字节一致；其路径与生成内核均独立于旧 `vendor/codex-app/` 界面快照。工具服务仍由 Yard Node 进程常驻承载：关闭 App 或网页后可以继续工作，Node 停止期间服务暂停，恢复后适配器在下一次显式调用时重连。置顶状态保留在同一 Yard 数据目录，不同步 Windows App 侧栏偏好。

隔离环境使用真实 CLI **0.164.0**、临时 Codex home 和本地合成模型端点，实际安装并启用了 `codex-app-tools@openai-bundled` 测试插件。显式服务缺省时观察到该插件的单项工具；注册同名服务后的新会话获得全部十二项，验证了本地插件的冲突优先级。该版本[官方注册源码](https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/codex-mcp/src/catalog.rs)也将显式配置置于普通插件及会话选择插件之上。本次同时验证了三客户端订阅、运行中委派、模型实际 MCP 调用元数据、配置预览和备份、关闭网页、模拟 Windows 工具端退出、旧挂载空闲卸载后的恢复，以及 Node 宿主重启后重连和持久置顶。

在这期间，另一任务已将本机 Linux App 的菜单／自启动入口改为通过共享 WebSocket 连接原 daemon，详见[设备与访问记录](/semantic/entities/infrastructure/devices-and-access.md#访问与数据边界)。因此当前接入安排是 Windows App 经 SSH，Yard 经控制 socket，本机 Linux App 沿用新的共享后台直连入口；Linux 无需为这项 MCP 改造改成回环 SSH。没有使用该启动器的其他 Linux 本地入口仍需核对其实际后台。

来源提交已通过严格类型检查、全部 **154** 项普通测试和上述真实 CLI 集成验证；在全新 detached 检出、离线安装依赖并用挂载命名空间隐藏桌面 App 安装后，重复检查同样通过。HTTP 挂载修复又通过类型检查、154 项测试及扩展后的真实 CLI 验证。

本次上线前检查了同项目任务、daemon 已加载线程的活动状态、目标 HTTP 待处理请求及独立测试实例，按已有锁替换 Yard Node，保留原共享 daemon。线上源码为 `bf1ac091`；运行宿主代码来自 `2b9ad737`，后续补丁只修改注册脚本、验证和文档。实际 daemon 仍为 **0.164.0**，界面参考仍为 **26.1013.40934**。loopback 健康入口和公开 HTTPS 入口均正常。

线上使用可丢弃会话完成最小真实模型回复，再通过原版适配器实际读取项目和修改测试会话标题；全局默认新会话、Yard WebSocket 创建后另一客户端恢复、三个协议客户端同时订阅及关闭验证页面连接后继续调用均通过。测试会话已归档。用户最初报告的“🤔 AI4SS｜DATGS｜方案与推进｜前端组件约定与 DARPA 接入”（`01a18048-6c27-7bf3-b916-114a3fc66fdb`）当时未加载，本次仅恢复并检查挂载，确认全部十二项连接，保留原标题和内容并取消验证客户端订阅。

Windows App 远程注入跳过条件已有第 1.12 节的安装包证据，Windows GUI 实际建会话及续聊仍待验收。其他已加载的旧挂载继续遵循卸载后恢复的生效边界，本次没有中断其轮次或强制重启 daemon。部署元数据、私有配置备份和验证日志保存在本机运行目录，不进入远端仓库。
