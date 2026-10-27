# 官方能力复用整改

用户要求修复[官方复用审查](official-reuse-review.md)的全部问题，并继续采用聊天记录可见的独立 Codex 主对话与独立工作树。2026-10-26 从 DT-Home 的本地 `main=8279c93c` 启动六项整改，随后按新增反馈追加图片粘贴与工具诊断，共八个独立对话。协调和交付跨至2026-10-27，未使用子智能体。

工作树公共目录为 `/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/`；主题分支前缀为 `user/tangshaokun/agents-official-`。整合工作树是 `official-integration/`。

| 可见对话 | 工作树与分支后缀 | 整改范围 |
| --- | --- | --- |
| [终端](codex://threads/01a178ed-1341-7280-92d2-adbabdb32b85) | `official-terminal/`；`terminal` | 原版终端组件连接各 host 的 daemon process 接口，验证输入输出、cwd、PTY 尺寸与生命周期 |
| [文件](codex://threads/01a178ed-1c71-7631-b9c0-0d2f24d3b65a) | `official-files/`；`files` | 使用官方 fs 接口，保留有界读取和浏览器上传下载需要的宿主适配，修复下载报错 |
| [Mini](codex://threads/01a178ed-1d52-7302-b595-1b9991d4aa51) | `official-mini/`；`mini` | 接入官方 `/avatar-overlay` 与 `AvatarOverlayNativePage`，使用原版活动栈和 quick-chat |
| [侧聊](codex://threads/01a178ed-1e7c-72d0-852b-0e5d520ebd91) | `official-sidechat/`；`sidechat` | 恢复官方临时 fork 与关闭语义，保留以前的持久会话及草稿数据 |
| [TypeScript](codex://threads/01a178ed-1f89-7511-92ff-b525843bdaaf) | `official-typescript/`；`typescript` | 迁移自有运行模块、脚本与消费者，使用严格类型检查 |
| [Chrome](codex://threads/01a178ed-20a5-7e83-b1ca-81bf85903231) | `official-chrome/`；`chrome` | 接通原版 `browserHost` 与右侧面板，通过官方 Chrome DevTools MCP 复用已有 Chrome |
| [图片粘贴](codex://threads/01a178f8-9ad5-7ec3-8816-c9bb5092fa40) | `official-clipboard/`；`clipboard` | 根据新增反馈排查剪贴板、原版附件与发送链路，定位后修复 |
| [工具可用性](codex://threads/01a178f8-9bc9-7ab1-928b-bc071c8181b0) | `official-tools/`；`tools` | 根据截图核查改名工具声明与实际宿主注册，区分单项接口失效和通用工具可用性 |

各任务只修改自己的工作树，正式8765由协调对话统一更新。依赖和可写产物隔离；安装、构建、完整测试和浏览器验收持 `/tmp/agents-workbench-heavy.lock` 串行。原版界面的固定编译资源保持原样，自有源码采用 TypeScript，新增 Web 界面采用 React。

个人 Chrome 的调试授权通过浏览器原生许可完成。隔离验收使用已安装的浏览器与独立 profile，不修改个人 Chrome 调试配置。旧会话、正式数据目录、共享 daemon、桌面 App 与常驻工具宿主在本轮保留。

## 已接收成果

| 项目 | 来源提交 | 验证与接收 |
| --- | --- | --- |
| TypeScript | `a36537a7` | 四个运行库及其消费者迁为严格 TS，`allowJs:false`；103/103、typecheck、build及真实 daemon 只读冒烟通过，经 `5b640890` 合入 main |
| 侧聊 | `810b6569`，同步后 `760bdc0a` | 删除自有持久侧聊、历史工具栏及 fork 改写，恢复官方临时会话；主侧并行、草稿、停止、关闭与刷新通过，102/102、typecheck、build通过 |
| 图片粘贴 | `4c6b07d3`，同步后 `6f43661d` | 补 AppHost `fileAttachments` 暂存服务，复用原版编辑器及附件链；本机、fayu、hhu 真实粘贴、识图和刷新历史通过；任务阶段104/104、typecheck、build通过 |
| 工具可用性 | `80a1a0fa`，同步后 `cf29f96f` | 核实旧动态入口迁移与各会话 MCP 目录差异；删除未用的提示词兜底，真实四工具注册、只读调用、MCP 错误及空会话删除通过，相关16项与合并后1项检查、typecheck、build通过 |
| 终端 | `6c9cbcfb`、`a4664245`，同步后 `e69e8e20` | 官方 process 接口；三台真实生命周期与原版 React UI 全部通过；正常关闭经同一 daemon 定向 SIGHUP 后回收后台作业，记录 daemon 传输突然断开的限制 |
| Chrome | `c4b0f62c`，同步后 `905e7f26` | 原版右侧面板、地址栏及导航连接官方 MCP；隔离 Chrome 的已有标签、Cookie、坐标、零 delay 按键、中文、刷新重连和标签保留通过；5项回归纳入标准 npm test，阶段116/116通过 |
| 文件 | `1b846839`、`413f01fd`，同步后 `bedc2048` | 三台官方 fs 协议、原版文本/图片预览、删除失败界面及上传字节通过；保留有界读取与大小字段适配；所有未支持 worker 明确返回官方错误信封，结束原版等待 |
| Mini | `c78b7063`、`a595cbba`，同步后 `e8d51d00` | 完整官方 `/avatar-overlay` 页面、真实任务活动栈、设置、等待请求回包、导航、错误回收与重试通过；移除空原生菜单声明并隔离菜单与拖动事件后，原版右键和个人菜单关闭、连接回收及刷新保持关闭均通过 |

上述八项已进入本地 main，八个任务均已 idle 并回收工作树，主题分支与提交保留。证据保存在主项目 `.local/official-clipboard-evidence-20261027/`、`.local/official-terminal-evidence/2026-10-27/`、`.local/official-files-evidence-20261027/`、`.local/chrome-panel-delivery-20261027/`、`.local/evidence/official-mini-20261027/`；工具证据在 `~/.codex/artifacts/agents-workbench/official-tools-20261027/`。完整忽略目录及回收报告补充归档在 `.local/official-worktree-archives-20261027/`；整合树的最终回收结果为其中 `official-integration.json`。此前的其他主题工作树保留。

工具树回收后发现残留 REPL PID1191726；协调核对其 cwd、可执行文件后精确 SIGTERM，确认退出，未影响共享 daemon。后续回收在同一脚本中强制断言任务 idle、成果已合 main、无修改、无进程/文件占用，再执行 remove。Chrome 的持久 REPL PID1181095 被该断言拦住，确认无子进程后结束并重新检查，才回收其工作树。

整合后的 hhu 真实剪贴板、远端附件字节、模型识图与刷新历史均通过。首次夹具初始化被账号不支持的默认 `gpt-5.5` 拒绝；只为测试会话显式选择 `model/list` 返回的 `gpt-5.6-sol`，没有修改个人配置。验收脚本同时增加初始化失败立即报错及模型介绍弹窗处理。证据在 `.local/official-clipboard-hhu-20261027/`，同时保留失败与通过记录。

## 组合验证与部署

八项来源已整合至 `main=e8d51d00`，随后补充 hhu 验收的可选模型参数、失败立即报错与协议错误字段投影。严格 `allowJs:false` 的 typecheck、标准 `npm test`（120/120，0 skipped）和 build 全部通过；日志归档为主项目 `.local/official-final-gates-20261027.log`。本次没有改固定原版编译资源。

2026-10-27 01:39，正式8765从 `main=6eae9fef` 离线安装锁定依赖、构建并更新。只向已核对的旧网页 PID1174043 发送 SIGTERM，新网页 PID1253837 于01:39:11启动，01:39:12确认 `connected:true`。更新前已核对同项目任务均 idle、正式 clients/pending 为0、无并行构建或发布占用、项目没有未交付改动；安装、构建与精确重启全程同时持重型锁和 `.local/restart.lock`。沿用原进程环境、固定数据目录及工具 socket，未操作共享 daemon/App 生命周期；daemon PID847336与工具宿主 PID847944保持原启动时间。8766无监听。

01:41–01:42，正式 HTTP 与 Tailscale HTTPS 页面通过图标240px解码、manifest、Logo呼吸、运行圈跨帧旋转和真实 Ctrl+V；图片生成原版缩略图及服务器暂存文件。HTTP另通过官方终端输出项目cwd、原版目录树/README预览，以及个人菜单开启完整Mini、原版右键隐藏和iframe回收。`passed:true`、`errors:[]`，截图已实际查看；本轮正式探针没有提交模型消息，最后精确删除自己的两张未发送上传并恢复Mini原开关。

首次正式探针复用了已经归档的旧验收对话，原版显示“此聊天已归档”，因此编辑器断言失败。保留该失败记录后，改用原版项目“开始新聊天”入口，无需解归档旧会话；上述最终结果由这条真实公开入口取得。

正式结果、过程审计和截图归档在主项目 `.local/official-formal-deployment-20261027/`，其中 `official-deployment-process.json` 记录实际运行提交与PID，`official-formal-deployment.json` 记录行为验证和清理。后续收尾提交只更新交付文档；运行源码对应 `6eae9fef`，固定 renderer 仍为 `26.1013.40934`。

### 2026-10-27 正式 Chrome 接入

本人反馈看不到浏览器后，要求接入并清理工作树。正式实例已配置 `AGENTS_CHROME_CONNECTION={"autoConnect":true}`，目标为 DT-Home 上正在运行的 Google Chrome `156.0.8078.47`。配置留在忽略文件 `.local/chrome.env`；`npm start` 通过 Node 原生环境文件参数读取，后续网页重启会继续使用。Windows 设备的当次只读检查未发现运行中的 Chrome，没有在 Windows 安装额外 MCP。

源码 `aa9a88c0` 经 `2a935200` 合入 main 后，正式网页 PID1253837 已精确退出，由 PID1284461 接替；沿用既有进程环境、数据目录及代理，只增加环境文件参数。同项目主对话只有协调任务 active，正式 pending 为0，更新全程持 `.local/restart.lock` 和重型锁。HTTP 与 Tailscale HTTPS 健康检查通过，共享 daemon PID847336及工具宿主 PID847944保持运行。隔离工作树先构建后执行 typecheck、标准测试，120/120通过。

当次在正式页面通过“打开对话 → 右上角新建标签页按钮右键 → Browser”进入右侧浏览器，地址栏及导航可见；输入 `https://example.com/` 后，实际调用官方 MCP，返回个人 Chrome 尚未开启调试的明确错误。该阶段已部署连接配置及面板，等待 Chrome 原生调试许可；后续默认连接位置改造见下节。Chrome 官方要求在 `chrome://inspect/#remote-debugging` 开启远程调试，并在连接询问中允许 MCP；没有改写 Chrome profile 或代替用户确认弹窗。[官方连接说明](https://developer.chrome.com/docs/devtools/agents/use-cases/auto-connect)

正式面板证据保存在主项目 `.local/chrome-live-20261027/`。旧 `plugin-catalog` 工作树已正常移除，其523MiB验收材料先移至 `.local/retired-worktrees/plugin-catalog/tmp/`；旧 `react-requirements` 的技术栈要求已由当前实现承接，React skill要求补回当前README后正常回收，原分支与提交保留。`codex-parity` 仍有13个文件的未提交源码及文档修改，保留现场；其他项目工作树未处理。

### 2026-10-27 访问电脑 Chrome 与待发消息

远程打开工作台时，浏览器面板现默认配对“当前访问电脑”。首次点击“连接这台电脑”生成五分钟有效的一次性命令，通过同源 `/chrome-client.tgz` 安装小型 Node companion；它主动连接工作台，再调用官方 `chrome-devtools-mcp@1.12.0` 连接本机已有 Chrome。配对身份按浏览器隔离，刷新后保留；断线清空画面、拒绝未完成操作，不自动切换到 DT-Home。原 DT-Home auto-connect 保留为显式可选的“工作台电脑”。原版面板、标签及导航继续复用，自有显示与传输采用 React + TypeScript，没有捆绑 Chrome。[连接方式与限制](browser-reuse.md)

待发消息删除和编辑的直接原因是 Web 宿主漏接官方 `thread/queue/delete`，同时误写了不存在的 `thread/queue/remove`。已接通 `delete`、`start`；原版编辑先删除排队项，再将正文恢复输入框，后续改写、排队及刷新均沿用官方流程。[队列接口与验证](queue-messages.md)

队列来源 `3d63abe4` 经 `c000c4cb` 合入；客户端 Chrome 来源 `b40c3e16` 经 `c5c79411` 合入本地 main。严格 typecheck、标准测试128/128及构建通过；其中 `a322f66e` 修正已有文件测试对异步拒绝注册断言过晚的竞争。队列使用原版 React 与隔离 daemon fixture 验证编辑、删除、中文改写、重新排队和刷新；客户端 Chrome 使用两个隔离 Chromium、实际下载并安装的 companion 验证身份与输入隔离、中文、导航、刷新配对、断线清画面及保留真实标签。实验期间主动禁用的外网配置和遥测产生503告警，记录保留；个人 Chrome 原生授权及 Windows auto-connect 尚未实机验收。

11:13，正式8765从 `main=28a1d4e9` 构建并更新，该项目内容与已验证的 `c5c79411` 一致。精确结束旧网页 PID1284461，新网页 PID1316280 健康；共享 daemon PID847336及当时工具宿主 PID1300123保持原进程。更新前已核对活跃任务、正式 pending 为0及构建占用，全程持重型锁与重启锁。本机 HTTP、Tailscale HTTPS及 companion 下载均通过。正式原版右键菜单、默认“当前访问电脑”、工作台电脑选项、同源一次性命令和原生许可说明均验通，截图已查看；没有执行个人 Chrome 配对命令或操作用户真实队列。

验收材料已保存到主项目 `.local/queue-repair-20261027/`、`.local/client-chrome-20261027/` 和 `.local/client-chrome-delivery-20261027/`；最后一目录包含部署提交、PID、正式验证结果及截图。正式验收标签已置为 `about:blank`；导航等待曾超时，随后通过标签列表确认实际置空成功。主题分支与提交保留。

### 2026-10-27 模型设置保存

新建对话调整模型或推理强度时提示 `Couldn’t update model settings`，根因是宿主漏接原版 `config/batchWrite`，同时过滤掉了当前 profile 名称。现已补入对应主机的现有写通道，保留 profile 目标和后端错误原文；配置批量写入、覆盖处理、选择器及失败回退继续使用官方实现。[接口与验证](model-settings.md)

源码 `3742b14e` 与顶部标签栏组合验收后，经 `045a0480` 合入本地 main。默认配置和 `work` profile 的切模型、调强度、刷新、失败回退及重试通过，共8次配置请求、无页面异常、无模型 turn；本地与SSH路由、配置覆盖、错误详情及回执丢失由协议回归覆盖。严格类型检查、131项标准测试和构建通过。

11:47，正式8765从 `045a0480` 持重型锁与重启锁构建、精确重启，旧网页 PID1316280已退出，新网页 PID1333045持续健康。更新前核对同项目活跃任务：标签栏任务已完成隔离验证、合入源码，正在独立工作树整理文档；正式 pending 为0、主项目没有未交付运行代码或并行构建。共享 daemon PID847336及工具宿主 PID1300123的启动标识保持不变。本机HTTP与Tailscale HTTPS均通过，正式原版模型菜单可打开，截图已查看；没有修改个人模型配置。

隔离验收材料保存在主项目 `.local/model-settings-verification-20261027/`，部署与正式页面证据在 `.local/model-settings-delivery-20261027/`。验收标签已置空；导航等待超时后，通过标签列表确认 `about:blank`。模型任务分支与提交保留。

### 2026-10-27 Chrome 元素引用

按本人授权接通真实 Chrome 的 DevTools 元素选取与当前对话。用户在 Chrome 按 `Ctrl+Shift+C` 选择目标，保持 DevTools 打开，回到工作台点击“引用所选元素”；引用加入原版注释附件，正文草稿保留。既有 companion 需要从最新页面重新配对，安装包为0.4.0。[使用方式与官方契约](browser-reuse.md#将-chrome-所选元素添加到对话)

读取通过固定官方 MCP 的选择 UID 和只读 `evaluate_script`，绑定明确标签；引用经原版 `Amt` 转换、`diff_comments` shared object 及原版路由归属解析进入输入框。原版 React 处理编辑、删除和发送。根文档样式遵循原版六个扁平字段的 metadata 限制；页面内容在最终消息中保留原版不可信页面证据标记。没有新增扩展、Electron、浏览器内核或自写 CDP 产品逻辑。

源码 `27a9844c` 经 `f2c0eb68` 普通合入本地 main。严格类型检查、134项标准回归、构建及隔离原版页面验收通过：原生选取、工作台与访问电脑连接、编辑、单项删除、刷新、对话隔离、已有会话和新草稿的两次显式发送。新草稿的浏览器标识与注释草稿标识差异已按原版路由解析处理，读取中切换归属会拒绝附加。

18:25，正式8765持双锁构建、精确重启，旧网页 PID1387244退出，新网页 PID1409236健康；共享 daemon PID847336的启动标识保持不变，未操作 App 生命周期。更新前核对同项目只有本任务 active、正式 pending 为0、无并行构建和未交付项目运行代码；沿用原环境、正式数据目录和 Chrome 配置。本机HTTP与Tailscale HTTPS健康通过。证据与运行版本保存在主项目 `.local/element-context-20261027/`，分支与提交保留。

随后从正式实例下载0.4.0安装包，离线安装并实际运行其 `.bin` 入口，隔离页面的客户端元素引用、编辑、删除、刷新、既有对话与新草稿发送全流程通过，未使用真实模型或个人 Chrome。结果为上述目录的 `element-context-package-passed/result.json`。

正式本机HTTP与Tailscale HTTPS页面另通过原版新标签入口显示“引用所选元素”、快捷键说明及默认访问电脑选项；首次未配对时按钮禁用。两入口均无页面异常、无模型请求，截图已查看，结果为 `formal-verification.json`。

## 实际边界

- 原安装包没有 TS/TSX 原码。自有运行模块和新增界面采用 TypeScript / React + TypeScript，固定原版编译资源原样复用。
- 文件保留 daemon 未提供的有界读取、size/canonicalPath与 Web 上传下载适配；Git worker 业务尚未接入，所有未实现请求明确报错。
- Mini 留在网页内；quick-chat 继续受官方 gate 控制，本轮未实际提交。原生跨 App 置顶不在 Web 能力范围内。
- Chrome 面板通过官方 MCP 读取现有浏览器，画面为截图；默认配对访问电脑，也可明确选择 DT-Home。首次需要在目标电脑运行 companion 并允许 Chrome 原生调试，手机无法运行 Node companion 时可使用已配置的工作台电脑。隔离客户端交互已通过，个人 Chrome 与 Windows auto-connect 仍待实机验收。
- 工作台新建会话的 MCP 已真实注册；原生旧会话缺 pipe 或目录缺少改名工具，需要由所属宿主恢复注册。没有改个人配置、原生 App 或共享 daemon 生命周期。
- 正常关闭终端会向已记录 shell PID 定向 SIGHUP；Web 宿主到 daemon 的传输突然中断时后台作业可能继续，输入不重发。
