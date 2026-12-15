---
type: Product Idea
title: 远程 Agent 与本机执行
description: 少坤希望小新承担 Agent 进程，把项目、历史、文件和命令执行都留在 ThinkPad。隔离试验已验证跨机执行、小新从 ThinkPad 日志续聊，以及 ThinkPad 独立读回两轮历史，前台项目入口和自动调度仍未接入。
tags:
- agent
- worker
- local-execution
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/ideas/remote-agent-local-execution.md
  title: 远程 Agent 与本机执行（重写前全文）
- resource: "conversation://codex/01a2116d-f459-7242-8f85-918fde1c080d"
  title: "本人提出外包更多 Agent 任务，并明确命令执行仍在本机"
- resource: "https://github.com/openai/codex/blob/main/codex-rs/exec-server/README.md"
  title: "exec-server 的 WebSocket 传输、进程及文件操作接口"
- resource: "https://github.com/openai/codex/blob/main/scripts/start-codex-exec.sh"
  title: "通过 CODEX_EXEC_SERVER_URL 和 SSH 转发连接外部执行器"
- resource: "https://learn.chatgpt.com/docs/environments/network-file-systems"
  title: "会话日志与 SQLite 索引分离，以及多主机网络目录的数据库约束"
---

# 远程 Agent 与本机执行

ThinkPad 有时内存不足，少坤希望把更多 Agent 任务交给 Worker，同时仍能在本机应用左侧的 LifeKernel 项目区查看历史、接着对话。小新运行独立 Codex 进程，管理上下文和模型请求。项目归属与会话历史留在 ThinkPad，文件操作、命令、测试和应用进程也在那里执行。

## 跨机执行如何验证

两端使用 Codex CLI `0.172.0`。ThinkPad 的 `exec-server` 只监听回环 WebSocket，小新通过 SSH 端口转发，用 `CODEX_EXEC_SERVER_URL` 接入。小新上的真实 Agent 调用原生命令工具，读取 ThinkPad 独有的随机标记，再把主机名、目录、标记和 `7*8` 的结果写入本机 JSON。核验主机为 `Shaokun.Tang-ThinkPad`，结果为 56，命令与 Agent 均正常退出。

用 `app-server` 时可从小新已有主目录启动，在 `thread/start.cwd` 指定 ThinkPad 的 `/home/Shaokun.Tang/Projects/LifeKernel`。Agent 读到 `README.md` 首行 `# LifeKit`，小新无需建立同名项目目录。早期持久会话重开后能续聊，但历史落在小新，`projectId` 也为空。

## 让 ThinkPad 独立保有历史

我把隔离线程的历史模式从默认 `paginated` 改为 `legacy`，将完整日志写入 ThinkPad 测试目录。小新通过 SSHFS 挂载该目录到临时 `CODEX_HOME/sessions`，使用 `cache=no,direct_io`，SQLite 索引与诊断日志各存本机，避免跨机共享数据库。

只保留首轮日志副本后，小新用空白索引按原 `threadId` 恢复，第二轮正确回忆首轮口令。小新进程退出后，ThinkPad 又用新索引和原生 `thread/read`、`thread/turns/list` 读回相同两轮。普通挂载和直接指定历史路径曾遇到超时或元数据错误。

试验结束后已清理临时进程和挂载，正式会话配置未变。早期 Yard 草案把历史留在小新，需要按新要求重做，官方 App 的接入点也待核实。项目区路由、自动派发、多 Worker 并发、断线后长驻应用的去留和实际内存收益都还没验证。

[通过 CODEX_EXEC_SERVER_URL 和 SSH 转发连接外部执行器](https://github.com/openai/codex/blob/main/scripts/start-codex-exec.sh) · [exec-server 的 WebSocket 传输、进程及文件操作接口](https://github.com/openai/codex/blob/main/codex-rs/exec-server/README.md)

延伸阅读　[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《远程 Agent 与本机执行》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/ideas/remote-agent-local-execution.md)
