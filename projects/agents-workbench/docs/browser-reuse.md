# Chrome：原版右侧浏览器面板的 Web 宿主

开发主机为 DT-Home（`Shaokun.Tang-ThinkPad`）。2026-10-27 客户端连接改造使用工作树 `worktrees/agents-workbench/client-chrome`，分支 `user/tangshaokun/agents-client-chrome`，初始基线 `a213b103`，交付到本地 `main`。

## 复用范围

原版 `26.1013.40934` 的浏览器标签、右侧面板、地址栏、导航按钮、页面管理器和布局生命周期继续运行。新增 React + TypeScript 只负责普通 Web 中没有原生实现的 `<webview>` 像素显示、输入以及 MCP 传输。官方安装包资源保持原样。

生产入口为对话右上角“新建标签页”按钮的右键菜单，选择“浏览器”。原版新标签页先显示地址栏与最近工作；输入 URL 后挂载画面或首次配对指引。默认选择“当前访问电脑”，可在画面里的下拉框明确切换到“工作台电脑”。匹配到已有 Chrome 标签时复用该标签，否则调用官方 `new_page`。画面区域可选择其他已有标签、手动刷新或开启低频自动刷新。点击截图后可以键入按键；中文通过底部输入框完成本地 IME 组合，再交给官方 `type_text`。快速键入按发送顺序排队，失败的操作不自动重发。自动刷新默认关闭，开启后仅在面板和工作台页面可见时每 2.5 秒尝试读取，已有操作未完成则跳过该次刷新。

`browser:poc` 保留为独立连接诊断工具，不作为工作台面板的验收结果。

## 核实的官方契约

从固定 renderer 定点读取相关模块与函数，没有对 14 MB 主 bundle 做全量解析。`webview-9473a09a2c90.js`、`app-initial-a68277f60b93.js` 和 `app-shared-61271c39e3c5.js` 提供以下证据：

| 边界 | 实际契约与适配 |
| --- | --- |
| `MWt.pages.getWebview(conversationId, browserTabId, initialUrl, options)` | renderer 内的页面管理器方法；创建/复用官方 managed webview。Web 适配包装此方法，在返回对象的 `<webview>` 内挂载 React 显示层。 |
| `pages.syncElectronWebview(host, presentation, ref, kind)` | 保留官方布局、mount generation、缩放、裁剪和切换逻辑；Web 层跟随 `isVisible/shouldPaint/shouldBootstrap` 控制刷新。 |
| `pages.detachElectronWebview(host, ref, kind, generation)` | 保留原版卸载判定，停止隐藏面板的刷新；不关闭真实 Chrome 标签。 |
| `AppHost.services.browserHost.registerWebviewHostSession` / `registerWebviewHost` | 原管理器实际调用的宿主 RPC；Web 实现登记普通网页内的显示宿主，不创建 Electron 窗口。 |
| `browserHost.syncView` / `waitForViewportSize` / `cancelViewportWait` | Web 位置由原版 DOM 容器管理；不声称具有原生视口交接能力，原生 viewport wait 返回 false。 |
| `browser-sidebar-command` | 原版地址栏和导航按钮发出的命令，经现有 WebSocket 宿主传输交给官方 MCP。支持 navigate/back/forward/reload；关闭标签只解除面板绑定。 |
| `browser-sidebar-state` / `browser-sidebar-webview-attached` | 将页面标题、URL、导航状态和已挂载状态回送原版管理器，更新其标签与地址栏。 |
| `experimentalFeature/list` | 原版 `browser.in-app` 能力读取此接口的 feature 列表。已有 `in_app_browser` 行映射为 Web 宿主可用，因为访问电脑可首次配对；不插入不存在的行，不写 daemon 配置。workspace access policy 仍由原版判断。 |
| `data-codex-character-input-boundary` | 原版字符键路由明确排除此区域。截图容器沿用该标记，防止首字符之后焦点被全局处理器转移到聊天编辑器；没有逐字符重新聚焦。 |

`pages.*` 不是 daemon RPC，不能直接向 app-server 猜测发送这些方法。daemon 的 `ExperimentalFeatureListResponse` / `ExperimentalFeature` 已对照协调工作树导出的 0.163.0 协议。没有启动、关闭或重启 App / daemon。

官方 `chrome-devtools-mcp@1.12.0` 使用现有锁定依赖：

| 面板操作 | 官方工具 |
| --- | --- |
| 既有标签、选择 | `list_pages` 的 `structuredContent.pages`，启用官方 `--experimental-structured-content`；每个页面操作显式携带 `pageId`。不解析包含标题、括号的显示文本。 |
| 地址与历史导航 | `new_page` / `navigate_page` |
| 画面 | `take_screenshot`（JPEG） |
| 坐标点击 | `click_at`，启用官方 `--experimental-vision` |
| 中文与快速键入 | `type_text` / `press_key` |
| 尺寸、标题、URL、前后退状态 | `evaluate_script` 执行固定只读表达式；不接收用户脚本 |

坐标从实际图片显示矩形换算到 Chrome CSS viewport，避免直接把截图物理像素当 CSS 像素。浏览器核心操作不使用自写 CDP，不下载/捆绑浏览器内核。网页仍在真实 Chrome 标签中运行；截图不受目标站点禁止 iframe 嵌入的影响，也不改变站点的 CSP、登录态或同源规则。

## 配置与个人授权边界

### 当前访问电脑

从另一台电脑打开工作台 HTTPS 地址时，默认连接那台访问电脑的 Chrome。普通网页需要本机桥接才能获得 Chrome 的调试能力：

1. 在右侧浏览器面板点击“连接这台电脑”。
2. 在访问电脑的 Chrome 打开 `chrome://inspect/#remote-debugging`，开启远程调试。
3. 在同一台访问电脑的终端运行面板生成的配对命令，要求 Node.js 22.12+；终端保持运行。
4. 回到面板选择已有标签，在 Chrome 的原生连接询问中允许调试。

面板命令通过同源 `/chrome-client.tgz` 下载本项目 TypeScript 构建的 companion，并安装固定 `chrome-devtools-mcp@1.12.0` 和 `ws@8.21.3`。companion 主动建立到工作台的 HTTPS/WebSocket 连接，在访问电脑本地使用官方 MCP stdio transport 和 `autoConnect`。新增 WebSocket 是自有连接适配；导航、截图和输入继续调用官方 MCP，未捆绑浏览器、重写 CDP 或公开访问电脑的调试端口。页面无权指定任意命令、脚本、调试地址或 SSH 参数。

配对凭据为 5 分钟有效的一次性随机值，使用后失效；当前浏览器持有的连接身份保存在同源 localStorage。不同浏览器身份彼此隔离，各工作台页面另有自己的 MCP session，刷新页面保留当前配对。原版将面板恢复为新标签页时，重新输入地址并选择已有 Chrome 标签即可使用该配对。断开 companion、服务重启或清除浏览器存储后需要重新配对。断线拒绝未完成请求，面板更新连接状态后清空旧画面；失败操作不会重发，也不会切到 DT-Home。关闭面板或按 Ctrl+C 退出 companion，只释放本次连接，保留真实 Chrome 和标签页。

移动设备上没有可运行 Node companion 的环境时，可以在下拉框选择已配置的“工作台电脑”，画面属于该工作台电脑；本方案没有把手机个人 Chrome 直接附着给服务器。

### 工作台电脑

原有服务端连接保留为明确可选项，按需创建官方 MCP 子进程。未配置时，这个选项显示为未配置且不可选；不会探测个人 Chrome、启动新浏览器或自动退回其他 profile。

`npm start` 使用 Node 原生 `--env-file-if-exists` 读取项目忽略目录中的 `.local/chrome.env`，供正式实例保留连接配置；显式进程环境变量优先。文件不存在时沿用未配置状态。连接本机个人 Chrome 时，该文件内容为：

```dotenv
AGENTS_CHROME_CONNECTION='{"autoConnect":true}'
```

工作台电脑的 Chrome 本身仍须在 `chrome://inspect/#remote-debugging` 开启远程调试，并在连接询问中允许官方 MCP。完成授权后才能导航、截图和输入。该文件随正式数据目录保留，不放入任务工作树或 Git。

隔离调试 Chrome 已启动时：

```bash
AGENTS_CHROME_CONNECTION='{"browserUrl":"http://127.0.0.1:9222"}'
```

只有 Chrome 所在电脑已经允许个人调试，才使用 auto-connect：

```bash
AGENTS_CHROME_CONNECTION='{"autoConnect":true}'
```

Windows 等跨设备 Chrome 必须有可达的官方 MCP 入口。例如用户已批准并准备好 Windows 固定版 MCP 后，通过既有 SSH stdio：

```bash
AGENTS_CHROME_CONNECTION='{"autoConnect":true,"windowsSsh":{"host":"XiaoXin","mcpEntry":"C:/Users/Krual/aw-browser-poc/node_modules/chrome-devtools-mcp/build/src/bin/chrome-devtools-mcp.js"}}'
```

这些示例是启动环境变量赋值，使用时由协调会话把相应变量传给工作台启动进程。Windows 路径仅是示例，本任务没有在该位置安装软件，也没有读取个人 Chrome 标签。Linux 服务所在电脑的 Chrome 与访问工作台的个人 Windows Chrome 是不同实例；选择执行任务的 SSH host 不会自动选择 Chrome。

用户必须在个人 Chrome 的 `chrome://inspect/#remote-debugging` 开启调试，并在 Chrome 的询问中允许连接。跨设备时还需用户准备或批准安装固定版官方 MCP 及其可达通道。本任务不修改个人调试设置、SSH 配置、全局 MCP 或持久服务。连接建立包含首次 `list_pages` 探测；失败会释放 promise 和子进程。首次导航失败也会挂载错误画面，允许后可以主动刷新重连，不自动重复导航或输入。

工作台请求沿用其精确 Host/Origin 校验及 WebSocket 入口。新增适配不持久化标签列表、截图或输入，不写 Cookie 或 token；原版工作台自己的标签布局、标题和 URL 恢复机制仍然存在。关闭 Web 面板保留真实标签；关闭工作台连接结束本任务的 MCP/SSH 子进程，已附着 Chrome 生命周期不归工作台管理。

## 验证与运行

依赖、构建产物和测试 dataDir 均隔离；固定 renderer 可只读 symlink。所有安装、构建和真实浏览器测试全生命周期持 `/tmp/agents-workbench-heavy.lock`。无需下载浏览器：

```bash
flock /tmp/agents-workbench-heavy.lock npm ci --offline --no-audit --no-fund
flock /tmp/agents-workbench-heavy.lock npm run typecheck
flock /tmp/agents-workbench-heavy.lock npm run build
flock /tmp/agents-workbench-heavy.lock npm test
node --test test/chrome-panel.test.ts
AGENTS_TEST_CHROMIUM=/home/Shaokun.Tang/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome \
AGENTS_TEST_CONFIGURATION_SNAPSHOT=/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/configuration-snapshot \
  flock /tmp/agents-workbench-heavy.lock npm run test:browser-reuse
```

验收 runner 使用临时 profile、端口、数据目录和 fake Codex，不读取正式对话或写正式 `.local`。配置快照只读复制到临时目录。Playwright 只驱动工作台控件并检查隔离目标的结果；浏览器面板的导航、输入、点击和截图通过官方 MCP。runner 会在 finally 中关闭服务、MCP、Chromium 并清理 profile。`AGENTS_BROWSER_EVIDENCE` 可指定独立证据归档目录。

安装的 Chromium 149 在旧截图路径下读取后台标签会停顿约 30 秒。定点诊断中 `list_pages` 约 73 ms、固定只读 `evaluate_script` 约 234 ms，`take_screenshot` 超过 8 秒仍未返回。隔离 profile 加入已安装 Playwright 默认的 `--enable-features=CDPScreenshotNewSurface` 后，两次官方 MCP 后台截图为 23 ms、22 ms。验收采用该测试启动参数；生产连接不会修改已运行个人 Chrome 的启动参数，个人浏览器仍需授权后核实后台截图兼容性。

验收保留完整原版 `browser-sidebar-command`、`chrome-browser` 请求/错误、返回 snapshot 及目标身份。初次拒绝连接通过本任务的临时调试入口返回 HTTP 403 模拟，随后放行并从面板刷新；这项检查不表示已取得个人 Chrome 调试授权。现有 HTTP 宿主对 `/wham/tasks/list`、`/wham/usage`、`/settings/user`、`/pins`、`/ces/statsc/flush` 的 502 与 Chrome MCP 链路分开记录；测试主动禁用配置刷新和遥测的 503 也单独保留。

2026-10-27 01:09–01:10（上海时间）真实工作台验收通过，使用安装的 Chromium `149.0.7827.55`，renderer `26.1013.40934`。验收覆盖原版菜单、标题/URL/截图、既有会话 Cookie、原版地址栏和前后退/刷新、坐标点击、零 delay 输入 `Fast123`、中文输入、已有标签切换、关闭面板与工作台连接后保留真实标签、首次连接拒绝后的主动刷新重连。七个快速按键的目标均为截图 `IMG`，聊天编辑器未收到输入。五项针对性测试另覆盖输入顺序、失败不重发、CSS 坐标、旧标签拒绝、失败重连及首次失败画面的身份与状态。

完整结果、原版命令与状态、HTTP 边界和截图已归档至主工作区忽略目录 `projects/agents-workbench/.local/chrome-panel-delivery-20261027/`：`result.json`、`workbench-input.png`、`workbench-panel.png`、`workbench-refused.png` 及对应可访问性快照。诊断记录为 `navigation-diagnostic.json` 和 `keyboard-focus-diagnostic.json`。证据不依赖本工作树保留；本任务的临时服务、浏览器和 MCP 均已退出。

普通合并 `main=e8513b73` 后，`npm run typecheck` 在严格 `allowJs:false` 下通过，标准 `npm test` 通过 116/116。五项 Chrome 回归位于 `test/chrome-panel.test.ts`，由现有测试扫描自动执行。同步保留 `browser-host` 的全部既有服务键（含 `fileAttachments`），移除旧侧聊接线，并保留页面关闭时先完成 `terminal.dispose()`、再关闭 daemon 连接的顺序。Chrome 生产行为没有因同步而变化，沿用上述真实 UI 验收；同步后未重跑完整 UI 或构建，组合验收由协调会话执行。

### 2026-10-27 访问电脑配对验收

11:02–11:03（上海时间）完整 runner 通过。通过 HTTP 下载并离线安装实际发布的 companion tgz，直接执行安装后的 `.bin` 入口；两套独立 Chromium profile 分别配对为电脑 A、B，标签列表与中文输入互相隔离。原版刷新恢复为新标签页后重新打开地址，无需再次配对即可选择原 Chrome 标签。B 断线后画面清空且保持“当前访问电脑”，A 继续使用自己的连接，所有真实标签均保留。原版导航、前后退、刷新、既有会话、坐标点击、快速按键、中文输入及首次403拒绝后手动恢复也通过；finally 清理没有报错。

该轮使用 `--browser-url` 指向两套隔离 Chromium 的回环调试入口，不表示已取得个人 Chrome 的原生调试许可。证据归档为主项目忽略目录 `.local/client-chrome-20261027/` 的 `result.json`、`workbench-client-a.png`、`workbench-client-b.png` 及原版操作记录。验收页面主动禁用的外网配置刷新及原有外部服务错误保留在结果中。

## 保留边界

- 低频截图不等同于实时视频；没有视频、音频、拖拽、下载 UI、原生窗口转移或完整 DevTools。未知原版命令会显示明确错误。
- 中文输入使用本地输入框提交完成后的文本；没有把远端 Chrome 的 IME 候选窗口搬入截图。
- 截图与 DOM 可能在操作之间变化；面板会核对绑定标签 ID，不能保证动态网页上的旧坐标仍对应同一元素。
- 浏览器工具的个人 profile 授权和 Windows SSH 桌面附着仍待实际授权验收。不会根据本机隔离 Chromium 的成功声称个人 Windows Chrome 已可用。
- 本任务不向 Agent 注册新工具、不扩大 daemon 权限；原版 Agent browser-use 自动化和原生 Browser Session 不在本次手动面板适配范围内。
