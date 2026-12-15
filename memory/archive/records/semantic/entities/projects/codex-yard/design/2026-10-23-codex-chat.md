---
type: Research Report
title: Codex 基本对话体验拆解与 AGENTS 实施顺序
description: 以本机 Linux Codex 26.1013.40934 为主，核实输入、流式状态、消息渲染与历史滚动机制，并确定 Web 对话版的先行范围
tags: [codex, agents-workbench, reverse-engineering, streaming, ui, performance]
status: draft
sources:
  - id: owner-scope
    resource: conversation://codex/01a16172-42b5-7640-b643-e34ac114ad54
    author: human:tang-shaokun
  - id: installed-app-evidence
    resource: s3://lifekernel/data/wiki/agents-workbench/2026-10-23/codex-chat-evidence.tar.gz?versionId=80b3d474-1feb-41de-abd2-eada6397d081
    author: process:rea-and-static-inspection
  - id: app-server-docs
    resource: https://learn.chatgpt.com/docs/app-server
    author: OpenAI
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:15+08:00"
---

# Codex 基本对话体验拆解与 AGENTS 实施顺序

2026-10-23。产品目标与用户确认的顺序见 [AGENTS Web 工作台](/archive/records/semantic/entities/projects/agent-task-workbench.md)：新工作台管理自己创建的 Codex 会话，性能优先，使用已有浏览器；**先复刻基本对话体验，再设计任务 dashboard**。

本轮已完成本机安装包的核心静态拆解及 CLI 协议核对，确定发送、流式回复、工具活动、停止、补充输入、回答问题和历史恢复的先行范围。同日已实现真实客户端；接入现状与实际验收统一见[产品记录](/semantic/entities/projects/codex-yard/deployment-history-2026-10.md#当前成果官方界面与-typescript-宿主)，源码见[工作台 README](git://lifekernel/0e8ed4599044f4035d4ade2a9d0f90ae366d988c/projects/agents-workbench/README.md)。本文保留拆解证据与实施依据。

## 目标与证据范围

本机 Linux 已安装 Codex。桌面启动项名为 ChatGPT，实际包是 `/usr/lib/chatgpt/resources/app.asar`，其 `package.json` 声明 `openai-codex-electron`、产品名 `Codex`、版本 `26.1013.40934`、build `20770`。本报告以这份实际安装包为主。安装目录还存在此前标题栏调整的备份；本轮读取当前 `app.asar`，未对其做修改。

此前读取的 XiaoXin Windows 包为 MSIX `26.1016.8622.0`，包内版本 `26.1016.62342`、build `21477`，保留作版本参考。两份包的文件偏移和局部实现分别记录，使用时按目标版本查阅。

本轮使用 REA CLI `6.7.0`，完整证据、安装包快照、协议 schema 和定点阅读笔记归档在 [证据包](s3://lifekernel/data/wiki/agents-workbench/2026-10-23/codex-chat-evidence.tar.gz?versionId=80b3d474-1feb-41de-abd2-eada6397d081)。主证据 ID：

`ev_3d97f2d5c5dda4f0116a7ab1ef69674a3cb827d96ce67fb6229e0b8720918045`

REA 针对 `package.json`、`preload.js`、`conversation-turn-mutations-wKT0NopF.js` 和 `thread-bridge-913055d86be4.js` 分析，读取 70,356 字节文本，成功解析 3 个 JS 文件，无解析失败；16,350 个清点到的文件未纳入此次语义分析。另对输入、列表和 Markdown 所在 chunk 做定点静态阅读。REA 中 25 次 IPC 操作有 24 次使用未解析的动态通道表达式，因此本文只引用已定位的宿主边界，不推定完整 IPC 配对。

这些证据回答代码如何组织交互和渲染。用户当前偏好、功能开关、实际帧率、内存及端到端时延仍待运行观察。没有启动或重启原 App，也没有读取其私人会话及认证数据。

## 对话如何贯通

```mermaid
flowchart LR
    A[输入与操作] --> B[请求与回执]
    B --> C[Codex 执行]
    C --> D[文本、工具、提问与完成事件]
    D --> E[按 thread / turn / item 更新状态]
    E --> F[可见回合与消息块渲染]
    F --> G[滚动跟随或保留阅读位置]
    F --> A
```

AGENTS 沿用这一职责划分：浏览器负责输入、可见状态与渲染；小型本地服务转发双向请求与事件，并处理自身连接生命周期。本人随后明确优先复用运行中的 Codex，实际实现通过 Unix WebSocket 接入已有实例。浏览器通过工作台自己的服务通信。Electron 的窗口和 IPC 属于原 App 宿主层，Web 客户端建立自己的传输边界。

## 基本交互应做到什么

| 使用场景 | 包内静态实现与首版落点 |
| --- | --- |
| 编辑与发送 | 普通输入支持 Enter 发送、Shift+Enter 换行，检查输入法 composition 状态；首版覆盖中文选词、粘贴、多行、撤销与发送失败后的草稿恢复 |
| 执行中继续输入 | 运行状态与草稿状态共同决定输入区操作；首版提供当前回合补充与明确的停止入口，补充结果以服务端回执为准 |
| 停止 | 停止按钮触发中断，界面保留停止中状态并防重复；原 App 还实现 Escape 确认及输入控件的键盘边界，具体快捷键可跟随基本链路补齐 |
| 用户提问与审批 | 结构化请求有独立面板、请求 ID 和回复，不并入普通文本；首版能提交答案、接受或拒绝实际到达的审批，并反映请求已被解决 |
| 工具活动 | 工具过程、请求与最终回答分开呈现；首版使用可展开活动行，展示状态、参数摘要和输出 |
| 历史与恢复 | 按稳定 ID 对齐本地提交、服务端回执和历史快照；切换与恢复后保留状态，避免重复插入用户消息 |

完整队列编辑、重排、撤销、复杂富文本、语音与多端同步可以排在基本链路之后。运行中追加输入优先对接公开 `turn/steer`；如在工作台增加“下一回合排队”，应在基础执行与回执一致后实现。

## 性能机制与首版取舍

**流式更新按消息聚合。** 本地 `app-initial-a68277f60b93.js` 的 `item/agentMessage/delta` 分支以 thread、turn、item 和目标字段入队；帧队列合并同一目标的增量，再定点更新正文。状态发布携带变更 item 和历史实体范围。首版应把事件接收与 UI 刷新分开，避免每个 delta 都触发整页更新。

**完成事件与尾部文字有顺序。** `item/completed` 对正文先 flush，`turn/completed` 先 drain，再应用最终状态。首版必须覆盖“最后一段文字后紧接完成”“停止时仍有缓存增量”“切到后台后完成”三个场景。

**命令输出使用独立预算。** 包内展示聚合路径每 50 ms 合批，并默认保留末尾 20,000 字符、标明截断。这个上限描述该展示路径。AGENTS 应给大输出设可见预算，同时提供完整结果的访问办法，避免大段工具输出长期占满 DOM。

**历史只渲染附近的回合。** Codex 路径使用按 turn key 缓存高度的虚拟列表，测量动态内容高度并保留滚动锚点；历史还按较早 turn、turn 内 items 分层加载。首版采用稳定行身份、分页与可见窗口，历史增长时控制初次加载和 DOM 数量。

**Markdown 与高亮有自己的更新策略。** 包内渲染器复用已稳定的 token 前缀，只处理活动尾部；代码高亮懒加载，靠近视口再启用，并对流式刷新节流。首版先做到消息块隔离、增量更新和高亮延后；字符播放节奏、复杂回复预留空间按实测需要加入。

版本对照发现，本地 Markdown 的活动尾部仍可进入通用解析缓存，较新 Windows 包在该处显式禁用缓存；本地显示缓冲 wrapper 也未出现新版对应的页面可见性门控。两项差异均限定在具体函数。AGENTS 应明确活动尾部的缓存与后台刷新策略，尤其要测长时间输出后的内存变化。

**滚动由阅读意图决定。** 接近底部时跟随新增内容；用户上翻后保住当前位置，显示返回底部入口。插入旧历史、展开工具输出与代码块高度变化都应保持锚点。

原包中的 24 字符/帧、最多 drain 8 帧、50 ms 合批、120 ms 高亮节流等值记录的是具体版本。AGENTS 应先采用机制，再用自己的连续输出与长历史负载确定参数。

## 可复查的本地代码定位

以下 `@数字` 为原始文件中从 0 开始的 JavaScript UTF-16 字符偏移。压缩变量名仅用于定位此版本。完整链路及更多定位见归档内 `linux-data-findings.md`、`linux-ui-findings.md` 和 `linux-render-findings.md`。

| 结论 | 包内文件与定位 |
| --- | --- |
| Codex 页面进入虚拟列表 | `local-conversation-page-ba1c0d98e788.js` @4821 → `local-conversation-thread-a5549d2fbc3c.js` @13636；列表实际 JSX @274859 |
| Codex 输入与输入法保护 | `local-conversation-thread-a5549d2fbc3c.js` @190254；`app-initial-a68277f60b93.js` @13114185、@13116453 |
| 运行中提交、停止与提问 | `app-primary-f5ea123a0407.js` @1384917、@471349、@1435031；`pending-request-item-panel-87037fba4f9a.js` @69448、@83969 |
| 文本分类与帧队列 | `app-initial-a68277f60b93.js` @2454749；`Z9t` @2449485 |
| 定点正文更新 | 同文件 `applyFrameTextDeltas` @2459790 |
| 命令输出合批与尾部限制 | 同文件 @2457886；`U9t` @2448813 |
| 完成前刷新 | 同文件 `item/completed` @2470971；`turn/completed` @2489786 |
| 后台页面的调度处理 | 同文件 scheduler @3150811、@3151030 |
| 用户输入身份和历史对齐 | `.vite/build/conversation-turn-mutations-wKT0NopF.js` @31330、@33034 |
| Electron 宿主入口 | `.vite/build/preload.js` @1076、@2303；`electronBridge` 在文件末尾 |
| 虚拟列表布局 | `thread-virtualizer-e1964ca5c039.js`；可见范围、测量高度与滚动缓存见渲染笔记 |
| Markdown 稳定前缀与高亮节流 | `app-initial-a68277f60b93.js` @13863579、@13863660；`app-shared-61271c39e3c5.js` @4688750 |

本表中的 webview 文件均位于 `webview/assets/`。定点阅读确认了 Codex 的实际 import/JSX 路径；包内其他 ChatGPT 对话组件需各自追踪，不能凭组件同名套用结论。

## 公开接入协议已核对到哪一步

本机 `codex-cli 0.163.0` 已生成默认 JSON schema，没有启动模型回合。所需接口见下表；实际行为仍须通过第一条真实会话验证。[官方 App Server 文档](https://learn.chatgpt.com/docs/app-server)

| 用途 | 默认 schema 中的请求或通知 |
| --- | --- |
| 初始化与会话管理 | `initialize`、`thread/start`、`thread/list`、`thread/read`、`thread/resume`、`thread/turns/list` |
| 发言、追加与停止 | `turn/start`、`turn/steer`、`turn/interrupt` |
| 流式呈现与结束 | `turn/started`、`item/started`、`item/agentMessage/delta`、`item/commandExecution/outputDelta`、`item/completed`、`turn/completed` |
| 用户输入与审批 | `item/tool/requestUserInput`、`item/commandExecution/requestApproval`、`item/fileChange/requestApproval`、`serverRequest/resolved` |

默认 schema 含 `thread/queue/changed` 通知；完整队列请求的可用性需另外确认。官方文档仍将 app-server 命令及其 WebSocket 传输标为实验性。首版固定 CLI 版本，并用往返验证覆盖所用接口。

## 接下来交付的三个增量

1. **真实对话纵向闭环。** 选择一个可丢弃项目，由工作台创建会话；完成输入、发送、流式正文、工具活动、停止、错误和完成状态。验收是一条实际 Codex 往返，且发送失败保留草稿、停止后可继续。
2. **补齐日常对话。** 加入会话列表、切换和恢复、运行中补充、结构化提问与审批、Markdown/代码块、历史分页及滚动锚定。完成事件、重新连接和历史快照合并后，消息不重复、尾部内容完整。
3. **验证性能后进入调度。** 使用固定的长历史、长代码块、密集工具输出和多次切换样例，记录输入响应、长任务、内存与渲染节点变化；向上阅读时不被抢走位置，关闭会话后清理订阅及缓存。得到可日常使用的对话页后，再扩展 worker、生产者消费者队列、集中验收与 dashboard。

性能验收首先在同一机器、同一浏览器和固定数据下建立基线；发现卡顿时定位事件归并、Markdown、高亮或列表布局的具体开销。当前静态报告未给出实测性能数值。

现有原型可继续提供布局参考，正式客户端应围绕 thread/turn/item 和服务端请求建立状态。正式仓库与部署位置仍待后续确定；本轮研究材料随 LifeKernel 维护。
