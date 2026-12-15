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
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/dcf-xingyao-yard.md
  title: 星曜 Yard 部署与兼容性排查（重写前全文）
- resource: "/semantic/entities/infrastructure/wsl-network-and-performance.md"
  title: "小新与星曜 WSL 网络和性能排查"
- resource: "/semantic/entities/infrastructure/devices-and-access.md"
  title: "设备与访问"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/nat-network-20261126/result.json"
  title: "经授权切换NAT并重启WSL，恢复原生MCP转发及认证初始化，记录三端、HTTPS、附件和独立工具验收"
- resource: "https://learn.microsoft.com/en-us/windows/wsl/wsl-config"
  title: "WSL2默认NAT，网络模式和ignoredPorts的配置及重启范围"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/native-ssh-20261125/result.json"
  title: "App原生SSH复用daemon67，三端同会话、附件、重连和关闭App验收；配置备份及回退说明同目录"
- resource: "conversation://codex/01a21321-b9ef-72e0-ade6-92fbc494c046"
  title: "追问为何使用中转以及官方直连能否使用，并要求解决"
- resource: "https://learn.chatgpt.com/docs/remote-connections"
  title: "App原生远程主机连接入口"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/latest-20261125/deployment-result.json"
  title: "部署9f56ddc1，与公开版867d120f源码树一致，仅替换Web并保留daemon PID67"
- resource: "https://github.com/Krual-T/codex-yard/commit/867d120f4c2ba7d2e5fd47f7d61045841752c12f"
  title: "最新文件区与空闲订阅回收公开源码，560项CI测试通过"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/markdown-metadata-20261122/deployment-result.json"
  title: "01:32部署d7a6f476，与公开版86e9a205源码树一致，保留8765、隐藏启动、通知与daemon"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/rich-previews-20261121/deployment-result.json"
  title: "部署8fb99402，源码树与公开版b5dff5ef一致，保留8765、隐藏启动、通知与daemon"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/restore-port-8765-20261121-233521/result.json"
  title: "按要求恢复HTTP8765，后台入口自动释放并恢复Tailscale HTTPS；本机、外部和桌面验证通过"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/background-service-20261121-230358/result.json"
  title: "隐藏常驻启动部署，内部端口分离，SSH断开后的健康、单实例与桌面窗口验收"
- resource: "https://github.com/Krual-T/codex-yard/commit/6fcb73a9b2694560987c0c39ea7570a2195ee26c"
  title: "原版能力、独立Windows与Browser宿主、系统依赖接入和默认本地插件清单的公开源码"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/20261121-original-tools/"
  title: "原名插件与独立宿主部署、原生会话和文件及Browser验证、Kimi清理与保留项"
- resource: "conversation://codex/01a1f952-5f22-7763-a636-222faaedf41a"
  title: "要求更新DCF星曜的Yard，检查网络、权限、MCP差异和Windows与WSL兼容性，发现的问题先不改"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/20261120-1438/deployment-result.json"
  title: "星曜 Yard 部署与兼容性排查 · deployment"
- resource: "https://github.com/Krual-T/codex-yard/commit/3f1e1ae9ed7f9fcc66d9ba3db81f2722b2a546f3"
  title: "星曜 Yard 部署与兼容性排查 · public-release"
- resource: "https://learn.microsoft.com/en-us/windows/wsl/networking"
  title: "星曜 Yard 部署与兼容性排查 · microsoft-networking"
- resource: "https://learn.chatgpt.com/docs/windows/wsl"
  title: "星曜 Yard 部署与兼容性排查 · openai-wsl"
- resource: "https://learn.chatgpt.com/docs/extend/mcp?surface=cli"
  title: "星曜 Yard 部署与兼容性排查 · openai-mcp"
- resource: "conversation://codex/01a1f9f9-ec76-7653-9724-1a196193ce89"
  title: "要求去掉多套后端，让桌面App、Yard和CLI使用同一个权威后端"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/backend-unification/20261121-020026/migration-result.json"
  title: "星曜 Yard 部署与兼容性排查 · shared-backend-deployment"
- resource: "https://github.com/openai/codex/blob/main/codex-rs/app-server-daemon/README.md"
  title: "星曜 Yard 部署与兼容性排查 · openai-daemon"
- resource: "https://github.com/openai/codex/blob/main/codex-rs/thread-store/src/local/rollout_lineage.rs"
  title: "分页历史按history_base解析源rollout，查找不到时返回missing source rollout"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/20261121-auth-guard/deployment-result.json"
  title: "补回审阅源文件，部署1e0aaa04登录判断修复；正式网页点击发送完成一轮并从侧栏打开审阅对话"
- resource: "file:///tmp/yard-xingyao-auth-live/result.json"
  title: "隔离浏览器验证正式HTTPS页面发送3.8秒完成、侧栏点击审阅439毫秒显示原消息，测试对话已归档"
- resource: "https://github.com/openai/codex/blob/main/codex-rs/app-server/src/request_processors/account_processor.rs"
  title: "认证状态根据当前model provider的requires_openai_auth配置返回"
- resource: "conversation://codex/01a1fcab-5142-74d1-a6ef-840f336ae922"
  title: "要求把星曜模型服务的requires_openai_auth全部改为false"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/20261121-provider-auth-false/result.json"
  title: "唯一fayu认证开关改为false，沿用现有API Key，正式网页发送及原审阅对话打开通过"
- resource: "https://github.com/openai/codex/blob/main/codex-rs/model-provider/src/auth.rs"
  title: "requires_openai_auth为false时使用provider专用Bearer凭证；缺少专用凭证时不附带认证头"
- resource: "https://learn.microsoft.com/en-us/windows/wsl/filesystems"
  title: "Windows与WSL文件系统互操作及路径格式"
- resource: "https://learn.chatgpt.com/docs/app-server"
  title: "图片输入支持image URL或localImage本地路径"
- resource: "https://github.com/openai/codex/issues/27552"
  title: "原版Windows App的WSL图片路径故障报告及远端图片分支核查记录"
- resource: "ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/20261121-attachment-handoff/"
  title: "星曜62ca0900部署、WSL真实CLI三入口图片字节、正式网关与网页识图、空闲切换和原App重连"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/45628614056"
  title: "公开 CI"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/44877624423"
  title: "公开 CI 通过"
- resource: "https://clingmoon-xingyao.taildeb999.ts.net:8765/"
  title: "星曜 Yard"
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

延伸阅读　[Yard 原生对齐修复 Items](/semantic/entities/projects/codex-yard/ui-parity-items.md) · [ThinkPad Yard 与 SSH 间歇连接失败](/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md) · [Yard 对话与文件的 Markdown 渲染回归](/semantic/entities/projects/codex-yard/markdown-rendering.md) · [Agent Yard](/semantic/entities/projects/agent-yard.md)

[《星曜 Yard 部署与兼容性排查》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/dcf-xingyao-yard.md)
