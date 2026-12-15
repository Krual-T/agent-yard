---
type: Diagnostic
title: Yard 特定对话进入慢与插件查询超时
description: 11月21日已部署并行加载和请求合并；本机点击后365毫秒显示历史，元数据、摘要与恢复各一次，插件云端默认关闭
tags: [codex-yard, performance, plugins, memory]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: user-report
    resource: conversation://codex/01a1fc76-758f-76f1-b394-61f3092b455d
    author: human:tang-shaokun
    title: 截图反馈特定对话进入慢及Codex响应超时，要求排查新功能与内存
  - id: local-probes
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-load-timeout-20261121/diagnosis.json
    author: agent:jarvis
    title: 正式8765与真实daemon的请求计时、内核OOM及插件联网失败记录
  - id: regression
    resource: git://lifekernel/c23ed58cc89134eecb4a86eb2c7fe19281698d86/projects/codex-yard/src/native/server.ts
    title: 11月21日11:37独立插件接入为新建、分叉与冷恢复增加同步plugin/installed查询
  - id: upstream-plugin-handler
    resource: https://github.com/openai/codex/blob/main/codex-rs/app-server/src/request_processors/plugins.rs
    title: 上游plugin/installed合并本地与远端安装清单，plugin/list另读取推荐插件
  - id: deployed-fix
    resource: git://lifekernel/4cad882698b2aab16659c1cfa2d9a52e1ead8ed2/projects/codex-yard/src/native/plugins.ts
    title: 默认只读本地插件清单，设置可开启云端查询并配置独立代理
  - id: deployed-verification
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/plugin-network-20261121/deployment/live-verification.json
    author: agent:jarvis
    title: 正式8765的默认开关、本地清单及原报错对话冷恢复计时
  - id: click-investigation
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-click-20261121/report.json
    author: agent:jarvis
    title: 16时的正式服务接口计时及源代码首屏丢弃逻辑复现
  - id: loading-fix
    resource: git://lifekernel/9062fe198bf88fc35b057d217fc5be913acc6c3b/projects/codex-yard/src/workspace/conversation.tsx
    author: agent:jarvis
    title: 首屏历史独立显示，会话恢复和运行记录在后台补齐，并合并并发读取
  - id: loading-verification
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-loading-20261121/deployment/live-verification.json
    author: agent:jarvis
    title: ee708784正式部署后的浏览器点击计时与请求次数
---

当前状态：11月21日17:16已部署`ee708784`，元数据与最近摘要读取完成即显示历史，恢复和后台目录各自推进。正式服务本机浏览器点击原慢对话后365毫秒显示历史，首次整页打开582毫秒；元数据、摘要和resume各调用一次，切回时导航目录命中缓存。以下保留问题的定位与修复过程。

2026年11月21日，正式8765运行`369c3a46`、CLI daemon为`0.169.1`。本轮稳定复现到冷恢复会话等待联网插件清单30秒后失败；当天主机还发生过五次全局内存耗尽。这两项问题均有直接证据。原截图发生时的完整调用与内存采样未保留，因此按本次复现说明确定的触发路径。

截图中的对话为`01a1fbe9-8044-7711-9346-027b6be6c4e9`，显示名称是“🚀 Codex｜codex-yard｜迁移与部署｜日程和设置：统一新版页面与无刷新导航”。通过正式Yard的`/native-host`测量：

| 请求 | 耗时与结果 |
| --- | --- |
| `thread/read`，仅元数据 | 15毫秒 |
| `thread/turns/list`，最近两轮摘要 | 17毫秒 |
| `thread/resume`，不返回轮次 | 30,032毫秒，返回截图中的超时提示 |
| `model/list` | 5,029毫秒 |
| 本轮排查对话的恢复，已驻留daemon | 42毫秒 |

直接连接同一个daemon复测，目标对话元数据和摘要分别为3、5毫秒；读取100轮上限的`notLoaded`目录为2毫秒，实际四轮。另一个未驻留的短对话对应三项分别为2、5、3毫秒。`config/read`为8毫秒，`plugin/installed`则在30,000毫秒触发Yard连接层的超时。

冷恢复的阻塞来自11:37提交`c23ed58c`加入的`sessionToolsConfig()`：它先读取配置，再等待`plugin/installed`，最后才发出真正的`thread/resume`。已驻留会话跳过这段工具配置准备，因此特定会话会表现出明显差异。新建、分叉和部分供应商切换也复用这段函数。

后端日志在13:01:54、13:02:58记录了`plugin/installed`远端请求失败，目标为`https://chatgpt.com/backend-api/ps/plugins/installed?limit=200`。上游处理器会同步合并远端安装列表，网络失败后返回本地市场；Yard的30秒等待在结果返回前到期。本次属于把联网查询串入交互关键路径的依赖问题。

另测`plugin/list`并显式限定`marketplaceKinds:["local"]`，8秒内仍未返回；13:03:53的后端日志显示它还等待`/backend-api/plugins/featured?platform=codex`。后续修复需要验证所用入口确实只读本地安装状态。

主机物理内存约7.4 GiB，2 GiB swap在排查期间接近用满。内核当天11:43:54、12:08:59、12:12:45、12:21:34、12:22:21分别杀过RustFS、RustFS、plasmashell、Chrome、RustFS。排查初期可用内存约2.3 GiB，实时内存压力一度为0；此时仍能复现30秒插件等待。

13:48，按汤少坤本轮要求完成修复并重新部署。`plugin/installed` 接口保留，默认关闭插件云端访问，从目标主机的有效配置、本地安装缓存和本地市场读取状态；目录与搜索同样遵守该开关。设置 → Plugins → Cloud plugin access 可以开启云端访问，并保存 HTTP 代理地址或端口，例如 `7897`。代理只用于本机的云端安装清单、目录和搜索；SSH 主机沿用自己的网络环境。原生安装、卸载、本地详情和 MCP 授权继续走已有后端。

CLI 的代理在进程启动时生效，所以选择插件代理时，由独立的临时 CLI 进程查询插件元数据；关闭开关、修改代理或空闲30秒后退出。设置保存在 Yard 自身状态中，重启后保留。会话 daemon 和共享 `config.toml` 未改动。

实现已合入本地 `main`，正式8765部署提交为 `4cad8826`，Yard PID为`343471`，共享 CLI daemon PID仍为`2220244`。467项自动化测试通过，设置与定时任务页面、真实CLI原名插件生命周期、关闭App安装目录后的干净检出验收通过。使用虚构账号和回环代理，实测真实CLI的`/ps/plugins/installed`请求经过指定代理；关闭开关后，查询进程退出，后续本地读取不再产生代理流量。

正式实例复测：11个已安装插件读取为22.7毫秒；原截图目标对话在daemon尚未加载的条件下，`thread/resume`成功，耗时287.6毫秒，最近两轮摘要读取为3.7毫秒。设置接口确认`cloudEnabled=false`、代理地址为空。内存耗尽的历史事件保留为独立问题，本轮未调整主机内存配置。

16:32，汤少坤再次反馈点击进入对话比以前慢，要求列出接口。正式服务仍为`4cad8826`。本次发现首屏显示存在明确退化：`useConversation()`注册首次历史的回调后，立即调用`refresh(false, true)`，同步递增`revision`。首次历史回调的`if (!current || revision) return`因此丢弃返回值。页面要等另一条串行路径完成：`thread/resume → thread/read → thread/turns/list(summary) → 运行中轮次的全部thread/items/list`。这段立即恢复逻辑来自11月20日13:45提交`c051ebc5d`。使用修改前与部署中的原函数、相同受控Promise复现：修改前在resume完成前显示历史；部署中的函数要等resume结束才显示。复现脚本与结果在同一私有证据目录，未修改产品代码。

此外，`useComposerOptions()`在两次动画帧后另发一次`thread/resume`，读取模型与权限设置；宿主按会话串行处理resume，未合并同次打开的两个请求。每次resume还先检查`thread/loaded/list`；未加载时再读取cwd、调用`sessionToolsConfig()`读取配置和本地插件状态，然后才真正resume。首屏历史与实时恢复本来可以分别推进，目前被上述版本号守卫连在了一起。

普通侧栏切换复用`/native-host` WebSocket，接口名为其中的RPC方法或Yard fetch操作；无需重新加载整页。按部署代码，调用如下，次数不含并发通知触发的再次恢复：

| 接口或操作 | 次数与用途 |
| --- | --- |
| `thread/read` | 前端通常2次：首次元数据与恢复后的重读；首次结果当前被丢弃 |
| `thread/turns/list`，`summary`、`limit:2` | 通常2次：首次最近两轮与恢复后的重读 |
| `thread/resume` | 通常2次：实时恢复与输入框设置 |
| `thread/turns/list`，`notLoaded`、`limit:100` | 消息导航目录，最多10页；并行执行 |
| `thread/items/list`，`limit:100` | 有运行中轮次时逐页读取完整记录；当前首屏会等待 |
| `thread/goal/get` | 每次打开读取目标状态 |
| `thread/queue/list`，`limit:100` | 每次打开读取待发送消息，按需翻页 |
| Yard `get-setting`，`followUpQueueMode` | 每次打开读取排队或插话模式 |
| `account/rateLimits/read` | 输入框随路由重新挂载时读取账号用量 |
| `thread/list`，`ancestorThreadId` | 历史就绪后读取子智能体目录，按需翻页 |
| `model/list` | 会话设置就绪后读取模型标签；前端按主机缓存，普通读取复用结果，打开模型菜单主动刷新 |
| `thread/readState/update` | 有未读且页面可见、获得焦点并位于底部时确认已读 |

条件操作另有：侧聊概览展开时的`thread/list`；打开权限菜单时的Yard`source-workspace-permissions`；打开模型菜单时的Yard`model-providers`；打开插件选择器时的`plugin/installed`。页面重新加载还会初始化连接、侧栏和主机列表。每15秒以及重新聚焦、恢复在线等事件会再次触发历史恢复；这些应与单次点击区分。

正式8765两次采样，截图对话和本轮对话均已加载：元数据与摘要约2–10毫秒，resume约6–20毫秒，模型目录约5–8毫秒，本地已安装插件约11毫秒。运行中的本轮对话额外读取69条活动记录，响应366,957字节，宿主请求约12毫秒。这些是主机回环连接的API耗时；用户设备的网络、传输与浏览器渲染未在本轮计时。活动记录增加了首屏前的传输和解析量，长运行轮次还会增加分页等待。

当前可用内存约3.4 GiB，2 GiB swap仍满；内存压力三个时间窗口均为0，采样时无持续换入换出，13:48部署后内核未新增OOM记录。当前证据优先指向已复现的首屏依赖退化与重复请求。建议先让首次摘要直接显示、合并同次打开的resume，并把完整活动记录放到首屏后补齐。本次只排查和留档，未修改或重启正式服务。

后续按汤少坤追问核对旧版消息导航：仓库保留的原版UI快照`26.1013.40934`中，`local-conversation-thread-a5549d2fbc3c.js`的目录函数同样以`itemsView:notLoaded`、每页100轮、最多10页读取，最终通过`thread/turns/list`完成。其`prompt-rail-history`查询设置30秒缓存，调用显式标记`priority:background`。11月21日11:45提交`958000a6`在React页面恢复该导航；此前React页面没有独立的导航目录读取。当前导航按组件生命周期新建目录，没有旧查询的跨挂载30秒缓存。这条目录请求与最近两轮摘要参数、返回内容不同。

并发关系：点击时先启动首次`thread/read → thread/turns/list(summary)`；React挂载后，实时恢复、导航目录、目标、队列、用量和插话设置分别推进，输入框的第二次resume延后两个动画帧发起。实时恢复内部依次等待`resume → read → turns(summary) → 运行中items各页`，全部结束才更新首屏。宿主只对同一会话的实际resume等操作排队，读取接口可以并行；第一次resume结束后，第二次resume可以与历史重读重叠。冷恢复的配置准备发生在该队列外，两次请求都观察到未加载时会重复准备；单次准备中`sessionToolsConfig()`和插件清单读取也各发一次相同cwd的`config/read`。导航各页、同一轮次的items各页依赖前页游标，按页串行；不同运行轮次的items通过`Promise.all`并行。模型列表在设置就绪后读取，子智能体目录和已读确认在历史就绪后触发。

随后汤少坤要求能并行的并行、必要串行也不得阻塞页面，并避免重复调用。实现已进入本地`main`，核心提交`9062fe19`，正式部署版本`ee708784`：

- 首次历史只读一次并直接显示。元数据与摘要保持原来的先后顺序，保证已读回执对应页面实际显示的内容。历史读取与resume并行，只有resume观察到快照之后的实际变化才追加校准读取。
- 输入框设置与正文共享当前视图的resume，包括已经完成的结果；恢复连接、切回前台及设置变更可以刷新，同时发生的焦点和可见性通知复用正在执行的恢复。
- 运行中轮次在订阅恢复后独立读取完整记录，不拖延历史显示。不同轮次并行，同一轮次按游标分页；与Work展开复用已有的读取合并机制。已补齐的轮次不会随每15秒历史轮询再次读取全部记录，重连时可以重新补齐缺口。读取期间到达的实时消息继续显示。
- 消息导航恢复跨挂载30秒缓存，按主机和对话隔离，最多保留32个目录。并发视图共享目录读取，离开一个视图不会取消另一个视图的读取；实际开始、完成和回退通知使目录失效。目录分页仍按游标顺序执行，并在后台完成。
- 首次“连接成功”通知复用尚未完成的导航、目标、队列与用量读取。目标和用量按已观察到的状态版本合并并发请求；队列实际变更仍触发刷新。冷恢复本地插件清单复用`sessionToolsConfig()`已读取的有效配置，一次准备只读一次相同cwd的配置。

验证在干净的受跟踪源码包中进行，使用`bwrap`隐藏`/usr/lib/chatgpt`：构建、TypeScript及474项自动化测试通过。受控浏览器将resume、目录、模型、目标、队列及用量全部挂起时，466毫秒显示历史并允许编辑草稿；挂起完整活动记录时仍接收实时增量。每次实际进入只读一组历史和一次resume，跨对话切回复用目录，恢复失败仍能查看已保存的历史。完整消息导航验收通过，包括远处定位、分页、重试、取消、宽度和缩放。

真实CLI`0.169.1`及UI参考`26.1013.40934`的完整界面验收通过，覆盖模型、权限、发送与流式输出、草稿、侧聊、终端、文件、分叉等；两页同步专项确认跨多页补回离线历史、离线完成恢复、运行记录恢复及无重复回复。完整验收中修正了两个旧测试时序假设：项目颜色保存后再选图标；工具菜单焦点落在实际第一项。API key、ChatGPT、自定义服务及未登录四种认证场景也通过。

正式切换前按任务状态与进程检查，等待宿主请求空闲。仅替换网页服务，旧PID`343471`更新为`411724`，CLI daemon PID`2220244`保持运行。回环及公开8765的HTML与四项静态资源均为200且匹配新构建；日程、通知设备及运行中的端口转发保持。插件云端开关复查仍为关闭。本机浏览器的365毫秒点击计时包含页面交互及渲染，不代表用户设备或其他网络条件的耗时。部署与完整验收证据位于`.local/conversation-loading-20261121/deployment/`。
