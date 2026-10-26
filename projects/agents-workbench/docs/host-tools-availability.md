# App Tools 改名接口与宿主注册诊断

调查时间：2026-10-27（Asia/Shanghai）。主机 `DT-Home / Shaokun.Tang-ThinkPad`；工作树 `official-tools`，分支 `user/tangshaokun/agents-official-tools`，初始基线 `8279c93c`。固定 App 包为 `26.1013.40934`，共享 daemon 为 `0.163.0`、PID `847336`。

## 结论

截图中的改名失败有真实工具调用记录。旧 `codex_app__set_thread_title` 动态符号仍在会话元数据中，但当前官方执行器已将本机 App Tools 迁到 `codex_app` MCP。个人复盘在失败时没有对应 MCP 函数；10 月 27 日 00:27 复查时虽已连接，目录仍只有四个对话编排工具，没有 `set_thread_title`。协调会话是另一种注册故障：新 MCP 缺少 `CODEX_APP_TOOLS_PIPE_PATH`，启动失败、目录为空。两者都没有提供当时可用的改名入口。

普通 shell、文件编辑、网页查询与 App Tools 是不同能力。当前调查会话已实际执行 shell 和网页查询；`node_repl` 的 MCP 状态为 `connected`。云端 `codex_apps` 的 HTTP 连接失败是另外一个问题，不能作为本地改名接口失败的根因。

## 调用证据

以下时间均为北京时间，仅摘录与工具有关的记录。

| 会话与时间 | 观察 | 能证明什么 |
| --- | --- | --- |
| 个人复盘 `01a1784a-cf2f-7750-bc30-773b3415db07`，10 月 26 日 21:24:45 | 旧改名调用返回包含 `threadId`、`title` 的 JSON | 此入口此前曾返回成功；不能把它说成一直不存在 |
| 同会话，23:14:45；再次调用为 23:16:39 | 旧改名调用返回迁移提示 | 失败发生在旧动态执行入口，不是标题校验失败 |
| 同会话，23:15:22 | `typeof tools.mcp__codex_app__set_thread_title` 返回 `undefined` | 当时模型没有获得对应 MCP 调用函数 |
| 同会话，23:17:00 | 最终回复“当前宿主的改名接口不可用，标题确认未完成” | 截图文字对应真实失败；没有宣称改名成功 |
| 协调会话 `01a177f5-0b1c-7240-ab06-794d8a7a0427`，10 月 27 日 00:12:25 | 只读旧 `codex_app__list_projects` 返回相同迁移提示 | 同类旧入口迁移，不能扩写成所有工具均不可用 |

迁移提示原文：

> This app tool is no longer available through dynamic tools. Use the codex_app MCP server. If that server is unavailable on this host, task delegation is unavailable.

个人复盘记录位于 `~/.codex/sessions/2026/10/26/rollout-2026-10-26T21-20-51-01a1784a-cf2f-7750-bc30-773b3415db07_01a1785e-f6b9-7062-b9ff-84327cf1489e.jsonl`。对应工具输出行号为 53、734、746、771，截图文字在 776。协调记录为同目录下 `rollout-2026-10-26T19-25-10-01a177f5-0b1c-7240-ab06-794d8a7a0427.jsonl`，只读调用及结果在 1643、1646。调查只读这些记录，没有编辑 rollout 或数据库，没有再调用失效 stub。

## 当前运行时注册

通过独立连接对共享 daemon 执行 `initialize`、`initialized`、`mcpServerStatus/list`。每次查询显式传入目标 `threadId` 和 `detail: "toolsAndAuthOnly"`，读取该会话的 MCP 状态；没有恢复会话、启动回合或更改配置。查询返回 `nextCursor: null`。

| 会话 | MCP server | runtimeStatus | 工具目录与错误 |
| --- | --- | --- | --- |
| 协调会话 | `codex_app`，pluginId `codex-app-tools@openai-bundled` | `failed` | 空目录；`Codex did not provide CODEX_APP_TOOLS_PIPE_PATH to the app tools MCP.` |
| 本调查会话 `01a178f8-9bc9-7ab1-928b-bc071c8181b0` | 同上 | `disabled` | 空目录，无启动错误 |
| 个人复盘会话，10 月 27 日 00:27 复查 | `codex_app`，pluginId `null`，serverInfo 为 `codex-app-tools / 0.1.0` | `connected` | 只有 `create_thread`、`fork_thread`、`send_message_to_thread`、`handoff_thread`；没有 `set_thread_title` 或 `list_projects` |
| 协调及本调查会话 | `node_repl` | `connected` | `js`、`js_reset`、`js_add_node_module_dir`、`turn_ended` |
| 协调及本调查会话 | 云端 `codex_apps` | `failed` | HTTP discovery 连接失败，与本地管道独立 |
| 协调及本调查会话 | `cua_repl` | `disabled` | 空目录 |

同时核对了模型实际可调用目录：本调查会话没有 `codex_app__*` 或对应 MCP 符号；shell 实际可用。协调会话元数据保留了含 `set_thread_title`、`list_projects` 的旧动态 namespace，目录中存在描述不等于执行器仍接受该入口。

个人复盘会话的当前目录与协调会话不同：已连接仍可能缺少目标工具。这次复查不能反推 23:14 的完整 MCP 注册状态，也没有复现或更改当时的连接；截图时刻的新函数缺失由该会话自己的 `undefined` 输出证明。

## 官方注册链

固定资源采用定点文本读取，没有对 14 MB 主 bundle 做 AST 或 REA 全量解析。当前会话未注册 REA 工具，本记录的包内证据来自只读文件检查，不标为 REA 运行验收。

1. 官方 `assets/execution-1c8c4b717459.js`，字符偏移约 `110344–111300`：`wm` 根据 `transport === "dynamic"`、App 工具 namespace 和本机判断进入迁移拒绝分支；原始错误文字就在该分支。MCP 分支继续调用原有工具执行函数。这解释了为什么旧符号仍存在、实际调用却失败。
2. 官方 `assets/app-initial-a68277f60b93.js`，偏移约 `2547400–2548600`：本机 `usesDesktopMcp` 路径将 `dynamicTools` 设为 `[]`，把所选工具名写到 MCP 的 `enabled_tools` 配置。`assets/app-shared-61271c39e3c5.js` 的 `o9e` 按 daemon 能力选择插件级或旧 server 级配置键。当前方案不应继续给本机持久会话注入退役的动态符号。
3. 安装包 `.vite/build/main-CLu1A25j.js`，偏移约 `183700–187350`：`yc` 为本机启用插件 MCP；`Cc` 检查 App 的 pipe 并生成插件配置。官方 `.mcp.json` 默认 `enabled: false`，通过 `env_vars` 继承 `CODEX_APP_TOOLS_PIPE_PATH`；仅安装并启用插件不是完整注册。
4. 同一 main 文件约 `4021700–4024800`：App 创建 native pipe 并设置自身进程的 pipe 环境变量。本次检查 `/proc/847336/environ` 没有该变量。独立托管 daemon 不会因为稍后某个 App 进程设置了环境变量就自动获得它。
5. 官方 `plugins/codex-app-tools/server.mjs:24815` 起：`tools/list` 向宿主管道查询目录，调用时从 executor metadata 获取 thread/turn/call ID，转成 `tools/call` 发给宿主；`success: false` 转为 MCP `isError: true`。`:24991` 附近 `getHostClient` 明确对缺少 pipe 环境变量报错，与实测错误一致。

本机缓存插件 `codex-app-tools/0.1.6/.mcp.json` 仍是 `enabled: false`，`env` 只包含 `CODEX_APP_TOOLS_DEFERRED`，pipe 位于继承变量列表。用户配置启用了插件，但没有独立 `mcp_servers.codex_app`。这些静态事实与两个会话一个失败、一个禁用的运行时结果相符；无法仅凭当前进程快照推断此前 App 更新或重连的具体时间。

## 工作台与普通 thread/start 的区别

工作台 `createAppTools` 运行官方 `server.mjs`，显式传入本实例的 `CODEX_APP_TOOLS_PIPE_PATH` 和 caller host；不依赖共享 daemon 继承 App 环境变量。实测读取正式工作台自己的 pipe 的 `tools/list`，返回 `set_thread_title`、`list_projects`、`list_threads`、`read_thread` 四项。这个只读探测证明宿主管道提供了目录，不能据此宣称某条会话已经注册成功。

工作台 `server.ts` 为本机 `thread/start`、`thread/fork` 注入这份独立 MCP 配置，也为尚未加载的 `thread/resume` 注入。已加载的会话保留原配置，以免接管另一 App 客户端的运行状态。远端会话不注入本机 socket。

协调派发本调查时直接向共享 daemon 发送 `{ cwd, ephemeral: false }`，没有经过工作台注册逻辑，也没有携带 `dynamicTools` 或 MCP 配置。本调查 rollout 的 `dynamic_tools` 为空，MCP 为 `disabled`。决定可用性的差异是创建/恢复路径及其注册参数，持久或临时本身不是根因。

导出的 `ThreadStartParams` 包含实验性的 `dynamicTools`；`ThreadResumeParams` 不含这个字段。官方文档也说明动态工具可随历史恢复，以及 `required` MCP 初始化失败会使 start/resume 报错。已加载会话不会仅因另一客户端连接 daemon 就自动获得该客户端的宿主。参见 [官方 App Server 文档](https://learn.chatgpt.com/docs/app-server)。实际请求参数以运行二进制导出的 `official-protocol` 为准。

## 最小修法与交付边界

产品内继续复用官方 MCP adapter，在本实例创建的会话中显式传入管道配置，并用该会话的 MCP 状态、目录和真实只读调用验收。工具缺失时报告对应 MCP 的禁用/启动失败原因；改名只有获得成功结果后才能表示完成。旧动态符号、宿主管道目录和模型真正可调用工具要分别检查。

已有会话的外部恢复建议按实测状态分开处理：

- `failed` 且缺少 pipe：由所属宿主为其官方 MCP 进程显式传递 `CODEX_APP_TOOLS_PIPE_PATH`，确认该 pipe 仍由正确 App 提供服务，再按宿主支持的会话恢复流程重建 MCP 连接。单纯再次启用插件或连接共享 daemon 不能补齐这个变量。
- `connected` 但缺少改名工具：核对该宿主的原始 `tools/list` 与会话的有效 `enabled_tools`。当前 App 根据版本使用 `plugins.codex-app-tools@openai-bundled.mcp_servers.codex_app.enabled_tools`；旧版本使用 `mcp_servers.codex_app.enabled_tools`。目前的有效目录不能单独证明是宿主原始目录缺项还是会话筛选了工具，需由原生宿主继续核查。

验收顺序是状态 `connected`、目录含 `set_thread_title`、只读 `list_projects` 成功，最后才在获授权目标上验证改名。当前任务没有改 App 安装包、插件缓存、个人配置或全局 MCP，也没有管理 App/daemon 生命周期。

本任务已同步 TypeScript 前置 `a36537a7` 所属的 `main`。`lib/host-tools.ts` 的 `hostToolsContext` 没有生产消费者，已删除整个导出、命令转义辅助函数及其提示词测试。管理员 CLI 保留为显式管理入口，剩余测试迁为严格 TypeScript，覆盖成功、拒绝和断连后的不确定结果。真实 handler 与官方 adapter 的测试继续检查调用归属和错误传递；没有向已有会话注入新提示词，真实验收不使用 CLI 改名。

`scripts/verify-host-tools.ts` 使用私有临时目录、自动分配端口和 `ephemeral: false` 的空持久会话，经工作台的正常 `thread/start` 接线注册 MCP。它检查该会话的目录，并通过 `mcpServer/tool/call` 实际调用 `list_projects`，用只有本实例才有的项目记录核对归属；错误参数必须保持 `isError: true`。脚本不启动模型回合或调用改名。结束前只对本次自建、初始无回合且未启动模型的会话检查 ID、目录、idle 状态和空标题，再通过现有 control 连接调用官方 `thread/delete`，关闭 Web 服务与客户端并移除临时目录。生产 Web 删除逻辑保持原有实现。

此前两次临时会话验收的目录、只读调用和错误语义检查均已成功，失败发生在后续历史读取或清理阶段。第一次对 `01a17914-2d7a-7de3-802e-685709317e9f` 使用了临时会话不支持的 `includeTurns`；第二次对 `01a17916-94c0-7390-99b7-6ba2e6dc2cda` 错误断言退订后应卸载。临时会话退订后仍可保持 loaded、idle、`path: null`，这是已实测的官方行为，不能当作泄漏或验收失败。两次私有 Web 服务均已关闭，端口 33145、41859 已释放；当前脚本已移除卸载断言及等待。

10 月 27 日 00:48:18，通过独立连接为上述两个自建临时会话各补执行一次 `thread/unsubscribe`，均返回 `notSubscribed`；随即只读检查仍为 loaded、idle、`path: null`，没有等待卸载或强制回收。随后创建的空持久会话 `01a1791c-f153-7692-a7df-812a582ad07e` 同样通过了目录、只读调用和错误语义检查，但 `thread/read(includeTurns: true)` 返回 `-32601: list_turns is not supported yet`，Web `thread/delete` 的同一前置检查也因此失败。00:51:50 核实该自建会话仍为 idle、空标题后，通过官方 `thread/delete` 成功删除，响应为 `{}`。该私有服务已关闭、端口 41137 已释放。当前验收脚本按这个已实测的清理方法执行，未扩展生产删除逻辑。

运行入口（依赖与构建产物须位于当前工作树；renderer 可链接固定只读副本）：

```sh
flock /tmp/agents-workbench-heavy.lock node --use-env-proxy scripts/verify-host-tools.ts
```

10 月 27 日 00:55:58–00:56:00，修正后的脚本完整通过：私有实例 `http://127.0.0.1:42509`，会话 `01a17923-e81a-7980-aaa1-4827443981f0`，私有 dataDir `/tmp/aw-tools-DIUaLl/data`。

- `codex_app` 为 `connected`，目录准确包含 `set_thread_title`、`list_projects`、`list_threads`、`read_thread`。
- 真实 `list_projects` 返回本实例的专用项目和 workspace；额外参数调用返回 `isError: true`、`error: "工具参数无效。"`、`uncertain: false`。
- 模型回合数和标题写入数均为 0；官方 `thread/delete` 成功，客户端和服务关闭，私有目录移除。
- 最终 `npm run typecheck`、16 项宿主工具/官方 adapter 直接相关测试通过。`npm run build` 已在本轮删除未用导出后通过；最后只修正验收脚本清理。完整组合门禁由协调会话负责。

原始验证输出及此前两次临时退订、空持久会话删除的结果归档于 `/home/Shaokun.Tang/.codex/artifacts/agents-workbench/official-tools-20261027/`。本任务未验证对真实用户会话的 MCP 改名写入；原生宿主的 pipe 传递与缺少工具的目录筛选仍按前述建议由所属宿主处理。
