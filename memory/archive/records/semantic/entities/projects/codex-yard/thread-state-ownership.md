---
type: Diagnostic
title: Yard 状态归属与后端复用
description: 后端状态归属、预热生命周期与重复项目；11月21日修复侧栏折叠漏看运行对话和长对话已读蓝点残留
tags: [codex-yard, app-server, state, sidebar]
status: stable
sources:
  - id: sidebar-visibility-request-20261121
    resource: conversation://codex/01a1fc1f-a12e-7d53-80d0-39b142969f12
    author: human:tang-shaokun
    title: 反馈侧栏五条限制漏看运行对话及点开完成对话后蓝点残留，要求保证稳定并批准实施
  - id: sidebar-visibility-fix-20261121
    resource: git://lifekernel/56a3b8ed/projects/codex-yard/docs/state-ownership.md
    author: agent:jarvis
    title: 已加载重要会话越过预览限制，同主机刷新代次和完成状态确认
  - id: sidebar-visibility-validation-20261121
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-visibility-20261121-56a3b8ed/source.json
    author: agent:jarvis
    title: 合并源码9d1c4f68在App与个人配置不可见时通过453项测试及页面和真实CLI验收
  - id: paginated-read-fix-20261121
    resource: git://lifekernel/690f01a4/projects/codex-yard/docs/state-ownership.md
    author: agent:jarvis
    title: 最新历史页可确认更早的未读轮次，失败允许重试，隐藏对话保留未读
  - id: paginated-read-validation-20261121
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-visibility-20261121-56a3b8ed/blue-badge/source.json
    author: agent:jarvis
    title: 长对话蓝点残留的修复前复现与干净源码验收记录
  - id: react-state-review-20261121
    resource: conversation://codex/01a1fbdd-1d32-7690-b752-b80e3d00d071
    author: human:tang-shaokun
    title: 要求复查后端维护对话状态及左侧排序，并反馈点开对话后运行圆圈消失
  - id: react-state-repair-20261121
    resource: git://lifekernel/c7825d6a/projects/codex-yard/docs/state-ownership.md
    author: agent:jarvis
    title: 新工作区补齐后端已读和最近活动投影、分页重排、手动顺序及带revision的阅读确认
  - id: react-state-cli-validation-20261121
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/mobile-notification-20261121/validation/mobile-notification-cli/result.json
    author: agent:jarvis
    title: CLI0.169.1双页面验证已读写回、外部已读与未读、刷新、后台完成及运行圆圈保留
  - id: request-20261118
    resource: conversation://codex/01a1ea9c-fb05-75c1-82ed-f54afe62821a
    author: human:tang-shaokun
    title: 本人要求复用app server、最近50条排序、尽力查全额外维护状态并全部改好部署
  - id: implementation-20261118
    resource: git://lifekernel/39947232/projects/codex-yard/docs/state-ownership.md
    author: agent:jarvis
    title: 共享状态迁移实现、完整存储归属清单与版本边界
  - id: standalone-validation-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/standalone-source.json
    author: agent:jarvis
    title: 干净源码归档及隐藏桌面App与个人配置后的独立验证
  - id: legacy-read-preflight-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/deployment/legacy-read-preflight.json
    author: agent:jarvis
    title: 正式数据121条本机遗留引用的定向只读预检
  - id: sidebar-cli-0156-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/standalone/sidebar-cli-0156/result.json
    author: agent:jarvis
    title: 真实CLI0.156在App不可见时的项目与侧栏迁移验证
  - id: final-cli-restart-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/standalone/final-39947232
    author: agent:jarvis
    title: 最终干净归档在CLI0.156与0.164重启后迁移有效历史及清理陈旧引用
  - id: deployment-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/deployment/deployment-result.json
    author: agent:jarvis
    title: 39947232正式部署、HTTP与HTTPS检查及daemon通知配置保留
  - id: production-ui-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/deployment/production-ui.json
    author: agent:jarvis
    title: 正式HTTPS页面渲染验证，页面异常和会话写入均为零
  - id: sidebar-drafts-request-20261118
    resource: conversation://codex/01a1ec3f-6ff0-7b02-94d6-5819b6bf5cbf
    author: human:tang-shaokun
    title: 反馈两个LifeKernel分组，并要求空白New chat在发送后更新为正式对话或保持隐藏
  - id: duplicate-project-diagnosis-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-drafts/diagnosis.json
    author: agent:jarvis
    title: 只读project/list及定向thread/list确认同目录的两条项目记录，第二条无普通或归档会话
  - id: sidebar-drafts-fix-20261118
    resource: git://lifekernel/30bef11b/projects/codex-yard/src/native/sidebar-state-renderer.ts
    author: agent:jarvis
    title: 在原版最近对话和摘要投影中过滤空白预热对话，首条消息仍沿用原身份
  - id: sidebar-drafts-validation-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-drafts/validation
    author: agent:jarvis
    title: 修复前复现与三种发送入口验收，以及隐藏App和个人配置后的独立CLI验证
  - id: official-prewarm-host-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-drafts/official-lifecycle/src-DsLVGakC.js
    author: agent:jarvis
    title: 从同版本官方App包读取的宿主模块，含预热可见性管理与通知路由
  - id: official-prewarm-probe-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-drafts/official-lifecycle/official-probe.json
    author: agent:jarvis
    title: 原样执行官方预热跟踪类的隔离探针，验证隐藏、发布、通知乱序与过期处理
  - id: prewarm-lifecycle-fix-20261118
    resource: git://lifekernel/0bd7e90b/projects/codex-yard/src/native/prewarmed-threads.ts
    author: agent:jarvis
    title: 按官方宿主生命周期跟踪预热ID、缓冲早到通知、首轮发布及安全清理
  - id: prewarm-lifecycle-validation-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/prewarm-lifecycle
    author: agent:jarvis
    title: 真实CLI双页面生命周期与清理、三种新建入口和干净归档独立验证
  - id: duplicate-removal-request-20261119
    resource: conversation://codex/01a1f23b-fe23-7f90-872a-1cec614b7d90
    author: human:tang-shaokun
    title: 反馈两个LifeKernel且空项目无法移除，截图显示Failed to remove LifeKernel
  - id: duplicate-removal-production-20261119
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/duplicate-project-removal-20261119/after.json
    author: agent:jarvis
    title: 原生项目删除后的目录复查与既有普通、归档会话归属保留
  - id: duplicate-removal-fix-20261119
    resource: git://lifekernel/7d720f4e/projects/codex-yard/src/native/browser-projects.ts
    author: agent:jarvis
    title: 接通本机项目服务，按身份处理同目录项目并兼容撤销后的原生ID别名
  - id: duplicate-removal-validation-20261119
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/duplicate-project-removal-20261119/validation.json
    author: agent:jarvis
    title: 干净源码在App及个人配置不可见时通过353项测试、真实CLI与固定界面验收
generated:
  by: agent:jarvis
  at: "2026-12-15T20:27:20+08:00"
---

# Yard 状态归属与后端复用

2026-11-18，本人要求项目会话列表把“已完成且未读”和“进行中”前置，保留最新时间排序；随后要求复用 app server、尽力查全 Yard 额外维护的状态，并明确要求全部实现后重新部署。本人提出只对最近 50 条排序以兼顾实用。Jarvis按此保留普通首屏上限和原分页，对已加载结果组合排序。

时间排序下按“非运行中的未读、进行中、其余”分三档，档内最近活动时间倒序；第一、二档先后是本轮实现选择。首批请求保持 `limit:50, sortKey:recency_at, useStateDbOnly:true`；范围外的旧会话在加载后参与。置顶、自定义分组和显式手动排列保留各自顺序。旧引用迁移与 section 成员校准使用定向查询，普通列表没有新增全历史扫描。

CLI `thread/list` 单次接受一个排序键：`created_at`、`updated_at`、`recency_at`、`section_position`，方向为 `asc/desc`；位置排序要求指定 section。状态优先级在 Yard 的已加载结果上组合。未读复用 `thread/list.readStates`、`thread/read.readState` 和 `thread/readState/changed`，阅读与手动标记携带 `expectedRevision`；旧浏览器未读集合清除，不导入后端。

实现已覆盖项目目录和会话归属、置顶与组内位置、自定义分组、普通待发队列、PR 附件主体、定时任务在线结果与收件箱动作、远端摘要、权限派生缓存、MCP 目录和 Statsig 遗留缓存。不再重复持久化与项目根目录或已有会话路径相同的路径提示。完整字段、写入口与剩余独立职责统一维护在[状态归属清单](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/state-ownership.md)，覆盖自有持久化入口、固定界面86个导出全局键和相关动态族。

支持的后端保存共享事实，Yard 保存浏览器内存投影。尚未确认的迁移输入保留到后端确认及本地收缩保存成功；请求结果未知时不自动重发写入。SSH 配置、跨主机导航与排列、显式草稿和权限意图、调度领取与恢复关联、Web Push、访问设备身份等继续由各自宿主保存。定时任务保留离线或会话删除后的最后观察快照，以及后端整会话回执无法表达的独立轮次复核意图。

项目、归属、置顶和分组通过真实 CLI `0.156.0`、`0.164.0` 验证；已读回执需要 `0.164.0` 协议。正式主机核对发现 `0.147.0` 缺少项目接口及分组外观、`0.144.6` 还缺少分组接口。这些旧 SSH 主机保留可编辑的 Yard 侧栏状态，升级后端后再迁移；本轮没有升级各主机全局 CLI。混合组只持久保存旧主机成员及必要关联，已确认的原生成员从后端恢复。新建会话在目标主机连接后解析原生项目 ID，旧后端省略原生 projectId 并保存兼容归属。

隔离验证使用脚本模型服务、真实独立 CLI、可丢弃数据和 Chromium，覆盖未读跨页面及外部客户端同步、队列与附件迁移、项目归属、分组命令、位置、撤销、刷新及服务重启。前端来源 `96ddd20f` 的干净归档在 App 安装和个人配置遮蔽后通过类型检查、329项测试及七组运行验证，页面异常为0；旧版分组9项、原生分组10项均通过。

首轮正式切换发现已不存在的历史会话返回 `thread not loaded`，新进程启动失败后自动恢复旧服务，Codex daemon 保持运行。随后定向读取全部121条本机遗留引用：119条可读、2条对应精确错误、无其他错误。修复限定在遗留读取阶段识别该缺失响应；写入错误继续保留输入并报错。追加真实CLI重启验收已通过：0.156、0.164重启后均为0条已加载会话，有效历史仍可读取并迁移，陈旧ID没有写入请求，普通首屏仍为50条。最终源码39947232的干净归档重新通过类型检查及331项测试；前端源码与前述七组界面验收相同。

状态迁移这轮部署采用源码 `39947232`，当次Web进程PID 2055976；CLI daemon PID 1870678保持运行。HTTP与正式HTTPS共20项入口和资源检查通过，通知密钥、订阅及设备偏好保留，两条原有端口转发规则继续保持停止状态。正式HTTPS页面显示23条侧栏行，约5.92秒后出现完整工作区；页面异常0、验证过程中会话创建、发送和已读写入均为0。这次页面测量用于功能验收，未作为启动性能对照实验。

正式远端复查完成：0.156与0.165主机均成功连接并完成迁移。`native-state.json`中的旧本机项目、会话归属和置顶记录均为0；远端项目剩1项，属于缺少项目API的0.147主机`hhu-lab-3090-tsk`，继续使用已验收的兼容路径。其余共享事实由app server保存，服务健康检查connected=true、pendingRequests=0、scheduler.inFlight=0。

## React工作区接线复核（2026-11-21）

本人要求确认新版仍由后端维护对话状态，并复查左侧排序。源码与真实CLI `0.169.1`核对后，项目、会话历史、运行状态、未读、置顶及普通待发队列继续使用原生后端接口。新React入口漏掉了已读回执、未读与最近活动字段、项目内手动顺序的部分投影；本轮在既有读取与内存投影上补齐，没有增加浏览器持久化的会话事实。旧浏览器未读集合在统一状态收敛入口清除。[^react-state-review-20261121][^react-state-repair-20261121]

时间排序继续采用本页既定的“已完成未读、进行中、其余”，档内按后端最近活动时间倒序，后续分页加入同一排序；首屏仍为50条，置顶及手动顺序保留。阅读确认要求页面可见、有焦点、滚动到底部且未读目标已渲染，携带本次读取的`expectedRevision`写回后端，避免并发新消息被误标为已读。点击后圆圈消失另有触摸悬停隐藏样式的原因；修复已随`43f018e0`部署正式8765，见[交互修复与上线记录](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md)。[^react-state-repair-20261121]

真实CLI双页面验收通过：点开会话写回已读，另一页面同步重排；外部标记未读和已读均同步并在刷新后保留；后台完成产生共享未读；打开和刷新运行会话保留圆圈。验证使用独立脚本模型服务和可丢弃数据，桌面App与个人配置不可见。旧SSH后端仍按上文的版本能力边界使用已有兼容路径，本轮没有升级远端CLI。[^react-state-cli-validation-20261121]

### 侧栏五条折叠与刷新（2026-11-21）

本人反馈项目超过五个对话时，运行中的对话可能被 Show more 隐藏，并要求实现时保证稳定，随后批准修改。实现提交 `56a3b8ed` 保留原有置顶、分组和手动排序，显示项目原前五条或 Recents 原前二十条，加上已加载的运行中、未读、待输入／授权和当前打开的普通会话，按 ID 去重。手动收起后显示已加载范围的活动数量；原有展开额度和游标分页继续使用。[^sidebar-visibility-request-20261121][^sidebar-visibility-fix-20261121]

状态继续由 app server 维护。运行、已读回执和待处理请求的通知让同主机旧查询失效；完成通知先保留原行，刷新时对普通列表中受影响的 ID 读取一次 metadata，同时确认状态和回执，失败时保留最后成功行并提示待同步。页面内存只增加待确认 ID 与查询代次；隐藏、归档和已加载范围仍由普通列表决定。本轮没有增加全量活跃任务扫描。

同步最新 `main` 后，源码 `9d1c4f68` 的干净模块归档在桌面 App 安装和个人 Codex 配置不可见时，通过离线安装、类型检查和 453 项测试。React 侧栏通过九组检查，覆盖手动排序后方的重要会话、收起计数、实时非阻塞输入请求、旧列表和 metadata 延迟、读取失败后重试、双页同步、归档、分页及断线后打开会话重新连接。真实独立 CLI `0.169.1` 的 React 已读生命周期通过六组检查，固定 UI `26.1013.40934` 的侧栏回归通过十二组、会话历史与流式发送通过七组；页面异常为零。记录完成时，正式服务尚未更新。[^sidebar-visibility-validation-20261121]

随后合入同期原生设置与定时任务页面改动，合并提交 `48bd4cf3` 在侧栏入口同时保留页面导航状态和同步提示。该提交的干净工作树在相同 App／个人配置遮蔽环境下，再次通过 453 项测试、九组侧栏检查、六组真实 CLI 已读检查及八组原生页面检查；页面异常为零，正式服务仍未更新。验证来源和两轮结果统一保存在同一证据入口。[^sidebar-visibility-validation-20261121]

### 点开完成对话后蓝点残留（2026-11-21）

本人随后补充：点击已完成的对话进入后，小蓝色未读标记没有消失。隔离复现确认：对话有六轮、首屏只取最新两轮，最早未读轮次在更早历史页时，旧代码因该轮次不在当前渲染列表而跳过已读确认。[^sidebar-visibility-request-20261121][^paginated-read-validation-20261121]

修复 `690f01a4` 在最新内容已显示、页面有焦点且滚动到底部时确认已读，允许最早未读轮次位于更早分页。首次历史请求先读取回执，再读取最新内容，写回携带该回执的 `expectedRevision`；之后到达的新活动由后端版本校验保留。请求失败释放本页的尝试标记，恢复焦点或历史刷新后重试。对话保留在设置页背后时不确认，重新显示后再确认。[^paginated-read-fix-20261121]

该提交的干净模块归档在桌面 App 和个人 Codex 配置不可见时，通过离线安装、类型检查、454 项测试、12 组侧栏检查、6 组真实 CLI 已读检查及 8 组原生页面检查，页面异常为零。真实 CLI `0.169.1` 用四轮对话验证：最早未读轮次位于首屏两轮之外，点开后后端及另一页面同步已读。侧栏检查另覆盖确认失败后重试，以及设置页背后收到回复仍保留蓝点、返回后清除。该轮完成时，正式服务尚未更新。[^paginated-read-validation-20261121]

## 侧栏重复项目与空白对话（2026-11-18）

本人反馈侧栏出现两个 LifeKernel，并说明新对话发送消息后，原来的 New chat 应更新成正式对话，或从空白阶段就保持隐藏。

正式 CLI `0.164.0` 的只读查询确认：后端已有两个名称和根目录完全相同的项目，ID 分别以 `bf8a87b8`、`01a12bdf` 开头；创建时间均早于本次迁移。普通与归档会话均关联前者，后者两类查询都返回空。Yard 改用后端项目目录后，两条旧记录一起显示。11月18日保留两条登记；空记录于11月19日移除，见下文。

空白 New chat 来自 `thread/started` 对预热对话的通知。Yard把该通知转给固定界面后，界面会将其加入最近对话；即使发送另建了正式对话，空白记录仍留在页面内存中。首轮采用本人接受的“空白时隐藏”方案：保留预热状态，只在存在标题、历史预览、轮次或运行状态时显示。若预热被复用，同一会话ID随首条乐观消息显示；另建正式对话时，未使用的预热继续隐藏。过滤同时覆盖最近对话与摘要投影。

修复提交为 `30bef11b`，类型检查和332项测试通过。修复前的隔离界面能复现一条空预热分别出现在项目与最近列表；修复后的项目内新建、全局新建、Ctrl+Enter后台发送均通过。隐藏桌面App与个人Codex配置后，独立 CLI `0.169.1`、脚本模型服务与固定UI `26.1013.40934` 的真实创建和首条消息验收通过，页面异常为0。同一提交的干净模块归档也在App和个人配置不可见时通过离线安装、构建、类型检查与332项测试。该轮验收完成时，正式服务尚未部署此提交。

本人随后追问空白判定是否优雅，以及官方有无更合适的实现。10:33对照相同版本 `26.1013.40934` 的官方已安装包，确认宿主已有明确的预热生命周期处理。`thread-prewarm-start` 经 `handlePrewarmThreadStart` 给请求标记预热；成功响应的ID交给宿主跟踪类 `KL`，初始 `visible:false`。该类过滤这些ID的 `thread/list` 记录，并拦截原始 `thread/started`；发送该ID的 `turn/start` 时，宿主调用 `publishThreadStarted`，发布同一ID一次。未使用预热有过期清理。渲染端也已有按配置核对、消费与丢弃预热的机制。

Yard的 `server.ts` 将 `thread-prewarm-start` 与普通 `mcp-request` 合并处理，丢掉了这段宿主语义；这是此前诊断漏查的适配缺口。原样提取官方类的隔离探针验证了按ID隐藏、发布一次和过期处理。本人随后要求按这套方案修改，现已补齐宿主生命周期，移除 `30bef11b` 的标题、预览、轮次和运行状态显示判定。

实现由 `PrewarmedThreads` 按主机和专用预热通道返回的ID管理，只保存在内存。预热创建通知、普通列表、启动列表和原生侧栏投影统一隐藏这些ID；普通空对话和手动命名为New chat的对话正常显示。首次 `turn/start` 向连接该主机的页面发布同一ID一次，外部首轮通知也能使其显示。真实CLI会在其他连接上先通知创建、后返回创建响应；宿主因此在预热请求期间暂存该主机的创建通知，拿到ID后拦截预热对话的创建通知并放行其他对话的创建通知，请求失败也会释放无关通知。

未使用预热10分钟后清理，显式丢弃复用同一校验。删除前读取运行状态和分页或旧式历史；CLI `0.169.1` 对未落盘预热明确返回“首条用户消息前历史不可用”，实现按对应ID、错误码和完整响应精确识别为空历史，其他读取失败保留数据。校验期间开始首轮发送会阻止删除。宿主关闭只清运行内存和计时器，已使用的对话继续由后端保存。

实现提交为 `251532f3`，真实CLI清理兼容修正为 `0bd7e90b`。类型检查和339项测试通过，覆盖通知与响应两种顺序、跨页面唯一发布、使用中的清理竞态及读取错误保留。App安装和个人配置不可见时，真实独立CLI `0.169.1` 验证双页面隐藏、首次发送同ID各发布一次、正式列表可见、未使用预热删除及已使用对话保留；固定UI `26.1013.40934` 的项目内新建、全局新建和Ctrl+Enter后台发送均通过，页面异常为0。同一最终源码 `0bd7e90b` 的干净归档在App和个人配置不可见时通过离线安装、构建、类型检查、339项测试及上述三种固定UI入口验证。该轮验收完成时，修复尚未部署到正式服务。

### 空项目移除与按钮适配（2026-11-19）

本人再次反馈两个LifeKernel，截图中的移除确认框提示`Failed to remove LifeKernel`。当前CLI `0.169.1`复查确认仍是上述两条历史登记：常用项目有129条普通会话和11条归档会话，另一条两类均为空。执行前保存项目记录，再次确认目标为空后，通过正式Yard的原生`project/delete`移除了`01a12bdf`记录。删除后的目录只剩常用LifeKernel；原有140条会话全部保留，并仍归属原项目。文件目录未改动，未调用会话删除接口，正式服务及共享daemon均未重启。

按钮失败来自Yard缺少原版界面调用的`projects`宿主服务。本次接通本机项目操作，复用已有项目目录和会话归属接口；删除失败会恢复此前调整的归属。项目会话查询覆盖普通和归档记录。撤销恢复按项目身份创建独立记录，目录相同的其他项目继续保留；排序在解析原ID与恢复后原生ID的别名后去重，避免把项目移到自己之前。

修复提交为`7d720f4e`。同一模块树的干净Git源码归档，在桌面App与个人Codex配置不可见时通过离线安装、构建、类型检查和353项测试。真实CLI `0.169.1`通过6项侧栏检查，包括同目录空项目的删除、恢复、再次删除及重启后的保留；固定UI `26.1013.40934`通过11项检查，覆盖确认框删除、撤销、重做、刷新和相邻项目会话保留，页面异常为0。空项目在线清理已经生效；按钮修复已随本次[Hooks修复部署](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md)上线。
