# AGENTS Web 工作台

直接复用本机 Codex App `26.1013.40934` 的 React 编译界面，用 TypeScript 宿主连接现有 Codex daemon。目标、验收范围和后续顺序见 [PARITY.md](PARITY.md)。

原安装包没有 TS/TSX 源码或 source map。复制的是完整 JS、CSS、字体及资源，原版 React 模块保持原样；我们维护的宿主代码在 `src/native/`。旧手写界面及其专用后端、测试和构建入口已移除，历史可从 Git 恢复。

## 启动

要求 Node 24+，本机已安装上述版本的 Codex App，已有运行中的 Codex daemon。首次复制后使用固定副本，桌面 App 更新不会自动替换它。

```bash
cd projects/agents-workbench
npm ci
npm run build
npm run typecheck
npm test
AGENTS_PUBLIC_ORIGIN=https://shaokun.taildeb999.ts.net:8765 npm start
```

本机入口：[http://127.0.0.1:8765/](http://127.0.0.1:8765/)。手机入口：[https://shaokun.taildeb999.ts.net:8765/](https://shaokun.taildeb999.ts.net:8765/)，需连接同一 Tailscale 网络。沿用现有 `tailscale serve --https=8765` 转发；工作台只监听回环地址。

`npm run build` 先复制资源，再构建 TypeScript 浏览器桥接。安装包默认位置为 `/usr/lib/chatgpt/resources/app.asar`。生成资源位于 `.local/renderer-26.1013.40934/`，共 20,201 个文件，不进入 Git。已有固定副本时构建直接复用；升级基准版本前需重新核实宿主接口。

## 结构与数据

- `src/native/browser-host.ts`：Electron bridge 的浏览器适配、原版 RPC 引擎、草稿持久化与初始路由。
- `src/native/server.ts`：同源 WebSocket、原版静态资源、真实 Codex RPC/事件、宿主 fetch 和官方工具适配。
- `src/native/thread-projects.ts`：迁出的会话项目归属服务，保存项目、无项目状态与目录提示，并同步已打开的页面。
- `src/native/protocol.ts`：协议类型、配置过滤及原版增量记录的合并规则。
- `lib/codex.mjs`、`lib/app-tools.mjs`、`lib/host-tools.mjs`：保留已有连接和官方工具能力；权限模块是连接层依赖。

每个浏览器连接拥有独立 Codex 客户端。网页退出只关闭自己的连接，daemon 和桌面 App 继续运行。官方 App Tools 沿用数据目录中的私有 `app-tools.sock`，相同目录重启后已存在的适配器可重新连接；配置只在服务端合入，配置读取和鉴权响应会过滤凭据。数据目录权限为0700，Unix socket完整路径需在107字节内，隔离工作树请通过 `AGENTS_DATA_DIR` 指定短路径。

旧 `.local/projects.json` 用于恢复项目入口；原有登记与数据继续保留。新宿主偏好在 `.local/native-state.json`，无项目对话工作目录在 `.local/workspaces/`。草稿及原版浏览器状态保存在当前来源的 localStorage，沿用会话隔离。真实对话由 Codex 保存。

项目归属同样保存在 `.local/native-state.json`。原版 React 界面通过 `AppHost.services.threadProjectAssignments` 调用 TypeScript 服务；首条消息在归属保存成功后提交。服务保留原版的项目归属、无项目状态、批量恢复和目录提示语义，并通过既有 WebSocket 处理持久化和跨页面通知。

| 环境变量 | 默认值 |
| --- | --- |
| `PORT` | `8765` |
| `AGENTS_PUBLIC_ORIGIN` | 空，仅允许本机来源；手机设置为上述完整 HTTPS 来源 |
| `AGENTS_CODEX_SOCKET` | `~/.codex/app-server-control/app-server-control.sock` |
| `AGENTS_DATA_DIR` | 项目 `.local/` |
| `AGENTS_WORKSPACE` | 当前用户主目录 |
| `CODEX_HOME` | `~/.codex` |

## 已验证与限制

原版主页、真实会话列表、独立对话发送与模型回复、历史恢复、刷新回到同一对话、中文草稿恢复，以及 402px Chromium 布局已经验证。自动检查覆盖来源校验、凭据过滤、预热、事件、审批回传及丢失回执后不重发，并回归官方工具适配器。

当前仍有未接入的桌面宿主接口。运行中控制、队列、图片完整链路、可输入右侧对话、文件与终端，以及 iPhone Safari/主屏幕真机继续按 PARITY 验收；出现未实现入口时返回明确错误。`GET /api/status` 提供连接、固定界面版本及本次运行遇到的未接入接口。控制台仍可能出现原版外部服务和遥测不可用的告警。

更新正式网页前，按 LifeKernel 开发协作规则核对占用，使用 `.local/restart.lock` 串行操作。只更新网页进程，保留 daemon、桌面 App 和用户数据。
