---
type: Note
title: Fayu 开发机 Codex CLI 慢启动诊断
description: 法雨开发机 Codex CLI 0.156.0 首次启动耗时约 206 秒，主要时间花在 SQLite 日志清理，第二次约 6 秒即可使用。开发机和 LifeKernel 本机的 app-server 随后都切换到同版本受管 daemon。
tags:
- codex
- infrastructure
- fayu
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/codex-cli-startup.md
  title: Fayu 开发机 Codex CLI 慢启动诊断（重写前全文）
---

# Fayu 开发机 Codex CLI 慢启动诊断

## `model: loading` 时进程在做什么

`fayu-dev-tsk` 升级到 `codex-cli 0.156.0` 后，首次交互启动停在 `model: loading` 约 206 秒。同期 SSH 建连约 1.7 秒，`codex --help` 约 0.08 秒，`codex mcp list` 约 0.72 秒。进程跟踪显示，耗时集中在读取 `~/.codex/logs_2.sqlite` 和写入 WAL。

当时 app-server 已连续运行约 17 天，日志主文件约 2.01 GB。首次启动把 171,884 条日志清理到约 105,000 条，保留记录的 `estimated_bytes` 合计约 111 MB。主文件大小基本不变，内部已有约 1.81 GB 空闲页。第二次启动约 6 秒即可使用。`codex doctor` 扫描这个大文件也可能超过 60 秒。

少坤要求重启两处升级后的 Codex。开发机和本机原有的 `0.153.4` 后台进程均已由 `codex app-server daemon bootstrap` 接管。本机还通过重装 `@openai/codex@0.156.0` 补齐缺失的原生包。复核时两端 CLI 和 app-server 均为 `0.156.0`，操作系统未重启，会话和日志库保留。

若每次启动都慢，先比较连续两次 TUI 就绪时间，再结合 WAL、日志条数、`freelist_count` 和进程 I/O 判断是否反复清理。需要回收磁盘空间时，可在没有活跃任务并完成备份后单独压缩或重建日志库。

[《Fayu 开发机 Codex CLI 慢启动诊断》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/codex-cli-startup.md)
