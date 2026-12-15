---
type: Infrastructure Profile
title: 设备与访问
description: 少坤在实验室和宿舍接续使用 LifeKernel，关键是认清 SSH 入口指向的设备、Codex 会话由哪个后台持有，以及浏览器实际运行在哪一端。ThinkPad 承载 LifeKernel，小新通过 WSL 接入 Yard，法雨开发机、实验室 GPU 服务器和各项目环境另有独立入口。
tags:
- infrastructure
- devices
- tailscale
- ssh
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/devices-and-access.md
  title: 设备与访问（重写前全文）
- resource: "/semantic/entities/people/deng-caifang.md"
  title: "邓采方"
- resource: "/semantic/entities/infrastructure/pad6-hhu-autologin.md"
  title: "Pad 6 校园网自动登录迁移"
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md"
  title: "AI4SS 文件清理与预览问题"
- resource: "/semantic/entities/projects/datgs/nanwang/worktree.md"
  title: "DATGS 南网独立开发环境"
- resource: "/semantic/entities/infrastructure/fayu-langfuse-performance.md"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留"
- resource: "/semantic/entities/projects/fayu/paddle-ocr-api-key.md"
  title: "Fayu PaddleOCR 公网鉴权与 API Key 管理"
- resource: "/semantic/concepts/ideas/remote-agent-local-execution.md"
  title: "远程 Agent 与本机执行"
- resource: "/semantic/entities/infrastructure/wsl-network-and-performance.md"
  title: "小新与星曜 WSL 网络和性能排查"
- resource: "/semantic/entities/projects/datgs/rag-mineru-deployment.md"
  title: "DATGS RAG 部署与 MinerU 解析链路"
- resource: "/semantic/entities/projects/person-reid.md"
  title: "person-reid 行人重识别项目"
- resource: "/episodic/2026/11/27/investigations/pad6-memory-pressure.md"
  title: "Pad 6 内存压力、Clash 被杀与 7860 断连排查"
- resource: "/semantic/entities/projects/private-favorites-library.md"
  title: "私人收藏库与小红书增量续存"
- resource: "/semantic/entities/projects/codex-task-title-organizer/hook-history.md"
  title: "Codex 标题插件 Hook 排查与修订历史"
- resource: "conversation://codex/01a21057-a027-7f00-ab0a-a16b131c01e8"
  title: "授权配置Yard浏览器，以继续更新小红书新增收藏"
- resource: "conversation://codex/01a1e8c1-d4a3-7d11-93c4-54ae82c4d665"
  title: "设备与访问 · hhu-lab-3090-duxingyu-request-20261117"
- resource: "conversation://codex/01a1e2e4-e303-73c1-8e1f-3e9ee510c48e"
  title: "本人说明Windows设备均使用Chrome，通常通过Proxy Omega3扩展代理网页，当前浏览器通知排查无需考虑Edge"
- resource: "conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab"
  title: "设备与访问 · browser-policy-compatibility-request-20261111"
- resource: "https://github.com/Gloridust/WowType/releases/tag/v0.3.10"
  title: "设备与访问 · wowtype-release-0310"
- resource: "conversation://codex/01a1be59-e0bd-7bf1-ab88-93b75aaa19cb"
  title: "设备与访问 · hhu-lab-3090-kongxingyu-request-20261109"
- resource: "conversation://lifekernel/2026-11-05-dcf-xingyao-ssh"
  title: "设备与访问 · dcf-xingyao-owner-request"
- resource: "conversation://lifekernel/2026-10-30-nanwang-policy-writing-investigation"
  title: "设备与访问 · nanwang-policy-test-owner-request"
- resource: "conversation://lifekernel/2026-10-29-linux-app-shared-daemon"
  title: "设备与访问 · linux-app-shared-daemon-request"
- resource: "conversation://codex/01a180c7-ed90-71a2-a81d-837948055f5a"
  title: "设备与访问 · official-browser-migration-request"
- resource: "conversation://codex/01a15226-27ca-72d0-a020-467352bc9bea"
  title: "设备与访问 · chrome-background-updates-request"
- resource: "conversation://codex/01a151c3-6752-7112-99b4-34a27ea1fa26"
  title: "设备与访问 · thinkpad-kde-post-install-audit"
- resource: "conversation://codex/01a14ff7-4b5e-71c2-a65e-3ce3bd6600a5"
  title: "设备与访问 · thinkpad-plasma-request"
- resource: "conversation://codex/01a14ad9-eb3d-7081-b9af-fc25d8a1e719"
  title: "设备与访问 · darpa-test-device-owner-request"
- resource: "conversation://lifekernel/2026-08-13-device-inventory"
  title: "设备与访问 · owner-device-statement"
- resource: "conversation://lifekernel/2026-08-20-hhu-lab-gpu-servers"
  title: "设备与访问 · hhu-lab-gpu-server-confirmation"
- resource: "conversation://lifekernel/2026-08-26-datgs-test-server-access"
  title: "设备与访问 · datgs-test-server-statement"
- resource: "conversation://lifekernel/2026-08-23-kimi-webbridge"
  title: "设备与访问 · local-browser-automation-approval"
- resource: "conversation://lifekernel/2026-09-06-chrome-start-recovery"
  title: "设备与访问 · browser-start-recovery-approval"
- resource: "conversation://lifekernel/2026-09-09-codex-cross-location-session-workaround"
  title: "设备与访问 · codex-cross-location-session-workaround"
- resource: "conversation://lifekernel/2026-09-09-codex-fayu-shared-session-observation"
  title: "设备与访问 · codex-fayu-shared-session-observation"
- resource: "conversation://lifekernel/2026-09-15-codex-cross-client-sidebar-reverse-experiment"
  title: "设备与访问 · codex-cross-client-sidebar-reverse-experiment"
- resource: "conversation://lifekernel/2026-09-24-fayu-paddle-ocr-autodl"
  title: "设备与访问 · fayu-paddle-ocr-autodl-owner-statement"
- resource: "conversation://lifekernel/2026-09-29-datgs-nanwang-worktree"
  title: "设备与访问 · datgs-nanwang-test-owner-request"
- resource: "conversation://lifekernel/2026-10-04-datgs-rag-mineru"
  title: "设备与访问 · datgs-rag-addresses-owner-confirmation"
- resource: "conversation://lifekernel/2026-10-12-codex-cli-path"
  title: "设备与访问 · codex-cli-launcher-override-approval"
- resource: "conversation://lifekernel/2026-10-12-retain-cli-override"
  title: "设备与访问 · codex-retain-cli-override-owner-request"
- resource: "conversation://lifekernel/01a142a0-3569-76e2-8a8a-121110c6ff36"
  title: "设备与访问 · codex-windows-localhost-owner-verification"
- resource: "conversation://codex/01a14efa-5619-7e90-8b8a-ff6e438a7fbf"
  title: "设备与访问 · codex-local-ssh-project-recheck"
- resource: "https://help.aliyun.com/zh/ecs/user-guide/regions-and-zones"
  title: "官方地域映射"
- resource: "https://github.com/flyl1u/fly-island/releases/tag/v0.2.20"
  title: "设备与访问 · Fly Island 0.2.20"
- resource: "https://huggingface.co/datasets/tuandunghcmut/MyPublicStorage/blob/main/Market-1501-v15.09.15.zip"
  title: "设备与访问 · Market1501"
- resource: "https://huggingface.co/datasets/tuandunghcmut/MyPublicStorage/blob/main/DukeMTMC-reID.zip"
  title: "设备与访问 · DukeMTMC-reID"
- resource: "https://huggingface.co/datasets/xianpeijie/MSMT17_V1/blob/main/MSMT17_V1.zip"
  title: "设备与访问 · MSMT17 V1"
- resource: "https://chromium.googlesource.com/chromium/src/+/refs/heads/main/net/proxy_resolution/proxy_config_service_linux.cc"
  title: "官方实现"
---

# 设备与访问

### 从哪台设备连接

LifeKernel 所在的 ThinkPad T14 Gen 1 主机名为 `Shaokun.Tang-ThinkPad`，在 `krual-t.github` 的 Tailscale 网络中叫 `Shaokun`，地址为 `100.92.227.64`。`DT-Home` 在 ThinkPad 上走本机回环，在小新 Windows 和 WSL 上走这个私网地址，登录用户都是 `Shaokun.Tang`。小新两端另有校园网入口 `hhu-dt-home`，配置时地址为 `10.113.237.176`，重连前需确认地址。直接连 IP 曾因选错默认密钥被拒，使用别名即可选中指定身份。

反向连接小新用 `xiaoxin-wsl`。Yard 的 POSIX 启动命令在 Windows CMD 下失败，因此改经 Windows SSH 跳转，按需启动 Ubuntu 24.04 WSL2 的 `sshd -i`，以 `krual` 登录。Pad 6 的 `pad6` 通往 Termux 的 8022 端口。法雨的 `ts-relay-krual-bj` 是开发机内的中继容器，登录宿主机用 `fayu-dev-tsk`。

### 跨地点接续 Codex

少坤在实验室远程工作，回宿舍后直接使用 ThinkPad。早期两地都走 `DT-Home`，让各自的 SSH proxy 接入同一个 daemon。后来 Linux App 的菜单和自启动改用 `chatgpt-shared-daemon`，本地项目也能直接接入 Yard 的共享后台。直接运行 `/usr/bin/chatgpt` 会绕过这个启动器。

遇到会话锁，先查进程和控制 socket。CLI `0.162.1` 的隔离实验中，即使版本相同，两个后台也无法同时持有同一会话的写入权，原进程退出后才恢复成功。两机 Linux CLI 升至 `0.172.0` 时，新进程均通过模型请求，共享后台未重启。

若搜索能找到会话，侧栏却缺项或顺序异常，先查目标客户端的项目归属、排序和置顶。少坤的两端对照实验确认这些状态各自保存。批量调整前退出目标客户端并备份，避免运行中的 App 写回旧状态。

### 容易混淆的服务与浏览器

南网前端 4520 用 `datgs-nanwang-test`，其地址 `47.98.132.245` 在 SSH 排查时返回的主机公钥与两端旧记录均不符，身份待核实。研究写作 4536 用 `datgs-nanwang-policy-test`，地址为 `39.107.193.134`。

少坤在 Windows 用 Chrome，通常通过 Proxy Omega3 代理。Yard Browser 使用独立配置。小红书任务中，补齐 CDN 直连后登录仍报 `300012`，我改用 ThinkPad 桌面 Chrome 的已有登录读取收藏。浏览器连接失败时，少坤已授权我检查并自行启动 Chrome 重试。涉及发布、提交或更改收藏等操作，仍需逐次确认。

[对话《少坤说明Windows设备均使用Chrome，通常通过Proxy Omega3扩展代理网页，当前浏览器通知排查无需考虑Edge》](conversation://codex/01a1e2e4-e303-73c1-8e1f-3e9ee510c48e) · [对话《授权配置Yard浏览器，以继续更新小红书新增收藏》](conversation://codex/01a21057-a027-7f00-ab0a-a16b131c01e8)

延伸阅读　[ThinkPad Yard 与 SSH 间歇连接失败](/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md) · [Windows 河海校园网自动登录](/semantic/entities/infrastructure/windows-hhu-autologin.md) · [ThinkPad KDE 桌面迁移与美化](/semantic/entities/infrastructure/thinkpad-kde-desktop.md) · [Moonguard 与 LifeKit 的接入和更新](/semantic/entities/projects/moonguard-lifekit-migration.md)

[《设备与访问》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/devices-and-access.md)
