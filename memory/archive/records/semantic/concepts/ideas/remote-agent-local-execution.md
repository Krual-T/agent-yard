---
type: Product Idea
title: 远程 Agent 与本机执行
description: 用户确认历史与项目归属留在 ThinkPad；小新 Agent 从本机历史恢复及 ThinkPad 原生读取两轮已验证，项目区入口与自动调度尚未接入
tags: [agent, worker, local-execution]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-25T16:19:28+08:00
sources:
  - id: remote-agent-local-execution-request-20261125
    resource: conversation://codex/01a2116d-f459-7242-8f85-918fde1c080d
    author: human:tang-shaokun
    title: 本人提出外包更多 Agent 任务，并明确命令执行仍在本机
  - id: codex-exec-server-official
    resource: https://github.com/openai/codex/blob/main/codex-rs/exec-server/README.md
    author: project:openai-codex
    title: exec-server 的 WebSocket 传输、进程及文件操作接口
  - id: local-websocket-executor-probe-20261125
    resource: command://local/2026-11-25-codex-exec-server-websocket-probe
    author: agent:jarvis
    title: 使用 CLI 0.169.1 隔离验证 WebSocket 握手、读取本机文件及命令输入输出
  - id: codex-external-executor-example
    resource: https://github.com/openai/codex/blob/main/scripts/start-codex-exec.sh
    author: project:openai-codex
    title: 通过 CODEX_EXEC_SERVER_URL 和 SSH 转发连接外部执行器
  - id: xiaoxin-agent-thinkpad-executor-20261125
    resource: command://codex-exec-server/2026-11-25-xiaoxin-agent-thinkpad-executor
    author: agent:jarvis
    title: 两端 CLI 0.172.0 下验证小新真实 Agent 使用 ThinkPad 的原生命令工具，退出码为 0
  - id: xiaoxin-project-session-persistence-20261125
    resource: command://codex-app-server/2026-11-25-xiaoxin-project-session-persistence
    author: agent:jarvis
    title: 小新持久会话在 ThinkPad 的 LifeKernel 目录执行只读命令，关闭重开 app-server 后恢复两轮历史并回忆口令
  - id: thinkpad-authoritative-history-probe-20261125
    resource: command://codex-app-server/2026-11-25-thinkpad-history-worker-runtime
    author: agent:jarvis
    title: 小新使用全新临时索引从 ThinkPad 的完整日志恢复会话，回忆口令后由 ThinkPad 原生历史接口读回两轮
  - id: codex-network-filesystem-storage
    resource: https://learn.chatgpt.com/docs/environments/network-file-systems
    author: project:openai-codex
    title: 会话日志与 SQLite 索引分离，以及多主机网络目录的数据库约束
---

2026-11-25，汤少坤说明这台电脑有时内存不够，希望把更多 Agent 任务分配到 Worker 上，使用体验接近在本机执行。

本人随后明确执行边界：任务外包出去，命令执行仍在本机，并要求用小新试验。Worker 使用独立启动的 Codex CLI 进程，在小新管理会话、上下文和模型请求；ThinkPad 的 `exec-server` 承接原生命令与文件操作。

本人随后明确历史存储要求，并回答“是的”确认：**会话历史和项目归属留在 ThinkPad，小新只负责运行 Agent 进程**。项目文件、命令、测试及应用进程也应在 ThinkPad。这一要求取代此前草案中将小新作为历史保存主机的安排；下文历史位于小新的路径保留为早期试验事实。

同日本人询问 socket 能否实现。Jarvis 查阅官方接口，并在本机 CLI `0.169.1` 启动独立 `exec-server --listen ws://127.0.0.1:0`，用另一个进程通过 WebSocket 发出请求。握手、读取本机标记文件、启动 Python 命令、写入标准输入、接收标准输出和退出码 `0` 均通过；命令报告的主机为本机 ThinkPad。测试结束后，临时执行器已退出。

同日完成跨机真实 Agent 验证，两端 CLI 均为 `0.172.0`，升级记录见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。ThinkPad 的执行器只监听回环 WebSocket，小新通过已有 `DT-Home` SSH 身份建立本地端口转发，再设置 `CODEX_EXEC_SERVER_URL=ws://127.0.0.1:<转发端口>` 启动 `codex exec`。Agent 实际运行主机为 `Krual-XiaoXinPro-14-AHP9`；它调用原生命令工具，读取只存在 ThinkPad 的随机标记文件，再执行 Python，将主机名、当前目录、标记和 `7*8` 的结果写成 ThinkPad 本地 JSON。核验主机名为 `Shaokun.Tang-ThinkPad`、目录与标记一致、计算结果为 `56`，Agent 和工具命令退出码均为 `0`。临时执行器和 SSH 转发已结束。

测试条件与恢复入口：

- 小新的自定义 provider `fayu` 需要 `requires_openai_auth = true` 才会附带已有 API-key 登录凭据；已先用命令行临时覆盖验证，再备份并补入配置。配置位置与备份见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。
- 小新继承的 `127.0.0.1:7900` 代理对模型接口出现 TLS 握手失败；本次 Worker 进程将 `codex-sub.313091.xyz,127.0.0.1,localhost` 加入 `NO_PROXY` 和 `no_proxy`，模型请求走直连。这是测试进程的设置。
- 早期 `codex exec -C` 启动检查要求工作目录在小新也存在，因此当时建立同名空目录，结束后删除。后续 `app-server` 试验从小新已有主目录启动，并在 `thread/start.cwd` 指定 ThinkPad 项目路径，已验证无需在小新建立同名项目目录。
- ThinkPad 结果与完整命令事件保存在 `/tmp/codex-xiaoxin-executor-v2-Qx57sr/result.json` 和同目录 `worker.stdout.jsonl`；临时复现程序为 `/tmp/codex-xiaoxin-socket-probe/run-v2.mjs`，成功轮次也保存了一份程序。小新日志在同名路径加 `.worker` 的目录。临时路径可能随系统清理失效。

本人随后询问自动调度、会话历史位置，并确认希望把小新 Worker 作为当前应用左侧 LifeKernel 项目区里的正常会话使用，能查看历史并继续对话。命令仍应在 ThinkPad 的真实项目目录运行。

2026-11-25 16:17 左右，使用小新 `app-server --stdio` 创建 `ephemeral: false` 的持久会话，`cwd` 为 ThinkPad 的 `/home/Shaokun.Tang/Projects/LifeKernel`。Agent 调用原生命令工具读取 `README.md`，命令返回主机 `Shaokun.Tang-ThinkPad`、上述项目目录及第一行 `# LifeKit`，成功命令退出码为 `0`。随后关闭小新第一个 app-server 进程，再启动另一个进程；`thread/read` 先返回 `notLoaded` 的已保存会话，`thread/resume` 后可继续第二轮，正确回忆首轮随机口令。历史接口共返回两轮。这一验证只读项目文件；测试执行器、转发和两个临时 app-server 均已结束。

持久会话的实际位置与接续边界：

- 线程 ID：`01a211c7-75a0-75e0-8d0d-eddac6b96f7c`，历史归小新的 Codex 管理。
- 小新实际返回的历史文件：`/home/krual/.codex/sessions/2026/11/25/rollout-2026-11-25T16-16-54-01a211c7-75a0-75e0-8d0d-eddac6b96f7c.jsonl`。其 Codex 状态目录还包含 `state_5.sqlite`、`thread_history_1.sqlite` 等数据库；应用应使用原生接口恢复，不手工修改或跨机共享数据库。
- ThinkPad 测试报告：`/tmp/codex-xiaoxin-project-session-d6ONVI/result.json`；复现程序：`/tmp/codex-xiaoxin-socket-probe/project-session.mjs`。这些临时文件可能随系统清理失效。
- 本次线程的 `projectId` 为 `null`，尚未归入当前前台的 LifeKernel 项目区。会话创建接口当前把项目与运行主机绑定，没有可指定独立 Agent Worker 的参数；接入前台项目归属和会话路由仍需实现或核实原生入口。

当前完成单个远程 Worker 的跨机执行、真实项目目录和持久历史恢复验证。当前会话的子 Agent 工具仍按原宿主运行。原项目区的 Worker 会话入口、自动派发、多 Worker 并发、断线恢复及内存收益尚未验收；小新 Agent 可正常运行时，其命令启动的应用进程也由 ThinkPad 执行器承接，长驻应用的断线生命周期尚未单独验证。

同日按本人确认的新边界完成本机历史隔离验证。两端使用 CLI `0.172.0`，测试线程显式将默认的 `paginated` 历史模式改为 `legacy`，让完整对话保存为日志文件。小新的临时 `CODEX_HOME/sessions` 通过 SSHFS 指向 ThinkPad 的独立测试目录，挂载使用 `cache=no,direct_io`；`sqlite_home` 和诊断日志使用小新的独立临时目录，配置与登录凭据复用小新原有文件。SSHFS 仅从 Ubuntu 软件包解压到临时目录运行，没有安装系统软件或配置长期挂载。

第一轮 Agent 在小新运行，通过 ThinkPad 执行器读取 LifeKernel 的 `README.md`，返回 ThinkPad 主机名、项目路径及 `# LifeKit`。恢复试验使用只保留已完成首轮的日志副本，在小新新建空白临时索引，通过稳定的 `threadId` 恢复并继续第二轮，正确回忆首轮随机口令；历史接口返回两轮。小新临时进程退出后，ThinkPad 再启动独立原生 app-server，用本机新索引和 `thread/read`、`thread/turns/list` 读出相同两轮，核对口令一致。测试线程 ID 为 `01a211ef-e0a1-7f41-a938-91f2aab58949`。这一配置下，会话恢复和原生读取均通过。

- ThinkPad 历史文件：`/tmp/codex-thinkpad-history-EvzSYf/history/sessions/2026/11/25/rollout-2026-11-25T17-01-03-01a211ef-e0a1-7f41-a938-91f2aab58949.jsonl`，共 `192821` 字节、`42` 行。
- 远程恢复报告：`/tmp/codex-thinkpad-history-EvzSYf/result.json`；ThinkPad 原生读取报告：同目录 `thinkpad-native-history-read.json`。两个报告的 `ok` 均为 `true`，两轮完整历史和口令核对通过。
- 复现程序：`/tmp/codex-xiaoxin-socket-probe/thinkpad-history-recovery.mjs`、同目录 `read-thinkpad-history.mjs`。这些是隔离试验产物，临时路径可能随系统清理失效。
- 小新临时索引、测试会话目录、执行进程和挂载在证据回收后清理；历史和试验报告保留在 ThinkPad。此前普通挂载与显式历史路径恢复曾出现超时或元数据读取错误，接入时沿用本次已验证的挂载与按线程 ID 恢复方式，并验证断线与重开。

当前仅完成存储与运行位置分离的隔离验证，现用应用的项目区入口及自动调度仍未实现、未部署；正式会话的配置未切换。实际前台接入须保留 ThinkPad 的项目归属与本机历史入口，并在 Worker 不在线时验证历史可读。

早期前台接入草案仅适用于可修改的 Yard：项目新会话固定路由小新，追问沿原线程继续；Yard 保存 `(Worker hostId, threadId)` 到 ThinkPad 执行主机和 LifeKernel 显示项目的单份关联，保留 Worker 真实主机身份。文件、终端、预览及附件须指向 ThinkPad。后台服务持有执行器、SSH 隧道和小新 app-server，页面关闭只解除订阅。第一版不增加跨线程队列。该草案曾经 `technical_design_reviewer` 初审和修订复核；本人随后确认历史留在 ThinkPad，草案须按新约束修订，原通过结论不覆盖新的存储方案。临时旧稿为 `/tmp/codex-worker-project-design-reviewed.md`，应用实现与部署尚未开始。Yard 的项目投影不会自动改变官方 App，后者需要核实实际接入点。
