# AGENTS Web 工作台（历史副本）

2026-10-27 独立发布为 **[Codex Yard](https://github.com/Krual-T/codex-yard)**，2026-10-30 按本人要求迁回 LifeKernel，当前开发入口是 [`../codex-yard/`](../codex-yard/)。先读该模块的 `AGENTS.md`，日常提交归 LifeKernel。本目录保留拆分前源码和内部验收记录，下面的启动说明对应历史部署。

当前运行数据仍在本目录 `.local/`，Chrome 配置仍读取 `.local/chrome.env`；不要删除或用新实例覆盖这些数据。实际运行信息见[项目记录](../../wiki/projects/codex-yard/deployment-history-2026-10.md#2026-10-27-独立发布与品牌)。

直接复用本机 Codex App `26.1013.40934` 的 React 编译界面，用 TypeScript 宿主连接现有 Codex daemon。目标、验收范围和后续顺序见 [PARITY.md](PARITY.md)。

原安装包没有 TS/TSX 源码或 source map。复制的是完整 JS、CSS、字体及资源；自有 TypeScript 已接管启动入口、宿主服务和配置缓存，界面组件继续复用原版 React。源码在 `src/native/`。旧手写界面及其专用后端、测试和构建入口已移除，历史可从 Git 恢复。

自有生产模块和验收脚本均为 TypeScript，`lib`、`src`、`scripts` 与 TypeScript 测试纳入严格检查，`allowJs:false`。原版 React 编译资源作为固定依赖保留。迁移范围及验证见[TypeScript 记录](docs/typescript-migration.md)，其余官方能力复用整改见[交付记录](docs/official-repair-delivery.md)。

聊天中的交互可视化已接入原版组件与浏览器 iframe 沙盒，支持 HTML 控件、展开预览、刷新恢复交互状态及后续消息确认。实现、验证与上线状态见[可视化说明](docs/visualizations.md)。

修改或评审自有 React 模块时，遵循 [React 最佳实践](/home/Shaokun.Tang/.codex/skills/react-best-practices/SKILL.md)；涉及组件架构和组合 API 时，同时遵循[组合模式](/home/Shaokun.Tang/.codex/skills/composition-patterns/SKILL.md)。这条要求保留自此前 React 迁移决定，适用于后续模块迁移。

## 启动

要求 Node 24.5+，本机已安装上述版本的 Codex App，已有运行中的 Codex daemon。首次复制后使用固定副本，桌面 App 更新不会自动替换它。

```bash
cd projects/agents-workbench
npm ci
npm run build
npm run typecheck
npm test
HTTPS_PROXY=http://127.0.0.1:7897 NO_PROXY=127.0.0.1,localhost \
  AGENTS_PUBLIC_ORIGIN=https://shaokun.taildeb999.ts.net:8765 npm start
```

功能配置的后台更新访问 `https://ab.chatgpt.com/v1/initialize`。已有匹配的本地匿名快照时，首次打开先使用下载到的真实配置，再在后台更新；浏览器自己的有效缓存优先。缺少快照、账号或目标属性变化时，继续正常网络初始化。当前主机直连超时，上述启动命令为后台更新保留已有本机代理。进程只带 `--use-env-proxy` 时仍需要对应环境变量。验收应分别检查本地快照就绪、后台真实200及刷新缓存命中；SDK显示 `Ready` 时也可能使用失败后的默认值。

`npm start` 的 `--use-env-proxy` 使 Node fetch 使用标准代理环境变量，具体规则见 [Node 官方说明](https://nodejs.org/learn/http/enterprise-network-configuration)。代理配置只作用于网页进程的外部请求，既有 daemon 和桌面 App 继续使用自己的配置。

本机入口：[http://127.0.0.1:8765/](http://127.0.0.1:8765/)。手机入口：[https://shaokun.taildeb999.ts.net:8765/](https://shaokun.taildeb999.ts.net:8765/)，需连接同一 Tailscale 网络。沿用现有 `tailscale serve --https=8765` 转发；工作台只监听回环地址。

`npm run build` 先复制资源，再构建 `native-host.js`、`workbench-entry.js` 和 `visualization-sandbox.js`。安装包默认位置为 `/usr/lib/chatgpt/resources/app.asar`。生成资源位于 `.local/renderer-26.1013.40934/`，共 20,201 个文件，不进入 Git。已有固定副本时构建直接复用；升级基准版本前需重新核实宿主接口。

## 结构与数据

- `src/native/browser-host.ts`：Electron bridge 的浏览器适配、原版 RPC 引擎、草稿持久化与初始路由。
- `src/native/browser-entry.ts`：接替原版 index/app-main 的初始化、RPC 装载、样式等待和 React 根挂载；使用原版 React runtime。
- `src/native/browser-http-fetch.ts`、`http-fetch.ts`：原版 `httpFetch` 的配置传输接口、流式读取和取消；服务端仅访问明确列出的公开配置与事件端点。
- `src/native/statsig-storage.ts`：预加载 IndexedDB，再提供 SDK 所需的同步读写接口，保存超出 localStorage 容量的功能配置。
- `src/native/statsig-startup.ts`：优先使用 SDK 校验过的个人缓存；首次访问可用匹配的本地匿名配置引导，再真实刷新并应用配置。
- `src/native/configuration-snapshot.ts`：读取原始配置响应及其抓取属性，校验固定界面版本，供同源启动接口返回。
- `src/native/renderer-assets.ts`：固定版本资源路径，供模块导入和 HTML 预加载共用。
- `src/native/server.ts`：同源 WebSocket、原版静态资源、真实 Codex RPC/事件、宿主 fetch 和官方工具适配。
- `src/native/thread-projects.ts`：迁出的会话项目归属服务，保存项目、无项目状态与目录提示，并同步已打开的页面。
- `src/native/hosts.ts`、`ssh.ts`：只读导入 App 登记的 SSH 主机及项目，通过远端 `codex app-server proxy` 接入该主机的共享 daemon。
- `src/native/queued-send-locks.ts`：原版队列发送协调，防止多个网页重复提交同一条待发消息。
- `src/native/protocol.ts`：协议类型、配置过滤及原版增量记录的合并规则。
- `lib/codex.ts`、`lib/app-tools.ts`、`lib/host-tools.ts`：现有 daemon 连接和官方工具适配；`permissions.ts` 处理权限目录，`codex-protocol.ts` 声明宿主消费的协议字段。

每个浏览器对每个执行主机拥有独立客户端，连接该主机上的同一个 daemon，恢复其已有会话运行实例。网页退出只关闭自己的连接，daemon 和桌面 App 继续运行。官方 App Tools 沿用数据目录中的私有 `app-tools.sock`，相同目录重启后已存在的适配器可重新连接；仅本地新建或未加载会话合入此配置，已加载会话保留原工具，SSH 会话使用远端原有工具。配置读取和鉴权响应过滤凭据。数据目录权限为0700，Unix socket完整路径需在107字节内，隔离工作树请通过 `AGENTS_DATA_DIR` 指定短路径。

## 共享会话与 SSH

本地路径为 `App、网页 → 本机 daemon → 同一会话运行实例`。SSH 路径为 `App、网页宿主 → 各自的 SSH proxy → 远端 daemon → 同一会话运行实例`，执行目录、配置和历史均由远端负责。两端必须连接同一主机、同一用户与 `CODEX_HOME`。网页关闭或某台主机断开只影响自己的通道；写请求回执丢失继续要求核对结果，避免自动重复发送。

启动时只读 `CODEX_HOME/.codex-global-state.json` 中已登记的 SSH profiles、项目与归属；网页自己的连接开关保存在 `native-state.json`，不改 App 状态。身份文件只供服务端 SSH 使用。未登记主机返回明确错误，项目目录始终带真实 hostId。远端需已安装可从登录 shell 找到的 Codex CLI，并支持 `app-server proxy`；使用已有 SSH 配置与非交互认证。

原版网页发送前的 `queued-follow-up-send-lock-acquire/release` 已接入，单条会话发送租约为2分钟，成功消息保留10分钟去重记录。任一已打开页面可以消费网页共享队列，一条消息只提交一次。完整 `clientCoordination` owner/follower 转发仍未重建。

原 App 的 SSH 通道已使用共享 daemon。本地 App 是否采用 daemon 取决于启动配置；保留独立 CLI、配置覆盖等条件时仍可能走独立 stdio 后端。此类后端已持锁的旧会话，需要先安全结束原会话运行实例，或另行适配 owner 转发。网页不会抢锁、停止原后端或修改 App 安装包。本机与已登记 Linux SSH 主机的文件和终端现已接通，具体范围见下节；远端无项目目录创建仍待验收。

旧 `.local/projects.json` 用于恢复项目入口；原有登记与数据继续保留。新宿主偏好在 `.local/native-state.json`，无项目对话工作目录在 `.local/workspaces/`。草稿及原版浏览器状态保存在当前来源的 localStorage，沿用会话隔离。真实对话由 Codex 保存。

项目归属同样保存在 `.local/native-state.json`。原版 React 界面通过 `AppHost.services.threadProjectAssignments` 调用 TypeScript 服务；首条消息在归属保存成功后提交。服务保留原版的项目归属、无项目状态、批量恢复和目录提示语义，并通过既有 WebSocket 处理持久化和跨页面通知。

功能开关、动态配置和实验层使用原版 Statsig SDK；初始化使用公开客户端 key，不附加 Codex 凭据。缓存保存在当前浏览器来源下的 `workbench-statsig` IndexedDB，既有 stable ID 和 session 元数据继续复用。SDK校验且完整用户属性一致的缓存通过 `initializeSync` 就绪，随后 `refreshValuesAsync` 真实请求并应用更新。禁用存储的设置继续生效。

本机已下载的配置原件在数据目录的 `configuration-snapshot/initialize.json`，旁边的 `metadata.json` 保存抓取时间、界面版本和匿名用户属性，`request.json` 保存过滤过请求头的原版请求。这些文件留在被 Git 忽略的运行数据目录。服务启动时读取快照，经 `/api/configuration/bootstrap` 同源提供；`/api/status.configurationSnapshot` 可查看加载时间和字节数。新部署需要同时复制响应原件及元数据，替换后重启网页进程。

缓存未命中时，快照仅用于与抓取记录属性一致的匿名会话；比较时允许浏览器随机的 `stableID` 和 `source_surface_stable_id` 不同，实际浏览器身份保持原样。账号、plan、locale、界面版本及其他目标属性改变时，继续获取对应身份的真实配置。原版3.34.0初始化响应缺少 `user` 字段，使用SDK公开的 `setDataLegacy(data, user)` 引导接口。随后仍应用真实网络更新；完整配置与实验分组保持下载时的值，后续按模块迁移时再接管实际用到的策略。接口依据见 [Statsig 官方说明](https://docs.statsig.com/client/javascript-mono/UsingEvaluationsDataAdapter)。

Codex连接在协议握手完成后就绪，模型、账号及默认配置由原版界面按需查询。HTML提前下载主界面和中文资源；原版React模块保持原样。带内容指纹的原版资源使用 gzip 与 immutable 缓存；HTML、自有入口、宿主桥接及 API 保持 `no-store`。本轮尚未达到2秒启动，实测口径和剩余阻塞见 [PARITY](PARITY.md#2026-10-26-缓存启动与连接就绪优化)。

| 环境变量 | 默认值 |
| --- | --- |
| `PORT` | `8765` |
| `AGENTS_PUBLIC_ORIGIN` | 空，仅允许本机来源；手机设置为上述完整 HTTPS 来源 |
| `AGENTS_CHROME_CONNECTION` | 可选的“工作台电脑”Chrome 连接；`npm start` 可从忽略文件 `.local/chrome.env` 读取。浏览器面板默认配对“当前访问电脑”，配置见[浏览器接入](docs/browser-reuse.md#配置与个人授权边界) |
| `AGENTS_CODEX_SOCKET` | `~/.codex/app-server-control/app-server-control.sock` |
| `AGENTS_DATA_DIR` | 项目 `.local/` |
| `AGENTS_WORKSPACE` | 当前用户主目录 |
| `CODEX_HOME` | `~/.codex` |
| `HTTPS_PROXY` | 空；当前主机访问功能配置需使用已有代理 `http://127.0.0.1:7897` |

## 已验证与限制

原版主页、真实会话列表、独立对话发送与模型回复、历史恢复、刷新回到同一对话、中文草稿恢复，以及 402px Chromium 布局已经验证。自动检查覆盖来源校验、凭据过滤、预热、事件、审批回传及丢失回执后不重发，并回归官方工具适配器。

2026-10-26 的首批六项成果曾部署正式8765。随后按官方复用审查启动八个独立 Codex 主对话整改，修复范围、验收与最新部署状态统一见[交付记录](docs/official-repair-delivery.md)。原始六项交付保留在 [PARITY 历史记录](PARITY.md#2026-10-26-六项修复合入与部署)。

| 功能 | 当前可用范围 |
| --- | --- |
| 顶部工作区标签栏 | 默认进入官方完整视图，在顶部切换聊天与内容标签；按住 Ctrl 显示快捷键，Ctrl+1 回到聊天。保留已有完整视图偏好；[接入与侧聊机制](docs/workspace-tabs.md) |
| 图标与动效 | 复用原版240px图标，提供 favicon、主屏幕图标与 manifest；运行圈持续旋转、进入 Logo 呼吸，尊重系统和应用的减少动态效果设置 |
| 终端 | “新建标签页”右键菜单 → 终端，或 Ctrl+反引号；复用各主机 daemon 的官方 process 接口与原版 React 终端，三台主机的 cwd、输入输出、Ctrl+C、缩放和页面退出回收通过；daemon 传输突然中断时后台作业可能继续，输入不重发；[终端验证](docs/terminal-daemon-validation.md) |
| 文件 | 同一菜单 → 文件；本机与两台已登记 Linux SSH 主机的官方 fs 接口、原版目录树、文本/图片预览及附件选择；预览/单文件上传10MiB、下载64MiB，保留有界读取；删除文件与下载失败返回原版错误界面；[文件验证](docs/official-files-validation.md) |
| 侧边聊天 | 聊天操作 → 新建侧边聊天，或 Ctrl+Alt+S；复用官方临时 fork，主侧独立发送、停止和输入草稿；关闭、确认和刷新遵循原版生命周期，刷新后不恢复临时标签；[详细验证](docs/side-chat-validation.md) |
| Mini | 个人资料菜单 → 显示虚拟宠物，或设置 → Mini 与虚拟宠物；完整官方 `/avatar-overlay` 页面负责精灵、活动栈和等待请求，Web 适配只管理页内窗口、焦点及命中区域；右键/主菜单关闭与连接回收通过；quick-chat 保留官方 gate，本轮未实际提交；[Mini 验证](docs/official-mini.md) |
| 浏览器 | 原版右侧标签、地址栏与导航连接官方 Chrome DevTools MCP，显示已有 Chrome 的截图并支持坐标、按键和中文提交；Chrome 原生选取器选中元素后，可“引用所选元素”添加到当前输入框的原版注释附件。默认配对当前访问电脑，也可明确选择工作台电脑。首次配对在访问电脑运行面板的一次性命令并允许 Chrome 调试；[配置与验证](docs/browser-reuse.md) |
| 图片粘贴 | 原版编辑器接收 Ctrl+V，AppHost 暂存服务复用已有上传入口；本机、fayu、hhu 的真实粘贴、识图、刷新历史通过，上传失败保留官方提示与 data URL 回退；[附件验证](docs/clipboard-validation.md) |
| 宿主工具 | 工作台新建及未加载恢复的本机会话通过官方 MCP adapter 注册改名、项目和历史工具；已加载会话保留所属宿主。截图中的原生旧会话存在工具迁移及目录缺项，详情见[工具诊断](docs/host-tools-availability.md) |

减少动态效果设置位于“设置 → 外观 → 高级”。正式实例原值为“开启”，本轮按用户动效要求改为“跟随系统”；系统要求减少动态效果时继续静止显示。

2026-10-26 23:29 的上一版正式部署来源为 `2e85ee42`，当时 build、typecheck、91项检查及 HTTP/HTTPS 冒烟通过。后续整改的实际运行提交、PID和组合验收见[最新交付记录](docs/official-repair-delivery.md)。固定 `rendererVersion` 不随宿主源码更新。

待发消息的删除、编辑、改写后重新排队与刷新已通过原版界面验收，接口及范围见[队列修复](docs/queue-messages.md)。模型输出图片、完整审批流程，以及 iPhone Safari/主屏幕真机继续按 PARITY 验收。侧边聊天已覆盖真实等待输入与仅中断侧聊，SSH 双聊尚未做真实浏览器验收。`GET /api/status` 提供连接、固定界面版本及本次运行遇到的未接入接口。`rendererVersion` 表示固定原版资源版本，部署自有代码后仍为 `26.1013.40934`，需同时核对来源提交、进程和实际功能。控制台仍可能出现原版外部服务和遥测不可用的告警。

新建对话的模型和推理强度设置通过官方 `config/batchWrite` 保存，保留当前 profile 目标，继续使用原版选择器与刷新逻辑；[接口与验证](docs/model-settings.md)。

更新正式网页前，按 LifeKernel 开发协作规则核对占用，使用 `.local/restart.lock` 串行操作。只更新网页进程，保留 daemon、桌面 App 和用户数据。
