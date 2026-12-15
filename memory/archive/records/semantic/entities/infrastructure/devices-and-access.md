---
type: Infrastructure Profile
title: 设备与访问
description: 汤少坤的个人设备、服务器访问身份与 Tailscale 节点映射
tags: [infrastructure, devices, tailscale, ssh]
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-25T15:46:27+08:00
verified:
  by: human:tang-shaokun
  at: 2026-08-23T23:00:00+08:00
sources:
  - id: xiaoxin-thinkpad-codex-upgrade-20261125
    resource: command://codex-exec-server/2026-11-25-xiaoxin-agent-thinkpad-executor
    author: agent:jarvis
    title: 按本人要求升级小新WSL及ThinkPad的Codex CLI，核对版本并完成两端模型请求与跨机工具验证
  - id: desktop-chrome-xhs-favorites-20261125
    resource: command://local/2026-11-25-desktop-chrome-xhs-favorites
    author: agent:jarvis
    title: 核对本机X11并用普通Chrome现有登录读取收藏，系统日志确认多轮OOM并波及Chrome及RustFS
  - id: xiaoxin-campus-ssh-alias-20261125
    resource: command://ssh/xiaoxin/2026-11-25-hhu-dt-home-config
    author: agent:jarvis
    title: 按本人要求在小新Windows与WSL新增hhu-dt-home校园网入口，两端均验证免交互密钥登录
  - id: xiaoxin-thinkpad-ssh-key-selection-20261125
    resource: command://ssh/xiaoxin/2026-11-25-thinkpad-ssh-login
    author: agent:jarvis
    title: 核对Windows与WSL的DT-Home配置，复现直接连校园网IP时默认密钥被拒，使用已配置密钥从Windows登录成功
  - id: yard-browser-xhs-cdn-direct-20261125
    resource: command://local/2026-11-25-yard-browser-xhs-cdn-direct
    author: agent:jarvis
    title: 捕获5个遗漏的xhscdn域名经过日本代理，补齐排除规则后18秒观测为0，登录仍报300012
  - id: yard-browser-xhs-direct-20261125
    resource: command://local/2026-11-25-yard-browser-xhs-direct
    author: agent:jarvis
    title: 核对Chrome继承代理与Clash全局日本出口，添加小红书直连域名并重载Yard，国内站登录接口仍报300012
  - id: yard-browser-activation-20261125
    resource: command://browser/2026-11-25-yard-browser-activation
    author: agent:jarvis
    title: 通过Yard Browser实际打开小红书、读取页面与截图，并调出扫码登录面板
  - id: yard-browser-setup-20261125
    resource: conversation://codex/01a21057-a027-7f00-ab0a-a16b131c01e8
    author: human:tang-shaokun
    title: 授权配置Yard浏览器，以继续更新小红书新增收藏
  - id: yard-browser-setup-preflight-20261125
    resource: command://local/2026-11-25-yard-browser-setup
    author: agent:jarvis
    title: 安装Browser插件、写入独立浏览器配置并核对未来会话的服务与运行时路径
  - id: hhu-lab-3090-duxingyu-account-20261117
    resource: command://ssh/hhu-lab-3090-root/2026-11-17-duxingyu-account-create-and-login
    author: agent:jarvis
    title: 按本人要求创建duxingyu普通用户，验证SSH密码登录、主目录写权限及两张RTX3090的可见性
  - id: hhu-lab-3090-duxingyu-request-20261117
    resource: conversation://codex/01a1e8c1-d4a3-7d11-93c4-54ae82c4d665
    author: human:tang-shaokun
  - id: windows-chrome-preference-20261116
    resource: conversation://codex/01a1e2e4-e303-73c1-8e1f-3e9ee510c48e
    author: human:tang-shaokun
    title: 本人说明Windows设备均使用Chrome，通常通过Proxy Omega3扩展代理网页，当前浏览器通知排查无需考虑Edge
  - id: pad6-clash-persistence-20261116
    resource: command://ssh/pad6/2026-11-16-clash-persistence-readonly-inspection
    author: agent:jarvis
    title: 通过DroidBridge只读核对SSH保活标记、Clash自动化状态及VPN连接，纠正对隐藏30秒停VPN分支的判断
  - id: paddle-ocr-endpoint-migration-20261116
    resource: command://ssh/fayu-paddle-ocr-autodl/2026-11-16-endpoint-migration
    author: agent:jarvis
    title: 按本人提供的新实例地址替换SSH端口，验证本机与开发机密钥登录及开发机OCR调用配置
  - id: xiaoxin-wsl-yard-connection-20261116
    resource: command://ssh/xiaoxin-wsl/2026-11-16-ssh-and-yard-connection
    author: agent:jarvis
    title: 按本人要求将小新SSH入口迁入WSL，验证密钥登录、持久后台服务及Yard初始化连接
  - id: xiaoxin-yard-ssh-diagnosis-20261116
    resource: command://ssh/XiaoXin/2026-11-16-yard-bootstrap-and-wsl-probe
    author: agent:jarvis
    title: 复现Yard的POSIX启动命令在Windows CMD失败，核对Windows命令路径及WSL中的Codex版本
  - id: ssh-device-alias-merge-20261116
    resource: command://local/2026-11-16-ssh-device-alias-merge
    author: agent:jarvis
    title: 按本人要求将全部SSH连接收敛为具名入口，验证保留参数及本机登录
  - id: ssh-config-audit-20261116
    resource: command://local/2026-11-16-ssh-config-audit
    author: agent:jarvis
    title: SSH别名去重、逐别名配置比对、密钥认证及LifeKernel与Fayu双来源异常核对
  - id: fayu-dev-ecs-metadata-20261111
    resource: command://ssh/fayu-dev-tsk/2026-11-11-ecs-instance-metadata
    author: agent:jarvis
    title: 实机通过阿里云ECS元数据接口核对主机名、实例ID、地域及可用区
  - id: thinkpad-wowtype-request-20261111
    resource: conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab
    author: human:tang-shaokun
  - id: thinkpad-wowtype-verification-20261111
    resource: command://local/2026-11-11-wowtype-install-and-fcitx5-verification
    author: agent:jarvis
  - id: wowtype-release-0310
    resource: https://github.com/Gloridust/WowType/releases/tag/v0.3.10
    author: project:WowType
  - id: browser-policy-compatibility-request-20261111
    resource: conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab
    author: human:tang-shaokun
  - id: browser-policy-compatibility-verification-20261111
    resource: command://local/2026-11-11-browser-policy-compatibility
    author: agent:jarvis
  - id: xiaoxin-fly-island-install-20261111
    resource: command://ssh/XiaoXin/2026-11-11-fly-island-install-and-launch
    author: agent:jarvis
  - id: hhu-lab-3090-kongxingyu-account-20261109
    resource: command://ssh/hhu-lab-3090-root/2026-11-09-kongxingyu-account-create-and-login
    author: agent:jarvis
  - id: hhu-lab-3090-kongxingyu-request-20261109
    resource: conversation://codex/01a1be59-e0bd-7bf1-ab88-93b75aaa19cb
    author: human:tang-shaokun
  - id: hhu-lab-3090-reid-datasets-20261108
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-08-reid-download-and-verify
    author: agent:jarvis
  - id: hhu-lab-3090-reid-inventory-20261108
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-08-reid-inventory
    author: agent:jarvis
  - id: dcf-xingyao-moonguard-location
    resource: command://ssh/dcf-xingyao/2026-11-05-wsl-moonguard-location
    author: agent:jarvis
  - id: dcf-xingyao-owner-request
    resource: conversation://lifekernel/2026-11-05-dcf-xingyao-ssh
    author: human:tang-shaokun
  - id: dcf-xingyao-key-login-verification
    resource: command://ssh/dcf-xingyao/2026-11-05-key-login
    author: agent:jarvis
  - id: datgs-test-system-verification-20261101
    resource: command://ssh/datgs-backend-test/2026-11-01-pr933-runtime
    author: agent:jarvis
  - id: nanwang-policy-test-owner-request
    resource: conversation://lifekernel/2026-10-30-nanwang-policy-writing-investigation
    author: human:tang-shaokun
  - id: nanwang-policy-test-key-verification
    resource: command://ssh/datgs-nanwang-policy-test/2026-10-30-policy-research-47bb6f72
    author: agent:jarvis
  - id: linux-app-shared-daemon-request
    resource: conversation://lifekernel/2026-10-29-linux-app-shared-daemon
    author: human:tang-shaokun
  - id: linux-app-shared-daemon-verification
    resource: command://local/2026-10-29-linux-app-shared-daemon
    author: agent:jarvis
  - id: pad6-linux-key-login-verification
    resource: command://ssh/pad6/2026-10-29-linux-key-login
    author: agent:jarvis
  - id: official-browser-migration-request
    resource: conversation://codex/01a180c7-ed90-71a2-a81d-837948055f5a
    author: human:tang-shaokun
  - id: official-browser-migration-verification
    resource: command://local/2026-10-28-browser-extension-migration
    author: agent:jarvis
  - id: xiaoxin-ssh-and-campus-login-review
    resource: command://ssh/XiaoXin/2026-10-26-hhu-autologin-readonly-review
    author: system:remote
  - id: chrome-background-updates-request
    resource: conversation://codex/01a15226-27ca-72d0-a020-467352bc9bea
    author: human:tang-shaokun
  - id: chrome-background-updates-verification
    resource: command://local/2026-10-19-chrome-unattended-upgrade
    author: system:local
  - id: thinkpad-kde-post-install-audit
    resource: conversation://codex/01a151c3-6752-7112-99b4-34a27ea1fa26
    author: agent:jarvis
  - id: thinkpad-plasma-request
    resource: conversation://codex/01a14ff7-4b5e-71c2-a65e-3ce3bd6600a5
    author: human:tang-shaokun
  - id: thinkpad-plasma-preflight
    resource: command://local/2026-10-19-plasma-preflight
    author: system:local
  - id: darpa-test-device-owner-request
    resource: conversation://codex/01a14ad9-eb3d-7081-b9af-fc25d8a1e719
    author: human:tang-shaokun
  - id: darpa-test-key-login-verification
    resource: command://ssh/darpa-test/2026-10-18-two-origin-key-login
    author: system:remote
  - id: owner-device-statement
    resource: conversation://lifekernel/2026-08-13-device-inventory
    author: human:tang-shaokun
  - id: local-tailscale-state
    resource: command://tailscale-status/2026-08-13
    author: system:tailscale
  - id: local-ssh-config
    resource: command://ssh-config/2026-08-20
    author: system:local
  - id: remote-fayu-inspection
    resource: command://ssh/fayu-dev-tsk/2026-08-13
    author: system:remote
  - id: hhu-lab-gpu-server-confirmation
    resource: conversation://lifekernel/2026-08-20-hhu-lab-gpu-servers
    author: human:tang-shaokun
  - id: hhu-lab-3090-verification
    resource: command://ssh/hhu-lab-3090/2026-08-20
    author: system:remote
  - id: hhu-lab-a100-verification
    resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-08-20
    author: system:remote
  - id: datgs-test-server-statement
    resource: conversation://lifekernel/2026-08-26-datgs-test-server-access
    author: human:tang-shaokun
  - id: datgs-test-server-key-verification
    resource: command://ssh/datgs-backend-test/2026-08-26
    author: system:remote
  - id: datgs-prod-server-verification
    resource: command://ssh/datgs-backend-prod/2026-08-27
    author: system:remote
  - id: datgs-prod-disk-verification-20261109
    resource: command://ssh/datgs-backend-prod/2026-11-09-disk-retention-audit
    author: agent:jarvis
  - id: local-browser-automation-approval
    resource: conversation://lifekernel/2026-08-23-kimi-webbridge
    author: human:tang-shaokun
  - id: browser-start-recovery-approval
    resource: conversation://lifekernel/2026-09-06-chrome-start-recovery
    author: human:tang-shaokun
  - id: local-loopback-ssh-verification
    resource: command://ssh/localhost/2026-09-09
    author: system:local
  - id: codex-cross-location-session-workaround
    resource: conversation://lifekernel/2026-09-09-codex-cross-location-session-workaround
    author: human:tang-shaokun
  - id: codex-remote-project-assignment-inspection
    resource: command://codex-app-state/2026-09-09
    author: system:local
  - id: codex-app-server-process-inspection
    resource: command://process-inspection/2026-09-09
    author: system:local
  - id: codex-fayu-shared-session-observation
    resource: conversation://lifekernel/2026-09-09-codex-fayu-shared-session-observation
    author: human:tang-shaokun
  - id: codex-fayu-daemon-process-inspection
    resource: command://ssh/fayu-dev-tsk/2026-09-09-codex-daemon
    author: system:remote
  - id: codex-dt-home-project-assignment-migration
    resource: command://codex-app-state-migration/2026-09-09
    author: system:local
  - id: codex-cross-client-sidebar-reverse-experiment
    resource: conversation://lifekernel/2026-09-15-codex-cross-client-sidebar-reverse-experiment
    author: human:tang-shaokun
  - id: fayu-paddle-ocr-autodl-owner-statement
    resource: conversation://lifekernel/2026-09-24-fayu-paddle-ocr-autodl
    author: human:tang-shaokun
  - id: fayu-paddle-ocr-autodl-access-verification
    resource: command://ssh/fayu-paddle-ocr-autodl/2026-09-24
    author: system:remote
  - id: datgs-nanwang-test-owner-request
    resource: conversation://lifekernel/2026-09-29-datgs-nanwang-worktree
    author: human:tang-shaokun
  - id: datgs-nanwang-test-access-verification
    resource: command://ssh/datgs-nanwang-test/2026-09-29
    author: system:remote
  - id: datgs-rag-addresses-owner-confirmation
    resource: conversation://lifekernel/2026-10-04-datgs-rag-mineru
    author: human:tang-shaokun
  - id: datgs-rag-access-verification
    resource: command://ssh/datgs-rag/2026-10-04-readonly-inspection
    author: system:remote
  - id: codex-cli-launcher-override-approval
    resource: conversation://lifekernel/2026-10-12-codex-cli-path
    author: human:tang-shaokun
  - id: codex-cli-launcher-override-verification
    resource: command://desktop-app-info/2026-10-12-codex-cli-path
    author: system:local
  - id: codex-linux-app-upgrade-verification
    resource: command://dpkg-and-model-list/2026-10-12-codex-app-upgrade
    author: system:local
  - id: codex-retain-cli-override-owner-request
    resource: conversation://lifekernel/2026-10-12-retain-cli-override
    author: human:tang-shaokun
  - id: codex-standalone-cli-upgrade-verification
    resource: command://npm-and-model-list/2026-10-12-codex-cli-upgrade
    author: system:local
  - id: codex-windows-localhost-owner-verification
    resource: conversation://lifekernel/01a142a0-3569-76e2-8a8a-121110c6ff36
    author: human:tang-shaokun
  - id: codex-remote-localhost-navigation-inspection
    resource: command://codex-desktop/2026-10-16-remote-localhost-navigation
    author: system:local
  - id: codex-local-ssh-project-recheck
    resource: conversation://codex/01a14efa-5619-7e90-8b8a-ff6e438a7fbf
    author: agent:jarvis
  - id: codex-cross-process-writer-lock-recheck
    resource: command://codex-app-server/2026-10-18-isolated-writer-lock-probe
    author: system:local
  - id: codex-backend-executable-process-recheck
    resource: command://process-inspection/2026-10-18-codex-cli-override-and-processes
    author: system:local
  - id: xiaoxin-local-ssh-config
    resource: command://ssh-config/2026-10-23-XiaoXin
    author: system:local
---

# 设备与访问

这份资料记录汤少坤需要长期识别的设备、服务器和稳定访问身份。节点在线状态、路由、流量和临时故障属于运行时信息，应在需要时通过 Tailscale 或目标系统重新查询，不以本页快照代替当前事实。

## Tailscale 网络

- Tailnet：`krual-t.github`。
- MagicDNS 后缀：`taildeb999.ts.net`。
- 登录账号：`Krual-T@github`。

## 节点

| 稳定对象 | Tailscale 节点 | 系统 | Tailscale IPv4 | 已确认关系与用途 |
| --- | --- | --- | --- | --- |
| 当前 LifeKernel 主机 | `Shaokun` | Linux | `100.92.227.64` | 本地系统主机名为 `Shaokun.Tang-ThinkPad`，硬件为 Lenovo ThinkPad T14 Gen 1；LifeKernel 当前运行于此主机。 |
| Fayu 开发服务器上的 Tailscale relay | `ts-relay-krual-bj` | Linux 容器 | `100.99.136.0` | 运行在可通过 SSH 别名 `fayu-dev-tsk` 访问的 Fayu 开发服务器上；它是该宿主机里的 `tailscale-relay-krual` 容器，不是另一台设备。 |
| 汤少坤的 Windows 设备 | `Krual-XiaoXinPro-14-AHP9` | Windows | `100.72.215.86` | 汤少坤确认这是自己的设备；具体型号与用途尚未说明。 |
| Pad6 的 Termux 环境 | `pad6-clash` | Android / Termux | `100.115.42.124` | 2026-10-29 从 Windows 的 `pad6` 配置恢复访问入口，并从 LifeKernel 主机验证 SSH 登录。 |
| 汤少坤的手机 | `iphone183` | iOS | `100.91.111.72` | 汤少坤明确确认这是自己的手机。 |

以上节点清单由汤少坤确认应纳入 LifeKernel；`ts-relay-krual-bj` 与 `fayu-dev-tsk` 的同机映射、个人 Windows 设备和 `iphone183` 的归属来自汤少坤本人说明。[少坤介绍自用设备的对话](conversation://lifekernel/2026-08-13-device-inventory) 远端运行态核对进一步确认：`fayu-dev-tsk` 指向的宿主机正在运行名为 `tailscale-relay-krual` 的 `tailscale/tailscale:v1.98.10` 容器，其 Tailscale 主机名和 IP 分别是 `ts-relay-krual-bj` 与 `100.99.136.0`。[松风主机的 SSH 核对记录](command://ssh/fayu-dev-tsk/2026-08-13)

## SSH 服务器

| 稳定对象 | 系统主机名 | 系统 | SSH 访问 | 已确认关系与用途 |
| --- | --- | --- | --- | --- |
| 当前 LifeKernel 主机 | `Shaokun.Tang-ThinkPad` | Ubuntu 24.04 | `DT-Home` → `Shaokun.Tang@localhost` | Codex 从本机经 SSH 回连同一台主机；用于让实验室远程使用和宿舍直接使用时共享同一远程宿主下的会话。使用独立的 ED25519 身份文件并限制只提交该密钥，已验证无交互公钥登录。2026-11-16 统一保留 `DT-Home`，移除 `localhost` 与回环 IP 的配置别名；密钥登录验证成功。 |
| 法雨开发机 | `iZ2ze51uio4oupbxi7ln58Z` | Linux | `fayu-dev-tsk` → `tsk@182.92.185.42` | 阿里云 ECS；2026-11-11 通过该实例的元数据接口实查：地域 `cn-beijing`，可用区 `cn-beijing-f`，分别对应华北2（北京）和北京可用区F。元数据主机名与实机一致。[实查依据](command://ssh/fayu-dev-tsk/2026-11-11-ecs-instance-metadata)；[官方地域映射](https://help.aliyun.com/zh/ecs/user-guide/regions-and-zones)。 |
| [邓采方](/semantic/entities/people/deng-caifang.md)的 XingYao Windows | `Clingmoon-XingYao` | Windows | `dcf-xingyao` → `Clingmoon@clingmoon-xingyao.taildeb999.ts.net`（`100.122.131.2`） | 2026-11-05 本人说明设备归属并要求配置免密登录。LifeKernel 主机使用独立 ED25519 身份文件 `~/.ssh/id_ed25519_dcf_xingyao`，固定主机公钥并启用严格校验。2026-11-16 按本人要求将五个匹配名称收敛为 `dcf-xingyao`，已验证密钥登录。远端账户属于管理员组，公钥放在 `C:\ProgramData\ssh\administrators_authorized_keys`，文件所有者为 Administrators，仅 Administrators 和 SYSTEM 有访问权限。快捷别名和原始命令均已在禁用密码与交互认证、禁用 SSH Agent 的条件下验证登录成功。[本人说明](conversation://lifekernel/2026-11-05-dcf-xingyao-ssh) [核验](command://ssh/dcf-xingyao/2026-11-05-key-login) |
| 汤少坤的小新 Windows / WSL | `Krual-XiaoXinPro-14-AHP9` | Windows / Ubuntu 24.04 WSL2 | `xiaoxin-wsl` → WSL 用户 `krual`，经 Windows `Krual@100.72.215.86` 跳转 | 2026-11-16 按本人要求将原 `XiaoXin` 入口改为直达 `Ubuntu-24.04` WSL，统一命名为 `xiaoxin-wsl`，已验证 SSH 登录及 Yard 初始化连接。两层 SSH 均使用独立密钥、`IdentitiesOnly yes` 和严格主机公钥校验。校园网 exe 的源码、计划任务与改进状态见 [Windows 校园网记录](/semantic/entities/infrastructure/windows-hhu-autologin.md)。[连接核验](command://ssh/xiaoxin-wsl/2026-11-16-ssh-and-yard-connection) |
| Pad6 的 Termux 环境 | `localhost` | Android / Termux | `pad6` → `u0_a340@100.115.42.124:8022` | 2026-10-29 将 Windows 已有别名同步到 LifeKernel 主机，使用独立身份文件 `~/.ssh/id_ed25519_pad6`；主机公钥沿用 Windows 固定记录，启用严格校验。已通过 `BatchMode=yes` 验证 Linux 登录成功；Windows 原有授权保留。[核验](command://ssh/pad6/2026-10-29-linux-key-login)；root 操作入口与校园网迁移进展见 [Pad 6 记录](/semantic/entities/infrastructure/pad6-hhu-autologin.md)。 |
| HHU-lab 3090 实验室服务器 | `R740` | Ubuntu 20.04.5 LTS | `hhu-lab-3090-tsk` → `tsk@192.168.134.154`；`hhu-lab-3090-root` → `root@192.168.134.154` | 河海大学实验室 GPU 服务器；24 核 48 线程、92 GiB 内存、2×NVIDIA GeForce RTX 3090 24 GB。两个账号均使用各自独立的 ED25519 身份文件，已验证公钥登录。 |
| HHU-lab A100 实验室服务器 | `amax` | Ubuntu 26.04 LTS | `hhu-lab-a100-zhoujunyu` → `zhoujunyu@10.196.85.11` | 河海大学实验室 GPU 服务器；2×Intel Xeon Gold 6326、32 核 64 线程、251 GiB 内存、2×NVIDIA A100 80GB PCIe。使用独立 ED25519 身份文件，已验证公钥登录。 |
| DATGS 测试服务器 | `iZ2zeg59ixf5n5cq9djgkcZ` | Alibaba Cloud Linux 3（OpenAnolis Edition） | `datgs-backend-test` → `root@60.205.162.239` | DATGS 后端测试环境；项目部署于 `/root/datgs-backend`。使用独立 ED25519 身份文件，已验证公钥登录。2026-11-01根据`/etc/os-release`实机核对并更正系统版本；导出环境与服务状态见[PR933记录](/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md#11月1日test环境与合入)。 |
| DARPA 测试服务器 | `iZ2ze38ip49hhur2qkh9cgZ` | Alibaba Cloud Linux 3 | `darpa-test` → `root@123.56.234.128:22`；内网 `172.31.254.225:22` | 2026-10-18 按汤少坤要求登记，连接信息来自刘洋的飞书私聊。LifeKernel 主机与 Fayu 开发机各自使用独立 ED25519 密钥，均已验证无交互公钥登录；开发机也已通过内网登录同一主机。 |
| DATGS 南网测试服务器 | `iZbp1h7aq22bg74lqyuxd8Z`（历史核验） | Linux，x86_64（历史核验） | `datgs-nanwang-test` → `root@47.98.132.245` | 2026-09-29 按汤少坤要求从旧地址 `39.107.193.134` 切换。LifeKernel 主机和 Fayu 开发机当时均已验证各自 ED25519 公钥登录；前端端口 4520，部署目录 `/srv/nanwang-c86`。2026-11-16 地址端口可达，但返回的 SSH 主机公钥与两台客户端保存的记录均不符；当前主机身份待核对，保留既有信任记录。开发环境依赖与受限隧道见[南网开发环境](/semantic/entities/projects/datgs/nanwang/worktree.md)。 |
| DATGS 南网研究写作测试服务器 | `iZ2ze98ugdu3u84t2wiot4Z` | Linux | `datgs-nanwang-policy-test` → `root@39.107.193.134` | 2026-10-30 本人提供用于排查 4536 研究会话；LifeKernel 主机已新增独立别名并复用既有密钥验证无交互公钥登录。运行数据位于 `/srv/nanwang-arm/`；原 `datgs-nanwang-test` 别名保留原指向。案例与沙箱位置见[排查记录](/semantic/entities/projects/datgs/nanwang/worktree.md#2026-10-30-4536-研究写作样本排查)。 |
| DATGS 生产服务器 | `iZ2ze9vgxd09u0sxxpvf1zZ` | Alibaba Cloud Linux 3 | `datgs-backend-prod` → `root@112.126.84.162` | DATGS 后端生产环境；8 vCPU、30 GiB 内存；2026-11-09实机确认根文件系统约492 GiB，扩容时间未查证。已验证公钥登录；当日磁盘与保留策略见[Langfuse排查](/semantic/entities/infrastructure/fayu-langfuse-performance.md#2026-11-09-datgs-生产磁盘与保留策略排查)。 |
| DATGS 依赖的 RAG Server | `iZ2zeisw0vj7lk7pp2cwf5Z` | Linux | `ssh root@60.205.255.95`，端口 `22` | AlgoRAG Server；2026-10-04 汤少坤确认保存此地址，当日使用飞书已有认证信息验证 root 登录成功。未创建 SSH 别名或配置公钥。 |
| DATGS 依赖的 RAG Worker | `autodl-container-4c5e4083c6-ceb67e0d` | Linux 容器 | `ssh -p 22482 root@connect.westx.seetacloud.com` | AutoDL 上的 AlgoRAG Worker；2026-10-04 汤少坤确认保存此地址，当日使用飞书已有认证信息验证 root 登录成功。未创建 SSH 别名或配置公钥。 |
| Fayu Paddle OCR AutoDL 服务器 | `autodl-container-3ec3448547-d4eba495` | Linux 容器 | `fayu-paddle-ocr-autodl` → `root@connect.nmb2.seetacloud.com:20463` | 2026-11-16 按本人提供的新地址替换旧实例入口；本机沿用 `~/.ssh/fayu-paddle-ocr-autodl`，开发机沿用 `~/.ssh/seetacloud-paddleocr`、别名 `seetacloud-paddleocr`，两端均验证免交互密钥登录。新主机公钥分别固定在本机 `~/.ssh/known_hosts_fayu_paddle_ocr_autodl`、开发机 `~/.ssh/known_hosts_seetacloud_paddleocr`，启用严格校验。当前 HTTP 入口与调用方配置见 [PaddleOCR 记录](/semantic/entities/projects/fayu/paddle-ocr-api-key.md#当前入口与开发机配置2026-11-16)。[迁移核验](command://ssh/fayu-paddle-ocr-autodl/2026-11-16-endpoint-migration) |

2026-11-25，小新 Windows 与 WSL 的 `DT-Home` 均配置为 `Shaokun.Tang@100.92.227.64`，指定身份文件 `~/.ssh/id_rsa.hhu.lab.tsk`；LifeKernel 主机上的同名别名则用于本机回环，各端分别读取自己的 SSH 配置。当日从小新 Windows 直接执行 `ssh Shaokun.Tang@10.113.237.176`，默认提交的 `id_ed25519` 被拒，返回 `Permission denied (publickey)`；显式指定 `-i ~/.ssh/id_rsa.hhu.lab.tsk` 后登录成功，`ssh DT-Home` 也验证成功。`10.113.237.176` 是当日核对的校园网地址，后续连接需重新确认。服务端日志同时确认 `krual` 在此 ThinkPad 上不存在，登录账户应为 `Shaokun.Tang`。[配置与登录实测](command://ssh/xiaoxin/2026-11-25-thinkpad-ssh-login)

2026-11-16，本机 `~/.ssh/config` 已按用途分组，16 个配置块收敛为 15 个具名入口，每个 `Host` 只保留一个名称；重复设备名、纯 IP、`localhost` 及回环地址别名均已移除。初次整理时逐项比对确认保留入口的生效参数一致，`DT-Home`、小新和星曜均通过密钥登录验证。3090 的 `tsk`、`root` 使用不同账户和密钥，各自保留。同日 Paddle OCR 已按新实例地址恢复连接，当前“待核对的连接”仅保留南网主机公钥不符这一项。[分组核验](command://local/2026-11-16-ssh-config-audit) [入口收敛核验](command://local/2026-11-16-ssh-device-alias-merge) [OCR 迁移核验](command://ssh/fayu-paddle-ocr-autodl/2026-11-16-endpoint-migration)

2026-11-25，按本人要求，在小新 Windows 的 `C:\Users\Krual\.ssh\config` 和 WSL 的 `/home/krual/.ssh/config` 新增 `Host hhu-dt-home`，`HostName 10.113.237.176`、`User Shaokun.Tang`、`IdentityFile ~/.ssh/id_rsa.hhu.lab.tsk`、`IdentitiesOnly yes`。两端均在 `BatchMode=yes`、`StrictHostKeyChecking=yes` 和禁用 SSH Agent 的条件下，使用 `ssh hhu-dt-home` 成功返回账户 `Shaokun.Tang` 与主机名 `Shaokun.Tang-ThinkPad`。[配置与双端验证](command://ssh/xiaoxin/2026-11-25-hhu-dt-home-config)

本次只新增上述配置块，原配置分别备份为 Windows 的 `C:\Users\Krual\.ssh\config.before-hhu-dt-home-20261125-143220` 和 WSL 的 `/home/krual/.ssh/config.before-hhu-dt-home-20261125-143222`。回退时删除新增的 `Host hhu-dt-home` 块；仅在之后没有其他配置变更时，才整份恢复备份。

`xiaoxin-wsl` 的 Yard 接入（2026-11-16）：原 `XiaoXin` 登录 Windows CMD，Yard 的 POSIX 启动命令在该环境报错；按本人要求改为登录现有 `Ubuntu-24.04` WSL，Linux 用户为 `krual`。本机 SSH `ProxyCommand` 通过已有 Windows SSH 通道执行 `wsl.exe -d Ubuntu-24.04 -u root`，按需启动 WSL 的 `sshd -i`。WSL 已安装 `openssh-server`，其常驻 `ssh.service`、`ssh.socket` 均禁用，SSH 字节流通过该通道转发。WSL 独立身份文件为 `~/.ssh/id_ed25519_xiaoxin_wsl`，主机公钥固定在 `~/.ssh/known_hosts_xiaoxin_wsl`；Windows 跳板沿用 `~/.ssh/id_ed25519_krual_xiaoxinpro` 与 `~/.ssh/known_hosts_krual_xiaoxinpro`。原配置备份为 `~/.ssh/config.before-xiaoxin-wsl-20261116-143124`。[原故障核验](command://ssh/XiaoXin/2026-11-16-yard-bootstrap-and-wsl-probe) [接入核验](command://ssh/xiaoxin-wsl/2026-11-16-ssh-and-yard-connection)

WSL 沿用 `/home/krual/.local/bin/codex`、`node` 和已有登录状态，2026-11-16 核验时 Codex 版本为 `0.144.6`。`/etc/systemd/system/codex-app-server.service` 以用户 `krual` 运行 `codex app-server --listen unix://`，已启用随 WSL 启动；本地控制 socket 为 `/home/krual/.codex/app-server-control/app-server-control.sock`。Yard 中的入口统一为 `xiaoxin-wsl`，开启自动连接；已用 Yard 原生 SSH transport 完成初始化，运行中 Yard API 返回 `state: connected`、`error: null`，其余三个连接配置保持原值。[接入核验](command://ssh/xiaoxin-wsl/2026-11-16-ssh-and-yard-connection)

2026-11-25，按本人要求通过官方 npm 包 `@openai/codex@0.172.0` 更新两台机器的 Linux CLI：小新 WSL 从 `0.144.6` 升为 `0.172.0`，路径 `/home/krual/.local/bin/codex`；ThinkPad 从 `0.169.1` 升为 `0.172.0`，路径 `/home/Shaokun.Tang/.local/bin/codex`。两端 `--version` 均已核验，新启动 CLI 的真实模型请求均返回 `CODEX_UPGRADE_OK`、退出码 `0`。小新配置 `/home/krual/.codex/config.toml` 的 `[model_providers.fayu]` 补入 `requires_openai_auth = true`，使用已有登录凭据；原文件备份为 `/home/krual/.codex/config.toml.before-cli-0.172.0-20261125-154600`。回退认证兼容修改时删除这条新增设置；之后无其他配置变化时也可恢复备份。小新模型请求本轮使用进程级直连设置，具体条件和跨机工具验证见[远程 Agent 与本机执行](/semantic/concepts/ideas/remote-agent-local-execution.md)。此次更新只涉及 Linux CLI，已有共享 daemon 和 Yard 未重启，运行中的旧进程版本需另行核验。[升级与实测](command://codex-exec-server/2026-11-25-xiaoxin-agent-thinkpad-executor)

小新与 DCF 星曜的 WSL 网络、代理、DNS、跨盘文件性能和工具链问题，见[2026-11-16 排查与修复记录](/semantic/entities/infrastructure/wsl-network-and-performance.md)；两机均已启用镜像网络与自动代理并通过真实 Codex 请求。小新同时恢复自动 DNS、补齐 SSH 和 Yard 服务环境；星曜已安装 Linux 原生 Codex。

`dcf-xingyao` 上的 **Moonguard** 项目位于 Ubuntu WSL 2 的 `/home/clingmoon/Moonguard`，默认 Linux 用户为 `clingmoon`。2026-11-05 实读确认根目录含 `.git`、`AGENTS.md`、`projects/` 和 `wiki/`。Windows 文件管理器可通过 `\\wsl.localhost\Ubuntu\home\clingmoon\Moonguard` 访问；远程读取可用 `ssh dcf-xingyao` 后执行 `wsl -d Ubuntu`。[位置核验](command://ssh/dcf-xingyao/2026-11-05-wsl-moonguard-location) 同日已按本人要求建立基于 LifeKit 的小写实例，直接下载状态与待实施方案见[Moonguard 迁移页](/semantic/entities/projects/moonguard-lifekit-migration.md)。

2026-11-11，按汤少坤要求，在小新 Windows 的 `Krual` 账号安装 [Fly Island 0.2.20](https://github.com/flyl1u/fly-island/releases/tag/v0.2.20)。安装目录为 `C:\Users\Krual\AppData\Local\fly-island`，主程序为 `focusd-island.exe`；桌面（重定向至 `D:\WorkSpace`）和开始菜单均有 `fly-island` 快捷方式。当日已在登录用户的桌面会话启动，进程响应正常；启动所用的一次性计划任务及临时安装包已清理。[安装与启动核验](command://ssh/XiaoXin/2026-11-11-fly-island-install-and-launch)

RAG Server 与 Worker 的地址由汤少坤在排查后于 2026-10-04 明确要求记住；本页为这两个访问入口的权威记录。两套 DATGS 当日共用 RAG dev 的调用关系、代码目录、MinerU/Paddle 解析分工和飞书认证信息来源入口见[部署排查记录](/semantic/entities/projects/datgs/rag-mineru-deployment.md)。这里只保存访问身份，不保存密码；当日登录成功不代表未来始终可达。[本人确认](conversation://lifekernel/2026-10-04-datgs-rag-mineru) [登录核验](command://ssh/datgs-rag/2026-10-04-readonly-inspection)

两台 HHU-lab GPU 服务器的身份与访问关系由汤少坤于 2026-08-20 确认。[少坤介绍河海实验室的 GPU 服务器](conversation://lifekernel/2026-08-20-hhu-lab-gpu-servers) 远端核验确认 3090 服务器的系统、CPU、内存和 GPU 规格，并确认 `tsk`、`root` 两个别名均可使用公钥登录。[实验室 3090 主机的 SSH 核对记录](command://ssh/hhu-lab-3090/2026-08-20) A100 服务器的远端核验确认系统与硬件规格；汤少坤随后通过 `hhu-lab-a100-zhoujunyu` 登录并再次确认主机名为 `amax`、配置为两张 NVIDIA A100 80GB PCIe。[实验室 A100 主机的 SSH 核对记录](command://ssh/hhu-lab-a100-zhoujunyu/2026-08-20)

2026-09-24，汤少坤确认 AutoDL 容器用于 Fayu 的 Paddle OCR 解析，当日已按授权部署 API Key 鉴权和管理后台；2026-11-16 按本人提供的新实例地址更新访问入口。当前网关、管理页及开发机调用配置统一见 [PaddleOCR 记录](/semantic/entities/projects/fayu/paddle-ocr-api-key.md)，运行状态仍需实时查询。[原始用途说明](conversation://lifekernel/2026-09-24-fayu-paddle-ocr-autodl) [迁移核验](command://ssh/fayu-paddle-ocr-autodl/2026-11-16-endpoint-migration)

## 3090 上的普通用户

2026-11-17，按本人要求，在 **R740／`192.168.134.154`** 创建普通用户 `duxingyu`。主目录为 `/home/duxingyu`，Shell 为 `/bin/bash`，UID／GID 均为 1044，仅属于同名组；主目录权限为 `0750`。已按本人指定设置密码，并从 LifeKernel 主机验证 SSH 密码登录、主目录可写及两张 RTX 3090 可见。连接命令为 `ssh duxingyu@192.168.134.154`。[本人要求](conversation://codex/01a1e8c1-d4a3-7d11-93c4-54ae82c4d665) [创建与登录验证](command://ssh/hhu-lab-3090-root/2026-11-17-duxingyu-account-create-and-login)

2026-11-09，按本人要求，在 **R740／`192.168.134.154`** 创建普通用户 `kongxingyu`。账号主目录为 `/home/kongxingyu`，Shell 为 `/bin/bash`，UID／GID 均为 1043，仅属于同名组；主目录权限为 `0750`。已按本人指定设置密码，并从 LifeKernel 主机验证 SSH 密码登录及主目录可写。连接命令为 `ssh kongxingyu@192.168.134.154`。[本人要求](conversation://codex/01a1be59-e0bd-7bf1-ab88-93b75aaa19cb) [创建与登录验证](command://ssh/hhu-lab-3090-root/2026-11-09-kongxingyu-account-create-and-login)

## 3090 上的 ReID 项目与数据

2026-11-08，按本人要求新建了使用 uv 管理环境的行人重识别科研工程；仓库、目录结构与开发入口统一见 [person-reid 项目](/semantic/entities/projects/person-reid.md)。

2026-11-08，通过 `hhu-lab-3090-tsk` 只读检查 R740，确认个人目录中的 `/data1/users/tsk/UMFT_SU-T/` 包含带 ReID 的水下多鱼跟踪项目。下表路径均相对于该项目根目录。[实机核验](command://ssh/hhu-lab-3090-tsk/2026-11-08-reid-inventory)

| 内容 | 路径 | 已确认情况 |
| --- | --- | --- |
| FastReID 代码 | `fast_reid/` | 含框架代码、配置与工具；`datasets/` 当日仅有 `generate_patches.py` |
| ReID 权重 | `pretrained/ReID-Checkpoint.pth` | 文件存在，558,336,743 字节，约 532 MiB |
| ReID 接入 | `exps/SU-T-ReID.py`、`tools/demo_video_reid.py`、`run_demo_with_reid.sh` | 配置启用 FastReID，并引用上述权重 |
| MFT25 数据 | `MFT25/` | 已有解压后的 8 个训练序列、7 个测试序列，保留 train/test 压缩包与训练标注 JSON；抽查序列含 `img1/`，训练序列另含 `gt/` |

MFT25 的用途为水下多鱼跟踪。另在 `/home/liuyi2/section3/Person-ReID-master/` 找到行人 ReID 代码，位于 `liuyi2` 用户目录，归属未确认为汤少坤。以上项目经目录、文件及配置核验。[实机核验](command://ssh/hhu-lab-3090-tsk/2026-11-08-reid-inventory)

同日，按本人要求，已将三套行人 ReID 数据下载并解压到 `/data1/users/tsk/`。新增数据目录及文件归 `tsk` 所有，该账号可读写；父目录原有归属保留。下列数量均为落盘后核验结果。[下载与验收](command://ssh/hhu-lab-3090-tsk/2026-11-08-reid-download-and-verify)

| 数据集与下载源 | 目录 | 训练图片 | 查询图片 | 检索库图片 |
| --- | --- | ---: | ---: | ---: |
| [Market1501](https://huggingface.co/datasets/tuandunghcmut/MyPublicStorage/blob/main/Market-1501-v15.09.15.zip) | `/data1/users/tsk/Market-1501-v15.09.15/` | 12,936 | 3,368 | 19,732 |
| [DukeMTMC-reID](https://huggingface.co/datasets/tuandunghcmut/MyPublicStorage/blob/main/DukeMTMC-reID.zip) | `/data1/users/tsk/DukeMTMC-reID/` | 16,522 | 2,228 | 17,661 |
| [MSMT17 V1](https://huggingface.co/datasets/xianpeijie/MSMT17_V1/blob/main/MSMT17_V1.zip) | `/data1/users/tsk/MSMT17_V1/` | 32,621（含验证集） | 11,659 | 82,161 |

三套压缩包通过 Hugging Face 的 `hf-mirror.com` 镜像下载，文件大小与仓库元数据一致；所有解压文件的 ZIP CRC 校验通过，图片数量及 MSMT17 清单对应关系核验通过，各数据分区抽样 JPEG 经 Pillow `Image.verify()` 检查通过。MSMT17 的 `list_train.txt` 有 30,248 张、`list_val.txt` 有 2,373 张，四份清单合计 126,441 张图片。镜像包额外携带的两张未入清单图片单独保存在 `/data1/users/tsk/.reid-downloads/MSMT17_V1_unlisted/`，数据目录与标准清单保持一致。

原始三个 ZIP、下载计划、解压记录及含来源和验收结果的 `manifest.json` 均保留在 `/data1/users/tsk/.reid-downloads/`，原始数据未复制到 LifeKernel 仓库。[下载与验收](command://ssh/hhu-lab-3090-tsk/2026-11-08-reid-download-and-verify)

## Windows 浏览器选择

2026-11-16，汤少坤说明 Windows 设备均使用 Chrome，通常通过 Proxy Omega3 扩展代理网页；浏览器通知的配置和排查按这一入口处理，本轮无需考虑 Edge。[本人说明](conversation://codex/01a1e2e4-e303-73c1-8e1f-3e9ee510c48e)

## Pad 6 Clash 常驻

2026-11-27，Clash反复关闭与Pad本机7860断连的取证、系统内存异常及待验证的恢复步骤见[Pad 6 内存压力排查](/episodic/2026/11/27/investigations/pad6-memory-pressure.md)。

2026-11-16 只读实查：`/data/adb/pad_ai_ssh/enabled` 为 `1`，`visible.awk` 会据此持续返回 `yes`；Clash 自动化状态为 `visible`，自动断开计时为 `0`，Clash 后台进程与 VPN 连接均在运行。当前常驻配置不依赖 Chrome 界面保持前台；SSH 保活启用时，应用隐藏 30 秒的停 VPN 分支不会触发。此前仅凭该停 VPN 分支判断需要修改保活规则，遗漏了实际已启用的 SSH 保活条件，此处更正。FCM 的设备端分流与通知实际接收仍需另行验证，本次未修改设备配置。[只读实查](command://ssh/pad6/2026-11-16-clash-persistence-readonly-inspection)

## ThinkPad 桌面切换

- 2026-10-19，汤少坤要求将这台电脑的桌面换成 KDE Plasma。目标核实为 `Shaokun.Tang-ThinkPad`，系统为 Ubuntu 24.04.4 LTS，切换前运行 GNOME Wayland，通过 GDM 自动登录 `Shaokun.Tang`。[本人要求](conversation://codex/01a14ff7-4b5e-71c2-a65e-3ce3bd6600a5)
- 当日软件源中的 Plasma 为 5.27.12。默认推荐依赖会尝试移除现有 `iptables-persistent`、`netfilter-persistent`；已改为使用 `--no-install-recommends --no-remove`，明确安装桌面、网络、音频、蓝牙、电源、显示设置、基础应用和 X11/Wayland 会话。最终模拟为新增 281 个包、零移除、零升级。[本机预检](command://local/2026-10-19-plasma-preflight)
- **已完成安装并进入 Plasma X11。** 本人随后确认已安装 KDE；当日实读 `/home/Shaokun.Tang/.local/state/kde-plasma-setup.xnICHY/install.log` 的 `PLASMA_SETUP_COMPLETE`、软件包和登录会话，确认 Plasma 5.27.12 正在运行。AccountsService 为 `Session=plasma`、`SessionType=x11`、`XSession=plasma`，继续使用 GDM 自动登录。原准备会话的提权限制不再表示安装待办。[安装后排查](conversation://codex/01a151c3-6752-7112-99b4-34a27ea1fa26)
- 同目录保留 `restore-ubuntu.sh`，可恢复切换前的 AccountsService 登录偏好（`Session=ubuntu`、`SessionType` 与 `XSession` 为空），不卸载 Plasma；也可在登录页选择 Ubuntu。桌面切换后的 HHU 登录、输入法、Chrome、钱包、Snap 主题和电源配置的当日证据与待修项，集中见 [ThinkPad KDE 桌面迁移排查](/semantic/entities/infrastructure/thinkpad-kde-desktop.md)。

## ThinkPad WowType 输入法

2026-11-11，按本人要求，在 `Shaokun.Tang-ThinkPad` 的 Ubuntu 24.04.4／Plasma X11 上安装 [WowType 0.3.10](https://github.com/Gloridust/WowType/releases/tag/v0.3.10)。使用官方 Ubuntu 24.04 amd64 发布包，以用户目录方式接入已有 Fcitx5 5.1.7；Fcitx5 刷新后已发现并加载插件。Default 输入法组包含美式键盘、Rime、WowType，默认输入法仍为 Rime。[本人要求](conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab) [安装与核验](command://local/2026-11-11-wowtype-install-and-fcitx5-verification)

- 程序：`~/.local/opt/wowtype/0.3.10/`；命令入口：`~/.local/bin/wowtype-config`、`wowtype-check`、`wowtype-show`。应用菜单新增 **WowType 设置**。
- 用户数据：`~/.local/share/wowtype/`；Fcitx5 注册：`~/.local/share/fcitx5/addon/wowtype.conf` 和 `inputmethod/wowtype.conf`。插件配置使用上述安装目录的绝对动态库路径。
- 安装清单与安装前输入法组备份：`~/.local/state/wowtype/install-0.3.10/manifest.json`、`profile.before`；卸载或回滚前据此检查本人后续配置与用户词库变化。
- 发布包 SHA256 为 `011b5005b2c11cc5f5ae20dbbfbb776e031dcf7eedfc57fa6131935c76842d47`，与官方校验清单及 GitHub 发布资产一致。
- 加载日志确认词典及语言模型读入成功。官方 `wowtype-check` 显式传入词典、语言模型和简繁表后为 **7 项通过、1 项提示、0 项失败**；提示为新安装尚未生成用户词库。候选命令验证“你好”“想去字节上班”和 `GitHub` 正常。核验覆盖插件加载和候选引擎，尚未进行本人实际打字体验验收。
- 语音模型未预下载；官方设置程序说明首次使用语音时会下载约 130 MB 模型。语音识别效果待实际使用。

## ThinkPad Chrome 后台更新

2026-10-19，本人希望减少软件更新时反复输入管理员密码，并明确要求配置 Chrome 后台更新。已在本机启用现有 `unattended-upgrades` 对 Google Chrome 官方稳定源的更新支持；系统原有安全更新规则继续生效。[本人要求](conversation://codex/01a15226-27ca-72d0-a020-467352bc9bea)

配置文件为 `/etc/apt/apt.conf.d/52unattended-upgrades-google-chrome`，所有者 `root:root`、权限 `0644`，内容如下：

```text
Unattended-Upgrade::Origins-Pattern {
    "origin=Google LLC,label=Google,archive=stable,codename=stable,component=main,site=dl.google.com";
};
```

沿用 `/etc/apt/sources.list.d/google-chrome.sources` 中的官方源及其签名验证。`APT::Periodic::Update-Package-Lists` 与 `APT::Periodic::Unattended-Upgrade` 均为 `1`，`apt-daily.timer` 和 `apt-daily-upgrade.timer` 已启用并运行。系统按每日定时任务检查和安装，时间带有随机延迟；沿用默认的接电和避开按流量计费网络限制。后台安装无需本人反复认证，更新后的浏览器程序在下次启动 Chrome 时生效，系统自动重启保持关闭。

当日通过实际 `unattended-upgrade` 将 Chrome 从 `150.0.7871.186-1` 升级到 `155.0.8059.84-1`，安装后配置、官方源刷新与 `dpkg --audit` 均通过；随后确认持久规则允许 Chrome 更新，已安装版本等于官方源候选版本。首次验收仅临时限定 Chrome，未把包白名单写入系统长期配置。版本是当日快照，后续以本机包状态为准。[本机验证](command://local/2026-10-19-chrome-unattended-upgrade)

恢复原策略只需以管理员权限移除上述 `52unattended-upgrades-google-chrome` 文件；不需要停用系统的安全更新服务。更新记录位于 `/var/log/unattended-upgrades/unattended-upgrades.log` 及同目录的 `unattended-upgrades-dpkg.log`。

## 本机浏览器自动化

- 2026-11-25，按本人要求使用电脑直接打开普通 Chrome，复用现有 profile 和已登录的小红书账号，成功进入收藏页并完成最新段读取，采集与发布结果见[私人收藏库](/semantic/entities/projects/private-favorites-library.md#当前状态)。实际桌面为本机 X11 `DISPLAY=:0`，授权文件为 `/run/user/1000/gdm/Xauthority`；通过 `xdotool` 操作鼠标键盘、Pillow 截图，在 Chrome 开发者工具 Elements 面板复制已渲染列表 DOM，仅在内存提取标题、作者和内容 ID 等元数据。收藏页为虚拟列表，按相邻片段的重叠 ID 核对顺序并合并；原始 DOM 与签名链接不写入采集文件。已加载的 Yard Computer MCP 缺少 `YARD_COMPUTER_DISPLAY`，其截图接口报错；本轮核对 Xorg 后使用上述桌面入口，未持久修改共享显示配置。普通 Chrome 的启动环境未含 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及其小写形式，也未新增代理参数；原代理程序仍保留。[本人要求与操作来源](conversation://codex/01a21057-a027-7f00-ab0a-a16b131c01e8) [桌面实读验证](command://local/2026-11-25-desktop-chrome-xhs-favorites)
- 同日桌面 Chrome 多次显示 `Aw, Snap! / Error code: 9`，内核日志确认多轮主机内存耗尽，Chrome、plasmashell、RustFS 等进程受影响。关闭本次打开的侧栏与检查窗口、重新加载收藏页后保持登录，已完成分段读取；RustFS 随后重新运行，重新直读仍为本次已发布清单。下午继续排查小新到 ThinkPad 的 Yard／SSH 失败时，确认 OOM 还反复触发 SSH 服务重启，并发现自建中继关闭 STUN 后持续 Rebind；资源占用、因果链、连接验证与尚未实施的处理建议集中见[连接故障排查](/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md)。
- 2026-11-25，按本人授权为 Yard 配置独立 Browser：已安装 `browser@codex-yard`（`26.1103.60933`），全局保持 `enabled = false`，由 Yard 为其会话启用。共享环境文件 `/home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.env` 新增 `YARD_BROWSER_EXECUTABLE=/usr/bin/google-chrome`、`YARD_BROWSER_HEADLESS=true`；浏览器使用 Yard 数据目录中的独立 profile。预检确认浏览器可执行文件、Browser 服务和 Node 运行时均存在，并能生成包含 `iab,chrome` 的新会话配置。随后继续任务时已连通 Yard Browser，实际导航、DOM 读取和截图均成功；小红书当日跳转到 `rednote.com`，通过 Notifications 入口调出扫码登录面板。该独立 profile 当次登录受限；随后改用普通桌面 Chrome 完成收藏读取，见上。该轮仅发现 Yard Browser，未连接到个人 Chrome 扩展。[授权](conversation://codex/01a21057-a027-7f00-ab0a-a16b131c01e8) [预检](command://local/2026-11-25-yard-browser-setup) [生效验证](command://browser/2026-11-25-yard-browser-activation)
- 同日按本人提出的代理疑问核对：Yard 配置浏览器前的环境文件已含 `HTTPS_PROXY=http://127.0.0.1:7897`，独立 Chrome 继承该设置。浏览器出口位于日本，本机直连出口位于国内；Clash 为 `global` 模式，实际记录到 rednote CDN 经日本 AWS 节点。首轮在原 `NO_PROXY` 中追加 `xiaohongshu.com`、`rednote.com`、`rednotecdn.com` 及子域匹配后，页面回到国内站。随后同步观测 Chrome 网络进程 socket 与 Clash 连接，发现遗漏的 `xhscdn.com` 仍走日本节点：`fe-static`、`sns-webpic-qc`、`sns-avatar-qc`、`fe-video-qc`、`fe-platform` 共 5 个子域。此前将首轮结果称为小红书全部直连的表述已纠正。[首轮核对](command://local/2026-11-25-yard-browser-xhs-direct)
- 已补入 `xhscdn.com`、`.xhscdn.com`，等待业务请求归零后重载同一部署；Codex daemon 保持原进程。新 Chrome 继承完整排除列表，18 秒页面加载观测中，小红书代理域名从 5 个降为 0；主站、`edith.xiaohongshu.com` 及上述 5 个资源域名的 DNS 地址均匹配 Chrome 的直接连接对端。代理程序和 `HTTPS_PROXY` 仍保留，浏览器的 Google 后台请求仍经日本节点，Clash 的 TUN 未开启。登录激活接口 `/api/sns/web/v1/login/activate` 仍触发 `300012`，没有新二维码；具体平台判定原因尚未取得。收藏续存进展见[当前状态](/semantic/entities/projects/private-favorites-library.md#当前状态)。Linux Chromium 的代理排除机制见[官方实现](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/net/proxy_resolution/proxy_config_service_linux.cc)。[连接对照与修复](command://local/2026-11-25-yard-browser-xhs-cdn-direct)
- 本次原配置与回执保存在 `~/.local/state/lifekernel/browser-setup/2026-11-25-ywj85yil/`（目录 `0700`，文件 `0600`）。首轮前的环境文件为 `yard.env.before-xhs-direct`，补齐 CDN 前的环境文件为 `yard.env.before-xhs-cdn-direct`；重载回执分别为 `xhs-direct-reload.json`、`xhs-cdn-direct-reload.json`，连接对照摘要为 `proxy-diagnosis-summary.json`，前后原始连接记录为 `network-route-observed.json`、`network-route-after-cdn-fix.json`。撤销直连时仅移除本次追加的域名，保留原排除项与代理设置。撤销 Browser 接入时仅移除新增的两项浏览器环境设置与 `browser@codex-yard`，保留后续其他配置。环境变更需要重载 Yard 网页服务；已有对话保留已加载的工具连接，新建、fork 或冷恢复对话才采用新的会话配置。生效与操作条件见[独立插件接入说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/standalone-plugins.md#chrome-and-browser-connection)。
- 2026-11-11，排查小红书收藏读取失败：Chrome 启动后扩展可以列出标签页，但导航、DOM 读取和截图均报 `Cannot read properties of undefined (reading 'timeoutMs')`。实查系统 ChatGPT 为 `26.1013.40934`，Chrome 扩展为 `1.26.1102.11740`；旧浏览器服务发送的 `attach` 缺少新版扩展必需的 `networkPolicy`，扩展读取其 `timeoutMs` 时失败。[授权与排查](conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab)
- 经本人授权，从官方 `chatgpt 26.1103.60933` 软件包提取 browser、chrome 组件，安装到 `~/.codex/plugins/cache/openai-bundled/` 对应新版目录，并将用户配置的浏览器可信服务路径指向新版；当前会话仍引用的旧版 `browser-service.mjs` 同步替换为官方新版。新版通过既有配置取得并传递网络策略，原权限设置保持。刷新本会话连接后，小红书导航、DOM 读取与页面截图均成功；随后本人手机扫码，通过官方工具点击页面空白处恢复页面活动后，网页显示登录成功并可读取收藏列表。系统 `chatgpt` 软件包仍为旧版；本轮没有重启共享 daemon，后续整包升级需要管理员认证。[恢复验证](command://local/2026-11-11-browser-policy-compatibility)
- 本次恢复前的 `config.toml` 与旧 `browser-service.mjs` 保存在 `~/.local/state/lifekernel/browser-repair/2026-11-11/`，目录权限 `0700`。回退时恢复对应服务文件，并仅撤销用户配置中的本次服务路径变更，避免整份覆盖后续配置；备份和登录二维码不进入 Git。
- 2026-10-28，按汤少坤要求安装 OpenAI 官方 ChatGPT Chrome 扩展（`hehggadaopoacecdllhhajmbjkdcmajg`），由 Codex 的 `browser:control-in-app-browser` 连接本机真实 Chrome。桌面 App 已识别扩展；卸载 Kimi 后，官方工具仍成功打开并读取 IANA 网页。该入口可使用本机 Chrome 的既有登录会话。[安装与卸载请求](conversation://codex/01a180c7-ed90-71a2-a81d-837948055f5a) [本机验证](command://local/2026-10-28-browser-extension-migration)
- 同日已移除 Kimi Chrome 扩展（`fldmhceldgbpfpkbgopacenieobmligc`），执行官方卸载命令停止并删除 `~/.kimi-webbridge/`，并移走 Codex、Claude Code、OpenClaw 三处 `kimi-webbridge` 技能。确认 daemon 进程已退出，`127.0.0.1:10086` 已停止监听。卸载前的本地组件与技能保存在 `/home/Shaokun.Tang/.local/share/kimi-webbridge-uninstall-20261028-DNMesr/`（权限 `0700`）；恢复时 Chrome 扩展需重新安装。
- 本机已有 X11 桌面与 `xdotool`，可模拟鼠标点击并截图；本次已据此完成官方扩展安装确认和 Kimi 扩展卸载。日常网页操作使用官方 Browser 工具。
- 2026-09-06，汤少坤明确授权：浏览器连接失败时，Jarvis 应先检查 Chrome 是否启动；未启动则自行打开 Chrome 并重试连接，不把启动浏览器这一步交回用户。该授权不扩展网站外部写入权限。[少坤讨论 Chrome 启动恢复的对话](conversation://lifekernel/2026-09-06-chrome-start-recovery)
- 此前使用 Kimi WebBridge 完成过小红书收藏页只读验证，可读取收藏列表、具体笔记的正文、作者、标签、发布时间、互动信息和页面图片。官方扩展本次验证范围为公开网页导航与读取。动态页面 token、Cookie、密码、验证码和原始截图不进入长期知识。
- 默认只对汤少坤明确要求的网站和任务使用该能力。只读导航、页面解析和截图可以直接执行；点赞、评论、关注、发布、收藏变更、提交表单及其他外部状态修改仍须逐次确认，不绕过验证码或平台风控。

## Codex 远程会话访问 Windows 本地网页

- 2026-10-16，汤少坤在实验室 Windows 上通过 Codex App 连接 `DT-Home`，同时用 VS Code 将 `fayu-dev-tsk` 的 `7000` 端口转发到 Windows。本人实测：Edge/Chrome 能打开本地服务；Codex 侧栏访问 `localhost:7000` 和 `127.0.0.1:7000` 均失败，公网网页正常；改为 **`http://localhost.:7000/`**（`localhost` 后保留英文句点）后，侧栏成功打开 DARPA 页面。这是该环境已验证的访问方式，不是所有客户端版本的永久保证。[本人验证](conversation://lifekernel/01a142a0-3569-76e2-8a8a-121110c6ff36)
- 当日读取已安装 App `26.1007.21434` 的代码发现：SSH 远程会话会将识别到的回环 URL 自动转发到当前会话宿主；匹配包含 `localhost`、`127.0.0.1` 和 IPv6 回环地址，不包含 `localhost.`。自动转发失败会记录 `browser_sidebar.remote_localhost_port_forward_failed` 并取消导航。因此当前会话宿主是 `DT-Home` 时，普通回环地址会触发到 DT-Home 的转发，不能直接当成 Windows 的 VS Code 转发入口。这个机制与本人对照实验吻合；Windows 端具体 SSH 失败原因尚未取得日志确认。[代码核验](command://codex-desktop/2026-10-16-remote-localhost-navigation)
- 排查时先确认浏览器工具实际控制的客户端。当日工具控制到的是 DT-Home 上的浏览器，不能把它的访问结果直接当成 Windows 手动侧栏的结果。临时为诊断建立的 DT-Home → Fayu 转发已关闭；上述可用入口依赖的是 Windows 原有 VS Code 转发。[排查记录](conversation://lifekernel/01a142a0-3569-76e2-8a8a-121110c6ff36)

## 访问与数据边界

- 2026-10-29，汤少坤要求 Linux App 使用本地项目时直接连接 Yard 所用的本机共享 daemon，并明确允许撤销 `CODEX_CLI_PATH`。菜单入口 `~/.local/share/applications/chatgpt.desktop` 和开机自启动 `~/.config/autostart/chatgpt.desktop` 已统一调用 `~/.local/bin/chatgpt-shared-daemon`；[启动器源码](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/desktop/chatgpt-shared-daemon.sh)先清除 `CODEX_CLI_PATH`、`CODEX_APP_SERVER_FORCE_CLI`，通过独立 CLI 的 `app-server daemon start` 确保后台存在，再设置 `CODEX_APP_SERVER_WS_URL=ws+unix://localhost${CODEX_HOME:-$HOME/.codex}/app-server-control/app-server-control.sock:/rpc` 打开 App。保留 `--password-store=kwallet5`；本地项目仍属于 `local`，无需回环 SSH，既有 SSH 项目保持各自远程连接。直接执行 `/usr/bin/chatgpt` 不经过此启动器。[本人要求](conversation://lifekernel/2026-10-29-linux-app-shared-daemon)
- 当日已实际启动 Linux App `26.1013.40934`：本地连接日志为 `transport=websocket`、初始化成功并报告 `0.164.0`；Unix socket 对端确认是 Yard 使用的原 daemon PID `1870678`，后台进程及监听 socket 未重启。App 启动日志曾记录一次内置 CLI 的短暂启动，稳定后无 App 独立持有的本地 app-server。脚本语法、两个 desktop 文件及已安装脚本与仓库源码一致性检查通过。原菜单和自启动文件备份在 `~/.local/share/lifekernel/backups/codex-shared-daemon.Ye9KvB/`，分别为 `menu.desktop`、`autostart.desktop`；恢复这两个文件后完全退出并重新打开 App 即回到旧入口。未操作真实对话或修改 MCP 配置。冷启动尚未验收；当次 `daemon start` 返回 `alreadyRunning`，正在运行的版本是 `0.164.0`，受管安装副本记录为 `0.163.0`，本次未升级或重启忙碌中的共享后台。[连接与进程核验](command://local/2026-10-29-linux-app-shared-daemon)
- 2026-10-12，Linux App `chatgpt` 从 `26.803.81509` 升级至 `26.1007.21434`，内置后端为 `0.162.0-alpha.17.2`。升级后曾撤销临时 CLI 启动覆盖，但汤少坤随后明确要求仍保留覆盖并升级独立 CLI，当时选择让桌面端使用独立 CLI；2026-10-29 已按上述新要求改为直接连接共享 daemon。[App 升级验证](command://dpkg-and-model-list/2026-10-12-codex-app-upgrade) [本人要求](conversation://lifekernel/2026-10-12-retain-cli-override)
- 2026-10-12 按当时要求恢复了 `/home/Shaokun.Tang/.local/share/applications/chatgpt.desktop` 的 `CODEX_CLI_PATH=/home/Shaokun.Tang/.local/bin/codex` 覆盖；独立 CLI 通过官方 npm 包 `@openai/codex` 从 `0.156.0` 升至当次 `latest` 稳定版 `0.162.1`，未选择 alpha，`model/list` 实测包含可见的 `gpt-6-astra`。该次未重启 App 或既有后台，也未修改其他 SSH 主机的 CLI。版本和列表仅为当次快照；当时的桌面启动覆盖已由上述共享 daemon 入口替代。[初次批准](conversation://lifekernel/2026-10-12-codex-cli-path) [初次验证](command://desktop-app-info/2026-10-12-codex-cli-path) [CLI 升级验证](command://npm-and-model-list/2026-10-12-codex-cli-upgrade)
- `DT-Home` 是当前 LifeKernel 主机的本机回环 SSH 别名，等价目标为 `Shaokun.Tang@localhost`。2026-09-09 已配置独立身份文件与 `IdentitiesOnly yes`，解决 SSH Agent 提交过多密钥导致的 `Too many authentication failures`；认证材料只保留在本机 `~/.ssh/`，不进入 LifeKernel Git。
- 汤少坤日常在实验室通过 Codex 的远程连接使用这台主机，回宿舍后直接使用该主机。此前从远程入口切回本地入口时，会话会被原连接宿主锁定，无法顺畅接续；2026-09-09 确认的绕过方式是让宿舍端也通过 `DT-Home` 回环 SSH 使用同一台主机，使两地都落在同一远程宿主身份下并共享会话。[少坤谈跨地点接续 Codex 会话](conversation://lifekernel/2026-09-09-codex-cross-location-session-workaround)
- 该绕法不会自动迁移历史侧栏归属。2026-09-09 实查时，共享状态库包含 267 条未归档的 LifeKernel 用户会话；一次上限为 50 条的任务查询中，已能同时从 `local` 与 `DT-Home` 读取至少 22 条相同会话。但 `.codex-global-state.json` 的 `thread-project-assignments` 和 `sidebar-project-thread-orders` 只把 3 条分配给新的 `DT-Home / LifeKernel` 项目；`remote-project-connection-backfill-completed` 已为 `true`，因此旧会话没有在新增该远程项目后再次自动回填。侧栏只显示 3 条是项目归属缺失，不是会话没有共享，也不是固定的三条展示上限。Codex 同时从两个宿主入口枚举同一路径和会话时还可能重复显示，但这不代表底层存在两份 LifeKernel 仓库。[Codex App 本地状态检查](command://codex-app-state/2026-09-09)
- SSH 远程连接的实际结构不是“每个客户端启动一份完整 app-server”。目标主机只运行一个常驻 CLI `app-server` daemon，并监听 `.codex/app-server-control/app-server-control.sock`；每个 Codex 客户端的 `codex app-server proxy` 只把该客户端的 SSH stdio 转发到同一个控制 socket。Node 包装进程和原生 `codex` 子进程是一条 proxy，不是两个逻辑服务。实验室与宿舍的两个 proxy 可以同时连接同一 daemon，无需为减少服务数量强制断开其中一个，但不应在两端同时操作同一会话。[Codex 进程检查记录](command://process-inspection/2026-09-09)
- Fayu 开发机已验证相同结构：`tsk` 用户下一个常驻 daemon 同时接收实验室和宿舍两个 proxy；汤少坤确认两地使用 `datgs-backend` 时能共享相同会话历史且没有会话锁。DT-Home 通过回环 SSH 后在会话连续性与所有权路径上应获得同样效果。[少坤观察法雨共享会话的对话](conversation://lifekernel/2026-09-09-codex-fayu-shared-session-observation) [运行态来源](command://ssh/fayu-dev-tsk/2026-09-09-codex-daemon)
- 2026-09-09 排查时，DT-Home 与 Fayu 的关键差异是：DT-Home 同时还是 Codex Desktop 所在的物理主机，因此另有一份 Desktop 启动的本地 app-server；它和 CLI daemon 都能读取同一套本机 `.codex` 会话状态。汤少坤此前直接从本地项目入口使用时，远程 daemon 已持有的会话会在本地 app-server 一侧表现为被远程占用或锁定；改走 `DT-Home` SSH 后，实验室与宿舍客户端都通过 proxy 汇入同一个 CLI daemon，不再跨两个 app-server 恢复同一会话。结合当日进程、socket 与传输日志，这是当时证据下对锁定差异的判断；会话可接续不等于侧栏状态跨客户端同步。[Codex 进程检查记录](command://process-inspection/2026-09-09)
- 2026-10-18 复核：宿舍 App 为 `26.1007.21434`，本地后端与 SSH daemon 仍是两个进程，使用的独立 CLI 为 `0.162.1`。以该 CLI 在独立临时数据目录启动 A、B 两个 app-server；A 执行 `thread/start` 和 `thread/inject_items` 写入固定样例、不启动模型回合，B 对该会话执行 `thread/resume`，返回 `-32600` 与 `already has an active writer`；终止测试 A 后，B 恢复成功。测试后台均已关闭，未操作真实对话或既有服务。结果证明当前版本仍有跨进程单写入限制，原后台持有会话时切换入口仍会失败，不能把当年的接续障碍视为已修复；原后台释放后则可以恢复，不是所有本地会话都会报错。[隔离实验](command://codex-app-server/2026-10-18-isolated-writer-lock-probe)
- 同日针对本人“已指定 CLI 版本”的追问核验 `/proc/<pid>/exe`、各运行二进制的 `--version` 与进程父子关系：本地后台和 SSH daemon 均使用同一独立 npm CLI 可执行文件，版本都是 `0.162.1`，本地后台也携带预期的 `CODEX_CLI_PATH`。版本覆盖已经生效；本地后台仍由 App 单独启动，SSH daemon 则以 `app-server --listen unix://` 常驻，二者是独立进程。此前“内置后台”的表述应理解为 App 管理的本地进程，不能据此判断它仍在使用 App 自带 CLI；统一可执行文件和版本不会自动让两个入口共用同一后台。[运行态核验](command://process-inspection/2026-10-18-codex-cli-override-and-processes)
- 同日原生 `list_projects` 确认两个 LifeKernel 项目路径同为 `/home/Shaokun.Tang/Projects/LifeKernel`，但项目 ID 不同，宿主分别为 `local` 和 `remote-ssh-codex-managed:DT-Home`。原生 `list_threads` 样本中，当前排查对话在 DT-Home 为 `active`、local 为 `notLoaded`；`LifeKernel 每晚复盘准备` 归本地项目，并在 local 为 `active`、DT-Home 为 `notLoaded`。因此本人观察到的分散确实存在，项目归属和运行宿主需要分别识别；能够从两端列出相同 ID 不等于能跨进程接续写入。本轮没有迁移对话、删除项目或修改连接。Jarvis 建议继续用 DT-Home 统一两地交互入口；自动标题的多宿主歧义是另一项已定位的 App 接口缺口，见[标题插件故障记录](/semantic/entities/projects/codex-task-title-organizer/hook-history.md#2026-10-18-本地与-dt-home-同时匹配导致标题失败)。[本轮核查](conversation://codex/01a14efa-5619-7e90-8b8a-ff6e438a7fbf)
- 2026-09-09 曾将 277 条未归档的 LifeKernel 顶层可见任务迁入宿舍端的 `DT-Home / LifeKernel` 项目侧栏：其中包括 241 条交互会话、35 条自动化历史和 1 条旧格式会话；排除 26 条 `exec` 后台记录及全部子智能体线程。首次在线写入被运行中的 Codex App 用旧内存状态覆盖，后改用退出后迁移器备份并更新该客户端的 `thread-project-assignments` 与 `sidebar-project-thread-orders`，保留 Fayu 项目归属；迁移于当日完成。这次迁移解释该客户端为何保留较长的旧顺序列表，但不是 2026-09-15 实验室端新会话靠下的已证实直接原因。[Codex App 状态迁移检查](command://codex-app-state-migration/2026-09-09) [反向实验](conversation://lifekernel/2026-09-15-codex-cross-client-sidebar-reverse-experiment)
- 2026-09-15，汤少坤提供并确认实验室客户端的反向实验：实验室 UI 新建 LifeKernel 会话后，远端 DT-Home 会话库出现该记录，同时实验室客户端自己的顺序表立即把 ID 插到索引 0（226 → 227），并写入指向本地 LifeKernel 项目 UUID 的归属；DT-Home 宿舍端的 277 项顺序表和项目归属均没有该 ID。从 DT-Home 命令行创建的另一条会话也进入同一远端库，却不在实验室或宿舍客户端的顺序表中。跨端共享的是会话内容及核心元数据，故 Search 可以找到；在本次实验的客户端上，`sidebar-project-thread-orders`、`thread-project-assignments`、置顶状态、项目 UUID 和远程连接 ID 各自本地维护。缺少实验室端顺序项的 2026-09-14 WeKnora 对话实际落在旧会话后方，即使侧栏的 `chatSortMode` 为 `updated_at`；实验室端还有两条仅在本地置顶的旧会话，`projectSortMode: manual` 只影响项目顺序。汤少坤已手动把 WeKnora 放入实验室顺序表索引 1，单条问题已解决；其他跨端新增会话仍可能需要在目标客户端通过 UI 移动。批量重建应先退出目标客户端并备份其状态，不应互相覆盖两台客户端的全局状态文件或修改远端 `state_5.sqlite`。[少坤讨论跨客户端侧栏差异的对话](conversation://lifekernel/2026-09-15-codex-cross-client-sidebar-reverse-experiment)
- `fayu-dev-tsk` 是本机 `~/.ssh/config` 中 Fayu 开发服务器宿主机的访问别名，登录用户为 `tsk`，当前使用独立 SSH 身份文件。
- `hhu-lab-3090-tsk` 与 `hhu-lab-3090-root` 指向同一台 3090 服务器，分别以 `tsk`、`root` 登录，各自使用独立 SSH 身份文件；其 `192.168.134.154` 地址属于访问配置，实际连接前仍应确认所在网络可达。
- `hhu-lab-a100-zhoujunyu` 是 A100 服务器的 SSH 别名，以 `zhoujunyu` 登录并使用独立 SSH 身份文件；其 `10.196.85.11` 地址属于访问配置，实际连接前仍应确认所在网络可达。
- `datgs-backend-test` 是 DATGS 测试服务器的 SSH 别名，以 `root` 登录并使用独立 SSH 身份文件。LifeKernel 只保存访问关系，不保存该服务器密码。
- `darpa-test` 在 LifeKernel 主机和 Fayu 开发机上都指向本页登记的 DARPA 测试服务器，两端的身份文件各自保存在 `~/.ssh/darpa-test-root`，仅向目标账户追加公钥。2026-10-18 已分别使用 `BatchMode=yes` 验证登录，并保留目标账户原有授权密钥。[本人要求](conversation://codex/01a14ad9-eb3d-7081-b9af-fc25d8a1e719) [双端登录核验](command://ssh/darpa-test/2026-10-18-two-origin-key-login)
- `datgs-backend-prod` 是 DATGS 生产服务器的 SSH 别名，以 `root` 登录。2026-08-27 已实际验证公钥登录、系统身份与基础硬件配置；实时负载、磁盘占用和服务状态仍需连接后查询。
- `ts-relay-krual-bj` 是该服务器中使用 bridge 网络的 Tailscale relay 容器。其 Tailscale 地址不等同于宿主机 SSH 地址，也不应默认在 TCP 22 上提供 SSH 服务。
- Tailscale 节点名称和 IP 用于设备发现与私网访问。实际连接前应重新检查节点在线状态、ACL、目标服务和系统账号。
- LifeKernel 可以保存设备身份、用途、稳定主机名、网络地址、SSH 别名、登录用户名和认证方式说明。
- LifeKernel 不保存 SSH 私钥、密码、Tailscale 密钥、token、完整节点公钥或其他认证材料。
- LifeKernel 不保存浏览器 Cookie、密码、会话 token、动态鉴权 URL 或可用于重放登录会话的材料。
- 节点在线状态、最后出现时间、当前路由、流量计数和健康告警不作为长期资产属性固化。
