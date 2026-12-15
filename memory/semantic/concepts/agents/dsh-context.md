---
type: Research Report
title: dsh-context 0.74.0 实现逻辑与上下文还原边界
description: 从 DSH 日志投影追到上下文面板，说明 token 估算、压缩重放、按需读取及两处已复现的还原问题
tags: [dsh, dsh-context, context, projection, token, research]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:25:38+08:00"
sources:
  - id: plugin-source
    resource: https://github.com/bowenliang123/dsh-context/tree/14aa60d33e829eb6bbcc8bdcea9f97819b24caea
    title: dsh-context 0.74.0 源码
  - id: harness-source
    resource: https://github.com/deepseek-ai/deepseek-harness/tree/687f282e8625c6b8d11ff58211a90524be2e4317
    title: DeepSeek Harness dsh-v0.2.1-rc.2 源码
---

# dsh-context 实现逻辑调研

调研日期：2026-10-21。对象是 `bowenliang123/dsh-context` 的 `main` 提交 `14aa60d`，其 `package.json` 版本为 `0.74.0`。对照 DSH `dsh-v0.2.1-rc.2`，提交 `687f282`。这里的版本对应本次读取的源码，不代表用户环境已经安装该版本。

## 它负责什么

**dsh-context 是建立在 DSH 会话事件日志上的上下文观测插件，附带系统提示词前后缀配置。** 它把日志重放成可查询的状态，再用 React 显示当前组成、逐次请求趋势、压缩事件、文件活动及 Agent 关系。模型请求组装和压缩执行由 DSH 自身负责；插件消费这些操作留下的事件。[Host 入口][host]、[DSH 请求执行][agent]

本次判断：它的主要设计价值在于复用 DSH 的持久日志、投影缓存和官方计量，同时把概览、详情和原文分开传输。使用时需要区分三个层次：供应商报告的总量、按启发式分摊的类别，以及插件重建的历史内容。当前源码的历史还原存在两处已经用真实函数复现的问题，详见后文。

## 一条数据链，三个投影

插件通过 `cordis.patch.yml` 插入一条 `dsh-context` loader 配置。包的主入口加载 Host 端，`dsh.client` 元数据使 Web 客户端加载另一个 bundle。Host 强依赖 `sessionProjections`；HTTP 路由、系统提示词等扩展按服务可用情况延迟挂载。[包配置][package]、[Host 入口][host]

```mermaid
flowchart TD
    A[DSH 持久会话事件] -->|逐条 apply| B[dsh-context 三个投影]
    B -->|保存状态| C[DSH 投影缓存]
    B -->|推送轻量概览和版本号| D[Context / Fleet / Insights 界面]
    B -->|打开面板后读取详情| E[detail 接口]
    E --> D
    A -->|按事件序号读取原文| F[DSH session.page]
    F --> D
    G[DSH 官方 token-meter 投影] -->|占用、粗分类、累计用量| D
```

图中原文、详情和概览有不同的读取时机；每个会话列表项不需要携带整段聊天正文。

| 投影 | 保存的主要信息 | 消费位置 |
| --- | --- | --- |
| `contextTimeline` | 当前消息节点、分类 token、请求记录、变化事件、归档节点、文件操作、成本桶与耗时 | 当前组成、趋势、历史浏览、事件和文件活动 |
| `contextHeaders` | 各次请求配置变化时的工具名称、估算大小及插件归属 | 工具列表及历史请求的工具配置选择 |
| `contextActivity` | 按日累计的用量、请求、轮次、工具耗时与技能使用 | 跨会话 KPI、热力图、日期筛选 |

投影都采用 `init → apply(state, event) → wire.view(state)`。DSH 的注册表订阅 `session/event`，把每个提交的事件依次送入 reducer；状态引用没有变化时省略下游工作，变化时校验并发布 wire 值。缓存保存的是可重放的投影状态，持久日志仍是事实源。[timeline 定义][timeline]、[headers 定义][headers]、[activity 定义][activity]、[DSH 投影注册表][registry]

## 日志如何变成上下文状态

核心是 `src/host/fold.ts::applyTimeline()`。它维护两组不同的数据：一组描述现在还在上下文中的节点，另一组保存过去请求及事件的记录。

| 输入事件 | reducer 的主要动作 |
| --- | --- |
| `request/header` | 更新工具 schema 总估算、模型、provider、输出上限；模型变化时记一条事件 |
| `system/message` | 更新系统提示词节点和 token；系统提示词独立于普通消息分类 |
| `request/context` | 更新模型路线与上下文窗口容量 |
| `user/message`、`developer/message` | 根据来源加入用户、注入或技能类别，并维护人类输入次数等统计 |
| `tool/call`、`tool/result` | 按 `callId` 配对，补工具名称、错误、耗时和文件操作 |
| `assistant/message` | **先记录本次请求看到的上下文，再把本次回答加入当前上下文**；同时读取 usage |
| `compaction/summary`、`compaction/prune` | 记下待替换节点；由紧接着的 replacement 消息完成移除和加入 |
| `step/start`、`step/end` | 记录步骤耗时；活跃时长扣除审批和问答等待 |

“先快照、后加回答”是请求趋势成立的关键：第 N 次请求的输入不包含第 N 次响应，而当前上下文会包含这次响应，供下一次调用使用。[fold 的请求记录与事件处理][fold]

组成共七类：`system` 系统提示词、`tools` 工具定义、`user` 用户消息、`inject` 注入内容、`skill` 技能内容、`assistant` 助手消息、`tool` 工具结果。`tools` 与 `tool` 是不同成本。

分类依赖日志来源字段。普通 `user/message` 的 `source.kind` 不是 `user` 时通常属于注入；`developer/message` 进入注入类别；技能目录和技能调用单列。对于 `skill` 工具结果，还会识别 `<skill_content name="…">` 包装，把内容从 `tool` 转入 `skill`。[分类与技能识别][fold]、[来源判断][pricing]

## 压缩后如何回看历史

DSH 的日志是追加式的，当前模型输入由另一层有序 surface 决定。压缩会先记录 `compaction/summary`，再追加带 `surfaceOp: { op: 'replace', startSeq, endSeq }` 的摘要消息。官方 surface 用这条新消息替换原位置上的旧节点，原日志保留。[DSH 压缩提交][region]、[DSH surface][surface]

dsh-context 从当前列表移出被替换节点，减掉分类 token，并将旧节点放入 `archive`，写入移除时的序号 `gone`。事件面板中的压缩节省量被改写为“被移除估算 − 新摘要估算”，最小为零。

前端选择请求序号 `R` 时，从当前节点与 archive 中挑选当时仍存在的消息：

```text
节点产生于请求之前：node.seq < R
且尚未在请求前移除：node.gone 未定义，或 node.gone > R
```

工具配置选择 `R` 之前最近的 header。需要看正文时，再用节点序号调用 DSH 的 `session.page`，带 `throughSeq: seq` 和 `beforeSeq: seq + 1`，并在客户端缓存结果。[历史组装][assemble]、[按序号读取正文][history]

这能还原保留窗口内的大部分组成信息，但节点集合、模型输入顺序和历史系统提示词是不同问题；后面的实验表明，后两项尚有缺口。

## token 数怎么来

**面板没有为每段文本运行模型专用 tokenizer。** 估算、供应商 usage 和官方预测占用共同参与显示。

| 显示值 | 来源与含义 |
| --- | --- |
| 当前总占用 | 优先 `contextPressure.projectedTokens`，其次 `pressureTokens`，再回退到插件自己的锚点推算 |
| 系统、工具、消息粗分类 | 优先官方 `contextBreakdown`；它本身仍是启发式分类量 |
| 用户、注入、技能、助手、工具结果细分类 | 插件估算各类别比例，把官方消息总量按比例分下去 |
| 累计输入、缓存、输出用量 | 读取官方 `tokenUsage`；分类饼图把累计输入按组成比例分摊，输出桶直接使用报告值 |
| 费用 | 插件累计的 usage 桶乘 models.dev 价格，再按自身规则做时段和货币换算 |

官方 `projectedTokens` 的基本公式为：

```text
最近一次供应商报告的输入量
+ 当前 surface 的启发式总量
− 当时取样 surface 的启发式总量
```

因此，上次调用后的新增消息或压缩可以立即反映在占用条上；在下一次 usage 返回前，它仍属于预测值。插件直接使用该投影，以对齐 DSH 聊天输入框的占用环。[headline 优先级][headline]、[官方占用公式][pressure]

文本估算通常为 `ceil(text.length / 4) + 4`，每条普通消息再加 4 个 framing token；系统提示词合并内容后计价，没有每块的那一层附加量。工具总量按整个 schema 数组的 JSON 长度计价，逐工具价格另算，因此逐项和总数的 framing 口径并不完全相同。[估算函数][estimate]、[工具和消息计价][pricing]

图片另有基于尺寸的 DeepSeek 视觉估算；文件附件卡估算的是模型收到的文件句柄文本，不是文件字节数。Host 的事件折叠、附件卡和 DSH 按模型路线执行的最终附件计价并非同一条路径，不能把某个附件卡数字理解为实际请求的精确消耗。[图片估算][image]、[文件句柄估算][file]、[官方 route pricing][route]

**类别分摊只能说明大致组成，不能证明整个会话曾在某一类别上精确花费了多少。** 尤其累计用量按当前组成比例分摊时，组成在会话中途发生过显著变化，会影响这种归因。该分摊直接可见于 `officialParts()`、`anchoredParts()` 和 `billedParts()`。[分摊实现][categories]

费用也应作为分析值：代码读取 models.dev 价目，CNY 换算固定使用 `1 CNY = 0.15 USD`；DeepSeek 高低峰按北京时间工作日窗口计算，没有法定节假日表。这里描述的是源码规则，没有核验这些费率假设是否等于当天平台账单。[费率与货币][cost]、[时段划分][metering]

## 为什么不会把全部历史持续推给前端

`contextTimeline` 默认发布轻量 head：当前分类、统计、最后请求摘要和 `detailRev`。趋势请求、事件、消息节点、archive、文件操作等集合由 `/api/dsh-context/detail` 按需获取。若 Host 没有这条路由，才回退为 inline 数据。[wire 构造][wire]、[详情接口][detail]

已打开的会话直接读取注册表的 `stateOf`，无需再折叠一次。冷会话通过 `sessionQuery.observeSession(..., { projectionMode: 'none' })` 获取日志，从初始状态重放，每 1,000 个事件让出一次事件循环；最多缓存 4 个冷详情结果，并以持久层实例、会话 ID、revision 判定能否复用。

客户端按会话共享一个详情 store。收到更大的 `detailRev` 后，以默认 300ms 延迟合并刷新；同一会话的 Tab 和弹窗共用请求。没有订阅者后停止追踪，旧响应通过 revision/generation 规则避免覆盖更新的数据。[客户端详情 store][detail-client]

各冷读取入口共享 FIFO gate，每次只准一个读取开始；V8 堆使用量达到上限的三分之二时，该次读取进入无数据返回流程。跨会话 Insights 首次打开才触发历史回填，每个插件运行周期执行一轮，跳过已有可用缓存和 live 会话。[冷读控制][cold]、[回填][backfill]

默认保留边界如下。它们影响面板可展示历史，不会删除 DSH 原始日志。

| 对象 | 默认边界 |
| --- | --- |
| 请求历史 | 最近 300 个 turn runs，再用 1,500 条请求作硬上限 |
| 变化事件 | 400 条 |
| 输出给前端的当前消息 | 尾部 2,000 节点，额外保留更早的 live 注入与技能节点 |
| 已移除节点 archive | 400 条，并清理早于保留请求窗口的内容 |
| 文件操作 | 400 条 |
| 工具 header 历史 | 50 次配置快照 |
| 系统提示词 live 节点 | 8 个 |
| 每日账本 | 400 个日期键 |

`maxNodes` 只约束详情的普通节点输出；Host 的 live surface 仍完整保留，固定显示的注入和技能也可能令输出节点多于 2,000。超出历史覆盖范围时，客户端用 `missingLive`、`approximate` 等信息提示不完整。[保留配置][config]、[裁剪实现][state]、[输出节点选择][wire]

## 其他界面及真正的写入点

`Context` 标签页、右侧栏和 `/context` 弹窗复用同一套组件与会话数据。`/context` 是前端输入触发器：拦截选中或回车，打开 modal，返回 `handled`；不会为它调用模型，也不会把这条命令写入会话日志。[客户端入口][client]、[命令实现][command]

文件活动来自工具生命周期和参数解析，覆盖 `read`、`read_image`、`write`、`edit`、`grep`、`glob`、`str_replace_editor`，也处理 Code Mode 的嵌套 dispatch。它没有通过文件系统 watcher 观察所有磁盘变化；增删行主要从调用参数估算，读取窗口和搜索命中可利用结果元数据。[文件操作解析][file-ops]

Fleet 从会话 `parentId`、subagent 投影和团队记录构建 Agent 家族，按需读取委派说明、最新回复及 Agent 间消息。Insights 聚合会话及后代的每日账本，fork 的继承边界用于避免重复计入父会话已有支出。[Agent 关系][tree]、[Fleet 详情][fleet]、[跨会话聚合][overview]

会改变后续模型输入的功能是 `promptPrefix`、`promptSuffix`。Host 用 `systemPrompt.section()` 注册前后两个区段；读取 volatile 配置，因此编辑从下一模型 step 生效，无需重挂插件。`interpolate: false` 使用户文本按字面使用；DSH 负责把更新后的提示词记录进日志。[提示词注入][prompt]

此外，插件注册了 `agent/pre-step` 监听器，为缺少非空 ID 的消息补 `dshctx-<UUID>`，避免出现持久化后无法恢复的消息。故“所有行为完全只读”也不准确：除展示外，还有配置影响请求、消息 ID 修补，以及派生投影缓存的写入。[ID 修补][identity]

## 两处已经复现的还原问题

实验直接调用上述固定提交中的 `applyTimeline()`、`buildTimelineView()`、`assemble()`，并调用官方 DSH `foldSurface()` 作对照；通过 TypeScript 模块映射让插件使用该版本真实的 `deriveEventMessage()`，没有替换算法。实验只使用合成日志，在隔离目录执行，未安装插件或调用模型。

### 1. replacement 之后的展示顺序可能不等于模型顺序

输入当前为“系统提示词、旧消息 A、旧消息 B、保留消息 C”，随后用摘要 AB 替换 A、B。

| 场景 | DSH 官方普通消息顺序 | 插件内部 surface | 插件浏览器 |
| --- | --- | --- | --- |
| 直接 range replacement，摘要序号 4，C 序号 3 | `[4, 3]` | `[4, 3]` | `[3, 4]` |
| 带 `compaction/summary` 的 replacement，摘要序号 5，C 序号 3 | `[5, 3]` | `[3, 5]` | `[3, 5]` |

官方用 `splice` 把摘要放在原范围的位置。插件的 compaction claim 分支先删除旧节点，再把摘要 `push` 到末尾；即使直接 replacement 分支保住了顺序，前端 `assemble()` 也会按 `seq` 重新排序。日志产生顺序因此覆盖了模型输入顺序。[插件 claim 分支][fold]、[前端排序][assemble]、[官方原位替换][surface]

影响：Context Browser 及基于它的 DNA 排列不能保证与实际 prompt 顺序相同。这两个最小样例中，节点集合仍相同；不能由顺序错误进一步断言分类总数都错。根因来自展示状态的重建，不是 DSH 模型请求被插件重排。

### 2. 系统提示词原位更新后，旧请求可能丢失提示词入口

实验先在序号 0 写入 `old system`，序号 2 完成一次请求，再在序号 3 用 `new system` 替换序号 0。旧请求仍记录 `system = 7` 个估算 token；官方重放旧请求前缀能找到系统节点 0，但插件回看请求 2 时，`assemble().system` 返回 `null`。

原因是 system replacement 从 `systems` 删除旧节点，未像普通消息一样归档；`systemAt()` 只搜索仍存活的 systems。受支持的 V4 header 又不保存系统正文，因而没有可回退的历史系统记录。[系统更新分支][fold]、[历史系统选择][assemble]、[header 元数据][headers]

影响范围是发生原位系统提示词替换后的旧请求浏览。当前提示词仍可正常显示；没有证据表明该问题改变了旧请求本身。

这两项属于本次源码函数级复现；没有执行真实 Web 页面端到端验收，也没有运行上游完整测试矩阵。上游已有兼容矩阵和单元测试，不能据其存在推断这两个场景已覆盖。仓库要求的 `codegraph` 在本机不可用，本次改为直接阅读和搜索源码。

## 如果要借鉴实现

值得复用的是：以同一份持久事件为事实源，注册可增量计算的纯投影；概览主动推送，详情和原文按需读取；官方用量与类别估算明确区分；显示历史覆盖范围。

若要把它作为严格的请求审计器，需要额外解决两件事：保留并重放 surface 的**位置变化**，以及保留系统提示词等被替换对象的**历史版本**。图表样式不会解决这两个数据问题。本次只调研和验证，没有修改上游实现。

## 建议阅读顺序

先看 [Host 入口][host] 和 [timeline 定义][timeline]，再读 [fold][fold]、[wire][wire]、[详情读取][detail]，最后读 [客户端数据源][detail-client]、[assemble][assemble]、[headline][headline]。这条路径能串起数据从日志到界面的完整链路。

[package]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/package.json
[host]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/index.ts#L40
[client]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/client/index.ts
[timeline]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/timeline.ts#L298
[headers]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/headers.ts
[activity]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/activity.ts
[fold]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/fold.ts
[wire]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/foldWire.ts
[state]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/foldState.ts
[config]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/config.ts
[pricing]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/pricing.ts
[estimate]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/shared/estimate.ts
[image]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/shared/imageTokens.ts
[file]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/shared/fileTokens.ts
[headline]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/client/headline.ts
[categories]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/client/categories.ts
[cost]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/client/cost.ts
[metering]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/foldMetering.ts
[detail]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/detail.ts
[detail-client]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/client/timelineSource.ts
[cold]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/coldRead.ts
[backfill]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/backfill.ts
[assemble]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/client/assemble.ts#L31
[history]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/client/historyPage.ts#L235
[command]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/client/command.ts
[prompt]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/promptInjection.ts
[identity]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/stepIdentity.ts
[file-ops]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/shared/fileOps.ts
[tree]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/client/agentTree.ts
[fleet]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/host/fleet.ts
[overview]: https://github.com/bowenliang123/dsh-context/blob/14aa60d33e829eb6bbcc8bdcea9f97819b24caea/src/client/overview.ts
[registry]: https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/session/session-projection/src/index.ts#L658
[agent]: https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/core/agent-loop/src/agent.ts#L400
[surface]: https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/core/session/src/surface.ts#L563
[region]: https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/compaction/compaction-basic/src/region.ts#L491
[pressure]: https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/llm/token-meter/src/usage-projection.ts#L175
[route]: https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/llm/token-meter/src/route-pricing.ts
