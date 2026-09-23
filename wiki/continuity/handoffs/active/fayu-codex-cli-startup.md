---
type: Continuity Handoff
title: Fayu 开发机 Codex CLI 慢启动诊断
description: 恢复 fayu-dev-tsk 上 Codex CLI 首次启动卡在 model loading 的根因、复测结果和待批准维护动作
tags: [continuity, codex, infrastructure, fayu]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-23T12:53:00+08:00
sources:
  - id: fayu-codex-startup-diagnosis
    resource: command://ssh/fayu-dev-tsk/2026-09-23
    author: system:remote
    last_modified: 2026-09-23T10:47:37+08:00
---

# Fayu 开发机 Codex CLI 慢启动诊断

## 当前结论

2026-09-23 实查确认，`fayu-dev-tsk` 上的 Codex CLI 没有整体损坏。`codex --help` 约 0.08 秒，`codex mcp list` 约 0.72 秒，SSH 建连约 1.7 秒；慢点出现在交互式 TUI 启动后的本地 SQLite 日志维护，而不是 SSH、MCP 或模型网络请求。

开发机当天已安装 `codex-cli 0.156.0`。首次真实 TUI 复现时，界面停在 `model: loading`，约 206 秒后才可用。跟踪显示进程持续读取 `~/.codex/logs_2.sqlite` 并写入其 WAL：数据库主文件约 2.01 GB，Codex 首次启动把日志记录从 171,884 条清理到约 105,000 条，保留记录的 `estimated_bytes` 合计约 111 MB；SQLite 主文件没有自动收缩，但空闲页已约 1.81 GB。清理后第二次启动在约 6 秒内进入可用状态，证明此前的长时间“卡住”是一次日志保留策略清理，不是永久故障。

`~/.codex` 总占用约 7.8 GB，其中 `thread_history_1.sqlite` 约 562 MB、会话文件约 1,670 个。常驻 app-server 已运行约 17 天，长期日志积累以及当天 CLI 升级共同触发了这次明显的首次启动清理。`codex doctor` 也会因扫描 2 GB SQLite 主文件而超过 60 秒，不应据此单独判断 Codex 卡死。

## 已完成的重启

2026-09-23，汤少坤要求重启开发机和本机升级后的 Codex。两台机器原先运行的 app-server 都是旧版 0.153.4，且属于旧式非受管后台进程；已停止旧进程，通过 `codex app-server daemon bootstrap` 接管并启动受管 daemon。复核结果如下：

- `fayu-dev-tsk`：CLI 0.156.0，app-server 0.156.0；
- LifeKernel 本机：升级安装最初缺失可选原生包 `@openai/codex-linux-x64`，已使用精确版本 `@openai/codex@0.156.0` 重新安装修复；CLI 0.156.0，app-server 0.156.0。

本次只重启 Codex daemon，没有重启两台操作系统，也没有删除或压缩会话、日志数据库。

## 可选的后续维护

当前 CLI 已恢复可用，不需要紧急修复。若汤少坤希望彻底回收空间并避免完整数据库检查继续扫描 2 GB 文件，可在确认没有活跃 Codex 工作后备份并对 `logs_2.sqlite` 做受控压缩或重建；这不是本次重启的必要条件。

后续若再次出现每次启动都长时间卡住，应先复测 TUI 就绪时间，并检查 `logs_2.sqlite-wal`、日志条数、`freelist_count` 和进程 I/O，确认是否发生重复清理，而不是直接删除整个 `~/.codex`。
