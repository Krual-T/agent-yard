---
type: Deployment and Diagnostic Record
title: 星曜 Yard 部署与兼容性排查
description: 邓采方的星曜在这次部署后由 Windows App、Yard 和 CLI 共用 WSL 后端。App 改用官方 SSH 接入，WSL 切换为 NAT 后恢复了原生 MCP，关闭 App 后 Yard 仍能独立工作。
tags:
- infrastructure
- codex-yard
- xingyao
- windows
- wsl
- mcp
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/infrastructure/dcf-xingyao-yard.md
  title: 星曜 Yard 部署与兼容性排查（重写前全文）
- resource: "/semantic/entities/infrastructure/wsl-network-and-performance.md"
  title: "小新与星曜 WSL 网络和性能排查"
- resource: "/semantic/entities/infrastructure/devices-and-access.md"
  title: "设备与访问"
---

# 星曜 Yard 部署与兼容性排查

## 三端如何接续同一场对话

少坤要求星曜只保留一套会话后端，同时让 Yard 脱离 App 运行。部署完成时，Moonguard 三端共用 Ubuntu WSL 的 Codex `0.171.0` daemon，数据集中在 `/home/clingmoon/.codex`。Yard 和 CLI 连接其中的 `app-server-control/app-server-control.sock`，Windows App `26.1120.6357.0` 通过 `Xingyao-WSL-Shared` 和官方 `codex app-server proxy` 复用它。

旧 `18766` WebSocket 中转让 App 把执行主机认成 Windows，粘贴图片时 WSL 收到无法读取的临时路径。改用原生 SSH 后，App 按 Linux 远端上传附件，图片、文本及 11 MiB 的 SFTP 文件均读取成功，旧中转停用。CLI 续接同一会话的回复实时出现在 App，Yard 也读到了相同历史。

## 网络与独立运行

`mirrored` 下 Windows 和 WSL 争用同号端口，聊天能连，桌面 MCP 反向转发却失败。经少坤同意，确认三端空闲后改用 NAT 并重启 WSL，原生 MCP 完成认证，列出 4 项 `codex_app` 工具。Yard 由 Windows 登录任务隐藏常驻，WSL HTTP、Windows localhost 和外部 Tailscale HTTPS 的 `8765` 均通过验收。

关闭 App 后，Yard、daemon 和 12 项固定会话工具继续工作。Yard 实测可执行 `node_repl`，当次 App 会话没有该工具。独立 Chromium 和文档运行时通过测试，Windows 桌面控制依赖用户登录并解锁。个人 Chrome 缺官方扩展，9 项新钩子仍待审核。

## 迁移和验收容易漏掉什么

161 条会话中有 78 条当前文件采用 `.jsonl.zst`。还要沿 `history_base` 追到原始页。两条审阅对话共缺一份 Windows 原件，补回后分别读到 14 轮和 19 轮。回退时保留新增会话和 SQLite。

网页曾把已登录的 API Key 账号拦下，后端测试却能正常回复。修复后仅在要求认证且账号为空时拦截，另按少坤要求将 `fayu` 的 `requires_openai_auth` 设为 `false`。验收要从正式网页点击发送、打开旧对话并实际识图。

[requires_openai_auth为false时使用provider专用Bearer凭证；缺少专用凭证时不附带认证头](https://github.com/openai/codex/blob/main/codex-rs/model-provider/src/auth.rs) · [对话《要求把星曜模型服务的requires_openai_auth全部改为false》](conversation://codex/01a1fcab-5142-74d1-a6ef-840f336ae922)

延伸阅读　[Yard 原生对齐修复 Items](/semantic/entities/projects/codex-yard/ui-parity-items.md) · [ThinkPad Yard 与 SSH 间歇连接失败](/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md) · [Yard 对话与文件的 Markdown 渲染回归](/semantic/entities/projects/codex-yard/markdown-rendering.md) · [Agent Yard](/semantic/entities/projects/agent-task-workbench.md)

[《星曜 Yard 部署与兼容性排查》的完整记录和引用](/archive/records/semantic/entities/infrastructure/dcf-xingyao-yard.md)
