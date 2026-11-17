---
type: Diagnostic
title: Yard 左侧对话列表启动耗时
description: 11月18日渐进侧栏已部署；正式HTTPS真实本机列表冷启动0.47秒、刷新0.36秒，完整工作区仍约7.6秒
tags: [codex-yard, performance, startup]
status: stable
sources:
  - id: browser-startup-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/result.json
    author: agent:jarvis
    title: 正式HTTPS三轮全新上下文和缓存刷新计时
  - id: startup-cpu-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/cold-1.cpuprofile
    author: agent:jarvis
    title: 首轮浏览器主线程CPU采样，配合cold-1.json中的长任务与网络计时
  - id: list-transport-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/transport-db-only.json
    author: agent:jarvis
    title: 沿用界面数据库查询方式的本机与四台SSH主机会话列表只读计时
  - id: deferred-background-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/defer/result.json
    author: agent:jarvis
    title: 仅在独立浏览器延后后台请求的单轮探索试验
  - id: startup-cache-code-review-20261117
    resource: git://lifekernel/279ac963/projects/codex-yard/src/native/browser-entry.ts
    author: agent:jarvis
    title: 续分析入口初始化、宿主状态请求、静态资源缓存和已有IndexedDB配置缓存
  - id: startup-optimization-before-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-optimization-20261117/before-reviewed/result.json
    author: agent:jarvis
    title: 首批优化前的三轮隔离合成场景，和优化版交替运行
  - id: startup-optimization-after-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-optimization-20261117/after-reviewed/result.json
    author: agent:jarvis
    title: 首批优化后的三轮隔离合成场景与资源计时
  - id: startup-optimization-cli-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-optimization-20261117/cli-history/result.json
    author: agent:jarvis
    title: CLI 0.164.0与本地脚本模型的独立界面验证
  - id: startup-deployment-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-deployed-20261117/deployment/deployment-result.json
    author: agent:jarvis
    title: 正式8765部署00597916，保留daemon和通知并恢复原转发
  - id: startup-deployed-https-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-deployed-20261117/https/result.json
    author: agent:jarvis
    title: 新版正式HTTPS三轮冷暖启动及CPU采样
  - id: startup-environment-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-deployed-20261117/environment-comparison.json
    author: agent:jarvis
    title: 本机HTTP三轮、CPU降速单轮及带宽限速单轮的受控对照
  - id: progressive-startup-fixture-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/fixture/result.json
    author: agent:jarvis
    title: 合并版本三轮隔离首屏计时及路由、折叠、空列表与手机交接验证
  - id: progressive-startup-cli-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/cli/result.json
    author: agent:jarvis
    title: 隔离桌面App安装后的真实CLI历史、发送及运行中回复恢复验证
  - id: progressive-startup-https-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/https/result.json
    author: agent:jarvis
    title: 正式HTTPS三轮真实会话列表绘制与完整工作区接管计时
  - id: progressive-startup-deployment-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/deployment/deployment-result.json
    author: agent:jarvis
    title: cfa545a2正式部署，保留daemon、通知和当前运行转发
generated:
  by: agent:jarvis
  at: '2026-11-18T00:49:39+08:00'
---

# Yard 左侧对话列表启动耗时

**当前进展：渐进侧栏已于2026-11-18 00:43部署，正式8765运行`cfa545a2`。** 正式HTTPS三轮中位数：首批真实本机会话列表冷启动0.47秒、刷新0.36秒；完整工作区冷启动7.59秒、刷新3.75秒。列表达到本机1秒目标，后续初始化仍占主线程时间。实现与测量边界见文末。

2026-11-17，本人要求分析从进入 Yard 到左侧对话列表出现需要多久、开销在哪里，以及能否优化到1秒。初次诊断时，正式版本 `279ac963`、固定UI `26.1013.40934` 的测量结果：冷启动中位数 **7.83秒**，缓存后刷新中位数 **3.76秒**。主要开销集中在界面资源加载、主应用模块初始化及React/Jotai状态计算。

测量在 Yard 所在的 `Shaokun.Tang-ThinkPad` 主机，用独立的 Chromium 149、1440×900窗口访问正式 Tailscale HTTPS。冷启动使用全新浏览器上下文；热启动在同一上下文刷新，保留HTTP与应用缓存。以页面导航开始为起点，侧栏出现具有实际文字与可见尺寸的对话条目后，等待两次动画帧作为绘制时间。该指标记录首批真实条目，全部SSH主机的新数据仍可继续补入。未施加CPU或网络限速，未测平板或异地网络。

| 测量 | 第1轮 | 第2轮 | 第3轮 | 中位数 |
| --- | ---: | ---: | ---: | ---: |
| 冷启动至首批列表绘制 | 7.46秒 | 7.83秒 | 7.93秒 | 7.83秒 |
| 缓存后刷新至首批列表绘制 | 3.76秒 | 3.69秒 | 3.93秒 | 3.76秒 |

第一轮冷、热启动附CPU采样，其余轮次不启用采样；六次均无页面异常。计时探针位于[probe.mjs](../../../projects/codex-yard/.local/sidebar-startup-20261117/probe.mjs)，完整资源与请求时间线位于同目录各轮JSON。

以冷启动第1轮的7.46秒为例，连续里程碑如下。阶段内的下载、计算与请求可能并行，表中按相邻里程碑计算墙钟时间。

| 阶段 | 时间区间 | 持续 | 观测 |
| --- | --- | ---: | --- |
| 导航到入口脚本执行 | 0～0.22秒 | 0.22秒 | HTML约17毫秒收完；入口脚本开始执行 |
| 共享模块与RPC准备 | 0.22～1.22秒 | 1.00秒 | 等待共享运行时及RPC模块 |
| 主应用模块与初始化 | 1.22～4.06秒 | 2.84秒 | 执行大块应用初始化，出现约2.03秒长任务 |
| 首轮React、配置与列表查询 | 4.06～5.21秒 | 1.16秒 | 配置快照4.42秒就绪；本机首批列表5.21秒到达 |
| 列表到达至实际绘制 | 5.21～7.46秒 | 2.25秒 | React/Jotai状态计算、组件挂载与样式处理，包含约1.35秒长任务 |

该轮列表条目约6.97秒进入DOM，绘制探针在7.46秒完成；热启动第1轮对应3.41秒与3.76秒。冷启动首屏前累计长任务约5.18秒，热启动约2.13秒。CPU采样集中在原版主应用初始化和React/Jotai路径。

本人随后追问初始化为何耗时。沿CPU采样回读正式服务返回的应用模块，确认[入口的application.Ag](../../../projects/codex-yard/src/native/browser-entry.ts:89)对应固定模块的 `CRu`：该调用树在首轮采样中累计约1.93秒，递归进入路由、根组件和工作区相关初始化。根组件初始化段 `uLu` 的源码包含175个零参数调用，体现其较宽的依赖范围；这个静态数量不等于175个组件实际挂载。共享模块采样还覆盖Zod结构创建。开始渲染后，采样明确出现 `runRecentConversationRefresh`、`notifyAnyConversationCallbacks`、`notifyHostField`、Jotai派生状态读取，以及输入框挂载与尺寸检查。列表、连接和配置更新因此会继续产生订阅和渲染工作。首轮浏览器指标中的LayoutDuration约0.077秒、RecalcStyleDuration约0.258秒，JavaScript堆约247 MB；这些指标和调用树支持优先减少首屏模块与状态工作。上述调用树采样包含子调用，时间不可相加；具体模块是否可延后仍需逐个验证。补充提取保存在[initialization-analysis.json](../../../projects/codex-yard/.local/sidebar-startup-20261117/initialization-analysis.json)，源码快照和CPU原件位于同一私人目录。

首屏完成时约250个资源，冷启动传输约12 MB、解压约35.8 MB。较大的资源如下，使用十进制MB：

| 资源 | 传输体积 | 解压体积 |
| --- | ---: | ---: |
| app-initial主应用JS | 5.02 MB | 14.41 MB |
| app-shared共享JS | 1.99 MB | 5.85 MB |
| app-primary JS | 0.92 MB | 2.44 MB |
| zh-CN语言JS | 0.75 MB | 2.72 MB |
| 功能配置bootstrap | 1.50 MB | 5.83 MB |

热启动多数带版本资源命中缓存，但仍需执行应用和状态初始化。三轮热启动均记录配置缓存未命中，再从本地bootstrap读取快照；每次总传输约1.64 MB，其中约1.50 MB来自bootstrap。命中条件和回退路径见[statsig-startup.ts](../../../projects/codex-yard/src/native/statsig-startup.ts:85)，本轮未继续确认缓存未命中的具体原因。

页面首批本机列表直到冷启动约5.15秒、热启动约1.89秒才发出。浏览器观察到的往返分别约67毫秒与236毫秒，这个时间包含主线程处理回执的等待。用独立WebSocket沿用界面的 `useStateDbOnly: true`、`sortKey: "updated_at"`、50条上限直接读取：五次本机RPC为7.5～10.4毫秒，新建网页宿主连接至列表返回共17.8～35.1毫秒，响应约76 KB。探查时另测过未传 `useStateDbOnly` 的默认接口，其耗时明显较高；评估现有页面应使用上述数据库查询结果。

四台SSH主机各取一次50条，包含新建网页宿主连接和SSH初始化：Pad6约0.46秒、河海3090约0.93秒、小新约1.75秒、fayu约3.75秒。这些是单次观察，受网络与远端状态影响。页面初始还发出约160个宿主消息，包含40余次全局状态读取、多次连接状态与目录读取、列表深页和多主机初始化。既有[HistoryStartup](../../../projects/codex-yard/src/native/history-startup.ts:23)仅在明确打开某个会话时延后部分请求，普通首页进入不启用该等待。

仅在独立浏览器里，把23个其他主机读取、列表深页、附件及模型/MCP等请求延后到首批列表绘制之后，单轮结果为冷启动6.69秒、热启动3.09秒，均无页面异常。资源体积基本相同，大块模块与界面初始化仍在首屏路径上。此试验用于确定优化优先级，尚未形成产品改动，也未覆盖延后期间的完整交互回归。

**Jarvis的判断：1秒显示真实最近对话列表有可行路径，需要让列表提前加载和绘制。** 本机首批元数据已有几十毫秒的取数路径；当前启动依赖则在显示列表前执行数秒的全量工作区初始化。完全冷缓存下的1秒首屏需要完成模块拆分后测量；回访可以先显示上次真实列表，后台更新。全部SSH主机的新数据按主机分别补入。

2026-11-17续分析：本人进一步询问哪些可以后台、哪些可以缓存在客户端。以下为实施前结合启动请求与源码形成的候选建议；已实施部分见文末。首屏保留主题与布局、项目和置顶结构、当前可见的列表元数据，以及选择和路由所需的最小交互；当前会话直接打开时，还需优先显示该会话的最近两轮摘要。各项处理如下：

| 对象 | 后台或按需时机 | 客户端缓存与更新 |
| --- | --- | --- |
| 首批会话标题、ID、项目归属和更新时间 | 立即恢复上次结果，同时请求新数据 | IndexedDB保存有界的首屏元数据；按用户上下文、主机、项目、排序和筛选隔离；改名、归档、删除及新会话事件后更新 |
| 项目、主机登记、置顶顺序与布局偏好 | 缓存先参与首屏，连接后校准 | 小型界面偏好复用已有本地持久化；项目和置顶沿用现有变更通知；重连时重新读取 |
| 其他SSH主机的连接与列表 | 当前选中主机优先，其余在首屏后有限并发连接 | 缓存主机登记和最近列表；实时连接、执行与审批状态通过连接和事件重新确认 |
| 列表深页、折叠项目下的大量会话 | 展开或滚动时读取 | 同一页面复用已读页；持久缓存保持数量上限，继续使用原游标与排序语义 |
| 历史正文、工具过程和附件 | 选中会话后读取摘要，展开过程或附件时再取详情 | 复用已有页和过程缓存；首屏列表持久缓存以元数据为主，避免每次恢复大历史 |
| 模型、MCP和插件能力列表 | 侧栏显示后准备当前主机，打开相应入口或发送前补齐 | 按主机、提供方、配置和后端版本复用展示数据；安装、配置变更及重连后刷新 |
| Git分支、仓库状态、终端和文件搜索 | 对应项目或工具可见后读取，操作时确认当前状态 | 上次分支等仅用于先行展示；实际Git操作、文件写入及终端执行仍读取当前状态 |
| 定时任务列表、收件箱与通知设置界面 | 徽标可稍后更新，详细列表进入页面时加载 | 展示数据可短期复用；持久服务继续运行调度、任务观察和推送；权限和设备订阅按浏览器实际状态确认 |
| 编辑器、文件查看器、内嵌浏览器与Mini界面 | 功能激活时加载和挂载，活跃或已恢复的面板优先 | 模块文件走HTTP缓存；DOM、React挂载和状态订阅按需要建立 |
| 功能配置bootstrap | 命中相同用户与兼容版本的缓存后先初始化，再后台刷新 | 已有IndexedDB缓存；先定位并修正反复回退快照的条件，保持用户和版本匹配 |
| 带版本JS、CSS、字体和图片 | 必需资源优先，其他随功能加载 | 大部分已有一年immutable缓存；入口与适配资源采用明确版本边界，保持不变原版资源的URL稳定 |

静态资源缓存和动态列表缓存解决不同开销。当前[server.ts](../../../projects/codex-yard/src/native/server.ts:443)已对带内容版本的资源设置一年immutable；同一文件又会在每次未命中请求时读盘、适配和gzip，可在构建或固定版本首次读取后复用处理结果。当前所有界面资源共用 `/web-renderer-v16` 前缀，前缀升级会改变不变资源的URL；后续需评估保留原版不变资源URL、仅更新变化适配模块的版本。原生入口脚本当前走默认no-store，可在资源引用与部署版本一致的前提下纳入版本缓存。

[Statsig存储](../../../projects/codex-yard/src/native/statsig-storage.ts:12)已经把IndexedDB里的值预读进内存，[启动适配](../../../projects/codex-yard/src/native/statsig-startup.ts:85)也已有缓存优先和后台刷新。现有探针显示热启动仍走快照回退，下一步应定位匹配失败或缓存写入的问题，并测量预读量。大块数据继续用IndexedDB或HTTP缓存；主题、布局等小值可沿用已有本地持久化。将5.8 MB配置或大历史放进同步localStorage，会把解析和恢复工作压到主线程。

启动首屏前的40次 `get-global-state` 涉及不同键，适合在现有宿主初始化里一次同步首屏必需值；同键、同主机的并行只读请求可合并在途结果。`codex-home`、连接状态等应利用现有主机路径和连接事件复用。全局状态、置顶已有[变更通知](../../../projects/codex-yard/src/native/server.ts:778)，可据此校准客户端缓存；断线期间遗漏的变化在重连后补读。归档、删除、置顶等成功操作应同步更新本地列表，旧请求回包保留较新的本地修改。

后台网络请求可以与首屏并行；组件挂载、Jotai订阅和DOM样式处理仍需主线程时间。把工作放进Promise或一个稍后的定时器，仍会在执行时占用主线程。优先按功能延后初始化，较长的可拆循环分批让出主线程；确有开销的纯排序、过滤或索引计算才考虑Worker。React渲染与DOM操作保留在主线程。用户点击应能打断后台准备，关闭页面后仍需持续的任务归属Yard服务。

实施优先级建议：先让侧栏以最小代码和有界数据独立可交互，并尽早读首批列表；同时增加列表元数据缓存与后台校准。自有入口脚本约80 KB，固定主应用约14.4 MB；部分install函数只注册回调，拆分顺序应依据实际CPU与代码使用记录。随后延后非当前主机和工具状态初始化、合并重复读取，修复已有配置缓存命中。静态入口版本缓存、资源URL稳定与服务端预压缩继续降低传输和服务端开销。验收同时记录列表绘制、点击响应、当前会话正文及各主机新数据到达时间；缓存回访、首次无缓存和跨版本部署分别测量。

## 2026-11-17：首批优化实施

本人要求开始优化。保留的实现有三项：

- 服务在接受页面请求前预处理八个首屏资源；带版本资源的读盘、适配与gzip结果进入64 MiB进程LRU缓存，并合并同资源并发读取。后续请求复用结果，原版资源与`/web-renderer-v16` URL保持一致。
- 匿名配置快照增加`private, no-cache`与ETag校验；刷新命中返回304，快照变化返回新内容。浏览器仍须解析配置，现有用户与UI版本匹配逻辑继续执行。
- 连接时一次提供项目、置顶和会话归属等12个侧栏状态键，复用原版`getInitialSidebarBootstrap`填充query cache；初始化前收到变更通知时移除对应旧值。会话列表继续实时读取，跨刷新持久化的会话列表缓存尚未实现。

本机独立Chromium 149、1440×900，通过临时HTTP实例比较基线`0899ce11`与本轮实现。使用180条合成会话、五个本机项目、三个通过本地协议fixture模拟的SSH主机，以及与前次相同的兼容匿名配置快照；没有真实远端网络或外部模型调用。前后版本交替跑三轮，每轮冷上下文进入再原上下文刷新；计时仍为真实侧栏条目出现后两帧。此处结果对应隔离场景，不能与正式HTTPS个人数据场景的7.83秒直接相减。

| 指标 | 优化前 | 优化后 | 观测 |
| --- | ---: | ---: | --- |
| 冷启动三轮 | 6.65 / 6.92 / 7.22秒 | 5.67 / 6.03 / 6.03秒 | 中位数减少0.89秒，约13% |
| 刷新三轮 | 3.46 / 3.45 / 3.47秒 | 3.06 / 3.63 / 3.44秒 | 中位数3.46与3.44秒，未显示明确耗时收益 |
| 冷启动首屏传输中位数 | 12.04 MB | 10.89 MB | gzip处理结果复用并采用level 6压缩 |
| 刷新首屏传输中位数 | 1.64 MB | 0.147 MB | 下降约91%；bootstrap由约1.50 MB变为304校验 |

缓存主要缩短冷加载和重复传输。优化后第3轮冷启动，RPC在0.33秒就绪，主应用请求渲染到3.15秒，配置在3.51秒就绪，列表在6.03秒完成绘制；仍有2.12秒与1.18秒主线程长任务。主应用初始化和首次React/Jotai状态计算继续占据大头。1秒目标需要进一步拆分主应用与首屏组件依赖，让侧栏更早独立挂载，并减少首屏订阅和状态更新。

曾试验将首页模型/MCP、其他主机及深页请求等统一延后，首屏完成后批量恢复。加入资源缓存后，该调度的额外冷启动收益很小，单独对照中点击会话约从1.83秒增至2.59秒，因此最终撤下首页等待。后续后台化应按功能拆分并控制恢复时的主线程工作量。最终版本的自动化点击到历史可见为优化前1.74～1.83秒、优化后1.73～2.14秒，包含定位、等待条目稳定及加载历史；本轮未取得稳定的点击提速。

验证通过：TypeScript检查、249项测试、首屏真实条目与点击历史、四主机连接和后续分页、空列表、手机折叠侧栏。另以独立CLI `0.164.0`和本地脚本Responses提供方验证原版过程展开、同页切换会话和流式继续发送，固定UI仍为`26.1013.40934`，未依赖桌面App。入口为`npm run test:startup:ui`及`npm run test:history:cli`；私人证据保存在上述`.local/sidebar-startup-optimization-20261117/`。

实现已集成本地`main`；本人随后要求重新部署并继续分析，正式发布与新一轮测量如下。

## 2026-11-17：正式部署与环境对照

22:12按本人要求，将已验证的`00597916`从干净Git源码导出、独立安装依赖并构建后切换正式8765。网页进程为`1679529`，共享CLI daemon `1870678`保持运行，通知密钥与设备订阅、固定数据目录保留，原有运行中的小新转发恢复；旧源码保留供回滚。HTTP与HTTPS的14项资源检查通过，配置bootstrap返回`private, no-cache`及ETag，条件请求返回304。固定UI仍为`26.1013.40934`，CLI为`0.164.0`。运行来源以[deployment.json](../../../projects/codex-yard/.local/deployment.json)为准。

复用前次探针，在同一台ThinkPad的独立Chromium 149、1440×900窗口访问正式HTTPS和真实会话数据。冷启动指全新浏览器上下文；Yard常驻服务已预热。客户端与服务端同机，经过本机Tailscale HTTPS入口。每轮冷进入后在同一上下文刷新，首轮附CPU采样；六次页面异常均为0。

| 正式HTTPS | 第1轮 | 第2轮 | 第3轮 | 中位数 |
| --- | ---: | ---: | ---: | ---: |
| 冷启动至首批条目绘制 | 6.58秒 | 5.85秒 | 5.95秒 | 5.95秒 |
| 原上下文刷新 | 3.43秒 | 3.23秒 | 4.08秒 | 3.43秒 |

前次旧版三轮为7.83秒与3.76秒，本次观测分别降低约1.88秒与0.33秒；两次测量分开执行，真实会话和远端状态持续变化。新版冷启动约250个资源、10.82 MB传输、35.74 MB解压体积；刷新约0.146 MB。前两次刷新bootstrap走304校验，第3次直接命中已有SDK配置缓存，说明在线后台刷新成功时也可进入`workbench-config-cache-ready`路径。

以中位数所在的冷启动第3轮为例：

| 连续阶段 | 时间区间 | 持续 | 证据 |
| --- | ---: | ---: | --- |
| 导航、入口与共享/RPC运行时 | 0～0.31秒 | 0.31秒 | TLS约18毫秒，HTML约22毫秒收完 |
| 主应用导入及初始化 | 0.31～2.85秒 | 2.54秒 | 14.4 MB主应用JS在0.39秒收完，仍有约1.93秒同步长任务 |
| 首轮React、配置与首批列表 | 2.85～3.86秒 | 1.01秒 | 配置3.17秒就绪；本机50条列表3.81秒才发出，约45毫秒收到回包 |
| 列表回包到真实条目绘制 | 3.86～5.95秒 | 2.09秒 | 条目5.54秒进入DOM，包含约1.29秒长任务和取数后的状态更新 |

资源下载和JavaScript运行存在并行。首屏依赖主应用初始化与列表状态渲染两段，墙钟时间合计约4.63秒。独立WebSocket沿用界面的`useStateDbOnly: true`、`sortKey: recency_at`和50条上限，三次RPC为11.1、8.1、7.8毫秒，约76 KB。可以优先推进取数时机与客户端执行路径。

新版CPU采样再次定位到`application.Ag()`对应的`CRu`，冷首屏前含子调用约1.94秒；根初始化`uLu`约0.92秒、文件/标签页初始化依赖`Jxs`约0.94秒。它们存在嵌套调用，时间不可相加；单独延后某个注册函数的收益仍受其他共享依赖影响。首屏React提交和Jotai派生状态读取继续占用主线程；冷、热首屏前垃圾回收采样分别约0.22秒和0.31秒。采样已按CDP `NavigationStart`裁剪到条目绘制，排除刷新前旧页面和绘制后的采样。解析结果为同目录`cpu-analysis.json`。

首屏前仍发送约150个宿主消息：包含29次全局状态读取、12次连接状态读取、11次`codex-home`、8次`config/read`和6次`thread/list`。这些调用覆盖不同主机和用途，计数不等于重复请求；其返回、订阅和后续状态刷新共同进入首屏执行路径。第3轮Layout约0.044秒、Style约0.220秒，继续支持优先减少JavaScript与状态工作。

环境对照仅改变独立测试页，不修改系统频率或用户浏览器配置。HTTP为三轮中位数，CPU与网络模拟各一轮：

| 环境 | 冷首屏绘制 | 解释 |
| --- | ---: | --- |
| 本机HTTPS，正常CPU和网络 | 5.95秒 | 正式基准，三轮中位数 |
| 本机HTTP，正常CPU和网络 | 5.91秒 | 此同机场景中HTTPS入口增加约几十毫秒 |
| HTTPS，CDP模拟CPU执行慢一倍 | 11.41秒 | 主应用长任务约3.95秒，后续长任务约2.92秒；单页CPU性能高度影响体验 |
| HTTPS，10 Mbps、50毫秒附加延迟 | 14.44秒 | 主应用资源到6.88秒才收完，配置就绪延后到11.30秒 |

CPU和网络模拟采用[Chrome DevTools协议](https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setCPUThrottlingRate)及[按请求模拟网络条件](https://chromedevtools.github.io/devtools-protocol/tot/Network/#method-emulateNetworkConditionsByRule)，结果用于判断敏感因素。实体Pad或异地主机的CPU、浏览器、网络和Tailscale路径需要各自测量。

测前主机为i5-10210U、4核8线程、约8 GB内存，balanced平台配置；采样CPU约3.63 GHz、温度53℃，可用内存约4.3 GB，CPU与内存压力均接近0。Swap已分配约2 GB，本轮未见即时内存压力。当前证据优先指向浏览器单页CPU工作量及冷资源体积；缓存状态、项目与主机数量、已恢复面板及后台进程负载也会改变初始化与状态更新开销。

下一阶段的优先落点是：让首批列表读取与侧栏挂载尽早开始；拆分主应用依赖，按功能延后工作区、输入框及工具初始化；合并首屏状态通知并控制后台恢复的工作量。1秒目标需要大幅缩短上述2.54秒与2.09秒两段。现有统一延后请求的试验已因交互回退撤下，后续应针对模块与状态更新分别验证。

方法参考：[关键渲染路径](https://web.dev/learn/performance/understanding-the-critical-path)、[JavaScript按需拆分](https://web.dev/learn/performance/code-split-javascript)、[缓存优先并后台更新](https://web.dev/learn/pwa/serving)、[分拆主线程长任务](https://developer.chrome.com/blog/use-scheduler-yield)。此前会话正文按需加载的成果与限制见[交互修复记录](interaction-fixes-2026-11.md)。


## 2026-11-18：真实列表先显示，完整工作区随后接管

本人要求继续修复。实现提交为`8ec5003c`，同步已合入main的会话定位和运行中回复修复`6c1ade4c`后，以合并版本`cfa545a2`验收、部署。供应商菜单等其他任务的未交付代码未进入本次部署。

启动入口在共享运行时就绪后，复用固定UI的React挂载[初始侧栏](../../../projects/codex-yard/src/native/startup-sidebar-view.tsx)，先显示当前真实本机列表，再导入完整主应用。服务端通过现有control连接调用`thread/list`，限定50条、未归档、`useStateDbOnly: true`；[投影](../../../projects/codex-yard/src/native/startup-sidebar.ts)只返回ID、标题、项目归属、项目标签和可用置顶，不预读正文或工具输出，也未新增跨刷新的会话持久缓存。完整工作区接管后，沿原流程更新、分页并补入SSH数据。

用户可先选择会话，选择通过原宿主导航队列保留；接管时对齐会话别名与真实ID，并恢复原界面的输入、读屏和焦点。设置、插件等页面沿用原启动生命周期。还覆盖了直达链接、项目或整个分区全部折叠、空列表和手机侧栏关闭的情况，避免初始视图滞留。原版资源由同时交付的会话修复升级到`/web-renderer-v17`，固定UI仍为`26.1013.40934`。

隔离场景仍是180条合成会话、五个项目、三个模拟SSH主机和相同匿名配置快照。合并版三轮本机列表冷启动为0.46 / 0.44 / 0.46秒，刷新为0.34 / 0.49 / 0.40秒；中位数分别0.46秒、0.40秒。相同场景此前三轮基线为6.26秒、3.41秒。本轮完整工作区接管中位数仍为7.25秒、3.81秒，自动点击原版行至历史可见为2.10～2.72秒；主要改善集中在首批列表的可见时间。

正式部署后，在同一ThinkPad、独立Chromium 149、1440×900、Tailscale HTTPS和真实会话数据上测量。服务常驻且资源已预热；冷启动为全新客户端上下文，刷新保留该上下文缓存。首屏按具有真实文字和尺寸的初始侧栏条目出现后两帧记录，并排除尚未接管的inert原版根。完整工作区按撤下初始侧栏、恢复原根后两帧单独记录，六次页面异常均为0。

| 正式HTTPS | 第1轮 | 第2轮 | 第3轮 | 中位数 |
| --- | ---: | ---: | ---: | ---: |
| 冷启动至首批本机列表 | 0.45秒 | 0.51秒 | 0.47秒 | 0.47秒 |
| 刷新至首批本机列表 | 0.42秒 | 0.34秒 | 0.36秒 | 0.36秒 |
| 冷启动至完整工作区接管绘制 | 6.96秒 | 8.89秒 | 7.59秒 | 7.59秒 |
| 刷新至完整工作区接管绘制 | 3.56秒 | 3.79秒 | 3.75秒 | 3.75秒 |

前一正式版本的首批列表为5.95秒、3.43秒；本次把真实本机列表提前到完整初始化之前。完整工作区仍有大块主线程工作，用户在此期间的输入也可能被长任务推迟，composer和会话正文需继续等工作区准备。冷启动第3轮的连续里程碑为：0.47秒列表绘制；RPC准备后至请求原版渲染约3.02秒；其后首次渲染、配置和状态更新至接管绘制约4.11秒。14.4 MB主应用模块及React/Jotai初始化仍是后续重点。

本轮早期探索曾把工作区标记放在绘制后的定时器里，数值包含了该任务被其他初始化推迟的等待；最终验收统一采用两帧标记。也试过延后部分原版后台组件、向原状态树提前注入列表，收益不足或增加更新开销，均已撤下。最终代码保持原主应用初始化路径，由小型初始视图承担提前展示。

这些结果对应同机客户端和服务端，尚未测实体Pad或异地网络。冷加载仍依赖共享运行时的下载与执行；带宽、CPU和后台负载会改变结果，前述旧版限速实验也不能直接套用于新路径。1秒结论适用于本次本机首批本机列表，全部SSH数据和完整工作区有各自的就绪时间。

验收通过TypeScript检查、251项测试、原生列表后续分页和四主机连接，以及上述启动交接场景。另在bubblewrap中遮蔽`/usr/lib/chatgpt`，用独立CLI `0.164.0`、临时CODEX_HOME和本地脚本Responses提供方验证历史摘要、按需过程展开、同页切换、流式继续发送、重新进入运行中轮次的内容补读和Work展开。验证过程不依赖桌面App安装或个人对话。

00:43从干净Git源码独立安装依赖、构建并更新正式8765。网页进程为`1763453`，共享daemon `1870678`保留，通知密钥与设备订阅不变；恢复部署前正在运行的Pad6转发，部署前已有错误的小新规则仍保留。HTTP与HTTPS共14项资源检查通过，旧源码可回滚。打开的旧页面需刷新后使用新版。完整证据见上述`progressive-startup-20261118`目录，当前来源以[deployment.json](../../../projects/codex-yard/.local/deployment.json)为准。
