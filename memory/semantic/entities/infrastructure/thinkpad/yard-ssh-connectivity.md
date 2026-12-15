---
type: Investigation
title: ThinkPad Yard 与 SSH 间歇连接失败
description: 2026年11月25日确认OOM触发SSH重启；页面订阅回收已部署，关闭持有正式后端订阅的8766旧验证实例后，38个空闲子会话全部卸载
tags: [thinkpad, yard, ssh, tailscale, oom]
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-25T21:40:21+08:00
sources:
  - id: connection-diagnosis
    resource: command://local/2026-11-25-yard-ssh-tailscale-diagnosis
    author: agent:jarvis
    title: ThinkPad系统日志、进程资源组、Tailscale状态及从小新回连的只读核查
  - id: connection-report
    resource: conversation://lifekernel/2026-11-25-yard-ssh-connectivity
    author: human:tang-shaokun
    title: 本人反馈最近反复无法连接Yard和SSH，并确认方向为小新到ThinkPad
  - id: root-cause-verification
    resource: command://local/2026-11-25-yard-ssh-root-cause-verification
    author: agent:jarvis
    title: 运行源码对照、会话状态聚合、同版本后端隔离回收试验、内核OOM进程表及中继启动参数核查
  - id: upstream-app-lifecycle
    resource: https://persistent.oaistatic.com/codex-app-prod/linux/arch/26.1013.40934/x86_64/chatgpt-bin-26.1013.40934-1-x86_64.pkg.tar.zst
    author: organization:openai
    title: 本地保留的Codex App 26.1013.40934原始打包代码中的空闲订阅回收实现
  - id: memory-pressure-recheck
    resource: command://local/2026-11-25-thinkpad-memory-pressure-1652
    author: agent:jarvis
    title: 16时52分后复查进程PSS、交换空间、子工具运行时长及16时47至51分内核OOM记录
  - id: idle-subscription-implementation
    resource: command://local/2026-11-25-yard-idle-subscriptions-validation
    author: agent:jarvis
    title: 订阅回收实现8c2859f0、全量560项测试、浏览器时钟检查及Codex0.169.1双客户端真实验证
  - id: idle-subscription-deployment
    resource: command://local/2026-11-25-yard-idle-subscriptions-deployment
    author: agent:jarvis
    title: f25442fb部署结果、双入口资源核对、候选页面验证、oomd会话退出日志及sudo恢复用户服务
  - id: live-reclamation-followup
    resource: command://local/2026-11-25-yard-live-reclamation-followup
    author: agent:jarvis
    title: 42个加载会话的来源分类、38个空闲子智能体、默认60秒卸载试验及旧子会话取消订阅后95秒仍驻留
  - id: legacy-subscriber-reclamation
    resource: command://local/2026-11-25-yard-legacy-subscriber-reclamation
    author: agent:jarvis
    title: 8766旧实例现存连接取消订阅验证、本人授权关闭、加载数42降至4及正式入口健康检查
---

# ThinkPad Yard 与 SSH 间歇连接失败

2026-11-25，汤少坤反馈最近反复连不上 Yard，SSH 也失败，并确认连接方向为小新 → ThinkPad 的 Yard／DT-Home。设备与账号入口见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。诊断后已按原版 App 的策略实现 Yard 空闲订阅回收，合入本地 `main`，并于 20:43 按本人“部署”的指令更新 ThinkPad 实例。随后定位到连接正式后端的 8766 旧验证实例，21:29 按本人指令关闭；21:32 确认 38 个空闲子会话全部卸载，加载总数从 42 降至 4。SSH、中继和 Tailscale 配置保持原样；本次构建引发的桌面退出及恢复情况见下方。

## 已确认的主要故障机制

ThinkPad 多次发生全机内存耗尽，OOM 事件随后触发 `ssh.service` 停止和自动重启，能够解释 SSH 短时不可登录。发生内存争用时，Yard 同机运行，也受到主机停顿影响；15:27:56 的 Tailscale 代理日志还记录了 Yard 本地上游连接重置。

- 主机可见物理内存约 7.4 GiB，交换空间 2 GiB；本次多轮采样交换空间持续接近 100%。15:30 负载为 `17.55 / 51.34 / 35.61`，15:30 后内存 PSI 的 300 秒 `full` 为 31.91%。15:36 资源压力已经回落，可用内存约 2.5 GiB，交换空间仍满。
- 可检索的 SSH 服务日志中，11 月 18 日有 2 次、23 日有 1 次、25 日有至少 7 次 `Failed with result 'oom-kill'`。25 日包括 14:10:00、14:38:18、14:38:28、14:38:45、14:53:31、14:59:20、15:12:38；当日部分时段日志存在积压与 watchdog，计数按实际检索结果保留。
- `/etc/ssh/sshd_config:85` 为 `UsePAM no`。Yard、常驻 Codex 后端及由它们启动的浏览器和工具进程都实际位于 `/system.slice/ssh.service`，没有通过 PAM 会话管理进入独立登录会话资源组。SSH 服务的 `OOMPolicy=stop`、`Restart=on-failure`，该组内存峰值为 6,895,869,952 字节，约 6.42 GiB。
- 15:12:38，内核明确记录 `chrome` 被 OOM 杀掉，`task_memcg=/system.slice/ssh.service`；同秒 `ssh.service` 记录 OOM 失败，15:12:40 重新监听 22 端口。服务策略对组内 OOM 的处理与 [systemd 官方说明](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html#OOMPolicy=)一致。
- `ssh.service` 还使用 `KillMode=process`；业务子进程能跨 SSH 主进程重启继续存活，需要按所属后端管理其生命周期。

## 资源滞留与已确认的故障传播

已确认的故障传播为：**长期加载会话及工具抬高资源基线 → 构建、搜索等内存高峰触发全机 OOM → 业务与 SSH 共用的资源组触发 `OOMPolicy=stop` → SSH 重启，Yard 同时受内存停顿和连接重置影响。** 页面切换缺少取消订阅已核实并修复。21:11 按会话 `source` 复查发现，主要驻留对象为 38 个后台子智能体；此前将这批驻留主要归因于页面订阅，诊断范围不完整。进一步在 8766 旧验证实例的现存控制连接上确认了旧子会话订阅：即使没有页面用户，这个实例仍连接正式后端，阻止该样本进入无订阅回收条件。样本取消订阅并关闭旧实例后，38 个空闲子会话全部卸载，详见后文。各轮 OOM 的占用组成有所不同。

### 诊断时 Yard 对话切换缺少后端取消订阅

运行实例 PID 1342187 的工作目录为 `projects/codex-yard/.local/hook-stats-parity-20261125/deployment/next-source`，核对过的会话、流、传输及服务端相关源码与项目源码一致。

- [`conversation.tsx`](../../../projects/agent-yard/src/workspace/conversation.tsx) 进入对话时调用 `stream.resume(resumeThread)`；[`host.ts`](../../../projects/agent-yard/src/workspace/host.ts) 的 `resumeThread` 发送 `thread/resume`，为当前连接订阅该会话。
- 对话组件清理时调用的 `unsubscribe()` 是 `onConversationHistoryChanged` 返回的本地事件取消函数；[`turn-stream.ts`](../../../projects/agent-yard/src/workspace/turn-stream.ts) 的 `disconnect()` 只移除浏览器消息监听并取消动画帧。此处缺少 `thread/unsubscribe`，切换到其他对话后，原会话的后端订阅继续存在。
- 项目中另有切换模型供应商时的取消订阅逻辑；该分支与页面切换清理分开，且当前后端版本会拒绝跨供应商原地切换。浏览器 WebSocket 真正关闭时服务端会关闭对应 Codex 连接，浏览器内切换对话继续复用连接。
- 只读统计一轮得到后端加载 43 个会话，其中 38 个为空闲，26 个空闲会话超过 24 小时未更新。统计只保留数量与状态，没有保存会话 ID、名称或正文。`mcp_connection_sharing=false`、`mcp_lazy_stdio_startup=false`，会话工具连接的保留会增加资源占用。

按 [OpenAI 官方协议](https://developers.openai.com/codex/app-server)，`thread/unsubscribe` 释放当前连接的订阅；最后一个订阅者离开后，空闲会话可经后端回收流程卸载，活跃任务按后端生命周期处理。正式运行的卸载等待参数未修改，未以新版文档的默认等待值替代本机版本行为。

**隔离验证：** 使用正在运行的同一个 Codex 0.169.1 可执行文件，在临时 `CODEX_HOME` 启动独立后端、两个临时会话及最小 MCP 探针。仅试验配置将 `thread_unload_delay_secs` 设为 `0`，通过第二连接观察数量。没有发起模型请求，没有修改实际会话、正式配置或业务进程；完成后终止试验后端并清理临时目录。

| 试验动作 | 后端加载会话数 | 存活 MCP 探针进程数 |
| --- | --- | --- |
| 同一客户端建立两个会话，保留订阅 | 2 | 2 |
| 对第一个空闲会话发送 `thread/unsubscribe`，返回 `unsubscribed` | 1 | 1 |
| 关闭该客户端连接 | 0 | 0 |

源码中的清理缺口与同版本后端的回收结果共同确认了可修复的资源滞留机制。既有每个工具进程与具体空闲会话的对应关系未逐一映射。

### 原版 App 的两层回收策略

16:09 继续核对[原始 App 快照](../../../projects/agent-yard/vendor/codex-app/README.md)，版本为 **26.1013.40934**。[打包代码](../../../projects/agent-yard/vendor/codex-app/26.1013.40934/webview/assets/app-initial-a68277f60b93.js)第 1776 行的 `O9t` 类负责空闲订阅回收，第 1830 行创建该管理器并将对话视图的引用计数变化接入。以下来自对原始 JavaScript 的定向静态查阅；本轮未执行原版 App 的交互场景，未将该快照的参数外推到其他版本。

- **订阅层：** `thread/resume` 等操作建立当前客户端连接与会话的实时事件订阅；`thread/unsubscribe` 移除这一连接的订阅。正常持久对话的磁盘历史保留，再次打开可重新加载。任务执行状态与订阅关系分别管理。
- **App 客户端层：** 无活跃视图、没有其他跟随窗口依赖、由本窗口持有事件流的可回收会话进入空闲跟踪。普通空闲候选最多保留 **10 个**（`D9t=10`），超过时按最早进入空闲的顺序取消订阅；候选空闲达到 **3 小时**（`T9t=108e5` 毫秒）也取消订阅。正在运行、存在未完成发送等需要保留的会话被排除。取消失败约 **15 秒**后重试。取消成功会将本地状态改为 `needs_resume`，并在符合条件时释放前端历史缓存。
- **后端层：** 最后一个连接取消订阅或断开后，后端结合空闲状态和等待间隔自动卸载内存中的会话运行实例，回收会话所属工具资源。若还有订阅者或仍处于活跃状态，则继续保留。[当前在线文档](https://learn.chatgpt.com/docs/app-server#unsubscribe-from-a-loaded-thread)写明默认等待 **60 秒**，支持 `thread_unload_delay_secs`。最初的隔离试验使用显式 `0`；21:00 追加同一 0.169.1 可执行文件的默认参数试验，临时空闲会话取消订阅后 **60.151 秒**卸载，正式配置未修改。

据此确定修复采用**有数量上限、有超时、保护活跃任务与其他客户端的空闲订阅回收**。诊断时 Yard 缺少这套空闲退出路径，持续存在的订阅会阻止后端进入无订阅回收条件。现已完成的实现与验证见下方。

### 资源基线与触发 OOM 的突发负载

15:33 左右的进程快照中，SSH 资源组内 69 个 `MainThread` 进程合计约 1,805 MiB RSS、1,021 MiB swap；5 个 Codex 进程约 524 MiB RSS；13 个 Chrome 进程约 567 MiB RSS。RustFS 当时约 1,368 MiB RSS，也在当天多次被 OOM 杀掉后重新运行。RSS 汇总包含共享页，不作为全机独占内存的精确加总。

其中 43 个 MCP 工具进程仍引用 11 月 18—25 日不同的 Yard 部署快照，父进程均为同一常驻 Codex 后端（当时 PID 2220244，11 月 18 日启动）。15:45 左右这批进程合计约 860.7 MiB RSS、704.6 MiB swap，最老进程已运行约 146 小时。其时间跨度与长期加载会话共同说明基线资源持续保留；本轮保留全部业务进程。

内核 OOM 进程表进一步给出实际触发负载：

| 时间 | OOM 时的占用证据 |
| --- | --- |
| 11 月 18 日 01:04 | 三个 `esbuild` 分别约 528、398、294 MiB RSS；RustFS 约 1,178 MiB，另有多个 Node 进程 |
| 11 月 25 日 14:10 | 构建／测试期间两个 Node `MainThread` 分别约 473、910 MiB RSS，合计约 1.35 GiB；相邻进程表可见 `npm test`、`npm run build:h` 与 `esbuild` |
| 11 月 25 日 14:38 | 同一 `rg` 进程在连续 OOM 快照中从约 1,594 MiB 增至 1,887 MiB RSS，约 1.84 GiB；期间 Chrome 与桌面进程接连被杀 |
| 11 月 25 日 16:47—16:51 | 同一 `esbuild`（PID 1367107）在 OOM 表中从约 1,356 MiB 增长到 3,056 MiB RSS；16:49 多个 Chrome 与 RustFS 被杀，16:51:25 该 `esbuild` 被杀，SSH 同秒记录 OOM 失败并重启 |

退出进程的完整历史命令行未保留，本次没有将具体搜索参数或任务归属写成确定事实。上述负载叠加当时的常驻占用、7.4 GiB 物理内存与已满的 2 GiB swap，形成反复 OOM 的条件。当前 `npm test` 已限制 `--test-concurrency=2`，构建的一部分也有 Node 堆限制；多个任务合计占用仍缺少统一内存预算。实际共用的 `ssh.service` 资源组 `MemoryHigh`、`MemoryMax`、`MemorySwapMax` 均为 `infinity`，OOM 会向整台主机扩散。

16:52 后复查时，可用内存先回升到约 2.3 GiB，后续一轮约 2.0 GiB，2 GiB swap 仍满。按 `/proc/*/smaps_rollup` 的 PSS 分摊共享页后，一轮采样中 RustFS 约 922 MiB、Codex 后端及 CLI 合计 657 MiB、Chrome 合计 572 MiB、KDE 核心 532 MiB。进一步核对常驻 Codex 的直接子进程：43 个 `server.mjs` 工具服务合计约 1,020 MiB PSS、446 MiB swap，其中 21 个超过 24 小时；28 个 `server.ts` 子服务合计约 484 MiB PSS、375 MiB swap，其中 19 个超过 24 小时；44 个 `node_repl` 合计约 42 MiB PSS、26 MiB swap。最老子工具已运行约 147 小时。数量为采样值，后续客户端加载会继续变化。

该轮检查中 RustFS 的独立资源组也没有内存上限，已自动重启 13 次；16:49:44 被杀后在 16:49:54 自动启动。常驻资源和构建峰值共同挤占物理内存，swap 用满后出现明显停顿与 OOM。用户看到的约 700 MiB 可用内存来自此前重检查时的采样，后续回升不代表长期订阅与资源隔离问题已经解决。该次已退出的 `esbuild` 尚未定位到具体构建命令；本轮订阅修复工作树没有启动 `build-native.ts`，类型检查已手动停止，重验证转到小新临时目录后已暂停。

## Tailscale 的另一项异常

本机 Tailscale 为 1.104.6，服务自 11 月 11 日持续运行，本轮 `NRestarts=0`，即时状态为 `Running`、`Health=[]`。当前 DERP Map 仅含北京 Krual 区域 901，地址为 Fayu 开发服务器，`DERPPort=5005`、`STUNPort=-1`、IPv6 关闭。

`STUNPort=-1` 关闭公网地址探测，当前地图没有其他 STUN 节点。日志约每 20—30 秒交替记录 `named node "901a" has no v4 address`、`last netcheck reported send error. Rebinding.`，随后重新发现小新直连地址。`tailscale netcheck` 返回 `UDP: false`、未发现公网 IPv4，北京中继仍可达，延迟 23.6 ms。

[官方字段定义](https://github.com/tailscale/tailscale/blob/main/tailcfg/derpmap.go)确认 `-1` 关闭 STUN；[netcheck 实现](https://github.com/tailscale/tailscale/blob/main/net/netcheck/netcheck.go)会跳过这个端口，[magicsock 实现](https://github.com/tailscale/tailscale/blob/main/wgengine/magicsock/magicsock.go)将未能发送探测的结果用于下一轮 Rebind。主线实现与本机日志相符；当前客户端标示的构建提交未从公开仓库取到，源码对照范围为官方主线。

同网络小新与 ThinkPad 的实际 UDP 直连可用。公网 STUN 的临时对照复用官方 DERP Map，按 [Tailscale 请求实现](https://github.com/tailscale/tailscale/blob/main/net/stun/stun.go)生成含 `SOFTWARE=tailnode` 与 FINGERPRINT 的请求：新加坡节点在 76 ms 内返回有效响应，事务 ID 匹配；自建中继 UDP 3478 与香港节点在 2 秒内未收到响应。Fayu 主机监听检查也未发现 3478 服务。公网 UDP 存在已实测可用的探测路径，后续可据此补齐 STUN，再通过持续连接测试评价改善。未改动现有 DERP Map。

继续追溯配置来源：Fayu 的 `derper-krual.service` 自 7 月 31 日 11:54:39 启动，进程参数明确含 `-a=:5005 -http-port=80 -stun=false -hostname=182.92.185.42 -verify-clients`，与地图的 `STUNPort=-1` 一致。11 月 1 日起已检索到持续 Rebind，11 月 1—24 日每天约 2,741—3,702 次。`dpkg` 日志记录客户端在 11 月 11 日 17:53 从 1.98.10 升到 1.104.6，持续 Rebind 在升级前已存在。这是长期配置问题；本轮未改变正式配置做单变量对照，其对近期断连的独立影响仍待验证。

15:27:56 另出现协调服务器 3 分 39 秒、中继 2 分 53 秒未响应的告警，同秒恢复；当时系统还有 journald watchdog 与 OOM。保留这一时间关联，具体超时中有多少来自主机停顿、多少来自网络，尚未做单变量对照。

## 连接验证

以下为 11 月 25 日 15:31—15:35 的短时测试，持续稳定性仍需处理上述故障后观察。

| 检查 | 结果 |
| --- | --- |
| ThinkPad → 小新，5 次 Tailscale ping | 全部直连成功，12—34 ms |
| 小新 Windows → ThinkPad，4 次 Tailscale ping | 全部直连成功，19—64 ms |
| 小新 WSL 的 `ssh DT-Home hostname` | 密钥登录成功，返回 ThinkPad 主机名 |
| 小新 WSL 的 `ssh hhu-dt-home hostname` | 校园网入口登录成功，返回同一主机名 |
| 小新访问 `https://shaokun.taildeb999.ts.net:8765/` | HTTP 200，约 0.114 秒 |
| Yard 本地 `/api/status` | `connected=true`、`error=null`，后端 0.169.1 |

直接向 Tailscale IP 的 8765 端口发送明文 HTTP 会返回 400，该端口由 Tailscale Serve 提供 HTTPS；正式验证使用上表 HTTPS 域名。

## 已部署的订阅修复

汤少坤确认按前述原版策略修改后，完成实现提交 `8c2859f0` 和验证提交 `d7c6a9a3`，通过 `f25442fb` 集成到本地 `main`。[订阅管理器](../../../projects/agent-yard/src/workspace/thread-subscriptions.ts)复用 Yard 的请求通道；[会话视图](../../../projects/agent-yard/src/workspace/conversation.tsx)通过引用计数申明依赖，[流连接](../../../projects/agent-yard/src/workspace/turn-stream.ts)在退出后清除旧 attachment，保证再次打开会重新订阅。

| 条件 | 实现后的处理 |
| --- | --- |
| 切换到其他对话 | 原对话满足回收条件后进入空闲缓存 |
| 普通空闲候选超过 10 个 | 优先取消最早进入空闲的订阅；此前没有数量上限 |
| 候选空闲满 3 小时 | 取消该客户端订阅；此前没有空闲超时 |
| 当前仍有视图依赖、任务执行中、保留未发送输入、发送未完成或等待审批／回答 | 保留订阅，满足空闲条件后重新计时 |
| 取消失败 | 15 秒后重试；释放前重新读取后端状态，保护漏收活跃通知的任务 |
| 再次打开 | 新的 `thread/resume` 恢复订阅，保留磁盘历史；其他客户端持有各自的订阅 |

缓存预算按页面、按主机分别计算；后端自动卸载规则与正式 `thread_unload_delay_secs` 均未修改。取消订阅前后发生切换、迟到的 RPC 回复和断线重连均有定向验证。

完整类型检查通过，全量 `npm test` **560 项通过、0 失败、0 跳过**。重验证在小新 WSL 的独立临时目录运行，Node 24.16.0，Codex CLI 0.169.1，App 资源参考 26.1013.40934，环境没有 Codex App 安装；使用临时后端、脚本化本机模型服务及虚构对话。8 组浏览器检查覆盖切换 13 个对话、推进浏览器时钟超过 3 小时、草稿保护、后台任务及重新打开；7 组真实 CLI 检查确认返回 `unsubscribed`，第二窗口继续收到新回复，第一窗口重新打开后恢复正常。两个页面检查均没有前端错误。

本机私有[验证记录及日志](../../../projects/codex-yard/.local/idle-subscriptions-validation/20261125/README.md)保留命令、版本、结果 JSON 和截图。

2026-11-25 **20:43:39**，从干净归档部署集成提交 `f25442fb693f749eb7bfefa621bbc489434bf20b`，替换原 `c1d6d2a7`。网页服务 PID 从 `1398672` 改为 `1409627`，共享 Codex 0.169.1 后端 PID `2220244` 及其启动标记保持不变。部署按现有服务锁串行执行，切换前确认没有待处理请求和调度器在途任务。两个通知设备的密钥、订阅和偏好保持一致；3 条端口转发规则原本均停止，部署后仍保持该状态。

候选产物重新通过 **8 组**隔离页面检查，页面错误为 **0**，包括 13 个对话的数量回收、虚拟时钟超过 3 小时、草稿及活跃任务保护。订阅修复的前端重新编译；原版启动资源沿用旧部署产物，复用前逐字节核对生成脚本、依赖锁、相关模块和原始 App 输入均一致。本地 `http://127.0.0.1:8765` 和 Tailscale HTTPS 入口均返回 **200**，两入口共 12 项 JS／CSS 资源均与候选文件逐字节一致；后端连接正常、调度器运行、错误为空。私有[部署结果](../../../projects/codex-yard/.local/idle-subscriptions-20261125/deployment/deployment-result.json)与[候选页面结果](../../../projects/codex-yard/.local/idle-subscriptions-20261125/deployment/candidate-browser-check/result.json)可回查。

所有已打开的 Yard 页面需要刷新一次才运行新订阅管理器。长期加载数、工具资源下降和连接稳定性仍需观察；回收按页面、主机及空闲条件逐步发生。旧 `c1d6d2a7` 部署目录保留为回滚来源，记录于同目录 `rollback-source.json`。

### 部署构建触发的用户会话退出

20:32 在 ThinkPad 运行完整构建，单独的用户 scope 设置 `MemoryHigh=1400M`、`MemoryMax=1800M`、`MemorySwapMax=0`，Go 内存软上限 `512MiB`、并发 `2`。前端编译已完成，生成未改动的原版启动资源时持续发生内存回收压力。**20:33:27**，`systemd-oomd` 记录用户服务资源组压力 **83.08% > 50%** 持续超过 **20 秒**，选择杀死 `user@1000.service/init.scope`；用户管理进程退出后，桌面和用户服务随之停止。该次构建退出码为 `137`。这次隔离没有覆盖上层 oomd 的连带回收，后续完整重构建应放在经过验证的外部环境，或先验证独立于桌面会话的资源组策略。

汤少坤随后授权 sudo。20:41 前后已重新启动 `user@1000.service`，RustFS 自动恢复，`http://127.0.0.1:9000/health` 返回 **200**，用户服务无失败项。SSH 服务从 17:24:43 起持续运行，重启计数仍为 `27`，原 Yard 与共享 Codex 后端在此次退出期间均存活。原桌面会话已结束，ThinkPad 停在登录界面，仍需本人重新登录。私有[事故日志](../../../projects/codex-yard/.local/idle-subscriptions-20261125/deployment/build-session-incident.log)和[恢复检查](../../../projects/codex-yard/.local/idle-subscriptions-20261125/deployment/session-recovery.json)保留具体证据。

## 21:11 实际回收复查：旧子智能体仍驻留

汤少坤追问是否已经回收、是否已取消订阅。通过独立检查连接只读查询正式后端的 `thread/loaded/list` 和 `thread/read(includeTurns=false)`，**21:11:18** 仍有 **42 个**加载会话：**38 个空闲子智能体、3 个执行中的普通会话、1 个空闲普通会话**。38 个子智能体的来源均为 `source.subAgent.thread_spawn`，分属 18 个父会话；其中 31 个子会话的父会话已不在加载列表，5 个的父会话正在执行，2 个的父会话仍加载但空闲。31 个前述子会话最后更新时间均超过 3 小时，其中 30 个超过 24 小时；更新时间不等同于页面管理器的空闲计时。

本次部署的订阅管理器只管理经该页面 `thread/start`、`thread/fork`、`thread/resume` 建立的订阅，后台子智能体的创建与保留涉及额外生命周期。全局加载数中的这 38 个子智能体没有因页面的 10 个普通空闲候选上限而批量释放。截至此次复查，页面回收已部署，旧子会话的资源回收尚未完成；随后定位和处理结果见下一节。

追加两项隔离试验，均使用正式后端同一 0.169.1 可执行文件、临时 `CODEX_HOME`，未发起模型请求，完成后清理临时后端：未设置卸载参数时，取消临时空闲会话订阅返回 `unsubscribed`，**60.151 秒**后卸载；新检查连接初始化、读取会话元数据后分别取消订阅，均返回 `notSubscribed`，这两步没有自动建立订阅。

再选取一个父会话已不加载、超过一天未更新且当前空闲的旧子会话进行正式后端小试。检查连接起初返回 `notSubscribed`，经 `thread/resume(excludeTurns=true)` 建立本连接订阅，再取消时返回 **`unsubscribed`**。观察 **95 秒**后该子会话仍在加载列表，约 1.8 MB 的磁盘历史保留。此次确认了检查连接的订阅取消成功，其他连接的订阅归属在当时仍未查清。该轮没有批量取消这 38 个子智能体的其他订阅，没有强制卸载或停止后端；后续直接检查旧实例的现存连接，确认了另一订阅者。

私有证据：[正式后端复查](../../../projects/codex-yard/.local/idle-subscriptions-20261125/deployment/live-reclamation-followup.json)、[来源及父会话分布](../../../projects/codex-yard/.local/idle-subscriptions-20261125/deployment/live-reclamation-sources.json)、[默认卸载计时](../../../projects/codex-yard/.local/idle-subscriptions-20261125/deployment/default-unload-probe.json)、[读取与订阅关系](../../../projects/codex-yard/.local/idle-subscriptions-20261125/deployment/read-subscription-probe.json)、[旧子会话小试](../../../projects/codex-yard/.local/idle-subscriptions-20261125/deployment/orphan-reclamation-probe.json)。

## 21:29 关闭旧验证实例，38 个空闲子会话已回收

残留进程 PID `3151226` 从 11 月 19 日起运行，监听 `127.0.0.1:8766`，工作目录为 `worktrees/codex-yard/github-standalone-20261119`。它使用独立的 `codex-yard-verify-20261119` 数据目录，但 `CODEX_HOME` 和控制 socket 均指向正式 Codex 后端。端口和网页数据目录分开后，后端连接仍然共用。

检查时旧实例的页面连接数、待处理请求、调度器在途任务和通知观察数均为 **0**。在该进程上临时启用仅监听本机的 Node 调试接口，通过已有 `CodexConnection` 对象访问现存控制连接，对上述旧子会话样本调用 `thread/unsubscribe`，返回 **`unsubscribed`**。21:27:19 样本已从加载列表消失，加载数 **42 → 41**；这次检查使用的是实际持有订阅的旧连接。诊断接口检查结束即关闭。

汤少坤明确要求“把这个旧实例也关了”。核对其他活跃任务、旧实例业务状态并取得现有服务更新锁后，于 **21:29:57.869** 向 `3151226` 发送 `SIGTERM`，**21:29:57.985** 确认正常退出，父级 `bwrap` 进程 `3151225` 随后退出，8766 端口关闭。共享 Codex 0.169.1 后端 PID `2220244` 和启动标记保持不变。旧工作树和磁盘对话历史保留。

**21:32:17** 复查正式后端：加载会话总数为 **4**，其中 **2 个执行中、2 个空闲的普通会话，子智能体为 0**。原先 38 个空闲子会话已全部卸载。已有后端在订阅释放后完成了自动回收，本次未增加新的回收器。观察期间，另一项已授权的文件浏览器任务于 21:31:27 更新了 8765 正式网页服务；样本在该更新前已独立完成卸载，其余会话的最终计数在更新后取得。

21:35:55 核查本地 HTTP 和 Tailscale HTTPS 正式入口均为 **200**，后端连接正常，错误为空，调度器运行且无在途任务；RustFS 健康检查 **200**，SSH 保持运行，重启计数仍为 **27**。未发现该旧实例的用户自启或 cron 入口。临时调试端口已关闭。

后续验证实例若需要隔离后端，应同时使用临时 `CODEX_HOME`、独立后端及控制 socket，并在验证结束后退出实例；仅分开网页端口与数据目录仍会连接同一后端。

私有证据：[现存连接与样本取消订阅](../../../projects/codex-yard/.local/idle-subscriptions-20261125/retention-fix/connections-3151226-release-sample.json)、[样本卸载结果](../../../projects/codex-yard/.local/idle-subscriptions-20261125/retention-fix/legacy-sample-after.json)、[旧实例停止结果](../../../projects/codex-yard/.local/idle-subscriptions-20261125/retention-fix/legacy-stop-result.json)、[加载会话最终复查](../../../projects/codex-yard/.local/idle-subscriptions-20261125/retention-fix/after-legacy-stop.json)、[正式入口与服务检查](../../../projects/codex-yard/.local/idle-subscriptions-20261125/retention-fix/final-checks.json)。

## 后续处理建议，尚未实施

1. 为构建、测试、搜索等重任务设置跨任务的并发与内存预算，将 Yard、Codex 和工具放入独立用户服务资源组，使 SSH 控制连接与业务 OOM 隔离。评估恢复 `UsePAM yes`，同时保留密钥认证约束；调整前备份 SSH 配置、检查有效配置和 PAM 会话行为，保留原连接，通过新连接验证后再结束旧连接。回退原配置并重新加载，撤销本次新增资源组配置。
2. 根据正常并发占用，评估将 swap 从 2 GiB 增至 8 GiB，作为突发缓冲。执行前检查磁盘和文件系统，分文件新增并验证；回退时在内存允许的条件下停用新增 swap、移除对应 fstab 条目。
3. 在现有自建中继方案中补齐可达的 STUN 服务。先查明服务部署与 UDP 放行条件，备份 DERP Map，再将 `STUNPort=-1` 改为实测可达端口；核对 `netcheck`、Rebind 日志和小新持续 SSH／Yard 连接。回退恢复原地图与本次新增服务配置。

验收应覆盖实际并发负载，确认新的 OOM／SSH 重启不再出现，并观察持续 SSH 与 Yard HTTPS／WebSocket。涉及持久配置及共享服务操作时，按当前授权、活跃任务和回滚条件执行。
