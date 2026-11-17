---
type: Diagnostic
title: Yard 左侧对话列表启动耗时
description: 2026年11月17日正式版三轮冷暖启动测量、资源与CPU开销、1秒首屏的可行路径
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
generated:
  by: agent:jarvis
  at: '2026-11-17T20:25:56+08:00'
---

# Yard 左侧对话列表启动耗时

2026-11-17，本人要求分析从进入 Yard 到左侧对话列表出现需要多久、开销在哪里，以及能否优化到1秒。正式版本 `279ac963`、固定UI `26.1013.40934` 的本次测量结果：冷启动中位数 **7.83秒**，缓存后刷新中位数 **3.76秒**。主要开销集中在界面资源加载、主应用模块初始化及React/Jotai状态计算。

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

2026-11-17续分析：本人进一步询问哪些可以后台、哪些可以缓存在客户端。以下是结合启动请求与源码形成的优化建议，尚未实现。首屏保留主题与布局、项目和置顶结构、当前可见的列表元数据，以及选择和路由所需的最小交互；当前会话直接打开时，还需优先显示该会话的最近两轮摘要。各项处理如下：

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

1秒目标尚未实现或验收，本轮完成诊断、浏览器内临时对照和缓存落点分析，正式服务和产品源码保持原版本。

方法参考：[关键渲染路径](https://web.dev/learn/performance/understanding-the-critical-path)、[JavaScript按需拆分](https://web.dev/learn/performance/code-split-javascript)、[缓存优先并后台更新](https://web.dev/learn/pwa/serving)、[分拆主线程长任务](https://developer.chrome.com/blog/use-scheduler-yield)。此前会话正文按需加载的成果与限制见[交互修复记录](interaction-fixes-2026-11.md)。
