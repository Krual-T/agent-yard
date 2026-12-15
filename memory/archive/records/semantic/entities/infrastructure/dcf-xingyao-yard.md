---
type: Deployment and Diagnostic Record
title: 星曜 Yard 部署与兼容性排查
description: 11月26日经授权将WSL从mirrored改为NAT，恢复App原生MCP反向转发；三端共用daemon59，Yard三层访问、模型、附件及独立工具验收通过
tags: [infrastructure, codex-yard, xingyao, windows, wsl, mcp]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:44:15+08:00"
sources:
  - id: nat-network-deployment-20261126
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/nat-network-20261126/result.json
    author: agent:jarvis
    title: 经授权切换NAT并重启WSL，恢复原生MCP转发及认证初始化，记录三端、HTTPS、附件和独立工具验收
  - id: microsoft-wsl-network-configuration
    resource: https://learn.microsoft.com/en-us/windows/wsl/wsl-config
    author: Microsoft
    title: WSL2默认NAT，网络模式和ignoredPorts的配置及重启范围
  - id: native-ssh-deployment-20261126
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/native-ssh-20261125/result.json
    author: agent:jarvis
    title: App原生SSH复用daemon67，三端同会话、附件、重连和关闭App验收；配置备份及回退说明同目录
  - id: native-ssh-owner-request-20261126
    resource: conversation://codex/01a21321-b9ef-72e0-ade6-92fbc494c046
    author: human:tang-shaokun
    title: 追问为何使用中转以及官方直连能否使用，并要求解决
  - id: official-native-remote-connections
    resource: https://learn.chatgpt.com/docs/remote-connections
    author: OpenAI
    title: App原生远程主机连接入口
  - id: latest-yard-deployment-20261125
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/latest-20261125/deployment-result.json
    author: agent:jarvis
    title: 部署9f56ddc1，与公开版867d120f源码树一致，仅替换Web并保留daemon PID67
  - id: latest-public-release-20261125
    resource: https://github.com/Krual-T/codex-yard/commit/867d120f4c2ba7d2e5fd47f7d61045841752c12f
    author: project:codex-yard
    title: 最新文件区与空闲订阅回收公开源码，560项CI测试通过
  - id: markdown-metadata-deployment-20261122
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/markdown-metadata-20261122/deployment-result.json
    author: agent:jarvis
    title: 01:32部署d7a6f476，与公开版86e9a205源码树一致，保留8765、隐藏启动、通知与daemon
  - id: rich-previews-deployment-20261121
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/rich-previews-20261121/deployment-result.json
    author: agent:jarvis
    title: 部署8fb99402，源码树与公开版b5dff5ef一致，保留8765、隐藏启动、通知与daemon
  - id: restore-port-8765-20261121
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/restore-port-8765-20261121-233521/result.json
    author: agent:jarvis
    title: 按要求恢复HTTP8765，后台入口自动释放并恢复Tailscale HTTPS；本机、外部和桌面验证通过
  - id: background-resident-deployment-20261121
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/background-service-20261121-230358/result.json
    author: agent:jarvis
    title: 隐藏常驻启动部署，内部端口分离，SSH断开后的健康、单实例与桌面窗口验收
  - id: foreground-terminal-diagnosis-20261121
    resource: command://ssh/dcf-xingyao/2026-11-21-yard-foreground-terminal-readonly-inspection
    author: agent:jarvis
    title: 核对Windows计划任务、终端进程、隐藏登录入口、WSL启动脚本及实时服务健康
  - id: final-original-capabilities-release-20261121
    resource: https://github.com/Krual-T/codex-yard/commit/6fcb73a9b2694560987c0c39ea7570a2195ee26c
    author: project:codex-yard
    title: 原版能力、独立Windows与Browser宿主、系统依赖接入和默认本地插件清单的公开源码
  - id: original-capabilities-deployment-20261121
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/20261121-original-tools/
    author: agent:jarvis
    title: 原名插件与独立宿主部署、原生会话和文件及Browser验证、Kimi清理与保留项
  - id: standalone-capability-followup
    resource: conversation://codex/01a1f952-5f22-7763-a636-222faaedf41a
    author: human:tang-shaokun
    title: 重申无需App的产品目标，要求开发缺失能力、记录已有能力接入，WSL由侧边会话处理
  - id: owner-request
    resource: conversation://codex/01a1f952-5f22-7763-a636-222faaedf41a
    author: human:tang-shaokun
    title: 要求更新DCF星曜的Yard，检查网络、权限、MCP差异和Windows与WSL兼容性，发现的问题先不改
  - id: remote-inspection
    resource: command://ssh/dcf-xingyao/2026-11-20-yard-deployment-and-readonly-audit
    author: agent:jarvis
  - id: deployment
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/20261120-1438/deployment-result.json
    author: agent:jarvis
  - id: public-release
    resource: https://github.com/Krual-T/codex-yard/commit/3f1e1ae9ed7f9fcc66d9ba3db81f2722b2a546f3
    author: project:codex-yard
  - id: microsoft-networking
    resource: https://learn.microsoft.com/en-us/windows/wsl/networking
    author: Microsoft
  - id: openai-wsl
    resource: https://learn.chatgpt.com/docs/windows/wsl
    author: OpenAI
  - id: openai-mcp
    resource: https://learn.chatgpt.com/docs/extend/mcp?surface=cli
    author: OpenAI
  - id: shared-backend-request
    resource: conversation://codex/01a1f9f9-ec76-7653-9724-1a196193ce89
    author: human:tang-shaokun
    title: 要求去掉多套后端，让桌面App、Yard和CLI使用同一个权威后端
  - id: shared-backend-deployment
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/backend-unification/20261121-020026/migration-result.json
    author: agent:jarvis
  - id: openai-daemon
    resource: https://github.com/openai/codex/blob/main/codex-rs/app-server-daemon/README.md
    author: OpenAI
  - id: review-thread-history-diagnosis
    resource: command://ssh/dcf-xingyao/2026-11-21-review-thread-missing-ancestor-diagnosis
    author: agent:jarvis
    title: 正式Yard复现missing source rollout，核对Windows源文件及迁移快照，使用0.171.0隔离副本验证恢复14轮历史
  - id: upstream-rollout-lineage
    resource: https://github.com/openai/codex/blob/main/codex-rs/thread-store/src/local/rollout_lineage.rs
    author: project:codex
    title: 分页历史按history_base解析源rollout，查找不到时返回missing source rollout
  - id: wsl-conversation-health-20261121
    resource: command://ssh/dcf-xingyao/2026-11-21-shared-home-history-audit-and-real-turn
    author: agent:jarvis
    title: 核对三端实际入口、含压缩表示的161条历史引用链，正式Yard临时会话真实回复OK并完成，抽测另一旧对话恢复成功
  - id: auth-guard-and-review-repair-20261121
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/20261121-auth-guard/deployment-result.json
    author: agent:jarvis
    title: 补回审阅源文件，部署1e0aaa04登录判断修复；正式网页点击发送完成一轮并从侧栏打开审阅对话
  - id: auth-guard-ui-evidence-20261121
    resource: file:///tmp/yard-xingyao-auth-live/result.json
    author: agent:jarvis
    title: 隔离浏览器验证正式HTTPS页面发送3.8秒完成、侧栏点击审阅439毫秒显示原消息，测试对话已归档
  - id: local-xingyao-auth-config-comparison-20261121
    resource: command://codex-yard/2026-11-21-local-and-xingyao-auth-configuration-comparison
    author: agent:jarvis
    title: 对照两端config.toml及实时account/read；本机provider关闭内置OpenAI认证，星曜开启并使用API Key账号
  - id: upstream-provider-auth-status
    resource: https://github.com/openai/codex/blob/main/codex-rs/app-server/src/request_processors/account_processor.rs
    author: project:codex
    title: 认证状态根据当前model provider的requires_openai_auth配置返回
  - id: provider-auth-false-owner-request-20261121
    resource: conversation://codex/01a1fcab-5142-74d1-a6ef-840f336ae922
    author: human:tang-shaokun
    title: 要求把星曜模型服务的requires_openai_auth全部改为false
  - id: provider-auth-false-deployment-20261121
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/20261121-provider-auth-false/result.json
    author: agent:jarvis
    title: 唯一fayu认证开关改为false，沿用现有API Key，正式网页发送及原审阅对话打开通过
  - id: upstream-custom-provider-credentials
    resource: https://github.com/openai/codex/blob/main/codex-rs/model-provider/src/auth.rs
    author: project:codex
    title: requires_openai_auth为false时使用provider专用Bearer凭证；缺少专用凭证时不附带认证头
  - id: windows-clipboard-wsl-path-diagnosis-20261121
    resource: command://ssh/dcf-xingyao/2026-11-21-windows-clipboard-wsl-path-diagnosis
    author: agent:jarvis
    title: 原始会话记录确认Windows图片路径读取失败；WSL挂载路径可读98433字节PNG，公共转发器只转发字节
  - id: microsoft-filesystems
    resource: https://learn.microsoft.com/en-us/windows/wsl/filesystems
    author: Microsoft
    title: Windows与WSL文件系统互操作及路径格式
  - id: attachment-portability-source-review-20261121
    resource: command://codex-yard/2026-11-21-attachment-portability-source-and-design-review
    author: agent:jarvis
    title: 核实既有上传链、失败项被移除及Linux命令边界；附件跨系统方案经独立审阅修订通过，尚未实施
  - id: openai-app-server-attachments
    resource: https://learn.chatgpt.com/docs/app-server
    author: OpenAI
    title: 图片输入支持image URL或localImage本地路径
  - id: upstream-windows-wsl-image-issue
    resource: https://github.com/openai/codex/issues/27552
    author: project:codex
    title: 原版Windows App的WSL图片路径故障报告及远端图片分支核查记录
  - id: original-app-attachment-static-inspection
    resource: command://codex-yard/2026-11-21-original-app-attachment-static-inspection
    author: agent:jarvis
    title: 只读核对26.1013.40934发行包；本地路径、远端图片data URL及fs/writeFile或文件上传分支
  - id: attachment-handoff-implementation-20261121
    resource: command://codex-yard/2026-11-21-attachment-handoff-implementation-and-validation
    author: agent:jarvis
    title: 公共实现d11d662e与独立复审；本机481项、网页重试、屏蔽App安装后的CLI与UI验证
  - id: attachment-handoff-deployment-20261121
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/20261121-attachment-handoff/
    author: agent:jarvis
    title: 星曜62ca0900部署、WSL真实CLI三入口图片字节、正式网关与网页识图、空闲切换和原App重连
---

# 星曜 Yard 部署与兼容性排查

2026-11-20 更新邓采方星曜的 Yard，11 月 21 日按汤少坤要求统一三端权威后端，11 月 26 日进一步切换为 App 官方原生 SSH 接入。现行连接以本页 11 月 26 日记录为准，后文保留各日期的部署快照。11 月 16 日的修复历史见[两机 WSL 排查](/semantic/entities/infrastructure/wsl-network-and-performance.md)，设备身份见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。

11 月 21 日，按本人要求在 LifeKernel 本机开发独立能力，补全接入说明，同步到公开 GitHub 并部署星曜。原名插件与独立宿主已安装，该次验收保留在后文；产品实现与本机验证见[Yard 项目页](/archive/records/semantic/entities/projects/agent-task-workbench.md)。

## 11 月 26 日 01:03：切换 NAT，恢复 App 原生 MCP

汤少坤明确批准“允许，并改为 nat”。执行前复查共享 daemon 的 9 个已加载会话均为空闲，无训练、构建或发布进程，并取得既有部署锁与服务更新锁。Windows `%USERPROFILE%\.wslconfig` 仅将 `networkingMode=mirrored` 改为 `networkingMode=nat`，保留 `dnsTunneling=true`、`autoProxy=true` 和默认 `localhostForwarding=true`。先关闭 App、停止 Yard 启动任务并请求 daemon 正常退出，再执行 `wsl --shutdown`，通过原有任务和 App 入口恢复服务。WSL 实际报告 `nat`。

当前 Moonguard 三端共用 daemon PID `59`、版本 `0.171.0`，Yard PID 为 `360`；此次重启替换了原 PID `67` 和 `934248`。权威 home、Unix socket、Yard 源码与 `.env` 沿用原配置，`18766` 转发保持停用。Windows 桌面工具宿主继续使用原命名管道。

NAT 解决了 Windows 与 WSL 的同号端口冲突。验证 App 时，SSH 在 Linux `127.0.0.1:50629` 建立真实 `sshd` 监听，App 成功连接，原生 MCP 完成认证初始化并提供包含本版本 4 项 `codex_app` 工具的目录；正常 App 入口重开也没有再出现 `desktop_mcp_unavailable`。此处做了只读协议验收，没有向其他会话发送消息或创建委派任务。

App 的实际对话执行了 Linux 命令，CLI 在同一 thread ID 接续回复并显示于 App，Yard 通过自身入口读到相同历史。App 再次上传并读取 27 字节文本附件，校验首行一致；一条切换前的 Moonguard 业务会话可读取 3 轮历史。Yard 新测试会话完成模型回复，独立 `node_repl` 实际输出校验值。关闭 App 后，Yard、daemon 和 12 项固定会话工具继续工作，独立工具能列出 Moonguard 项目。

App 原生工具与 Yard 独立工具分别验收：该 App 测试会话未提供 `node_repl`，Yard 测试会话提供并执行成功。工具可用范围还取决于各客户端的插件选择和会话配置，网络切换没有统一这些选择。版本差异见[会话工具注册说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/native-app-tools.md#explicit-registration-for-app-and-yard)。

WSL 本地 HTTP、Windows `localhost:8765`、外部 Tailscale HTTPS 均通过，健康状态为 `connected=true`、`executionMode=shared-daemon`。Yard 保存的界面状态、通知密钥、设备和偏好与切换前一致，通知发送记录因本轮测试增长。两个测试会话已归档，调试启动已退出，正常入口已恢复。

备份、逐项验收和回退步骤保存在 `/home/clingmoon/.local/share/codex-yard/deployment-backups/nat-network-20261126/`。回退只恢复 `.wslconfig` 的 `mirrored` 原值，并在空闲维护窗口重启 WSL、按原入口恢复服务；保留新增会话和 SQLite。此前原生 SSH 接入及附件验收见下节。

## 11 月 26 日：App 使用官方 SSH 连接共享后台

Windows App `26.1120.6357.0` 使用 SSH 主机 `星曜 WSL（共享后台）`，别名 `Xingyao-WSL-Shared`，连接 Linux daemon `0.171.0`。Moonguard 的权威 home 为 `/home/clingmoon/.codex`。首次 SSH 切换期间，daemon PID `67`、Yard PID `934248` 持续运行；其后经授权的 NAT 重启更新了 PID，当前值见上节。Yard 正式源码、`.env`、8765 入口及 Tailscale HTTPS 沿用原部署。

| 客户端 | 现行连接 |
| --- | --- |
| Windows App | 原生 SSH → Windows OpenSSH → `wsl.exe` 标准输入输出上的系统 `sshd -i` → 官方 `codex app-server proxy` → 原 Unix socket |
| Yard | `/home/clingmoon/.codex/app-server-control/app-server-control.sock` |
| CLI | 原 Linux 入口及显式 `--remote unix:///home/clingmoon/.codex/app-server-control/app-server-control.sock` |

旧部署通过 `CODEX_APP_SERVER_WS_URL` 和自维护 Node `18766` 入口连接共享后台，App 将全局 WebSocket 的宿主归入 Windows，本地附件路径和命令环境随之出现跨系统错误。后来恢复的 App WSL stdio 模式又会单独启动后台。本次实读已安装 App 的原生 SSH 实现并完成实际连接，将 Moonguard 项目绑定到 SSH 主机，App 因而采用 Linux 远端身份和自己的附件上传流程。`18766` 已退出且无监听；Windows 用户级 `CODEX_APP_SERVER_WS_URL`、`CODEX_APP_SERVER_FORCE_CLI` 保持清除。

Linux 新增 `/home/clingmoon/.local/bin/codex-wsl-ssh-session`，每条 SSH 连接启动系统的非 root `sshd -i`，先通过原 `codex-backend-start` 幂等复用后台。专用配置、主机密钥和授权公钥位于 `~/.ssh/codex-wsl-*`；Windows 专用身份及主机固定记录位于 `~/.ssh/codex_xingyao_wsl_*`，SSH 别名追加在原配置末尾。安装系统 `openssh-server`、SFTP 支持及对应安全更新，`ssh.service`、`ssh.socket` 均禁用，没有新增 SSH TCP 监听端口。SSH 会话设置 `CODEX_SSH_SKIP_APP_SERVER_BOOT=true`，避免 App 的引导逻辑另外启动后台。

App 的原 Moonguard 项目 ID、目录和名称保留，只迁移其主机绑定及相关已保存的会话归属。正常启动仍使用已注册的 App 和 `%LOCALAPPDATA%\CodexYard\Start-Shared-Codex.ps1`；测试用调试启动已退出，正常入口已验证连接成功。

实际验收使用一个临时会话：App 在 `/home/clingmoon/Moonguard` 执行只读命令，返回 Linux WSL2 内核；图片识别为绿色；文本首行与校验值一致；11 MiB 文件通过 App 的原生 SFTP 分支上传，读取到 `11,534,336` 字节及正确首行。Yard 通过自身 `/native-host` 入口读到同一 thread ID 和完成结果，CLI 在该会话续接后，回复实时显示在 App 中。模拟终止单条 SSH 传输后约 2 秒重连；关闭 App 后，原 daemon、Yard 和 12 项固定会话工具继续服务。新会话的独立 `node_repl` 工具实际调用返回校验值。

首次 SSH 切换后，App 原生桌面 MCP 在 mirrored 网络中与 Windows 同号端口冲突，日志为 `Address already in use`，随后回退到聊天连接；此问题已在上节 NAT 切换后解决。没有修改 App 安装包或 daemon 版本，也没有通过 `ClearAllForwardings` 隐藏失败。显式点击 App 的“重启后台”可能影响共享 daemon，维护前仍须确认所有客户端空闲。

备份、验收回执与回退步骤位于 `/home/clingmoon/.local/share/codex-yard/deployment-backups/native-ssh-20261125/`。回退时先确认空闲并关闭 App，再按 `rollback.md` 选择性恢复 SSH 别名与项目主机绑定；保留之后产生的会话、数据库和其他 App 状态。不要整体覆盖旧 `.codex-global-state.json` 或 SQLite。通用配置见[共享后台说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/shared-backend.md)。

## 11 月 25 日 22:11：发布最新版并更新星曜

GitHub `main` 从 `86e9a205` 更新至 [867d120f](https://github.com/Krual-T/codex-yard/commit/867d120f4c2ba7d2e5fd47f7d61045841752c12f)，对应 LifeKernel `33e2b649` 的 Yard 模块，源码树为 `9ceeb7da673d79a01f643b39f49c279505ea191a`。发布历史只带入独立产品内容，[公开 CI](https://github.com/Krual-T/codex-yard/actions/runs/45628614056) 类型检查和全部 560 项测试通过。星曜正式 `main` 从 `d7a6f476` 快进到保留两端历史的合并提交 `9f56ddc1`，源码树与公开版本相同。

此次包含[文件区图标、路径和布局修复](/semantic/entities/projects/codex-yard/ui-parity-items.md)，以及[空闲订阅回收](/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md)。普通会话、侧边聊天和已打开的子智能体视图都接入同一订阅管理器：每个页面、每个主机最多保留 10 个符合回收条件的空闲订阅，空闲 3 小时后释放；超过 10 个时先释放较旧的条目。仍挂载的视图、运行中任务、未发送输入、在途写入和待回答请求继续保留。后端运行资源是否卸载还取决于其他客户端和后端自身的生命周期，不删除历史或父子关系。

额外使用独立 CLI `0.172.0`、临时 home 和回环模拟模型完成 11 项侧边聊天检查，实际观察到关闭视图后 3 小时自动发出 `thread/unsubscribe`，随后重新打开恢复原有消息和父会话关系；关闭运行中面板后的任务、工具调用及服务重启后恢复也通过。子智能体视图的覆盖范围经共享 `Sidechat` / `useConversation` / `ThreadSubscriptions` 调用路径核对。实际星曜 daemon 继续使用 `0.171.0`。

星曜隔离工作树完成安装、类型检查和全部 560 项测试。持有原有构建、部署和服务更新锁后，仅通过既有隐藏 Windows 任务替换 Web，网页 PID 从 `134481` 变为 `934248`，共享 daemon 的 PID `67`、启动标识和版本均保持原值。本人明确授权 Web 在后端工作期间重启；部署前 4 个运行中会话在事后复查时，2 个继续 `inProgress`，2 个正常 `completed`，最近轮次错误均为空。

`.env`、权威数据目录、启动脚本、Windows 任务定义、Tailscale HTTPS 8765 映射、1 台通知设备的注册与偏好，以及定时任务定义和历史均保持。正式 HTTPS 在 1440px 桌面、390px 窄屏通过检查，沿用星曜现有浅色设置：原版文件树、13px 字号与 28px 行高、蓝色切换按钮、12px 目录箭头、路径选文件、文件标签、Markdown 默认渲染、源码切换和原件下载一致性均正常；页面异常、本站资源失败和创建或修改会话的 RPC 均为 0。

部署回执、旧依赖、回退材料、隔离构建和后端连续性检查保存在 `/home/clingmoon/.local/share/codex-yard/deployment-backups/latest-20261125/`；验证工作树已回收，主题分支与提交保留。汇总、侧边聊天及正式网页证据见[本次发布报告](../../projects/codex-yard/.local/github-xingyao-20261125/report.md)。已打开的旧网页刷新后采用新版前端与回收策略。

## 11 月 21 日：独立能力部署与验收

正式仓库仍为 `/home/clingmoon/projects/codex-yard`，权威 home 为 `/home/clingmoon/.codex`，实际 backend 仍是 CLI `0.171.0`。独立能力发布时只重启 Yard 网页，部署前后共享 daemon PID 都是 `67`；通知仍有 1 台订阅设备，定时任务正常、无执行中任务。Tailscale HTTPS 8765 的配置前后相同。独立能力源码为 GitHub `6fcb73a9b2694560987c0c39ea7570a2195ee26c`，当时工作区干净；[公开 CI 通过](https://github.com/Krual-T/codex-yard/actions/runs/44877624423)。16:59 正式源码已在这一版本上增加登录判断修复，运行版本为 `1e0aaa04`，见下方修复记录。

原名 `documents`、`pdf`、`spreadsheets`、`presentations`、`template-creator`、`computer-use`、`browser`、`chrome` 八个 `@codex-yard` 包均已通过原生后端安装。新包全局默认关闭，Yard 用原生嵌套 `plugins` 配置按会话启用并关闭同名旧包及 App 管理的 `unified-computer-use`，保留 App 的全局配置。最终现场读取到九项原名 Skill，均指向已安装缓存，目录约146毫秒、新临时会话约210毫秒；原 REPL 返回42，标题整理的三项已信任钩子继续加载，全局八包仍为false。原生0.171真实模型请求另已验证会话专用开关能注入原Skill，旧quoted flat配置负对照失败。此前同一宿主的 `codex_app`、`node_repl` 均 connected，`cua_repl` disabled；本轮无外部模型请求。已加载的会话需通过新建或派生会话才能采用新配置。

Computer Use、Browser、Chrome 的九项新钩子在正式后端仍为 `untrusted`。原界面的 Hooks 清单读取全局插件开关，需本人先在 Settings → Plugins 临时启用要审核的包，打开新 Yard 会话，从原生 Review hooks 弹窗检查并允许，随后再关闭该包的全局开关。未自动写入信任状态；生产会话的结束清理需完成这一步后使用。原界面的独立 Skills 设置页按原设计隐藏插件 Skill；输入框 Skill 选择器使用完整目录，新工作台的 Skills 页也可直接查看。

- **Windows Computer Use：** 原版 Windows Sky 0.7.24 已复制到 `%LOCALAPPDATA%\CodexYard\Standalone\computer-use`，独立 Windows Node 24.11.1 和独立 CLI 承载当前用户交互式、Limited 的 `Codex Yard Computer Use` 任务，生产管道为 `\\.\pipe\codex-yard-computer-use`。生产任务和管道运行正常，验证任务已移除；原版输入、窗口、截图和关闭动作此前在隔离测试窗口通过。Windows 原 REPL 在交互式用户会话返回 42；Session 0 出现 `0xC0000142`，因此后台桌面能力依赖用户已登录且桌面解锁。
- **Browser：** Yard 自带 Agent Browser 使用独立 Chromium，入口为右侧 More tools → Agent Browser，无需 GPT/ChatGPT 扩展。星曜原 Browser client/service + CLI 0.171.0 + Chromium 156.0.8078.4（正常 sandbox）20 项检查通过，覆盖会话专用Skill加载、点击、输入、iframe、截图、弹窗、会话隔离和已授权钩子的结束清理。个人 Chrome 路线另外需要官方扩展及独立 native host；官方扩展当前未安装，未完成个人 Chrome 端到端验收。
- **文件：** 独立文件运行时位于 `~/.local/share/codex-yard/artifact-runtime`，原包 26.909.61513、artifact-tool 2.8.59。Ubuntu 22.04 的 glibc 2.35 与随包 LibreOffice/Poppler ABI 不兼容；已安装 Jammy LibreOffice 7.3.7.2，私有 runtime override 明确链接该版本与系统 Poppler 22.02，原链接已备份。Word/PDF 生成读取与渲染、XLSX 公式42导出重读与渲染、PPTX 导出渲染、模板创建更新全部实测通过。没有升级系统 glibc，接入与回退写入项目说明。
- **标题整理：** 现有 `0.5.9+local.20261121` 插件已安装并启用，真实共享后端 Skills 清单可见、无加载错误，既有三项钩子已 trusted；未用另一份上传目录覆盖它，也未声称完成真实对话自动触发验收。

按本人新要求，Kimi WebBridge 后台、目录、Windows/WSL Skills 已删除，10086 端口已关闭。备份在 `%LOCALAPPDATA%\CodexYard\Backups\kimi-webbridge-20261121`。Kimi Chrome 扩展 `fldmhceldgbpfpkbgopacenieobmligc` 仍在：原 Computer Use 的浏览器 URL 校验拒绝继续操作后已停止，没有改用其他方式处理 Chrome。个人 Chrome 官方扩展缺失及这项残留需分别处理。

运行文件与配置的备份、安装结果及验证保存在 `~/.local/share/codex-yard/deployment-backups/20261121-original-tools/`，最终代码更新记录在其 `final-deploy-3-session-skills/`，Windows Computer 安装目录有独立 `restore.ps1`。独立能力部署时发现 WSL 进程随 SSH 会话结束退出，曾使用当前用户的前台计划任务保活；23:09 已将同一任务改为隐藏常驻并增加登录触发，见下方后台启动记录。没有改 WSL 网络模式或防火墙。最终 Skill 清单另报告一条旧 `openai-primary-runtime` 市场路径仍指向 Windows `C:\Users\Clingmoon\.cache\codex-runtimes\…`，在 WSL 中 ENOENT；保留此共享配置，新的八包独立目录正常。Draw.io 启动失败、OpenAI 文档 MCP 403、缺失 SSH alias、旧 cwd 等仍按下文历史证据跟进。

## 11 月 21 日：三端共用一个后端

02:14 切换验收时，Windows 桌面 App、Yard 和 CLI 已连接 Ubuntu WSL 中同一个 `0.171.0` daemon，实际会话后端 PID 为 `248218`。权威目录为 `/home/clingmoon/.codex`，SQLite 为其中的 `sqlite/`。原 `.codex-app` 目录已经归档，活动路径下没有第二个 Codex home。

| 入口 | 02:14 切换验收时的接入方式与证据 |
| --- | --- |
| Yard | `.env` 与启动脚本使用 `.codex`，socket 为 `.codex/app-server-control/app-server-control.sock`。网页 PID `248550`；HTTPS `/api/status` 返回 `connected=true`、`appServerVersion=0.171.0`、`executionMode=shared-daemon` |
| Linux CLI | `~/.local/bin/codex` 统一设置 Linux home，使用 daemon 的 `current/bin/codex`，会话命令显式指定 `--remote unix://...`。真实 TTY 中 `resume --all` 已显示原有会话列表，未发送模型请求 |
| Windows CLI | 用户 `.local/bin/codex.ps1` 和 `codex.cmd` 调用 WSL 的同一入口，保留工作目录与参数；PowerShell `Get-Command codex` 已命中新入口，`--version` 返回 `0.171.0` |
| Windows App | 原版本 `26.1111.2228.0`，在已登录桌面的 Session 1 运行，主进程 PID `26552`。通过 `CODEX_APP_SERVER_WS_URL=ws://127.0.0.1:18766/rpc` 接入；其 TCP 连接所有者为该 App，日志报告 `currentVersion=0.171.0`、初始化成功、状态转为 `connected` |

`18766` 由独立 Linux Node 进程 `248350` 转发到唯一的 Unix socket，只绑定 `127.0.0.1`。它负责协议转发，没有单独的模型后端或会话目录。daemon 的更新进程为 `248295`。先前的两个 daemon、两个更新进程及 App 自管 WSL stdio 后端均已停止；没有改 App 安装包。

公共启动入口为 `/home/clingmoon/.local/bin/codex-backend-start`。Yard 的 `codex-yard-start` 先启动或复用公共后端与转发入口，并显式设置 Linux PATH；Windows 登录触发及隐藏常驻方式见下方后台启动记录。Windows 用户级 `CODEX_HOME` 及 `WSLENV` 中原有 `CODEX_HOME/p` 已移除；Windows App 的界面偏好仍使用默认 Windows 用户目录。认证文件已保存到 Linux 权威 home，权限为 `0600`，不再通过符号链接读取 Windows 认证文件。新 daemon 没有继承旧进程的 `7897` 代理环境；Clash 与 WSL 网络模式未调整。

### 迁移与回退

切换前确认 Yard、普通 WSL daemon 的已加载会话为空，App 已加载的两个会话均为 `idle`。停止相关进程后备份 SQLite、配置及启动入口，再迁移插件缓存、Skills、规则、会话和附属数据。共享库保留 161 条会话记录，并将其 rollout 路径统一为权威 home。切换验收按数据库原始路径命中 83 份当前文件，其余 78 条具有 `.jsonl.zst` 压缩表示，已于当天 16:23 补查确认。此前将这 78 条记为文件缺失的判断漏计了压缩表示；161 条当前文件均可定位。两条审阅对话共用的祖先文件当时缺失，16:59 前已补回并完成正式读取，详见下方修复记录。

Linux 备份位于 `/home/clingmoon/.local/share/codex-yard/backend-unification/20261121-020026/`：`files/` 保存原配置，`sqlite.before/` 保存数据库快照，`legacy-codex-app/` 保存原 home，`before.json` 和 `migration-result.json` 记录迁移前后状态。Windows 环境变量与 Tailscale 配置备份位于 `%LOCALAPPDATA%\CodexYard\BackendUnification-20261121\`。回退前同样需要确认三端无活动任务，再停公共入口、恢复配置、旧 home 和 Windows 变量，最后启动旧服务。仅在切换后尚未产生新数据时整体恢复 SQLite 快照；已有新会话时需保留当前库和文件，反向迁移路径并合并所需状态。保留备份期间不要让旧更新进程继续运行。

Tailscale HTTPS 仍为原 `8765` 入口，前后配置一致。此次按原已知顺序临时关闭这一条 Serve 入口，启动 WSL 网页后恢复，没有更改端口或防火墙。App 的第一次 SSH 启动落在 Session 0，进程退出后改为通过该用户的交互式一次性计划任务启动；验证任务成功后已删除该临时任务。辅助启动脚本保留在 `%LOCALAPPDATA%\CodexYard\Start-Shared-Codex.ps1`。

### 仍需处理的能力与网络问题

本节接续11月21日的状态。后续11月26日已配置并验收原生SSH入口，切换NAT后恢复App原生MCP同号端口反向转发；现行连接与恢复范围见[26日记录](#11-月-26-日-0103切换-nat恢复-app-原生-mcp)。旧cwd和其他外部MCP握手未在该次验收中逐项复查，继续按具体对象保留缺口。下文11月20日的工具与插件差异保留为历史快照。

在可丢弃 home 和仅指向 localhost 的模型配置中检查 CLI 参数：`exec` 可使用共享 endpoint；独立 `codex review` 在 `0.171.0` 会直接拒绝 `--remote`，当前公共入口保留这一错误，代码审查可从共享 TUI 的 `/review` 发起。该探测没有使用真实认证或向模型发送请求。

11月21日的Windows桌面接入使用当时安装包支持的环境变量。静态检查同时覆盖已安装 `26.1117.3838.0` 的相同 WebSocket 覆盖入口，但没有切换到该版本运行；REA 证据 `ev_485a3735e5466b738834b8e7295722116dcbda9c7d6048e865fa20518f42ca95` 只覆盖选定的旧版传输模块，实际连接结论另由新进程、TCP 连接和初始化日志确认。该环境变量接入已于26日由原生SSH替代；通用接入说明见 [Yard 共享后端文档](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/shared-backend.md)。

## 11 月 21 日：审阅对话缺少原始历史页

14:01 完成排查。“审阅开题报告表述与框架图”的 ID 为 `01a1f885-1ed0-7161-ad9b-81ff37ed2db9`。正式 Yard 当时运行 `e6cbdc48`，连接 WSL 的 `0.171.0` daemon；读取元数据约 4.8 毫秒，最近两轮摘要约 4.1 毫秒，恢复请求约 369 毫秒返回 `invalid paginated history lineage for 01a1f885-1ed0-7161-ad9b-81ff37ed2db9: missing source rollout`。

当前历史页位于 `/home/clingmoon/.codex/sessions/2026/11/20/rollout-2026-11-20T21-04-10-01a1f885-1ed0-7161-ad9b-81ff37ed2db9_01a1f90e-a956-7970-82ff-67bee18de23c.jsonl`，大小 11,915,181 字节，984 行均能解析。其 `history_base` 引用同一会话的原始页，截止序号为 473、截止字节为 2,726,344。WSL 权威 home 缺少该原始页；完整原件仍在 Windows 的 `/mnt/c/Users/Clingmoon/.codex/sessions/2026/11/20/rollout-2026-11-20T18-33-56-01a1f885-1ed0-7161-ad9b-81ff37ed2db9.jsonl`，大小 2,744,031 字节。原件头部 ID 匹配、没有更早的 `history_base`；指定截止位置正好包含序号 0–472 的 473 行，下一行为序号 473。

后端统一前的 `sqlite.before/state_5.sqlite` 记录指向 Windows 的后续页，统一后指向 WSL 的后续页。迁移记录中的“83 份 rollout 迁移前后均可读”核对的是数据库直接引用的当前文件；这条分页会话还依赖未进入新 home 的原始页。因此后续迁移验收需要沿 `history_base` 检查完整引用链。会话工作目录实际存在；排查时 WSL 可用内存约 14 GiB、swap 使用为零。

使用同一 `0.171.0` 二进制和 SQLite 一致性快照，在两个临时隔离 home 做对照；模型地址限定到回环未监听端口，没有发送模型消息。缺少原始页的副本稳定复现同一错误；另一副本只增加未改动的 Windows 原件，恢复约 236 毫秒，状态为 `idle`，14 轮历史均为 `completed`，读取到末尾没有下一页。隔离目录和自建进程已清理。

14:01 当时完成排查与隔离恢复验证，正式权威目录尚未补回原件。16:59 前已完成下述正式恢复。恢复保留现有后续文件、会话 ID 和数据库；若需撤回新增文件，先确认会话空闲及新增文件未被改写，再仅撤回该新增副本。

### 16:23：三端入口、历史范围与真实一轮测试

本人继续询问以后是否统一在 WSL、其他对话是否正常，并要求确认能否开启一轮对话。本轮读取正式配置与连接状态，并通过正式 Yard 测试。

Yard 的 `.env` 仍指定 `/home/clingmoon/.codex`、其中的 `sqlite/` 及共享 socket；Linux CLI 启动入口强制同一 home 并连接同一 daemon。Windows 用户级 `CODEX_APP_SERVER_WS_URL` 为 `ws://127.0.0.1:18766/rpc`，桌面 App 的 `ChatGPT` 进程 PID `17132` 实际连接该端口，用户级 `CODEX_HOME` 为空。按当前统一配置，三端新增会话历史写入 WSL 权威 home；Windows 仍保留界面偏好和迁移前的历史原件。

完整扫描 WSL 的 `sessions/` 与 `archived_sessions/`，共 246 份历史文件，其中 201 份为 `.jsonl.zst`；所有文件头均可读取。计入压缩表示后，数据库 161 条记录的当前文件全部可定位，159 条的祖先引用链齐全。“审阅开题报告表述与框架图”及已归档的“审阅开题报告表述与框架图 (2)”当时均缺同一原始文件，ID 分别为 `01a1f885-1ed0-7161-ad9b-81ff37ed2db9`、`01a1f911-a5d4-7820-a90a-013b1c30119d`。该文件已于后续修复中补回。

在 `/home/clingmoon/Moonguard` 经正式 Yard 创建临时 `ephemeral` 会话，使用当前 `fayu/gpt-6.1-sol`、`max` 默认设置与只读权限，输入仅要求回复 `OK`。会话创建约 269 毫秒；真实模型返回 `OK`，从测试开始至 `turn/completed` 约 8.95 秒，状态为 `completed`、无错误。测试结束已取消订阅，未创建持久对话。另抽测既有“生成双路线科研绘图提示词”（`01a1f978-852e-7a12-b950-5428505f0e53`），恢复约 213 毫秒、状态 `idle`，最近两轮均可读。文件与引用链检查覆盖全部 161 条；真实恢复抽测这一条其他旧对话，真实模型轮次使用临时测试会话。

### 16:59：正式恢复审阅对话并修复网页发送

本人再次反馈无法使用，截图在新对话输入框上方显示 `Sign in to Codex to send a message.`。正式 `account/read` 同时返回 `requiresOpenaiAuth:true` 和 `account:{type:"apiKey"}`。`src/workspace/host.ts` 的 `ensureSignedIn()` 原先仅根据前者抛错，把服务的认证要求当成了账号缺失；既有模拟后端默认返回 `account:null, requiresOpenaiAuth:false`，没有覆盖这组已登录状态。16:23 的真实模型测试经后端 RPC 发起，跳过了前端检查，因此需要补做网页发送验收。

已将未改动的 2,744,031 字节 Windows 原件原子补入 WSL 权威 home 的同名路径，权限 `0600`；保留 Windows 原件、WSL 后续文件和数据库。正式 `thread/resume` 约 922 毫秒返回 `idle`，原对话 14 轮历史完整读到末尾。已归档副本保持归档，直接读取其 19 轮历史成功。

登录检查改为同时满足“需要认证”和“账号为空”才拒绝发送。LifeKernel 主题提交 `a835a2dc` 已集成到 `main`；星曜通过仅含 Yard 模块内容的增量 bundle 快进到 `1e0aaa04d5d2e86c5e9dc41824dfcd4e27312b61`，父节点是已部署的公开 `6fcb73a9`，本次未向公开远端推送。类型检查、472 项普通测试通过；新增的隔离 React 页面回归覆盖 API Key、ChatGPT、无需 OpenAI 认证的自定义服务三种可发送状态，以及账号缺失时拒绝发送并保留草稿。

切换前等待“规划开题报告实验结果”结束并确认两条已加载会话均为 `idle`，调度器和待处理请求均为零；持有现有部署锁及服务更新锁后构建。仅切换 Yard 网页，公共 daemon PID 仍为 `67`；Tailscale HTTPS 8765 配置前后相同，通知订阅和调度器正常，正式 Git 工作区干净。源码与构建备份、构建日志和结果保存在 `~/.local/share/codex-yard/deployment-backups/20261121-auth-guard/`。

最终从正式 HTTPS 网页新建 Moonguard 测试对话，点击发送后约 3.815 秒显示 `OK` 并结束生成；测试对话 `01a1fd52-de7c-7392-836b-3536b68da6e5` 已通过界面归档。随后从侧栏实际点击原审阅对话，约 439 毫秒显示原有消息，输入框可见，无页面脚本异常。旧浏览器页面需要刷新加载新的登录判断。私人截图、页面可访问树和结果暂存 `/tmp/yard-xingyao-auth-live/`，未纳入 Git。

17:06 本人进一步追问为何本机没有触发、星曜触发。直接对照两端配置与实时 API：本机选中的 provider 为 `OpenAI`，其 `requires_openai_auth=false`，`account/read` 返回 `requiresOpenaiAuth:false, account:null`；星曜选中 `fayu`，其 `requires_openai_auth=true`，返回 `requiresOpenaiAuth:true, account:{type:"apiKey"}`。旧前端在本机跳过错误拦截，在星曜会进入错误拦截。两边实际 CLI 版本分别为 `0.169.1` 与 `0.171.0`；直接触发差异已在 provider 认证配置中确认。既有模拟后端同样默认返回 `false`，测试也一直跳过该错误分支，现已补上上述四种账号状态回归。此次对照未修改两端认证配置或重启服务。

### 17:19：按要求关闭星曜模型服务的内置账号认证要求

汤少坤随后明确要求把星曜的 `requires_openai_auth` 全部改为 `false`。权威 `/home/clingmoon/.codex/config.toml` 中只有 `[model_providers.fayu]` 一处为 `true`，现已原子改为 `false`，该字段剩余 `true` 为零。切换前确认已加载的三条会话均为 `idle`，持有现有部署锁和服务更新锁；没有修改其他功能布尔开关。

关闭该要求后，Codex 从模型服务自身读取凭证。已沿用原 `auth.json` 中同一 API Key，配置为 `fayu.experimental_bearer_token`，模型地址和密钥值保持原样，原 `auth.json` 保留；配置与备份均为 `0600`，备份目录为 `0700`。认证配置和密钥未进入 Git，未重启 Yard 或 daemon，公共 daemon PID 仍为 `67`。

正式 `account/read` 与 `getAuthStatus` 都已返回 `requiresOpenaiAuth:false`。新建 Moonguard 网页测试对话约 7.966 秒显示 `OK` 并结束，原审阅对话仍能从侧栏打开，无页面脚本异常；测试对话 `01a1fd66-579b-7332-80dc-db6cbc28c213` 已归档。状态接口仍为 `connected=true`、CLI `0.171.0`、`shared-daemon`，调度器与待处理请求为空。原配置与验证结果位于 `~/.local/share/codex-yard/deployment-backups/20261121-provider-auth-false/`，私人页面证据暂存在 `/tmp/yard-xingyao-auth-live/auth-false-*`。

### 17:30：Windows 剪贴板图片路径未适配 WSL

本人指出附件 `codex-clipboard-9cbdbb97-c497-4632-b5a9-fa3dab75c67f.png` 仍显示 Windows Temp 路径。只读核查“规划开题报告实验结果”（`01a1fd46-efe3-7021-afb8-fccf67604a17`）及其子会话（`01a1fd47-9633-7e23-9a6a-29d8112680af`）：16:44 的原始用户消息带有 `C:/Users/CLINGM~1/AppData/Local/Temp/…` 附件标记，紧接着明确记录 `Codex could not read the local image … No such file or directory (os error 2)`。该消息只有两项 `input_text`，没有成功生成图片输入，子会话也继承了相同错误。

原 PNG 仍存在于 Windows Temp，WSL 经 `/mnt/c/Users/Clingmoon/AppData/Local/Temp/…` 及短目录名 `/mnt/c/Users/CLINGM~1/…` 均能读取，大小为 98,433 字节，PNG 文件头正确。当前会话历史与工作目录仍在 WSL：`/home/clingmoon/.codex/sessions/…`、`/home/clingmoon/Moonguard`。公共 `~/.local/share/codex-yard/backend-forwarder.ts` 使用 `client.pipe(upstream).pipe(client)` 原样转发，没有附件上传或 Windows→WSL 路径转换。

根因是后端统一到 WSL 后，Windows 粘贴端提交的本地文件路径仍按 Windows 格式发送。此前真实发送验收覆盖文字，遗漏了 Windows 剪贴板图片。需要在发送边界将附件暂存到 WSL 并更新引用，补验真实粘贴后的模型图片输入。本轮完成原因核查，尚未修改转发器、会话或图片文件。

### 17:44：跨系统附件方案，尚未实施

本人继续询问解决方法及各系统下的鲁棒性。建议统一为“源端取得字节→上传到目标执行主机→完成保存并返回目标路径→构造附件引用→启动该轮”。浏览器上传直接复用 `BrowserClipboard`、`BrowserFiles.importFiles` 与 `stageComposerFile`；SSH 目标继续复用 `uploadLocalFileAttachments`。本地最终文件位于固定绝对 `AGENTS_DATA_DIR/uploads/pick-*`，远端文件位于目标 `CODEX_HOME/attachments/<uuid>/`，随会话一同备份和迁移，当前不新增附件数据库或自动清理机制。

独立源码审阅确认：`useComposerAttachments` 当前会删除上传失败项，而发送入口只阻止仍在上传的附件，多文件发送因此可能遗漏失败项。修订方案要求在现有 hook 保留原始 `File`、失败状态和重试入口；全部成功或用户主动移除失败项后才能发送。切换会话后的旧回执不得改变新草稿；模型提交回执未知时先读取会话核对，避免自动重复发送。

Windows 原版 App→同机 WSL 的兼容候选是在既有 18766 入口增加消息级附件处理：通过系统工具转换已识别的 Windows 附件路径，复制至 WSL 持久目录后，同步更新图片输入与相应生成说明，再转交原请求。透明转发复用 `ws` 与 Unix socket 连接方式，保留初始化、原请求 ID、通知和双向审批回包；现有 `CodexConnection` 会主动初始化并重编号，不用于这层透明桥。跨物理主机必须由源端上传字节，只有路径的连接需明确报错；原版 App 的草稿恢复行为须实测。后续原版代码核查确认已有远端传输分支，实施前应先核实能否复用该能力，桥接候选不代表最终改动位置已经确定。

当前 README 只登记 Linux x64 服务端验证，SSH 文件读取还使用 GNU `stat`、`realpath`、`timeout`，macOS 和 Windows 原生后端须分别适配和实测。实施前需取得当前 App 的匿名请求样本，确认发送、补充、排队入口及生成说明格式；验收包括真实粘贴后模型能识别测试图、文件工具可读，以及刷新、恢复对话和服务重启后附件仍可读取。方案已按独立审阅意见修订并通过复审，未运行实现测试，未修改代码或线上服务。

### 18:16：原版 App 已有远端附件传输分支

本人追问原版 Codex App 的解决方式。只读检查本机 `/usr/lib/chatgpt/resources/app.asar`，包内版本为 `26.1013.40934`，与 Yard 固定界面快照一致。主进程 `persistImageFileToTemp` 将字节写入当前操作系统的 `os.tmpdir()/codex-clipboard-<uuid>.<ext>`，以独占方式创建、权限 `0600`，返回本地路径。渲染器 `oS` 优先为“非远端且有 localPath”生成 `localImage`；远端图片已有 data URL 时生成携带图片内容的 `image` 输入。调用处以主机 ID 是否为 `local` 等条件决定远端分支。普通附件的 `uploadLocalFiles` 对本地主机直接返回原路径，对远端创建附件目录，通过 `fs/writeFile` 写入 Base64 字节，或调用文件上传能力，再返回远端路径。

因此原版已经具备跨主机传图片内容、传普通文件的机制。Windows 前端与 WSL 后端若仍被归为 `local`，本地图片路径分支会跨越两个文件系统；上游问题 #27552 也公开报告原版 WSL 模式的相同症状。此前将故障归因于星曜自建转发层遗漏、并直接确定必须修改该脚本的判断收窄为：当前接入层确实原样转发，附件在消费前缺少跨文件系统交接；原版本身也存在相关报告。下一步优先核实如何复用既有传输逻辑并补齐目标文件系统识别，再确定公共实现和部署位置。

结论来自发行包静态读取及上游公开报告，未对当前 Windows 安装版本做运行验证。REA 6.7.0 对主进程完整语义分析在 45 秒预算内超时，保留部分 Evidence `ev_c0d4334b184557eb1e7b68a0885410d656a1cb8a891a32b9fa45a0c6f373fc8d`；上述具体分支另经同一 ASAR 的直接只读提取核对，未把静态结果记为运行验证。提取与核查摘要暂存 `/tmp/yard-original-app-attachment/`，未纳入 Git，未修改 App、转发器或服务。

### 19:09：附件交接与网页重试已部署

本人明确回复“ok 开始改吧”后，在本机独立工作树完成公共实现，主题提交 `d11d662e` 已合入 LifeKernel `main`。星曜只接收本主题的 13 个文件变更，在原 `1e0aaa04` 上形成 `62ca09002e2fbeeca161d638f5a7186d14ce78e9`，正式仓库已快进到该提交；没有携带其他本机主题或私人 Wiki。公共接入与边界见[共享后端说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/shared-backend.md)。

共享入口改由仓库 `scripts/forward-shared-backend.ts` 托管，使用现有 `ws` 依赖，一对一接原 Unix socket。启用同机 Windows/WSL 交接后，`turn/start`、`turn/steer` 和 `thread/queue/add` 中的 Windows 附件经 `wslpath` 定位，完整复制到 `CODEX_HOME/attachments/handoff-*/` 后才提交，并一致更新图片输入和生成的附件头；用户正文保留。普通文档同样处理，沿用 64 MiB 上限及 `0700` 目录、`0600` 文件。复制失败时在入口返回带有原请求 ID 的错误，图片缺失的消息不交给模型。默认入口对只有 Windows 路径、没有传输方式的连接明确报错；跨物理主机继续使用源端上传。

初始化、请求 ID 和双向协议字段保持原样；审批回包绕过其他输入的附件复制，普通请求与通知保持顺序。入口固定绑定回环地址，握手校验本机 Host 并拒绝 Origin，浏览器使用 Yard 原有入口。独立审阅发现的握手边界和审批阻塞已修复并经定点复审通过。网页直接扩展现有上传 hook：保留失败项、原始 `File`、错误和重试入口，全部成功或主动移除失败项后才可发送；切换主机或对话后忽略旧回执。未完成上传的原始文件保留在当前页面，刷新页面后需重新选择。

验证结果：

- 本机类型检查、481 项完整测试和 React 网页上传失败、保留草稿、重试、移除及切换对话检查通过。隔离进程用 Bubblewrap 屏蔽 `/usr/lib/chatgpt` 后，真实 CLI 附件验证和完整 React 附件 UI 检查仍通过。
- 星曜隔离目录中，12 项附件及输入测试通过。真实 WSL CLI `0.171.0` 使用 Windows Temp 文件与真实 `wslpath`，验证发送、补充、待发均向模型接口交付正确 `input_image` 字节；删除源文件后待发和恢复仍可读。本机 CLI `0.169.1` 同样通过。
- 正式 `18766` 入口使用 `C:/Users/CLINGM~1/…` 短目录路径，真实模型约 8.166 秒正确读出测试图的随机六位字符；原 Temp 图在回复前已删除。缺失图片先被明确拒绝，连接随后仍能成功发送正确图片。测试对话已归档。
- 正式 HTTPS 网页故意中断第一次上传后保留草稿和附件，第二次上传成功，真实模型约 4.585 秒正确识图；刷新后历史图片仍能加载，测试对话已归档。本轮未操控当前 Windows 原版 App 的粘贴或选择界面，已验证其进程自动重连新入口；实际原版 UI 的失败草稿恢复仍未单独验收。
- 星曜完整测试为 478/479：既有端口转发测试清理连接时出现 `ECONNRESET`。未修改的 `1e0aaa04` 同一用例也复现，本主题未改该模块。该 WSL 基线问题保留跟进；macOS 和 Windows 原生后端也未据此登记支持。

部署时发现 Yard 网页进程已停止，Windows 前台任务为 Ready，日志仍有同号端口 `EADDRINUSE`。持有现有部署和服务更新锁，仅暂时关闭原 Tailscale HTTPS 8765 映射，通过既有前台任务恢复网页后原样恢复 Serve；前后配置相同，调度器正常、执行数为零。等待原“审阅”任务完成并两次确认加载任务、待发队列和请求均空闲后，于 19:06 切换原生入口。新入口 PID `56164`，公共 daemon 全程仍为 `67`；Windows 原 App PID `17132` 已自动重新连接 `127.0.0.1:18766`。启动脚本直接调用仓库维护的通用实现，星曜仅保留实例参数。

备份、空闲切换日志、部署结果、实际识图及失败用例证据保存在 `~/.local/share/codex-yard/deployment-backups/20261121-attachment-handoff/`。本机网页证据在 `/tmp/yard-xingyao-attachment-live/`。原版 App 文件、认证配置和 daemon 均保持原运行配置，后续新增图片走新的附件交接入口。

### 22:50：桌面终端来自前台启动任务

本人提供持续显示 Yard 构建与启动输出的 Windows Terminal 截图。只读连接星曜核对，当前 `Codex Yard WSL - foreground` 计划任务直接执行 `wsl.exe -d Ubuntu -u clingmoon -- /home/clingmoon/.local/bin/codex-yard-start --foreground`，以已登录用户的交互式会话运行。Windows 进程 `36004` 与 Terminal、WSL 内的 `npm start` 均在 19:01 启动，网页进程 `54889` 自 19:01 持续运行至检查时；实时 `/api/status` 返回 `connected=true`、`appServerVersion=0.171.0`、`executionMode=shared-daemon`、`error=null`。

前台脚本最终执行 `npm start`，终端承载服务并持续显示日志，因此每次运行这个入口都会出现并保留窗口。该任务没有触发器，失败重试次数为零；Task Scheduler 的 Operational 日志关闭，历史反复弹出的次数及调用来源尚未核验。截图中构建成功，`.local/chrome.env` 通过 `--env-file-if-exists` 可选读取，缺少时继续启动。

当时的登录启动项 `Codex Yard.lnk` 调用 `Start-Yard-Hidden.vbs`，通过 `WScript.Shell.Run(..., 0, True)` 隐藏启动 `codex-yard-start --background`；显示的窗口由另一条前台计划任务产生。22:50 完成只读诊断后，建议保留常驻生命周期、隐藏 Windows 启动窗口并将输出写入日志。本人随后确认修改，已完成下述切换。[只读核查](command://ssh/dcf-xingyao/2026-11-21-yard-foreground-terminal-readonly-inspection)

### 23:09：隐藏常驻启动已部署

本人明确要求改成后台常驻后，保留 `Codex Yard WSL - foreground` 任务名称，执行入口改为 `wscript.exe //B //NoLogo "%LOCALAPPDATA%\CodexYard\Start-Yard-Hidden.vbs"`。VBS 以隐藏窗口、等待退出的方式持有 WSL 的 `codex-yard-start --foreground`，输出追加到 `/home/clingmoon/projects/codex-yard/.local/server.log`，启动与退出写入 Windows `Startup.log`。任务以 Clingmoon 已登录会话、Limited 权限运行，新增该用户登录触发、无限运行时间、失败后每隔一分钟重启、最多三次，保留单实例策略；脚本自身沿用最多三次、间隔十秒的失败重试。旧 Startup 文件夹的重复快捷方式已备份并移除，手动 `Start-Yard.cmd` 改为调用同一任务。

23:09 切换曾将 `.env` 和启动健康检查改为内部 HTTP `127.0.0.1:8766`，以避开已有的 Windows/WSL 同号端口重绑故障，Tailscale HTTPS `8765` 同步转发至该地址。本人随后明确要求恢复 `8765`，已完成下节的恢复；Yard 源码仍为 `62ca0900`，正式 Git 工作区干净。

切换前五个已加载会话均为 `idle`、待发队列为空，调度器执行数和请求数均为零；持有现有部署锁与服务更新锁执行。23:12 验证：SSH 部署连接结束后正式 HTTPS 状态正常；网页 PID `101902`，共享 CLI `0.171.0` daemon PID `67` 及启动标识保持原值，Windows App PID `17132` 仍连接 `18766`。在 Session 1 枚举得到可见终端窗口为零，原窗口已消失；后台 WScript 宿主只有一个，重复启动后网页 PID 保持不变。通知仍有一台订阅设备，定时调度器正常；两个临时验证任务已清理。登录自启和失败重试已核对配置，未重启整机或注销当前用户验收。

Linux 配置备份及结果在 `~/.local/share/codex-yard/deployment-backups/background-service-20261121-230358/`，目录 `0700`、含凭证的 `.env` 备份 `0600`；Windows 任务、入口、Serve 备份及桌面验证在 `%LOCALAPPDATA%\CodexYard\Backups\background-service-20261121-230358\`。其 `restore.ps1` 会检查空闲状态，恢复原配置、前台任务和 HTTPS 上游。回滚脚本已做语法检查，未在线执行回滚。

### 23:35：按要求恢复 HTTP 与 HTTPS 的 8765 端口

本人明确要求换回 `8765`，并询问 Windows HTTPS 的含义和是否有其他服务占用。23:32 实查，Windows 只有 `tailscaled.exe` PID `9756` 在 Tailscale IPv4/IPv6 地址监听 `8765`，其唯一根路径转发至 Yard；当时 WSL 的 Yard 在 `8766`。两者组成 Yard 的加密访问入口与内部网页服务，未发现无关应用占用该端口。

现已将 `.env` 的 `PORT`、`codex-yard-start` 的健康检查与 Tailscale HTTPS 上游全部恢复为 `8765`。为保留同号端口下的后台自启，在既有 Linux 启动脚本中增加顺序处理：启动前暂时释放 Tailscale 的 `8765` 入口，WSL 网页监听且健康后自动恢复 HTTPS→HTTP `127.0.0.1:8765`。健康监视随本次启动进程存活，启动失败由既有重试接管；隐藏 VBS 宿主、登录触发、Limited 权限和日志设置保留。

23:37 验证：Windows 本机 `http://127.0.0.1:8765/api/status` 返回 HTTP 200、`connected=true`；原 Tailscale HTTPS 地址同样健康。WSL 唯一网页监听为 `127.0.0.1:8765`，PID `106948`，`8766` 无监听；CLI `0.171.0` daemon PID `67` 及启动标识保持原值，Windows App 仍连接 `18766`。Session 1 可见终端为零、隐藏 WScript 宿主一份。五个已加载会话在切换前均空闲、队列为空，操作持有现有部署与服务更新锁；未做整机重启验收。

本次配置与结果备份在 Linux `~/.local/share/codex-yard/deployment-backups/restore-port-8765-20261121-233521/`；Windows 对应 `%LOCALAPPDATA%\CodexYard\Backups\restore-port-8765-20261121-233521\`，其中 `restore.ps1` 在空闲检查后回退本次端口变更、恢复此前的隐藏常驻 `8766` 配置。回滚脚本只做语法检查，未在线执行。首次切换在网页和 HTTPS 已健康后，旧端口的可绑定检查返回 `EADDRINUSE` 并触发自动回退；改用实际监听状态核对后完成本次恢复。

### 23:46：富内容、文档预览与交互可视化更新

本人要求补齐渲染排查发现的缺口、重新部署本机、同步GitHub，并将星曜更新到最新版本。本机已运行`79df572b`，GitHub `main`已推送`b5dff5ef`；星曜在隔离工作树合并公开提交，正式`main`从`62ca0900`快进至`8fb99402`，保留星曜已有提交。三个来源的Yard源码树一致，正式工作区干净。

这次恢复流式表格、Mermaid、公式、代码及Markdown/HTML文件渲染，并补齐Word、Excel、PowerPoint、PDF预览和特殊交互可视化引用。实现与独立运行验收统一记在[渲染回归记录](/semantic/entities/projects/codex-yard/markdown-rendering.md)。星曜安装与类型检查通过；修复原有TCP测试夹具对预期连接重置的处理后，完整484项测试通过。依赖通过npm直连安装，公开Git增量包经已授权SSH传入并核对源码树。

切换前读取已加载会话与待发队列，确认会话空闲、队列为空、调度器与请求均空闲，持有现有`deployment.lock`和`service-update.lock`。通过既有隐藏Windows任务停止并恢复网页，当前网页PID为`114709`；CLI `0.171.0` daemon PID `67`及启动标识保持原值。`.env`、`codex-yard-start`、Windows任务定义、Tailscale映射和通知订阅设置均与切换前一致，继续使用内外`8765`。健康入口及新版本JS/CSS返回正常，部署SSH断开后公共HTTPS仍健康；402px正式网页输入框可用、文档无横向溢出，未见页面脚本异常或本站资源加载失败。

源码、旧依赖和实例配置回退材料保留在`~/.local/share/codex-yard/deployment-backups/rich-previews-20261121/`，其中`deployment-result.json`记录版本与健康状态，`node_modules.before`保留旧依赖；含凭证配置的备份权限为`0600`。异常路径会恢复旧源码及依赖，再调用同一隐藏启动任务；本次升级成功，未触发回滚。

## 11 月 22 日 01:32：上标与 frontmatter 渲染更新

正式`main`从`8fb99402`快进至保留星曜历史的合并提交`d7a6f476`，源码树与GitHub公开版`86e9a205`一致。此次补齐对话和Markdown文件的HTML、caret上标，恢复文件独立Metadata区，具体行为及本机验收见[Markdown渲染记录](/semantic/entities/projects/codex-yard/markdown-rendering.md)。星曜先在独立工作树完成安装、类型检查和488项测试，再持有既有部署锁和服务更新锁，确认已加载会话空闲、队列为空后切换。

正式网页PID为`134481`，共享CLI `0.171.0` daemon PID `67`及启动标识保持原值。`.env`、`codex-yard-start`、Windows隐藏任务、Tailscale映射和通知订阅设置均与切换前一致，继续使用内外`8765`。部署SSH断开后，正式HTTPS健康；402px网页输入框正常、无横向溢出，未见页面脚本异常或本站资源加载失败。JS、CSS和后台脚本已核对为新构建。回退源码、旧依赖和配置保存在`~/.local/share/codex-yard/deployment-backups/markdown-metadata-20261122/`；本次未触发回滚。

## 11 月 20 日 Yard 升级

22:45（UTC+8），`dcf-xingyao` 的 Ubuntu WSL2 中，`/home/clingmoon/projects/codex-yard` 的 `main` 已从 `11b35634` 快进至 GitHub 最新 `3f1e1ae9`。该公开版本对应本机已部署的 React 工作区。此次增加 `AGENTS_SOURCE_WORKSPACE=1`，启用相同的新界面；其余 `.env` 配置保留。

- 访问地址：[星曜 Yard](https://clingmoon-xingyao.taildeb999.ts.net:8765/)。WSL HTTP 后端仍为 `127.0.0.1:8765`。
- 网页进程为 `234955`。共享 Codex daemon `202514` 的启动标识保持不变，实际版本为 `0.170.0`。
- `CODEX_HOME=/home/clingmoon/.codex-app`，SQLite 指向 `/home/clingmoon/.codex/sqlite`；Yard 数据目录保留 `/home/clingmoon/projects/codex-yard/.local/shared-home`。
- 通知数据库、定时任务和界面状态保留，仍有 1 台通知订阅设备。没有发送测试通知或向真实会话发送模型请求。
- 源码和依赖已更新；Codex CLI、daemon、MCP 安装、代理、DNS、ACL、自启动脚本均沿用原配置。

星曜直连 GitHub 超时，旧代理不可用，因此从本机已核对的公开仓库经 SSH 传入增量 Git bundle。远端验证包的基线和目标提交后更新，仓库工作区保持干净。新增依赖通过 npm 直连安装。

回退源码、旧依赖、原 `.env` 和部署前状态保存在远端 `/home/clingmoon/.local/share/codex-yard/deployment-backups/20261120-1438/`。回退源码中的 `.env` 仍指向原固定数据目录。启动时需注意下述 Tailscale 与 WSL 端口顺序，不能直接重启网页后假定它一定能绑定成功。

## 11 月 20 日排查快照

| 问题 | 当晚证据 | 影响与建议，均未实施 |
| --- | --- | --- |
| 代理端口错位 | Windows 系统代理关闭；Clash 配置和实际监听是 `127.0.0.1:7900`。Yard 与 `.codex-app` daemon 的小写代理变量仍为 `127.0.0.1:7897`，该端口连接超时 | 统一实际端口与各消费者的环境；分别检查终端、后台和 Windows 的请求路径 |
| 重启会撞上 Windows 的同号端口 | Windows `tailscaled.exe` 在 Tailscale IPv4/IPv6 地址监听 HTTPS `8765`；停止 WSL 网页后，新旧 Yard 均无法重新绑定 `127.0.0.1:8765`，返回 `EADDRINUSE`。Linux `ss` 没有相应监听，Python 最小 bind 也失败 | Windows 与 WSL 的端口分配需要独立设计；当前依赖启动顺序，直接重启可能中断服务 |
| 自启动环境找不到 Node | Windows 启动项经 VBS 调用 `wsl --distribution Ubuntu --exec /home/clingmoon/.local/bin/codex-yard-start --background`；同类原始 `wsl --exec` 环境里 `/usr/bin/env node --version` 退出 127 | 启动脚本需显式设置 Linux 工具 PATH；登录终端可找到 Node，不代表自启动也能找到 |
| Yard 的 SSH 配置缺少 WSL 对应入口 | Yard 从 App 元数据读到 `Fayu-Dev-Personal`、`HHU-Lab-bb`、`HHU-Lab-A6000` 三个 alias；WSL `ssh -G` 未解析出配置，默认私钥均不存在；三条实际 SSH 探测均报域名无法解析 | 需要在执行 Yard 的 Linux 用户环境配置对应 SSH 入口和身份；Windows 已配置的 alias 不会自动进入 WSL |
| Draw.io MCP 启动失败 | `drawio.command=npx.cmd`；Linux 执行该文件返回 `Exec format error`；已加载会话中的 MCP 状态也是 `failed` | 换用 Linux 原生 Node/npx 入口并单独验证，避免把 Windows `.cmd` 直接交给 Linux 执行 |
| OpenAI 文档 MCP 不可用 | `openaiDeveloperDocs` 握手返回 HTTP 403；直连相同端点也返回 403。临时使用实际 7900 代理的探测仍出现 TLS 超时 | 检查该线路的域名分流、出口和服务端拒绝原因；修正端口后仍需复验 |
| 文档类插件仅有启用配置 | `documents`、`pdf`、`spreadsheets`、`presentations`、`template-creator` 写了 enabled，但原生 `plugin/list` 没有列为已安装，`skills/list` 也没有加载到这些 Skill | 按实际执行宿主补全插件安装与运行时，不能把缓存目录存在视为已可用 |

本次为完成已授权的服务更新，临时关闭了 Tailscale 的 **8765 这一条** Serve 入口，启动 WSL Yard，再恢复原 HTTPS 入口。前后 `tailscale serve status --json` 规范化比较完全一致。长期端口和网络模式没有调整，上表的重启隐患仍然存在。

## 网络实际可达范围

**本节为11月20日的网络探测快照。** 当时WSL使用`mirrored`，`.wslconfig`保留`dnsTunneling=true`、`autoProxy=true`，`resolv.conf`自动生成并使用`10.255.255.254`；Windows关闭系统代理，autoProxy未替后台旧环境纠正端口。11月26日已切换为NAT，App原生MCP及Yard三层访问通过验收，见[现行状态](#11-月-26-日-0103切换-nat恢复-app-原生-mcp)。下表供应商、GitHub及外部服务的逐项结果保留原探测时间。镜像网络机制的原参考为[微软说明](https://learn.microsoft.com/en-us/windows/wsl/networking)。

| 探测 | 结果 |
| --- | --- |
| WSL 直连当前 `fayu` 模型供应商的 `/models`，不带认证 | HTTP 401，约 0.56 秒；完成 HTTP 往返 |
| WSL 直连 npm | 能收到 HTTP 200；随后所需依赖直连安装完成 |
| WSL 直连 GitHub | 6–7 秒探测上限内超时；经 7897 的 fetch 也超时 |
| WSL 临时经实际 7900 请求 GitHub | HTTP 301，约 0.55 秒 |
| WSL 直连 OpenAI API、配置服务 `ab.chatgpt.com`、FCM | 超时 |
| WSL 临时经 7900 请求 FCM 根地址 | HTTP 404，约 0.29 秒；证明该次 HTTP 往返可达，未测试推送投递 |
| WSL 临时经 7900 请求 OpenAI API、文档 MCP、配置服务 | TLS 连接阶段超时 |
| LifeKernel 主机请求星曜的 Tailscale HTTPS | 部署前后均可获得状态；部署后页面和资源 HTTP 200 |
| 星曜 WSL 直连自身 Tailscale HTTPS | 拒绝连接；Windows 侧相同 HTTPS 探测超时，Windows localhost HTTP 则返回 200 |

Yard 后台的 `no_proxy` 只有 `127.0.0.1,<local>`，未包括 Tailscale 地址和域名；使用代理访问自己的 Tailscale 地址也超时。这个跨接口路径与 localhost 可达性需要分别处理。Yard 的匿名配置快照当前为 null，失效的外部配置请求可能影响仍使用固定界面的工具页面。浏览器通知保留了订阅，当前后台代理线路可能阻碍 FCM 投递；本次没有发送通知验证。

Windows 防火墙三种配置均启用。LifeKernel 可以访问实际 HTTPS，现有证据没有指向整个 Yard 入口被防火墙统一阻断；没有修改任何防火墙规则。

## MCP 与插件差异

下表为11月20日本机会话与星曜Yard使用`.codex-app`后台的历史比较。后续独立能力补齐、共享后台统一及26日原生SSH／MCP恢复见前文；下表中的home、工具入口和失败状态均按原日期解释。MCP服务、通过MCP执行的插件Skill、模型内置工具分别核对；插件enabled、缓存存在和会话实际加载是三个不同状态。

| 能力 | 本机 | 星曜 |
| --- | --- | --- |
| `codex_app` 会话工具 | 已连接，12 个工具 | 已连接，同样 12 个工具；实际调用 `list_threads` 成功 |
| `node_repl` | 已连接；配置引用 Linux Codex App 安装资源 | 已连接；执行 Windows App 的 `node_repl.exe`，配合 Windows 控制服务 |
| `yard_computer` | 已连接，1 个 Computer 工具，Linux X11 独立运行时 | 没有挂载；未安装 Yard Computer 插件，也缺 `xdotool`、ImageMagick `import`、`xclip`、Xvfb 等工具 |
| `cua_repl` | 禁用 | 禁用；两边均不计为可用能力 |
| `codex_apps` 连接器桥接 | 本次会话有挂载，但连接 `chatgpt.com/backend-api/ps/mcp` 失败 | 本次检查的 Yard 会话未挂载；本机这项也有故障，不能当作正常可用的迁移基线 |
| `drawio` | 本次未配置同名 MCP | 有配置但启动失败，见上表 |
| `openaiDeveloperDocs` | 本次未配置同名 MCP | 有配置但握手 403 |
| 文档、PDF、表格、演示文稿、模板插件 | 五项均列为已安装且启用，Skill 已进入本机会话 | 配置启用，实际后端和 Skill 清单未加载到 |
| Browser / Chrome 插件能力 | 本机会话有相关 Skill 和缓存；`node_repl` 配置 browser 服务以及 `chrome,iab` 后端。本次 Browser 查询未找到可连接浏览器 | 未加载相应 Skill；`BROWSER_USE_AVAILABLE_BACKENDS` 为空，使用 Windows Computer Use 路线 |
| Codex 标题整理插件 | 已安装、启用 | 未列为已安装，也未加载对应 Skill |

星曜实际 `plugin/list` 中已安装的是 `codex-app-tools`、`unified-computer-use`、`computer-use` 和 `visualize`。这份清单针对当前 Yard 后台；普通 Linux CLI 的 `/home/clingmoon/.codex` 后台另有一套配置，本次其 MCP 和已安装插件清单都为空。

本会话的 Web 搜索、ImageGen 等平台工具未作为上述 MCP 服务出现，不能通过这份清单推断另一宿主是否具有相同的模型内置能力。飞书 CLI 等项目工具也需要各自的命令和登录态，不应直接复制本机凭据。

## 仍依赖 Codex App 的部分

本节保留11月20日的安装依赖快照，下面的版本路径和生命周期限制属于当时配置。11月26日已实际验证关闭App后Yard、共享daemon及12项固定会话工具继续工作；App原生工具与Yard独立工具的范围分别见[26日验收](#11-月-26-日-0103切换-nat恢复-app-原生-mcp)。

星曜 Yard 的网页进程使用 Linux 原生 Node，`codex_app` 使用仓库内 `vendor/native-app-tools/26.1013.40934/server.mjs`，通过 Yard 数据目录下的 socket 提供服务；这些会话管理工具已经由 Yard 承载。仓库自带的固定 UI/适配资源也随源码存在。

以下运行依赖仍指向已安装的 Windows App：

1. `node_repl.command` 固定到 `C:\Program Files\WindowsApps\OpenAI.Codex_26.1111.2228.0_...\app\resources\cua_node\bin\node_repl.exe` 的 WSL 映射路径，Node 和模块目录也固定到同一安装版本。App 更新、卸载或清理旧安装目录会影响这些入口。
2. `NODE_REPL_TRUSTED_SERVICES` 使用 `@oai/sky/service`，`SKY_CUA_NATIVE_PIPE_DIRECTORY` 指向本次 App 实例的 Windows named pipe。Computer Use 依赖这个宿主服务的生命周期。
3. `CODEX_CLI_PATH` 指向 App 内 `codex.exe`；`notify` 保留 Windows App 的 `codex-computer-use.exe turn-ended` 命令。后者是 Windows 路径，需额外核对 Linux 通知钩子的执行方式，本次没有触发通知钩子。
4. `~/.codex/auth.json` 和 `~/.codex-app/auth.json` 都链接到 Windows 用户 `.codex/auth.json`。这依赖 Windows 文件和挂载的可用性；关闭 App 与删除该文件是不同情形。

本机的 `node_repl` 本身也引用 `/usr/lib/chatgpt/resources/cua_node/` 及 App 提供的 Node 模块，存在同类安装依赖；本机独立的 Yard Computer 不经过这个入口。星曜 WSLg 的 `DISPLAY=:0` 不等于 Windows 整个桌面。Yard Computer 目前支持 Linux X11，直接复制本机配置不能补成 Windows 原生桌面控制。

此次没有退出她的 Codex App、隐藏安装目录或重新授权桌面控制。独立性结论来自进程、配置、真实工具调用和独立 Linux 后台连接检查；App 缺失时的 Computer Use 端到端测试尚未进行。

## 权限、路径与后台生命周期

以下为11月20日排查时的权限、路径和进程快照，后续共享后台、SSH及NAT变更以本页对应日期记录为准。

| 项目 | 现场状态及意义 |
| --- | --- |
| Linux 执行权限 | 用户 `clingmoon`，UID 1000；在 sudo 组，`sudo -n -l` 需要密码。没有发现本次检查的 Linux 临时目录归 root 所有 |
| 文件权限 | 两个 Linux Codex home 均 0700，`config.toml` 均 0600，daemon socket 0600。没有看到需要直接 chmod/chown 的证据 |
| Windows 认证文件 ACL | 所有者是 Clingmoon；SYSTEM、Administrators、本人有完全访问，另有继承的 `CodexSandboxUsers` 读取/执行权限。这是实际权限范围，未修改，也未据此认定已经发生泄露 |
| Codex 会话权限 | Yard 使用 `danger-full-access` 与 `approval_policy=never`；访问 Yard 的人可通过该用户权限执行操作。Yard 无独立多用户登录，外部访问边界依赖 Tailscale ACL；本次没有取得并审查 tailnet ACL |
| 继承错误 home | 原始 Windows→WSL 环境的 `CODEX_HOME=/mnt/c/Users/Clingmoon/.codex`，执行原生 CLI 可复现 stale arg0 清理 `Permission denied`。显式选 Linux `.codex` 或 `.codex-app` 时同一版本命令没有该警告 |
| 工具 PATH 差异 | 登录 Bash 命中 Linux Node/npm/Codex；原始 `wsl --exec` 没有 Linux `node`，默认 npm/npx/codex 搜索会落入 Windows 挂载目录 |
| 工作目录错误 | 至少两个历史会话 cwd 把旧 App `resources` 目录和 UNC `\\wsl.localhost\Ubuntu\...` 拼在一起，现场该目录不存在。继续这些会话可能在 cwd 阶段失败；保留原数据 |
| 跨盘文件开销 | Yard 自身和 Node 位于 Linux ext4；若干会话工作树与文档位于 `/mnt/c` 的 9p 挂载。高频小文件操作仍需考虑 11 月 16 日已测得的跨盘开销，本次没有迁移目录 |
| 常驻管理 | 该 Ubuntu 的 PID 1 是 WSL init，未启用 systemd；系统和 user systemctl 均不可用。Yard 通过 Windows 用户登录启动项和后台脚本启动，没有在本次检查中发现独立守护服务 |
| 自动网站预览 | WSL 没有 Linux `tailscale` 命令，只有 Windows `tailscale.exe`。项目自动 Tailscale 预览文档验证的宿主是 Linux/macOS，不能据 Windows Serve 已工作就认为自动预览也已满足前提 |

### 版本与配置分裂

下表为11月20日版本快照；11月26日三端已共用`/home/clingmoon/.codex`中的daemon `0.171.0`，App版本为`26.1120.6357.0`，现行连接见页首。

| 使用入口 | Home / 实际版本 |
| --- | --- |
| 登录 shell 的独立 Linux CLI | `/home/clingmoon/.local/bin/codex`，`0.170.0` |
| Yard 使用的独立 daemon | `/home/clingmoon/.codex-app`，`0.170.0` |
| 普通 Linux Codex home 的 daemon | `/home/clingmoon/.codex`，`0.171.0` |
| Windows App 自管 WSL 后端 | Windows 用户 `.codex/bin/wsl/.../codex`，`0.169.0-alpha.11.1` |
| Windows App 安装包 | `OpenAI.Codex_26.1111.2228.0`；工具环境还记录了构建号 `26.1111.21308` |
| Yard 内置 UI/适配资源参考版本 | `26.1013.40934`；与正在执行的 CLI 和 App 安装版本分别维护 |

不同 home 的模型默认值、MCP 和插件状态不同；Windows App 与 WSL CLI 的默认配置本来就分别存储。[OpenAI WSL 说明](https://learn.chatgpt.com/docs/windows/wsl)与[MCP 配置说明](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)可用于后续统一入口时核对边界。

## 验证与限制

本节为11月20日部署的验收与限制，保留当时测试环境、缺口及恢复过程；后续修复和正式运行状态在各日期记录中接续。

远端安装、构建和类型检查完成。完整普通测试 **403/404 通过**；`test/port-forwarding.test.ts:37` 的停止连接用例在新旧版本都稳定返回 `ECONNRESET`，对应产品代码和测试文件在本次版本间未变。补充最小诊断验证字节转发成功、停止后状态变为 stopped，错误发生在停止时的测试客户端连接。保留了这项既有平台差异，没有修改产品代码或测试以获得通过结果。

新版隔离实例连接真实 `0.170.0` daemon，首页、状态、宿主脚本、React 入口和样式五项均返回 HTTP 200。正式部署后经 Tailscale HTTPS 验证新界面、项目与会话列表、选择现有会话和输入框；等待初始化完成后，已有会话正文、模型 `GPT-6.1-Sol`、Max 档位和 Full access 权限均已显示。后台直接读取最近两轮、模型列表和权限列表分别约 8、3、5 毫秒，未向模型发送请求。

1440px 与 390px 页面无脚本异常和本站资源请求失败，390px 文档宽度为 390px。不过手机宽度下默认展开的侧栏约占 240px，正文和输入框被明显压缩；这是本次看到的另一项界面问题，尚未修改。截图和隔离浏览器结果保存在本机临时证据目录 `/tmp/yard-xingyao-audit-20261120/`，含私人会话内容，未纳入 Git。

部署过程遇到服务锁释放延迟、一次部署脚本遗漏导入和上述真实端口冲突，曾使入口暂时返回 502；最终以原配置恢复服务。共享 daemon 没有重启，线上源码与回退源码均保留。本次部署未处理本页列出的网络、权限、MCP、自启动和跨平台兼容问题。
