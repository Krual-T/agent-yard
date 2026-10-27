# Codex App 对齐

当前主线：复刻 Codex App 的页面、功能和操作体验。原版 React 编译资源直接复用，自有运行源码使用 TypeScript，新增界面使用 React + TypeScript。更新日期：2026-10-27。

同日补齐聊天交互可视化：宿主接入 HTML 读取与浏览器沙盒，继续使用原版组件、展开预览、状态保存和后续消息确认。10项隔离浏览器验收、132项标准测试、类型检查、构建及标签栏回归通过；16:45已更新正式8765，本机与HTTPS均验通已有原型的显示和交互。实现及证据见[可视化说明](docs/visualizations.md)。

## 目标与来源

| 时间与来源 | 本人明确要求 |
| --- | --- |
| [最初需求，2026-10-22](codex://threads/01a16172-42b5-7640-b643-e34ac114ad54) | 查看 Agent 工作、生产者消费者任务分发、协助理清和分配需求三个界面；随后要求先复刻基本对话体验 |
| [持续开发，2026-10-23起](codex://threads/01a16952-044b-7ca2-b29e-f5858a9dfde0) | 优先按 Codex App 复刻 UI、功能和操作；以现有实现及真实协议为准 |
| [续作，2026-10-26](codex://threads/01a175a5-e4af-7961-8466-cb0c0705c7ce) | 以 parity 主要任务为主线；修复图片、字体、动态运行状态、目标计时、输入候选和动画细节 |
| [当前对话，2026-10-26](codex://threads/01a175e2-3bb0-7552-a6ef-4f1ae0e8dd2f) | 所有新增开发用 React + TypeScript；直接复用原版界面，再考虑按模块逐步实现；右侧打开另一段可输入对话，主对话留在原位；停用8766并切至8765，删除旧实现 |
| [模块迁移，2026-10-26](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) | 开始将编译后的 JavaScript 按模块转换为 React + TypeScript，先修复项目内新建对话首条消息发送失败 |
| [启动入口与配置，2026-10-26](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) | 接管启动入口，查清具体配置及失败根因，接通完整依赖后再优化启动 |
| [继续提速，2026-10-26](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) | 继续解决启动慢，尝试压到2秒以内 |
| [本地配置，2026-10-26](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) | 先复制原版配置，下载 `ab.chatgpt.com/v1/initialize` 的返回，继续处理启动依赖 |
| [共享会话，2026-10-26](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) | App、网页连接同一 daemon、共用同一会话运行实例，并考虑 SSH 项目；是否排他不构成约束 |
| [并行修复，2026-10-26](codex://threads/01a177f5-0b1c-7240-ab06-794d8a7a0427) | 网页图标、终端、文件、侧边聊天和宠物无法使用；浏览器核实如何显示及能否复用客户端 Chrome；要求拆为可见 Codex 对话，各用独立 worktree 推进 |
| [动效补充，2026-10-26](codex://threads/01a177f5-0b1c-7240-ab06-794d8a7a0427) | 侧栏会话列表的进行中圆圈需要转动，进入时中央 Logo 增加动效 |
| [官方复用审查，2026-10-26](codex://threads/01a177f5-0b1c-7240-ab06-794d8a7a0427) | review六项改动是否复用官方实现，避免自行重写逻辑；再次明确使用React + TypeScript |
| [全部整改及新增反馈，2026-10-27](codex://threads/01a177f5-0b1c-7240-ab06-794d8a7a0427) | 修复全部审查发现；实际定位图片无法粘贴的原因并复用官方附件链，调查截图中改名工具为何不可用 |

“集中管理与验收、减少切换负担”是 Jarvis 的产品判断。阶段范围和验收以下列本人已明确的要求为准。

## 阶段范围与验收

日常完整消息流程优先：新建与发送、运行中引导与排队、中断与继续、编辑、长历史定位，以及手机连续操作。界面覆盖用户问题、中途说明、思考摘要、工具活动、最终回答和操作栏；检查流式、结束、停止、等待输入和刷新状态。必须在真实操作中核实图片、目标计时、运行圈与动画。

侧边聊天明确指右侧另一段可输入对话，主对话保持原位，两边草稿、执行状态和阅读位置独立。

首批六项成果于2026-10-26合入并部署；随后启动八个可见主对话进行官方复用整改。当前验收、合入、部署与工作树状态以[整改交付](docs/official-repair-delivery.md)为准，初批实现保留在[历史记录](#2026-10-26-六项修复合入与部署)。

Git 写入及分支/工作树管理、自动化、完整远程主机管理属于阶段非目标；本轮按本人补充接入已有 SSH 项目的共享会话。Tailscale 手机访问属于现有 Web 入口部署。cwd 已由本人确认修复，不再调查。

手机主要环境为 iPhone 17、iPhone 15，iOS 27，通过 Safari 添加到主屏幕后运行。分别验收安全区、中文键盘反复打开关闭、向上阅读与历史加载、后台恢复和发送结果核对。Chromium 尺寸检查保留为布局证据，真机尚未通过。

## 当前实现

2026-10-26，从本机 `/usr/lib/chatgpt/resources/app.asar` 复制 `webview/` 的20,201个文件、556,021,197字节，固定版本 `26.1013.40934`。安装包没有 TS/TSX/JSX 源文件或 source map；复制结果是打包后的 JavaScript、CSS 和资源，无法据此还原完整原始类型及模块接口。资源保存在被 Git 忽略的 `.local/renderer-26.1013.40934/`，原版 React 模块没有改写。

TypeScript 入口 `src/native/browser-entry.ts` 接替原版 `index-acf264e41d60.js` 与 `app-main-f54b682b3e0e.js`，负责初始化、RPC 装载、样式等待和 React 根挂载。原版界面组件与 React runtime 继续复用。TypeScript 宿主替代 Electron 环境，通过同源 WebSocket 复用 `CodexConnection` 的真实 RPC 和通知。原版 `app-shared-61271c39e3c5.js` 的 `kot` RPC 引擎与 `Eot` RpcTarget 继续复用；导出名与固定版本绑定。

真实新对话的预热、工作目录、产物目录和可视化目录已接入。配置与鉴权只返回浏览器需要的字段，官方工具 socket 配置留在服务端。断开不重发原请求，写入回执丢失返回待核对状态；没有接入的宿主操作明确报错。

原版增量 atom 记录按 create/update-only、预期值、时间和容量规则合并，保留中文草稿。主会话路由沿用原版的 `initialRoute`，根据主面板的 owner route 和真实线程绑定同步 URL。侧聊恢复官方 `ephemeral:true`、`excludeTurns:true` 与原版关闭语义；主侧独立输入和运行，刷新不恢复临时标签。旧持久侧聊记录及草稿继续保留。

首个迁移单元为会话项目归属服务，源码在 `src/native/thread-projects.ts`。原版 React 发送首条项目消息前调用 `AppHost.services.threadProjectAssignments`；原宿主只提供 App 信息，导致线程已创建后报 `Thread project membership is not supported by this host`。现在由带类型的浏览器 RPC 服务转发到 TypeScript 实现，保存到既有 `native-state.json`，完成后广播原版 membership 事件。保存失败会回传错误，归属写入按顺序执行。此单元属于宿主逻辑，界面继续运行原版 React 组件。

服务对齐固定版本的独立项目归属与 projectless 字段、批量恢复、仅在未归属时分配、项目移出、清空、持久化等待及无项目目录提示。原版主进程 `src-DsLVGakC.js` 的 `J0` 和 `src-Dtwb7yKT.js` 的归属规则提供静态依据；REA Evidence 为 `ev_0f8819fa792423e9e1f2ace3d10d4a16514d20b1635e2072a6fb58d3c1e07985`，confidence 为 derived，范围限这两个模块，其余模块与动态关系仍有未知。运行行为另以真实页面和后端核验。

旧手写 UI、专用后端、80份专用测试和旧构建入口共222个文件已移除。保留实际使用的 Codex 连接、权限依赖、官方工具宿主及其回归测试。旧源码和上一批未交付 Markdown 迁移可从本地提交 `d6699e8d` 恢复；旧数据登记不删除。此前八十多批手写界面的验收记录保存在该提交的本文件历史中。

## 已验收

- 原版主页、`/` 候选、`$` 技能描述、方向键和 Enter 插入 mention，以及 Markdown/代码渲染已在前批隔离原版运行中验证，提交 `2caab24e`。
- 本批通过真实后端读取会话列表，并在独立测试对话发送消息，真实模型返回 `NATIVE_BRIDGE_OK`；原版页面显示用户消息与回答。
- 已有测试对话打开、刷新恢复同一对话和中文草稿通过；402px Chromium 页面宽度与内容宽度相同，未捕获页面异常为空。
- 22项自动检查覆盖原版资源与路由、Host/Origin/HTTPS端口、凭据过滤、预热、通知和审批回传、结果未知不重发、空预热清理、中文草稿、独立产物目录与设置持久化；回归现有官方适配器与标题工具，严格类型检查和构建通过。
- 项目归属迁移后共26项自动检查通过，新增项目首条消息、跨页面并发写入与持久化、无项目目录清理及写入失败恢复。真实项目对话 `01a176c0-9333-7351-bcef-a32d87ac9307` 已收到模型回复 `PROJECT_CHAT_OK`，刷新后仍能看到问答和项目归属，页面未捕获异常。证据在本任务 `tmp/agents-project-chat/`；历史22项为上一批结果。
- 桌面外部服务、插件联网和遥测仍有告警；这些检查不代表完整 App 无错误，也不代表所有桌面能力已接通。

前批 REA Evidence 为 `ev_2d3cc6b7317314de73c86d3ed92dca2d36358110bb89ef207d20f9e301ac4583`，confidence为derived，覆盖11个原样片段/模块。证据分别保存在任务工作树忽略目录 `tmp/agents-round85-conversation-Bcur20/` 和本批 `tmp/native-current.json`、`tmp/native-before-refresh.png`、`tmp/native-current.png`。后者记录适配迭代的最终复验；正式8765的历史、刷新、中文草稿与402px检查另存 `tmp/native-formal-current.json` 和同前缀截图。真实发送与模型回答另可在测试对话核实。

## 2026-10-26 六项修复合入与部署

此节记录初批实现与当时部署；随后审查整改见[最新交付](docs/official-repair-delivery.md)。

六个持久主对话各用独立工作树实现并交付，未使用子 Agent。2026-10-26复查确认全部来源分支均为 main 的祖先。最后的浏览器分支同步了此前五项成果，其 `a3f2adcc` 候选通过 build、typecheck、全部90项测试和完整真实浏览器回归，经 `5889cca0` 合入 main，验证记录为 `612faf9b`。本轮外部导航收尾提交 `a4bcf587` 另通过 build、typecheck及全部91项测试，经 `2e85ee42` 同步进入 main。

| 项目 | main 合入 | 已验证行为 |
| --- | --- | --- |
| 图标与动效 | `10d24f3f`，功能 `932016a1` | 原版 favicon/主屏幕图标与 manifest；启动 Logo 跨帧呼吸；真实执行时运行圈旋转、完成后消失；减少动态效果静止 |
| 终端 | `1843a970`，功能 `4826a3dd` | 原版菜单及快捷键、本机与三个 SSH 项目的 host/cwd、输入输出、Ctrl+C、调整大小、关闭、刷新与断线；不重发输入 |
| 文件 | `f49aa0b4`，功能 `73c77181`、`a0f967fa` | 本机及两台 SSH 主机的目录、中文文本、图片预览、聊天文件下载、文件选择及远端附件传输；同名本机/远端路径区分 |
| 侧边聊天 | `979004e3`，功能 `2733b0c5` | 主侧并行真实回复、独立草稿与阅读位置、关闭重开及刷新；侧区等待输入、仅中断侧聊；[验证记录](docs/side-chat-validation.md) |
| 宠物 | `1f2f53f1`，功能 `3263344b` | 原版菜单及设置、原版/自定义素材、页内拖动与键盘、跳跃/挥手、关闭和偏好保存；13项浏览器检查通过 |
| Chrome 复用 | `5889cca0`，功能 `18d748fd` | 原版 Markdown 链接在客户端打开；官方 MCP 连接已启动的隔离 Chrome，保留标签/测试会话，React PoC 截图与中文输入往返；[方案和验证](docs/browser-reuse.md) |

六项任务工作树已全部正常回收，主题分支与提交保留。终端树此前被 `1059448 → 1063428 → 1063439` 的验收 REPL/stdio辅助进程占用；协调复查确认对话 idle、无会话写锁、证据完整归档后结束该组进程并回收。早期 `codex-parity`、`plugin-catalog`、`react-requirements` 工作树继续保留，未接管其他任务。

正式8765先从 main 安装锁定依赖并部署六项成果，随后在 `main=2e85ee42` 构建并部署导航修复。当时网页进程 PID1174043，于2026-10-26 23:29:46启动，23:29:47确认连接就绪。沿用原代理、Tailscale转发、固定工具socket与运行数据，daemon PID847336、App PID846832和工具宿主 PID847944保留。首次后台启动随 shell 退出，后续统一使用独立 session 的 detached 进程；跨工具调用确认持续存活。

正式客户端Chrome复验发现原来源校验无条件拒绝 `Sec-Fetch-Site:cross-site`，连从其他页面进入的主文档导航也返回403。修复只放行页面路由的GET、`navigate`、`document`组合，保留Host/Origin限制；API、编码后的API路径、脚本、iframe及WebSocket继续拒绝跨站访问。依据为 [Fetch Metadata Resource Isolation Policy](https://web.dev/articles/fetch-metadata)。正式HTTPS主文档导航已返回200，跨站API仍为403，真实Chrome页已恢复显示和输入。

最后正式复验的 `formal-deployment.json` 为 `passed:true`、`errors:[]`：HTTP和Tailscale HTTPS均解码240px图标，采到Logo呼吸和运行圈跨帧旋转；本机终端返回项目真实cwd，文件树和README预览正常。最终截图已实际查看。浏览器测试结束后关闭自己的Chromium和PTY，停止本任务网络抓取；8766保持无监听。

正式实例原有 `reduced-motion-preference=on` 会主动暂停运行圈与 Logo。本轮按用户动效要求，通过“设置 → 外观 → 高级 → 减少动态效果”改为 `system`；系统减少动态效果设置继续生效。固定原版 `rendererVersion` 仍为 `26.1013.40934`，不作为自有宿主部署版本。

交付证据保存在主仓库忽略目录：`tmp/agents-terminal-delivery/1843a970/`、`tmp/agents-workbench-pet-3263344b/`、`tmp/agents-browser-reuse-delivery/`；文件任务报告为 `/tmp/agents-files-delivery.N0zBZl/evidence/verification.md`。图标报告为 `~/.codex/visualizations/2026/10/26/01a17801-89c1-7580-a8da-57dd83fac478/visual-feedback-verification/verified.json`。本轮正式入口截图和检查结果位于 `~/.codex/visualizations/2026/10/26/01a177f5-0b1c-7240-ab06-794d8a7a0427/`。侧聊临时截图已随任务回收，行为与真实线程来源见仓库验证记录。

首批浏览器仅交付按操作更新的截图 PoC，首批宠物限自有网页浮层；这两项随后由官方复用整改接管。未新增全局 MCP、常驻客户端桥接或浏览器内核；个人 Windows Chrome 调试授权、SSH侧聊和两台 iPhone 真机仍待验收。

本人随后要求核查官方复用及React + TypeScript。审查发现首批终端和部分文件底层自行实现、宠物未接完整Mini、侧聊改变临时语义，以及运行链保留四个旧`.mjs`模块。原始位置与证据保存在[官方复用审查](docs/official-reuse-review.md)，后续实现与验收统一见[整改交付](docs/official-repair-delivery.md)。

## 2026-10-26 启动耗时诊断

正式8765固定界面版本 `26.1013.40934`，在本机独立 Chromium 中测量首页。冷启动使用新浏览器上下文，刷新沿用同一上下文；未发送模型消息。按[首屏关键路径](https://web.dev/learn/performance/understanding-the-critical-path)分别记录资源、主线程长任务、宿主消息、侧栏与输入框出现时间。

| 本机测量入口 | 首次显示侧栏及输入框 | 刷新后显示侧栏及输入框 |
| --- | --- | --- |
| HTTP 127.0.0.1:8765 | 7.74秒 | 4.85秒 |
| Tailscale HTTPS8765 | 7.69秒 | 4.85秒 |

另一次本机输入检查中，界面在7.95/4.82秒出现，自动化填入草稿成功为9.60/6.44秒，草稿随后清空。它包含界面出现后的初始化和浏览器操作开销，不能与上表混用为同一个指标。Tailscale检查从服务所在电脑发起；手机跨网络传输和Safari执行耗时仍待真机测量。各项为单轮样本，没有统计分位数。

已确认的原因：

1. **功能配置失败后的重试占用启动路径。** 原版Statsig初始化失败后，定时器依次等待500毫秒和2000毫秒，之后界面才继续启动。测试浏览器中仅把这两次等待设为0，其余资源、宿主和后续重试不变：首次界面出现由7.81秒降到5.20秒，刷新由5.02秒降到2.40秒。该对照使用与基线相同的定时器观测，未修改正式服务。Web AppHost未提供 `httpFetch` 服务，原版调用该服务的路径会抛出 `HTTP fetch service is unavailable`；网络失败与重试需在Web启动流程中明确处理。
2. **首屏JavaScript体积和同步初始化较重。** `app-initial` 为14,404,119字节，`app-shared` 为5,846,848字节；本机传输完成分别约在0.48秒和0.10秒，随后仍有约2秒的单次主线程长任务。界面出现前本机已完成约27MB资源传输、发出约420个请求，后续初始化继续加载模块。应在迁移React + TypeScript模块时缩小首页依赖，把可延后的模块移出启动路径。
3. **静态资源没有HTTP压缩，全部 `Cache-Control: no-store`。** 首页显示后继续观测1.5秒，冷启动约32.0MB/426个请求，刷新约32.0MB/425个请求，响应没有 `Content-Encoding`，主要脚本未命中磁盘缓存。两份主要JS的离线gzip合计约6.19MB，原文件合计20.25MB，说明传输层有明显压缩空间；尚未将压缩后的页面耗时作为实测结果。

本机HTML首字节约2毫秒；页面发出ready到宿主initialized约14–16毫秒，首批会话列表约27–55毫秒。主要延迟发生在前端发出ready之前及其后的模块初始化。部分插件状态请求在后续仍较慢，未作为首屏关键阻塞归因。

诊断后，本人要求先查清配置对象及失败根因，接通完整依赖，再优化启动。随后完成的入口、配置传输、存储与资源分发修复见下节；原版界面的大包初始化仍需逐模块迁移和延后加载。

测量脚本、各轮JSON和截图保存在主工作区忽略目录 `tmp/agents-startup/`。JSON只记录资源路径、大小、时间及宿主方法元数据，未保存宿主响应正文；静态片段检查与浏览器观测没有生成新的REA Evidence。

## 2026-10-26 启动入口与配置传输修复

**失败的配置是 Statsig 下发的功能开关、动态参数和实验层。** 原版 React 的 Statsig provider 等待初始化；实际调用链为 `NGl.networkOverrideFunc → uGl → D1.fetch → Sxt → AppHost.services.httpFetch`。正式页面运行栈确认最后一步抛出 `HTTP fetch service is unavailable`。旧 Web AppHost 仅注册 App 信息和项目归属，遗漏了 HTTP 服务，因此请求在页面内失败，并触发500/2000毫秒退避。

`browser-http-fetch.ts` 现在通过原版 RPC 返回 Response，保留流式读取、取消、HTTP 状态与网络错误的区别；`server.ts` 转发明确列出的公开配置和事件端点。`ab.chatgpt.com` 在原版宿主中被排除于附加鉴权的目标之外，本机当前 `getAuthStatus.authMethod=null`、`requiresOpenaiAuth=false`，初始化无需登录 token。主机直连该域名超时，经既有127.0.0.1:7897代理可达；正式进程已使用标准 HTTPS_PROXY 与 Node `--use-env-proxy`。

接通后，真实初始化返回200，样本包含924个功能开关、1,984个动态配置和323个实验层。缓存序列化约538万字符、UTF-8约5.82MB，原版 localStorage 写入出现 `QuotaExceededError`。`statsig-storage.ts` 使用 SDK 的 Storage provider 接口预加载 IndexedDB，保留 stable ID、session 及原版缓存有效性规则。刷新时服务端返回204，浏览器桥接显式保留无正文状态；原版 fetch instrumentation 可能提供空 stream，这一分支已覆盖。页面的客户端状态为 `Ready`，该批成功样本中缺失服务、配置重试和缓存容量告警均未再出现；后续观测到的网络断连与重试见下节。

自有启动入口承担原版两个入口的职责，显式声明仍复用的版本接口，保留同一 React runtime。浏览器验证没有请求旧 index/app-main。服务端按 Accept-Encoding 提供 gzip，带内容指纹的固定资源可长期缓存；HTML、自有入口、宿主桥接和 API 继续每次读取。

隔离环境首屏为7.45/3.90秒，静态资源传输由旧样本27.17/27.18MB变为10.40/0MB，刷新复用242个资源。正式入口随后另测：HTTP首次10.38秒、刷新5.75秒；同机 Tailscale HTTPS首次7.69秒、刷新4.28秒。HTTP补查首次7.97秒、刷新3.89秒，刷新复用243个资源。这些为单轮样本，包含真实配置加载；整体启动耗时仍有波动。首次启动中原版 `app-initial` 解析仍有约2秒长任务，随后 React 初始化还有长任务。浏览器观测到的 RPC 间隔包含主线程阻塞后的消息处理延迟；后续应按实际首页依赖继续迁出模块。iPhone 真机尚未测量。

自动检查共32项通过，新增配置字节及状态保留、凭据隔离、目的地址限制、网络错误、取消读取、204/205/304及资源压缩与缓存。类型检查、构建通过；正式HTTP/HTTPS主页、中文草稿刷新恢复、配置200/204与IndexedDB复用通过。另在两个入口打开同一已有空闲对话，刷新后路由及历史问答保持一致，402px视口下页面宽度为402px；截图已查看，未捕获页面异常。记录见 `tmp/agents-startup/formal-history.json`。匿名环境中的云任务、设置和pins HTTP接口尚未接入，事件上报返回403；它们与已成功的初始化请求分别记录，后续按真实功能范围接入。

源码提交 `c1764c66`、`772f7bf5`，经 `9da31216` 普通合入本地main，未推送。正式8765为PID949219，沿用原数据目录和固定工具socket，daemon与桌面App保持运行。完整脚本、样本和截图位于 `tmp/agents-startup/`。

本批 REA Evidence：`ev_84fc8f9dfae2693a48534b21fc7fa53853e12f9628e02e15f7a492ea86524c82`，confidence为derived，仅静态分析原版 index、app-main及宿主 `src-DsLVGakC.js` 三个文件，其余16,351个库存文件未纳入语义分析；它不代表运行时注册已得到验证。配置调用栈、真实响应和缓存复用另由浏览器验收。证据原件为 `tmp/agents-startup/rea-startup-entry.json`。

## 2026-10-26 剩余启动耗时复查

本人继续追问“为什么还要这么久”。复查发现，首屏仍先加载和执行原版大包，再由原版 provider 发起并等待远端配置更新，随后继续初始化及渲染。网络耗时与主线程工作均在首屏路径上；先前将剩余耗时主要归于大包的判断需要补充网络因素。

| 正式HTTP样本 | 首屏出现 | 首屏前主线程长任务累计 | 配置更新经过时间 |
| --- | --- | --- | --- |
| 前轮首次进入 | 7.97秒 | 5.07秒 | 0.94秒，200 |
| 前轮刷新 | 3.89秒 | 2.21秒 | 0.20秒，204 |
| 本轮首次进入 | 11.43秒 | 4.99秒 | 4.56秒，200 |
| 本轮刷新 | 9.25秒 | 2.13秒 | 5.84秒，首次断连后重试204 |

前轮首次进入时，`app-initial` 和 `app-shared` 合计20.25MB，在0.73秒前下载完成；3.27秒请求React挂载，3.50秒才发出配置请求，7.97秒显示侧栏及输入框。它们的加载、执行与配置初始化存在先后依赖，压缩和HTTP缓存改善了传输量，重模块执行和挂载工作仍需处理。

本轮首次进入中，配置请求在3.44秒发出，4.56秒后完成。刷新时首次请求经过3.01秒返回 `fetch failed (ECONNRESET)`，退避约0.51秒，再次请求经过2.32秒返回204，最终客户端仍为 `Ready`。这个错误来自网页服务到 `ab.chatgpt.com` 的现有代理链路，具体断连发生在哪一跳尚未定位。即使配置内容未变化，等待这次更新及重试仍会延迟首屏。

另用CDP作CPU采样，主要脚本执行样本集中在原版 `app-initial` 和 `app-shared`。采样轮首屏为12.85/8.30秒，包含异步等待，单独保存，不与上述无采样样本合并。下一步优先定位代理链路的断连，核实配置SDK的缓存有效性及初始化接口以调整首屏等待，再根据调用记录迁出大包中的具体模块。按需拆分和延后非首屏代码可减少启动时的解析与执行，方法参见 [web.dev](https://web.dev/learn/performance/code-split-javascript)。

本次仅补充诊断，正式运行代码未变更。无采样记录为 `tmp/agents-startup/formal-question-{cold,warm}.json`；CPU原始调用记录与时间观测为 `tmp/agents-startup/cpu-{cold,warm}.json`，采样脚本为同目录 `profile-cpu.mjs`。这些为本机独立Chromium的单轮观测，手机真机仍待测量。

## 2026-10-26 缓存启动与连接就绪优化

**2秒目标尚未达到。** 该轮接管有效配置缓存的启动方式、移除连接层重复预加载、提前下载主界面和中文资源，并省去Web宿主未消费的配置同步。该轮交付的正式8765运行源码为 `ab28789f`，网页进程PID990830；后续本地配置引导见下节。

### 配置与网络

当前复用的原版React界面使用Statsig读取功能开关、动态参数和实验层，初始化入口会等待SDK就绪。配置请求经浏览器AppHost桥接到网页Node服务，再访问 `ab.chatgpt.com/v1/initialize`。`HTTPS_PROXY` 指定Node访问HTTPS地址时使用的出站代理，`--use-env-proxy` 启用环境变量读取；`NO_PROXY` 让本机请求直接连接。模型、API地址、项目目录等设置有各自的配置流程。

正式切换后的首轮复测发现网页进程缺少 `HTTPS_PROXY`：三次初始化请求均返回 `fetch failed (ETIMEDOUT)`，没有保存配置，连续刷新都走缓存未命中路径。SDK最终显示 `Ready`，但此时并未加载远端功能配置。此前记录中“正式进程已使用代理”需要以实际进程环境和请求结果为准。本轮已显式设置既有 `HTTPS_PROXY=http://127.0.0.1:7897`，README的主启动命令也改为包含该环境变量。随后真实初始化返回200、加载926个功能开关，三次刷新均命中有效缓存，后台更新返回204。

本轮没有定位完此前代理链路偶发 `ECONNRESET` 的具体网络跳点。有效缓存启动已消除每次刷新等待该请求的依赖；首次访问和身份变化仍需要正常网络。

当前真实daemon的 `getAuthStatus` 返回 `authMethod:null`，`account/read` 无账号且 `requiresOpenaiAuth:false`；原版Statsig因此使用匿名身份，仍能取得上述926个功能开关。SDK对需要用户ID的配置读取会产生告警。本轮保留当前身份，没有构造用户ID或账号，也没有向浏览器传递凭据。

### 已接管的启动职责

- `statsig-startup.ts` 使用SDK的 `dataAdapter.getDataSync(user)` 校验缓存，并核对完整用户hash，覆盖账号和plan等目标属性。缓存有效时调用 `initializeSync` 同步就绪，再调用 `refreshValuesAsync` 真实更新并应用结果；失败保留有效配置并记录SDK错误。无缓存、缓存无效、身份变化及禁用存储时保留原版网络初始化。当前SDK没有TTL过期规则，本轮未额外引入TTL。
- `CodexConnection.open()` 原来在协议握手后继续等待模型、账号、配置要求和默认值，原版页面的鉴权及配置请求也会一起等待。本轮曾捕获这些请求同时等待约4秒；现改为协议握手完成即就绪，原版界面自行查询数据。实际消费者不依赖这批预加载结果，标题helper同样不需要模型列表。
- HTML预加载 `app-initial`、RPC、`app-primary`、中文资源和首屏样式。路径集中在 `renderer-assets.ts`，所有导入继续使用同一份原版React及模块状态。固定原版资源保持原样。
- `browser-host.ts` 在序列化之前结束当前Web宿主未消费的 `shared-object-set` 和 `codex-runtimes-config-changed` 通知，省去每次启动约5.4MB的配置副本传输。功能配置仍由原版SDK在浏览器读取、缓存和更新。

### 正式入口计时

本机独立Chromium，1440×1000，新浏览器上下文首次进入后连续刷新。记录页面通过动画帧检测到侧栏及输入框的时间，并通过Playwright填入中文草稿；刷新时验证草稿恢复。输入检查完成时间包含自动化往返及页面后续工作，单独列出。最新HTTP复测在导航提交后开始等待页面记录，并额外保存发起输入的时间；所有样本均未启用CPU采样或读取远端配置响应正文。

| 正式HTTP最新样本 | 侧栏及输入框出现 | 中文输入检查完成 |
| --- | --- | --- |
| 首次进入 | 6.40秒 | 8.23秒 |
| 刷新1 | 3.28秒 | 4.11秒 |
| 刷新2 | 3.38秒 | 4.23秒 |
| 刷新3 | 3.59秒 | 4.39秒 |

同代码前一组HTTP样本为首次7.04/8.91秒，三次刷新界面3.80/3.30/3.32秒、输入检查4.64/5.12/5.12秒。Tailscale HTTPS单组样本为首次6.70/8.70秒、刷新3.39/4.25秒。两项分别为界面出现和输入检查完成；这些是单机样本，没有分位数统计，也未覆盖iPhone真机。

最新HTTP三次刷新配置缓存约在1.10/1.14/1.16秒就绪，缓存初始化本身约101–102毫秒。随后仍存在原版provider、主界面和输入区的执行及React挂载工作。另一次隔离CPU采样中，刷新配置1.14秒就绪、输入框3.50秒出现；首屏前仍有约0.65秒和0.70秒的主线程长任务。首次进入仍有约2秒的原版同步初始化长任务。下一步需要减少这些具体模块在首屏的执行与挂载，缓存及资源压缩已不足以完成2秒目标。

进一步核对发现，原版通过 `shared-object-set` 发送的配置副本为5,438,753字符，`codex-runtimes-config-changed` 为112,538字符，当前服务器没有消费这两类消息。隔离浏览器对照中，原流程三次刷新界面为3.49/3.19/3.40秒，跳过两类同步为3.03/3.25/2.95秒；改入TypeScript宿主后另测为3.73/3.17/3.37秒，中文输入检查为5.85/4.41/4.29秒。该改动未显示稳定的端到端耗时收益，2秒目标仍未达到。改入后启动出站帧最大约7.9KB，真实配置、中文输入及刷新恢复均通过，页面异常为空。对照未启用请求拦截或CPU采样。

`afeef930` 经 `ab28789f` 合入main并更新正式8765后，同口径HTTP首次界面出现为6.52秒、中文输入检查8.33秒；连续两次刷新界面2.75/2.67秒、输入检查4.36/4.26秒。配置初始化200、后台更新204、926个功能开关、缓存命中、中文草稿恢复及无页面异常通过，启动出站帧最大7,874字符。该组为两次刷新样本，保留上述较慢样本及输入检查指标，未据此宣称稳定达到2秒。正式HTTP与Tailscale HTTPS健康入口均正常；既有daemon、桌面App和工具宿主保留，8766未监听。

### 验证与来源

49项自动检查、严格类型检查和构建通过，独立审阅未发现可落实的回归。新增检查覆盖：配置更新挂起时缓存先就绪、新配置实际应用、账号与plan变化、禁用存储、无效缓存、更新失败和协议握手不等待模型查询。真实浏览器另验证：挂住配置更新请求时仍能输入，926个功能开关保持可用；释放后收到更新事件。隔离实例项目对话 `01a17725-c0f1-7f71-8396-5042fcbde9b7` 仅提交一次首条消息，模型回复 `PROJECT_CHAT_OK`，归属持久化与刷新恢复通过。

正式HTTP及Tailscale HTTPS另通过已有空闲对话 `01a176c9-45af-75a2-a9a8-519f74e8d352` 的历史显示、刷新路由恢复和402px布局检查，均未捕获页面异常。两条项目测试对话随后已处于归档状态，本轮保留该状态，正式历史复测使用上述未归档对话。

源码提交 `456a016c`、`05a8ef11` 经 `1dc4515a`，配置同步清理 `afeef930` 经 `ab28789f` 普通合入本地main，未推送。正式更新沿用固定私有数据目录与工具socket，daemon、桌面App和工具宿主保持运行，8766继续关闭。

证据保存在主工作区忽略目录 `tmp/agents-startup/`：`under-2s-commit-http.json` 与截图为缓存修复后的正式HTTP计时，`under-2s-formal-proxy-{http,https}.json` 为前组计时，`formal-cache-miss-{cold,warm}.json` 保存缺少代理时的失败，`cache-behavior.json` 为配置挂起验证，`cpu-current-{cold,warm}.json` 为隔离CPU采样，`under-2s-history.json` 与截图保存正式历史和布局复测。`probe-host-traffic.json` 为未消费配置同步的隔离对照，`under-2s-unused-sync.json` 与截图保存改入宿主后的隔离验证，`under-2s-final-sync.json` 与截图为最后一组正式HTTP验证。固定SDK接口结论来自现有字节的定点核对；整份app-initial的REA分析未成功完成，本轮不扩大前批REA Evidence的覆盖范围。

## 2026-10-26 本地匿名配置引导

按本人要求，使用工作台实际发送的原版SDK请求下载 `https://ab.chatgpt.com/v1/initialize` 的完整200响应。原件为5,443,438字节，包含926个功能开关、1,984项动态配置、323个实验层。抓取时间为2026-10-26 16:22:03（Asia/Shanghai），界面版本为26.1013.40934、SDK为3.34.0。主机直连检查仍超时，此次通过正式服务已有的代理链路取得响应。

原始JSON、过滤后请求和抓取元数据保存在正式数据目录 `.local/configuration-snapshot/`，不进入Git。响应中的 `evaluated_keys` 保留抓取浏览器的匿名ID；元数据同时保存完整匿名目标属性，供确定快照适用范围。此原件只包含该匿名属性下的计算结果，后续真实网络更新继续决定当前浏览器的配置。

`configuration-snapshot.ts` 在服务启动时读取原件并校验界面版本和完整响应，经 `/api/configuration/bootstrap` 提供gzip压缩的同源数据。`statsig-startup.ts` 优先使用各浏览器经SDK验证的个人缓存；缓存未命中时，匹配的匿名会话通过SDK的 `setDataLegacy` 与 `initializeSync` 使用本地快照，再通过 `refreshValuesAsync` 应用真实更新。原版响应没有 `user` 字段，使用其公开的旧响应引导接口，依据为 [Statsig官方文档](https://docs.statsig.com/client/javascript-mono/UsingEvaluationsDataAdapter)。

快照比较允许浏览器随机的 `stableID` 和 `source_surface_stable_id` 不同，其余目标属性仍须一致；实际浏览器身份保持原样。账号、plan、locale或界面版本变化继续正常网络初始化。下载快照期间切换账号同样跳过匿名引导，禁用存储的原有设置继续生效。

隔离浏览器验证通过：首个新浏览器在外网配置请求挂起时，全部三类配置与下载原件一致，界面及中文输入可用；释放后真实200覆盖引导数据，连续三次刷新命中个人缓存、后台204，并且未再次下载快照。另一个新浏览器同样可在外网请求挂起时使用完整快照，实际匿名ID与抓取ID不同。页面异常为空，截图已查看。构建、严格类型检查和62项自动检查通过，覆盖账号、plan、locale、版本、下载期间身份变化、个人缓存优先及失败保留配置。

| 隔离样本 | 侧栏及输入框出现 | 中文输入检查完成 |
| --- | --- | --- |
| 首次，外网配置挂起 | 5.861秒 | 7.641秒 |
| 刷新1 | 2.785秒 | 4.479秒 |
| 刷新2 | 4.803秒 | 5.565秒 |
| 刷新3 | 3.962秒 | 5.895秒 |
| 第二个新浏览器，外网配置挂起 | 5.523秒 | 7.431秒 |

上述为服务所在电脑Chromium、1440×1000的单组样本，输入检查包含自动化往返。两次首次进入从配置初始化到本地就绪约128毫秒，配置在导航后3.606/3.396秒就绪，随后界面仍需挂载；两个较慢刷新样本在自有入口开始前已有1.83/1.40秒的耗时。原版遥测请求仍有告警，其对延迟的具体贡献尚未分离。2秒目标仍未达到，下一步继续减少原版首屏执行与挂载。

源码 `729b3797` 经 `d5c0489b` 普通合入main，正式8765已更新为PID1002728。`/api/status` 显示快照原件5,443,438字节，HTTP与Tailscale HTTPS均正常，8766没有监听。既有daemon、桌面App和工具宿主保持运行，私有数据目录与固定工具socket沿用原位置。

| 正式入口 | 侧栏及输入框出现 | 中文输入检查完成 |
| --- | --- | --- |
| HTTP首次 | 5.654秒 | 7.388秒 |
| HTTP刷新1 | 2.891秒 | 3.696秒 |
| HTTP刷新2 | 2.961秒 | 3.691秒 |
| Tailscale HTTPS首次 | 6.064秒 | 8.160秒 |

正式样本首次均走本地引导，后台真实200后检查响应中的匿名ID与当前浏览器一致；HTTP两次刷新使用个人缓存、后台204，三类配置数量及中文草稿恢复通过，页面异常为空。每轮先保存界面与输入时间，再等待后台更新完成后刷新，确保后续轮次测到个人缓存。新引导可以早于第一次后台更新完成显示页面，直接沿用旧计时脚本的“每次刷新必须已有个人缓存”前提会过早开始下一轮，现已修正计时脚本。上述为两次HTTP刷新和一次HTTPS首次样本，不代表手机真机表现。

正式HTTP和HTTPS另通过已有会话 `01a176c9-45af-75a2-a9a8-519f74e8d352` 的历史打开、刷新路由恢复及402px布局复验；内容宽度等于视口宽度，页面异常为空。

原件及元数据位于正式项目的 `.local/configuration-snapshot/`；隔离验证、截图和抓取脚本保存在主工作区忽略目录 `tmp/agents-local-config/`，隔离通过记录为 `verified.json` 与 `verified.png`，正式计时为 `formal-{http,https}.json` 及同名截图，历史复验为 `formal-history.json` 与截图。

## 2026-10-26 会话锁机制调查

本人先放下启动提速，要求分析原生会话锁，以及此前网页为何能在App运行时继续对话。本轮核对固定版本 `26.1013.40934`、旧网页提交、当前宿主和实际锁持有者，运行探查均为只读。

### 原生的两层归属

| 层次 | 管理对象 | 机制与效果 |
| --- | --- | --- |
| 后端写入锁 | 同一个 `CODEX_HOME` 中的一条会话 | `thread-writer-locks/<threadId>.lock` 上的系统排他锁，保证一个后端运行实例负责持久化。另一进程恢复同一会话会遇到 `already has an active writer`。本机 `lslocks` 实际显示为 `FLOCK WRITE` |
| App界面归属 | 一个host中同一会话的窗口控制状态 | owner维护会话状态；follower通过客户端协调服务向owner提交操作，并接收会话快照、增量、队列及归属变化 |

写入锁随会话运行实例及其文件工作保留。完成回答、停止当前turn与卸载会话是不同操作，空闲对话仍可能持锁。上游[写锁实现](https://github.com/openai/codex/blob/main/codex-rs/rollout/src/writer_lock.rs)用文件句柄维持排他所有权，并在guard释放时清理锁文件；本机观察另列于下文。

共享同一daemon的客户端可以重新接入已有运行实例。上游 `ThreadRequestProcessor::resume_running_thread` 先查已加载会话，再向已有listener提交恢复回执，见[恢复实现](https://github.com/openai/codex/blob/main/codex-rs/app-server/src/request_processors/thread_processor.rs)。这是单个后端运行实例服务多个客户端的路径。公开main源码在本轮用于机制参照，本机版本由实际握手及只读状态确认。

原版 `app-initial-a68277f60b93.js` 的 `qin` 处理恢复和owner角色，`Uin` 识别写入冲突；`M7t` 处理follower命令，`sendThreadFollowerRequest` 向指定owner转发，`assertThreadFollowerOwner` 核实接收端角色。`O9t` 维护空闲取消订阅：有活动视图、follower或需继续运行的状态时保留会话，空闲阈值为3小时，随后调用 `thread/unsubscribe`。服务端另有取消订阅后的卸载策略；当前[官方协议文档](https://learn.chatgpt.com/docs/app-server)描述最后订阅退出且无活动30分钟后卸载。具体何时释放应以当前后端的关闭通知和系统锁状态核对。

### 旧网页怎样继续桌面对话

提交 `0ae781f2` 引入 `lib/desktop-threads.mjs`，最终旧实现保留于 `d6699e8d`。它连接现有 `~/.codex/ipc/ipc.sock`，先用 `thread-owner-discovery` 查持有者，再通过 `thread-follower-start-turn`、`thread-follower-steer-turn`、`thread-follower-interrupt-turn` 让原App执行操作。旧实现保留已有写锁，通过持有者发送消息；读取外部对话时还校正共享daemon未加载该会话所产生的状态差异。

本轮对原版 `.vite/build/src-DsLVGakC.js` 的检查确认，这些命令仍是原生 `clientCoordination` 的协议。`setThreadOwnership` 保存本客户端拥有的 `hostId:conversationId`，`findThreadOwner` 发起发现，`requestThreadFollower` 转发请求；配套的stream广播传播快照和增量。旧实现覆盖其中一部分，后续还修过Steer缺少 `restoreMessage.cwd` 的参数问题，恢复时需沿用最终版本及固定版本契约。

### 实施前的Web宿主缺口

原版界面接入提交 `ebff1f92` 移除了旧专用后端及 `DesktopThreads`。当前 `lib/codex.mjs` 以独立客户端身份连接共享daemon，`src/native/server.ts` 为每个浏览器连接创建独立 `CodexConnection`，直接转发恢复、发送、引导与中断。`src/native/browser-host.ts` 的 `AppHost.services` 已有App信息、HTTP、项目归属等服务，尚缺 `clientCoordination`。

原版 `nnr` 通过这个服务登记owner、广播状态；`Jtr` 注册follower请求传输，服务缺失时请求返回 `client-coordination-service-unavailable`。当前Web宿主尚未接入这条跨窗口协作路径。另一个明确缺口是 `src/native/protocol.ts` 的RPC集合没有 `thread/unsubscribe`：原版空闲释放订阅的请求会被 `server.ts` 拒绝，网页连接关闭则仍会关闭自己的daemon连接。

因此需要分别处理两个场景：共享daemon内的同一会话可以使用既有运行实例；独立进程持有的会话需要向原owner转发。多个界面各自维护owner状态、队列和待处理请求时，跨端一致性仍需真实验证。现有历史打开和独立发送验收尚未覆盖该场景。

### 本机只读证据

2026-10-26，本轮从当前宿主读取，未执行恢复、发送、中断、取消订阅或锁操作：

| 对话 | 系统锁持有者 | 共享daemon读取 | 本地App IPC发现 |
| --- | --- | --- | --- |
| 当前对话 `01a176b6-5d61-7612-8a4b-ebc06b0504ca` | managed daemon PID847336 | `active`，在loaded列表中 | 本地IPC未发现owner |
| 旧工作台进度对话 `01a175a5-e4af-7961-8466-cb0c0705c7ce` | 独立stdio app-server PID867428 | `notLoaded` | 发现原owner，模型设置读取成功，最近turn已中断、对话空闲 |

共享daemon握手为 `codex-tui/0.163.0`。以上两个真实拓扑说明，`notLoaded` 描述被查询后端的加载状态，判断占用需结合原执行端及系统锁；本地IPC没有发现owner也应保留其发现范围。历史释放操作之后，该旧对话已有新的后端进程持锁，本轮仅记录当前现场。

REA Evidence 为 `ev_250b9921e0027818bef8d998708d5acb84f343f73f53fbbbb600f500b9708e7a`，原件在主工作区忽略目录 `tmp/agents-session-lock/native-ipc-evidence.json`。本次仅选原包的 `src-DsLVGakC.js`，解析1个JS文件、415,771个AST节点、0解析失败，confidence为derived，图与语义覆盖为partial；其余16,353个库存文件及动态注册关系未纳入语义确认。上述原版函数同时做了定点代码检查；真实锁与IPC状态来自单独的只读运行探查。

### 方案选择

2026-10-26，本人进一步询问旧版是否绕路、是否有更好办法，以及“接管 `clientCoordination`”的含义，并明确是否需要排他不构成方案约束。上轮将完整客户端协调直接排为下一模块，判断过早，现将建议修正为优先验证共享后端路径。

目标是App与网页随时继续同一会话。优先让两端连接同一个daemon、复用同一会话运行实例：后端统一执行与保存，界面各自连接和订阅。当前网页已连接共享daemon，当前App会话也已确认由该daemon持锁，具备验证这一主路径的实际基础；全量旧App会话的连接选择和迁移方式尚未确认。直接共用运行实例后，界面队列、审批及待处理请求的多端行为仍须验收。

旧 `DesktopThreads` 为独立进程已持锁的既有会话提供了有效的owner转发，属于兼容已有运行方式的方案。长期以它为主路径会持续依赖私有IPC、桌面owner及状态拼接。若既有会话无法共用daemon，再按实际限制选择原owner转发或安全释放后的重新加载；避免为了兼容一种旧拓扑，预先重建完整客户端协调服务。

“接管 `AppHost.services.clientCoordination`”指在自有TypeScript宿主中实现原版React界面调用的客户端协调接口，覆盖owner登记/发现、操作转发和状态广播。这个接口处理界面协作，后端文件锁仍由会话运行实例管理。继续复用原版界面时，按双端验收暴露的具体缺口补齐必要接口；完整复刻该服务的范围尚未确认。

随后本人批准共享 daemon 路径，并要求考虑 SSH 项目。实现及当前验收见下节；回执丢失继续沿用待核对且不重发的规则。

## 2026-10-26 共享 daemon 与 SSH 会话

`lib/codex.mjs` 支持注入 Duplex 传输。每个页面每个 host 一条连接：本地走原 Unix socket，SSH 使用远端登录 shell 中的 `codex app-server proxy`，承载原始 WebSocket 字节。两端连接同一主机、用户及 `CODEX_HOME` 后，`thread/resume` 接入已有会话实例。关闭网页、取消订阅或断开某 host 只释放该客户端连接，daemon 的写锁和运行生命周期保持独立。

新增 `hosts.ts` 只读原 App 已登记的 SSH profiles、项目与归属；网页连接偏好自行保存。`ssh.ts` 剥离登录输出及远端 home/CODEX_HOME 元数据后转交协议握手。所有请求、通知、审批和 pending RPC 均保留 hostId，避免不同 daemon 的相同请求编号碰撞。远端不注入本机 App Tools socket；本机已加载会话恢复时保留原工具配置。`thread/unsubscribe` 已接通。

真实原版双页面验收暴露三个具体缺口，现已修复：初始化 RPC 早于 React 订阅时遗漏版本事件，导致加载页无法退出；在 ready 和连接状态查询时重放连接及版本快照。原版发送前还会申请 `queued-follow-up-send-lock-acquire`，缺失时消息未到 daemon 就被存为失败队列；新增 TypeScript 发送租约和成功去重，与原宿主的2分钟/10分钟时限一致。共享队列可由任一页面消费，验收统计总提交次数。Fayu 的原版界面还会在发送前创建远端可视化目录；`ensure-directory` 已转给远端 daemon 的 `fs/createDirectory`，在0.156.0实测通过。

本轮构建、严格类型检查和69项自动检查通过。新增覆盖不同 host 的相同 RPC id、SSH 配置导入及凭据隔离、事件与审批归属、已加载会话恢复不改配置、独立取消订阅、版本快照，以及跨页面发送竞争、过期租约和延迟回执。

真实验证：

- 本机 daemon `0.163.0`：独立 SSH proxy 客户端、本地网页协议客户端、SSH 网页协议客户端接入同一会话，始终只有 daemon PID847336 一个写入者。新消息广播、跨端 steer/interrupt、一端退出后的另一端续聊及新连接恢复通过。
- 两个独立浏览器上下文运行原版 React，恢复同一 SSH 会话；独立客户端发送的回复在两页可见；网页提交的新消息合计只产生一次 `turn/start`，两页均显示真实回复。一页关闭后，剩余页面刷新并再次收发通过，无 pageerror。
- 另一台机器 `fayu-dev-tsk`：远端 `Codex Desktop/0.156.0`，独立客户端和网页 SSH 通道接入同一会话，两轮真实回复通过；远端锁只由 daemon PID217607 持有。
- Fayu 上同一会话进一步通过两个原版 React 页面收发、单条消息仅提交一次、一端关闭、另一端刷新后继续发送；无 pageerror。
- 从 SSH 项目新建会话并发送首条消息通过，模型返回 `SSH_PROJECT_OK`，项目归属保存正确的远端 hostId；测试会话 `01a177e8-a59a-74d0-aad9-ed207b5d02ee`，页面无异常。

隔离证据位于主工作区忽略目录 `tmp/agents-shared-runtime/`：`runtime-probe.json` 为三客户端协议验证，`dual-ui.json/png` 为双页面及退出续聊，`remote-physical.json` 为另一台机器上的共享运行实例，`physical-ui.json/png` 为 Fayu 原版双页面收发。测试对话均在完成后归档；原 App、真实用户对话及 daemon 未重启。

源码 `9e3eaba7`、`d2cd76be`、`a89f96d9` 经 `7a79892d` 普通合入本地 main，未推送。正式8765已从该版本构建并更新网页进程；HTTP 与 Tailscale HTTPS 均通过 Fayu 历史显示及刷新恢复，无页面异常。`formal-service.json` 保存运行版本和健康结果，`formal-smoke.json` 及截图保存两个正式入口的复验；同样位于上述忽略目录。

边界：原 App 的 SSH 入口已使用共享 proxy；本地 App 仅在启用 `CODEX_APP_SERVER_USE_LOCAL_DAEMON` 且无 CLI/配置覆盖等条件时选择 daemon，原主进程常注入配置覆盖。本轮保留用户独立 CLI 偏好，未修改 App launcher 或安装包。独立 stdio 后端持锁的旧会话仍需要安全结束后恢复，或按真实需要接 owner 转发。完整 `clientCoordination` 尚未实现。此后已接通本机/SSH文件、图片预览与终端，见前述六项交付；远端无项目目录创建和完整审批 UI 仍待验收。

空预热会话另有协议边界：仅 `thread/start`、尚无首轮与 rollout 时，其他客户端恢复可能报 `no rollout found`。已有内容会话的共享验证使用首轮完成后的历史。

## 接下来的顺序

| 顺序 | 对原始目标的影响 | 下一阶段验收 |
| --- | --- | --- |
| 1 | 共享 daemon 已接通本地及 SSH，双页面共享与退出续聊已验收 | 继续验收运行中队列、审批 UI；旧独立 stdio 后端会话另定兼容方式 |
| 2 | 完整消息控制尚未走完原版真实流程 | 运行中引导、排队、停止、两种继续、编辑、长历史；审批和提问用完整界面验收 |
| 3 | 三台主机的粘贴图片、真实识图与刷新历史恢复已通过 | 继续验收模型输出图片、目标计时及其他附件类型 |
| 4 | 恢复官方临时侧聊，独立输入、执行、停止和关闭已验收 | 补充真实 SSH 双聊与手机场景 |
| 5 | 手机真实体验仍有缺口 | 两台 iPhone 的主屏幕、安全区、中文键盘、后台恢复和阅读位置 |
| 6 | 官方终端、文件接口和原版 Chrome 面板已接通 | 个人 Chrome 完成原生授权与可达 MCP 通道后实测；Git worker 业务仍明确未支持 |
| 7 | 首屏执行与React挂载仍超过2秒目标，本人暂缓 | 恢复提速时依据调用记录减少首屏模块，继续验收真实配置、中文输入与历史恢复 |

先保持原版界面可运行，在稳定的宿主接口或独立页面边界上逐块替换。这是[渐进式迁移](https://martinfowler.com/bliki/StranglerFigApplication.html)的应用：每次接管一个职责完整的模块，并通过原版场景核验。首个宿主单元已接管项目归属；后续根据真实差距选择项目/侧栏、输入与候选、对话渲染或右侧会话等模块。打包文件缺少原始组件接口，具体替换边界需逐项核实；界面模块使用 React + TypeScript，与原版同场景验收后再接管入口。

## 运行入口

本机：`http://127.0.0.1:8765/`。手机：`https://shaokun.taildeb999.ts.net:8765/`。启动、数据和检查命令见 [README](README.md)。当前正式运行提交、PID与实际复验见[整改交付](docs/official-repair-delivery.md)。固定资源为 `rendererVersion:26.1013.40934`，连接使用 `shared-daemon`，已登记远端主机使用 `ssh-websocket`。8766保持关闭；daemon、桌面App、工具宿主和用户数据保留。

正式8765项目对话 `01a176c4-ad91-78a0-aeaf-9285d6e02059` 首条消息仅发送一次，归属持久化、模型回复 `PROJECT_CHAT_OK` 和刷新恢复均通过，页面未捕获异常。前批的中文草稿和402px布局验收继续保留。正式操作结果、截图与压缩静态证据保存在主工作区忽略目录 `tmp/agents-project-chat/`。
