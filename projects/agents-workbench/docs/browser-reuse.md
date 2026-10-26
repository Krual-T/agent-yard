# Chrome 显示与复用：方案及隔离验证

本任务基线为 `3b5e30820c154b1d54beceb273e85ac3efab164e`，工作树为 `worktrees/agents-workbench/browser-reuse`，主题分支为 `user/tangshaokun/agents-browser-reuse`。开发机实际 hostname 为 `Shaokun.Tang-ThinkPad`，对应 DT-Home。

## 选择

工作台保持 Web 形态，使用用户已安装的 Chrome。普通网页链接打开访问工作台的客户端标签；Agent 需要操作已有登录态时，通过 Chrome 所在电脑的连接进程接入已运行的 Chrome。工作台面板先提供按操作更新的截图预览和元素输入入口，复杂操作可切到真实 Chrome 标签继续。

Chrome 官方现成能力优先：144+ 的 auto-connect 连接已运行的浏览器，保留现有标签、扩展与会话。用户在 `chrome://inspect/#remote-debugging` 开启后，还需在 Chrome 的连接询问中允许。官方页面更新于 2026-10-12，见[auto-connect 文档](https://developer.chrome.com/docs/devtools/agents/use-cases/auto-connect)。

三个位置分别负责：

| 位置 | 责任 | 与浏览器的关系 |
| --- | --- | --- |
| 访问工作台的 Windows / Chrome | 显示工作台、普通新标签、个人登录态 | 用户希望复用的浏览器在这里；官方 MCP 可经已有 SSH 在 Windows 上按需运行 |
| DT-Home 工作台服务 | 提供 Web UI，连接本地及 SSH daemon | 在这里启动 Chrome，会得到 DT-Home 浏览器；本轮 PoC 使用此位置的隔离 Chrome |
| 选中的 SSH 执行主机 | 执行代码、保存该主机的对话与项目 | SSH hostId 不代表 Chrome 所在位置；改变执行主机不会改变客户端浏览器 |

Windows 浏览器访问 `localhost` 指向 Windows。SSH 应用若只监听远端回环地址，需要已有可访问地址或明确授权的转发；本轮保留链接原地址，不创建隧道。

## 真实入口与缺口

固定版 App 为 `26.1013.40934`。原安装包 `/usr/lib/chatgpt/resources/app.asar` 通过既有 `copy-renderer.ts` 复制到本工作树的 `.local/renderer-26.1013.40934/`，未修改安装包或编译资源。

普通 Markdown 链接入口在 `assets/app-initial-a68277f60b93.js`：链接处理器调用 `Kc.dispatchMessage('open-in-browser', {url, hostId, ...})`。原版桥接把消息送入 `electronBridge.sendMessageFromView`。本仓库 `browser-host.ts` 原先把它发到服务器，`server.ts` 的 `handle` 未处理此类型；现存 `open-url` 分支只回传消息。修复在 `browser-host.ts` 的发送入口同步处理两种消息，通过客户端 `window.open` 打开 HTTP(S) 地址，保留点击产生的浏览器激活状态，使用 `noopener,noreferrer`。不含凭据的普通网址才进入此路径。

原版内嵌浏览器需要额外能力：`open-handler-96382bc3d49a.js` 使用 `browser-sidebar-command`、`toggle-browser-panel` 等消息；`webview-9473a09a2c90.js` 调用 `pages.getWebview`、`pages.syncElectronWebview` 和 `pages.detachElectronWebview` 管理原生宿主。当前 `AppHost.services` 只提供 App 信息、HTTP 和项目归属等服务，没有这套 Electron 浏览器实现。复用 React 界面后，这些原生画面与控制接口仍需另接。

本轮使用 `reverse-engineer-anything`。REA Evidence 为 `ev_aeee54270cbf811e36a22bb4dee7ead4e10867e01dddc8c88715d9dd2e3b4d11`，confidence 为 `derived`：只分析原样 `webview-9473a09a2c90.js`，读取 3,984 字节、访问 1,509 个 AST 节点，解析失败为 0；图与语义覆盖为 partial，未选模块及动态调用保持未知。完整记录在本工作树 `.local/browser-reuse-evidence/rea-webview.json`。其余入口来自固定产物的定点文本检查；链接另由原版 React 的实际点击验证。内存紧张时的前次多文件分析超时，未用它声称完整调用图。

## 显示和输入

| 能力 | 本轮实现 / 方案 | 代价与边界 |
| --- | --- | --- |
| 普通新标签打开 | 在客户端点击流程中直接打开 | 使用客户端 Chrome；本身不向 Agent 授予浏览器控制能力 |
| Agent 操作已有标签 | 官方 MCP 的标签列表、选择、导航、结构快照、填字、点击、按键 | 读取画面、导航和输入前均聚焦真实 Chrome 标签，可能将用户从工作台切走；使用该标签的真实页面和登录态，需要浏览器端授权及可用连接通道 |
| 面板显示 | React PoC 展示 `take_screenshot` 返回的 JPEG，操作后再取画面 | 按需截图，包含选择、结构和截图的往返；本轮没有连续视频、坐标点击、拖拽、IME 或媒体播放 |
| 完整交互 | `select_page` 的 `bringToFront` 请求聚焦真实 Chrome 标签 | 切换发生在 Chrome 所在电脑；headless 验证无法观测桌面焦点 |
| 连续串流 | 后续若有真实需求，再评估 CDP screencast 或视频通道及输入映射 | 增加帧率、压缩、带宽、背压、焦点、缩放及键盘映射工作；官方 MCP 截图接口本身不提供完整交互式视频组件 |

预览画面来自 Chrome 截图。实际站点没有被装进工作台 iframe；站点的登录、同源策略、CSP 和 `X-Frame-Options` 继续生效。隔离样例页面显式设置 `frame-ancestors 'none'` 和 `X-Frame-Options: DENY`。

原版右侧 Electron 浏览器面板尚未接上这套通道。PoC 使用独立预览页，主工作台加入普通链接修复；连接和操作模块可供后续面板复用。本轮未注册正式 Agent 工具或修改任何全局 MCP 配置。已有 Windows SSH 通道已核验，个人 Chrome 附着仍待授权与验收。

## Chrome 136 限制与 144+ auto-connect

Chrome 136 对 `--remote-debugging-port` / `--remote-debugging-pipe` 调试默认数据目录增加限制；隔离调试需使用非默认 `--user-data-dir`，见[Chrome 官方说明](https://developer.chrome.com/blog/remote-debugging-port)。144+ auto-connect 是用户在已运行 Chrome 中显式启用、逐次允许的官方接入方式，应按其文档单独判断。

本轮可控浏览器测试使用 DT-Home 已有 Chrome 可执行文件、临时 profile 和动态调试端口，再用官方 MCP 的 `--browserUrl` 连接。它验证连接已运行浏览器的标签、会话、画面和输入链路。个人 Chrome 的 auto-connect 许可弹窗及 Windows Chrome 的实际附着留待用户批准后验收。

2026-10-26 的只读核验确认：已有 SSH 别名 `XiaoXin` 登录主机 `Krual-XiaoXinPro-14-AHP9`，Windows 安装的 Chrome 为 `156.0.8078.47`，Node 为 `v22.19.0`。经相同 PowerShell 编码命令通道运行临时 Node 回显，连续两次中文 JSON stdin/stdout 往返成功；第一条响应在 stdin 仍打开时返回，退出码为 0，stderr 为空。记录在本工作树 `.local/browser-reuse-evidence/windows-stdio.json`。该测试没有启动 MCP、读取标签或改变 Chrome 调试权限。SSH 登录进程能否附着桌面 Chrome、许可弹窗是否出现在预期用户会话中，仍需批准后实际验证。

## 运行 PoC

已固定开发依赖 `chrome-devtools-mcp@1.12.0`；它随本工作树 `npm ci` 安装，不下载浏览器内核，不写全局 MCP 配置。连接方式由操作人明确选择，不会自动改用新浏览器或个人 profile。官方 MCP 的能力与配置见[上游仓库](https://github.com/ChromeDevTools/chrome-devtools-mcp)。

完整隔离验证使用已安装的 Google Chrome；从模块目录执行，资源锁覆盖创建、测试和关闭：

```bash
HTTPS_PROXY=http://127.0.0.1:7897 NO_PROXY=127.0.0.1,localhost \
  flock /tmp/agents-workbench-heavy.lock npm run test:browser-reuse
```

Runner 创建临时页面服务器、非个人 Chrome profile、官方 MCP 和原版 React 工作台夹具。Playwright Core 通过 CDP 连接同一个已启动 Chrome，操作预览页和工作台的真实控件；目标网页的导航、截图与输入仍由官方 MCP 执行。Playwright Core 不下载浏览器。工作台夹具使用独立假 Codex 后端，不访问真实 daemon 或用户会话。证据写入本工作树 `.local/browser-reuse-verification/`；临时 profile、MCP、浏览器和测试服务在 `finally` 中关闭并清理。

已有隔离 Chrome 调试地址时，可以手动打开连接页：

```bash
flock /tmp/agents-workbench-heavy.lock npm run browser:poc -- --browser-url http://127.0.0.1:9222
```

只有用户已经批准在当前电脑个人 Chrome 开启调试并允许连接后，才运行：

```bash
npm run browser:poc -- --auto-connect
```

个人接入获准、且 Windows 的隔离目录已安装固定版官方 MCP 后，DT-Home 可复用现有 SSH stdio，无需开放 Chrome 调试端口或新增常驻桥接：

```bash
npm run browser:poc -- --auto-connect --ssh-host XiaoXin \
  --mcp-entry C:/Users/Krual/aw-browser-poc/node_modules/chrome-devtools-mcp/build/src/bin/chrome-devtools-mcp.js
```

此示例路径是待批准的安装位置，本轮未创建。SSH 使用已有身份、严格主机密钥校验和 BatchMode，不改 SSH 配置或 known_hosts，不创建复用连接。Windows 官方 MCP 随当前 SSH 子进程运行；预览页显示选定的 Chrome 位置，与工作台的 SSH 执行主机独立。Windows Node 22.19 满足固定版官方 MCP 的 Node 22.12+ 要求；DT-Home 的 TypeScript 工作台入口仍使用项目要求的 Node 24.5+。

预览页监听 DT-Home 的回环地址。Windows 客户端直接访问打印的 `127.0.0.1` 会访问 Windows 自己；如需从 Windows 查看 PoC，可在获准后用既有 DT-Home SSH 入口做临时同号端口转发，保留服务要求的 Host/Origin。例如先确认两端端口空闲，在 PoC 指定 `--port 18765`，Windows 运行 `ssh -NT -L 127.0.0.1:18765:127.0.0.1:18765 DT-Home`，再打开带本次 token 的 `http://127.0.0.1:18765/#…`。关闭转发即撤销该入口。本轮未建立此转发，也未把 PoC 暴露到 Tailscale 或正式8765。

页面在回环地址的动态端口启动，控制授权在本次进程生成的 URL fragment 中；页面加载后从地址栏移除，不落盘。刷新后需用终端打印的原授权链接重新打开。请求同时校验精确 Origin、Host 和 Bearer token，不提供 CORS，不接受任意 CDP 或 JavaScript 执行。操作限于列表、所选标签的画面、导航、UID 填写/点击、按键及聚焦。请求串行执行，按官方 MCP 1.12 的契约给每个页面操作显式传递 `pageId`；超时或断开不重发操作。UID 来自当前结构快照，导航或页面变化后应重新读取。

Ctrl+C 关闭本次预览和 MCP 进程，已附着的 Chrome 及其标签继续由用户持有。截图与结构存在当前页面和进程内存中；手动 PoC 不写截图文件。验证 runner 仅保存自身隔离样例的截图。已禁用官方 MCP 的用量统计、CrUX 请求与更新检查。

## Kimi WebBridge 补充比较

| 路径 | 优点 | 本次实测与限制 |
| --- | --- | --- |
| Chrome 144+ auto-connect | 官方支持既有 Chrome，会话和标签保留，无需另装控制扩展 | 本轮提供连接入口；个人调试开关和 Chrome 许可弹窗未操作 |
| 已授权 Kimi WebBridge | 已有 skill 和本地 daemon；扩展可以读结构、导航、截图，并经 `chrome.debugger` 执行 CDP | 本机 10086 有 daemon，但本任务 session 的 `list_tabs` 返回 `no extension connected`；没有安装或重连扩展 |

Kimi skill：`~/.codex/skills/kimi-webbridge/SKILL.md`，本次会话名为 `agents-browser-reuse`。其默认 click/fill 为 DOM 合成事件，受严格可信输入检查的网站可能需要 CDP 或人工操作。Chrome 扩展也必须连接到明确的桥接端，不能因为 DT-Home daemon 在运行就推定 Windows Chrome 已接通。

## 个人 Chrome 接入前的审批材料

本轮已完成仓库代码与隔离实验；以下是需要单独批准的具体个人接入范围，尚未执行：

1. **安装与 Chrome 授权**：建议将 `chrome-devtools-mcp@1.12.0` 安装在 Windows 的 `C:/Users/Krual/aw-browser-poc`，使用 `--ignore-scripts --no-audit --no-fund`，不注册全局 MCP。随后由用户在运行中的个人 Chrome 开启调试并点击允许。auto-connect 的权限覆盖该 profile，可读取标签、页面及 Cookie 等会话数据，并操作已登录站点；PoC 白名单约束此预览入口，Chrome 本身仍授予 profile 范围的调试访问。
2. **连接与数据范围**：使用已核验的 `XiaoXin` SSH 按需启动官方 MCP，进程随本次连接存在。DT-Home 接收标签结构、截图和操作结果，用户输入经加密 SSH 到 Windows。手动 PoC 不将这些内容写盘；回环预览仅以本次 token 授权访问。若从 Windows 查看，再批准上述临时同号端口转发。不新增常驻桥接、扩展、Tailscale 规则或公开调试端口。实际附着失败时停止并核对用户会话，不自动改用新浏览器。
3. **回滚**：关闭 PoC/MCP、本次 SSH 连接和临时转发，在 Chrome 关闭调试并撤销连接；删除此次批准的独立 Windows MCP 安装目录。浏览器原有 profile、标签及登录数据不迁移、不复制。工作台源码可回退本主题提交；本轮没有全局配置或正式服务更新需要撤销。

## 实际验证记录

2026-10-26，在本工作树使用 Node `24.16.0`、已安装的 Chrome `156.0.8078.47` 验证：

| 检查 | 实测结果 |
| --- | --- |
| `npm run build`、`npm run typecheck`、`npm test` | 持共享锁通过；73 项测试全部通过 |
| 连接已运行的隔离 Chrome | 识别 MCP 启动前已有标签；导航后 pageId 保持；HttpOnly 测试 Cookie 会话保留 |
| 画面与输入往返 | 中文填字、点击后真实页面显示结果，JPEG 画面随之变化；连接就绪后的单次结构+截图样本为65ms、18,527字节，测量范围是 DT-Home 回环 |
| React PoC 真实控件 | 读取列表、选择标签、导航、填字、点击和画面展示全部通过；`preview.png` 已实际查看 |
| 原版 React Markdown 入口 | 原版26.1013.40934对话中的链接经真实点击打开客户端新标签；工作台截图已实际查看。夹具补齐官方网关状态与 resume 游标，沿现有分页处理器加载消息 |
| 断开与清理 | 关闭 MCP 和 UI 驱动后，附着 Chrome 的调试端点仍返回200；随后 runner 关闭自己的 Chrome、服务并删除临时数据，无清理错误，捕获的页面异常为空 |
| Windows SSH | 只读版本检查及两轮持续中文 JSON 往返通过；个人 Chrome、MCP 安装及调试授权未操作 |

浏览器验收证据在 `.local/browser-reuse-verification/`，Windows 记录及 REA 证据在 `.local/browser-reuse-evidence/`。Runner 在 `finally` 结束自己的 MCP、Chrome 与服务，并有限重试移除临时 profile。后台页面取画面曾超时，PoC 改为先聚焦所选标签再取画面，界面明确说明会切换真实标签；失败诊断有5秒上限。一次后台诊断挂起由本任务关闭自身隔离 Chrome 后释放锁，未触及个人浏览器或其他实例。

## 合入验证与证据归档

用户要求合入并清理后，主题分支普通 merge 同步 `main=f49aa0b4`，保留已有终端、文件、宠物及侧边聊天实现。同步提交为 `a3f2adcc`；唯一文本冲突是 `package.json` 的测试入口列表，已保留双方入口。

2026-10-26 再次持共享锁完成 build、typecheck、全部90项测试，以及隔离 Chrome 的完整真实 UI 回归。此次浏览器验证于 UTC 14:26:12 至14:27:26运行，`passed=true`、`uiErrors=[]`，无清理错误；原版 Markdown 链接仍打开客户端新标签，预览页的导航、截图和中文输入往返均通过。两张最终 UI 截图已实际查看。

回收工作树前，证据已归档到主仓库忽略目录 `tmp/agents-browser-reuse-delivery/`：`verification/` 保存本次报告与截图，`pre-main/` 保存同步前的成功报告与截图，`evidence/` 保存 Windows 往返及 REA 记录，`integration-checks.log` 和 `ui-verification.log` 保存本次验证输出。该目录不进入 Git；主题分支和提交保留，可在新工作树按上述入口重新验证。个人 Chrome 调试授权及 Windows 实际附着仍待单独批准。

最终完整 runner 从 `2026-10-26T14:13:45Z` 至 `14:15:00Z`（UTC）返回退出码0，`result.json` 的 `passed` 为 true。本机官方 CLI 的实验性协议导出保留在 `.local/browser-reuse-protocol/`；它仅用于核对隔离夹具，没有连接真实 daemon。

Windows 个人 auto-connect、桌面焦点及许可弹窗、原版右侧浏览器面板和连续串流仍待后续验收。本任务未更新正式8765、Tailscale或daemon，未停止其他任务实例；保留主题分支与工作树，由协调对话组合验收。
