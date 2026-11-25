---
type: Product Idea
title: 远程 Agent 与本机执行
description: 小新运行 Codex Agent、ThinkPad 承接命令和文件操作的跨机 socket 验证已通过，自动调度及内存收益待评估
tags: [agent, worker, local-execution]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-25T15:46:27+08:00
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
---

2026-11-25，汤少坤说明这台电脑有时内存不够，希望把更多 Agent 任务分配到 Worker 上，使用体验接近在本机执行。

本人随后明确执行边界：任务外包出去，命令执行仍在本机，并要求用小新试验。Worker 使用独立启动的 Codex CLI 进程，在小新管理会话、上下文和模型请求；ThinkPad 的 `exec-server` 承接原生命令与文件操作。

同日本人询问 socket 能否实现。Jarvis 查阅官方接口，并在本机 CLI `0.169.1` 启动独立 `exec-server --listen ws://127.0.0.1:0`，用另一个进程通过 WebSocket 发出请求。握手、读取本机标记文件、启动 Python 命令、写入标准输入、接收标准输出和退出码 `0` 均通过；命令报告的主机为本机 ThinkPad。测试结束后，临时执行器已退出。

同日完成跨机真实 Agent 验证，两端 CLI 均为 `0.172.0`，升级记录见[设备与访问](../infrastructure/devices-and-access.md)。ThinkPad 的执行器只监听回环 WebSocket，小新通过已有 `DT-Home` SSH 身份建立本地端口转发，再设置 `CODEX_EXEC_SERVER_URL=ws://127.0.0.1:<转发端口>` 启动 `codex exec`。Agent 实际运行主机为 `Krual-XiaoXinPro-14-AHP9`；它调用原生命令工具，读取只存在 ThinkPad 的随机标记文件，再执行 Python，将主机名、当前目录、标记和 `7*8` 的结果写成 ThinkPad 本地 JSON。核验主机名为 `Shaokun.Tang-ThinkPad`、目录与标记一致、计算结果为 `56`，Agent 和工具命令退出码均为 `0`。临时执行器和 SSH 转发已结束。

测试条件与恢复入口：

- 小新的自定义 provider `fayu` 需要 `requires_openai_auth = true` 才会附带已有 API-key 登录凭据；已先用命令行临时覆盖验证，再备份并补入配置。配置位置与备份见[设备与访问](../infrastructure/devices-and-access.md)。
- 小新继承的 `127.0.0.1:7900` 代理对模型接口出现 TLS 握手失败；本次 Worker 进程将 `codex-sub.313091.xyz,127.0.0.1,localhost` 加入 `NO_PROXY` 和 `no_proxy`，模型请求走直连。这是测试进程的设置。
- CLI 启动前要求工作目录在小新也存在，因此测试建立同名空目录，项目文件由 ThinkPad 执行器读取。结束后，小新的该空目录已删除。
- ThinkPad 结果与完整命令事件保存在 `/tmp/codex-xiaoxin-executor-v2-Qx57sr/result.json` 和同目录 `worker.stdout.jsonl`；临时复现程序为 `/tmp/codex-xiaoxin-socket-probe/run-v2.mjs`，成功轮次也保存了一份程序。小新日志在同名路径加 `.worker` 的目录。临时路径可能随系统清理失效。

当前完成单个远程 Worker 的隔离验证。自动派发、任务状态回传到主控、多个 Worker 并发及内存收益尚未验收；现有 Codex 会话的子 Agent 工具仍按原宿主运行，尚未接入自动选择小新 Worker 的流程。
