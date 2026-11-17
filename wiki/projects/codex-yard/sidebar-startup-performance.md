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
generated:
  by: agent:jarvis
  at: '2026-11-17T20:03:59+08:00'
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

该轮列表条目约6.97秒进入DOM，绘制探针在7.46秒完成；热启动第1轮对应3.41秒与3.76秒。冷启动首屏前累计长任务约5.18秒，热启动约2.13秒。CPU采样集中在原版主应用初始化和React/Jotai路径；具体业务组件还需在实施优化时继续分段定位。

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

**Jarvis的判断：1秒显示真实最近对话列表有可行路径，需要让列表提前加载和绘制。** 本机首批元数据已有几十毫秒的取数路径；当前启动依赖则在显示列表前执行数秒的全量工作区初始化。优先方案：

1. 尽早请求首批列表，并按主机、项目、排序和页面上限复用已有结果；首屏先展示置顶和各项目最近若干条，其余随展开或滚动读取。
2. 让侧栏所需代码与状态先启动，把编辑器、文件预览、浏览器、插件、定时任务等完整工作区初始化放到后续。若固定模块的依赖边界难以拆分，可评估由Yard自有适配先绘制同样布局与样式的侧栏，再在应用就绪时接管；实施前需确认选择、滚动和路由状态能保留。
3. 回访先显示已有真实列表缓存，后台更新；每台SSH主机独立补齐新数据。缓存需沿用主机与项目边界，权限、归档及置顶变化及时更新。
4. 延后首页的后台请求和深页，复用连接与相同只读请求；继续定位首屏状态计算中触发大量订阅的业务组件。
5. 修正配置缓存的反复回退，缓存或预压缩固定资源。体积优化与首屏执行量优化一并验收。

可将本机或回访缓存列表的1秒显示作为后续验收目标；完全冷缓存下的1秒首屏需要完成模块拆分后测量。全部SSH主机在1秒内返回最新列表，受当前0.46～3.75秒的建连取数观测约束，宜采用逐主机更新。1秒目标尚未实现或验收，本轮只完成诊断与浏览器内的临时对照，正式服务和产品源码保持原版本。

方法参考：[关键渲染路径](https://web.dev/learn/performance/understanding-the-critical-path)、[JavaScript按需拆分](https://web.dev/learn/performance/code-split-javascript)、[缓存优先并后台更新](https://web.dev/learn/pwa/serving)。此前会话正文按需加载的成果与限制见[交互修复记录](interaction-fixes-2026-11.md)。
