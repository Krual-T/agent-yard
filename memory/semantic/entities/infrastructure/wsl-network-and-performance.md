---
type: Diagnostic Record
title: 小新与星曜 WSL 网络和性能排查
description: 2026年11月16日已修复小新与星曜的WSL代理和运行环境，两机真实Codex请求通过；保留DNS、跨盘文件性能与回退记录
tags: [infrastructure, wsl, windows, network, performance, xiaoxin, xingyao]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: xiaoxin-repair-20261116
    resource: command://ssh/xiaoxin-wsl/2026-11-16-mirrored-dns-proxy-and-ssh-service-environment-repair
    author: agent:jarvis
    title: 按本人要求修复小新WSL代理、自动DNS、SSH工具路径及Yard服务环境，Linux CLI和App配套后端真实请求均返回OK
  - id: xingyao-repair-20261116
    resource: command://ssh/dcf-xingyao/2026-11-16-wsl-mirrored-proxy-and-native-codex-repair
    author: agent:jarvis
    title: 按本人要求修复星曜WSL代理和工具链，验证镜像网络、自动代理、MagicDNS、原生CLI握手及真实模型请求
  - id: live-probes-20261116
    resource: command://local/2026-11-16-xiaoxin-and-dcf-xingyao-wsl-diagnostics
    author: agent:jarvis
    title: 经既有SSH入口读取Windows和WSL状态、对照直连与代理、临时小文件基准及命令启动实测
  - resource: https://learn.microsoft.com/en-us/windows/wsl/networking
    author: Microsoft
  - resource: https://learn.microsoft.com/en-us/windows/wsl/filesystems
    author: Microsoft
  - resource: https://learn.microsoft.com/en-us/windows/wsl/wsl-config
    author: Microsoft
  - resource: https://learn.microsoft.com/en-us/windows/wsl/troubleshooting
    author: Microsoft
  - resource: https://learn.chatgpt.com/docs/codex/cli
    author: OpenAI
  - resource: https://learn.chatgpt.com/docs/windows/wsl
    author: OpenAI
---

# 小新与星曜 WSL 网络和性能排查

2026-11-16 下午，汤少坤要求检查小新 WSL 是否有网络问题、为何使用时感觉卡顿，并同时检查 DCF 的星曜。随后先要求修复星曜的代理和工具链，再明确要求修复小新。设备身份和 SSH 入口见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。首次排查仅做读取及自动清理的临时小文件测试，随后完成下述两机配置修复。

2026-11-20 再次检查星曜时，网络与运行环境已有变化；当晚 Yard 升级、当前问题、MCP 差异和 App 依赖统一见[星曜 Yard 部署与兼容性排查](/semantic/entities/infrastructure/dcf-xingyao-yard.md)。下文保留 11 月 16 日的修复与测量历史。

## 小新当前修复结果

2026-11-16 17 时起，在小新 `Krual` 的 Windows 配置目录及 `Ubuntu-24.04` 的 `/etc`、`/home/krual` 完成修复。操作前核对同项目任务及远端进程，Yard 常驻后端的 `thread/loaded/list` 返回 0，没有构建、训练、下载进程或活跃 TCP 连接。配置后执行一次 `wsl --shutdown`；App 后端、Yard 常驻服务与 SSH 后端均已重新启动。

- **代理接通。** Windows 系统代理启用为 Clash 实际监听的 `127.0.0.1:7900`，Clash Verge 的 `enable_system_proxy` 持久配置同步为 `true`。新建 Windows 用户 `.wslconfig`，设置 `networkingMode=mirrored`、`dnsTunneling=true`、`autoProxy=true`；重启后实际网络模式为 `mirrored`。
- **恢复自动 DNS。** `/etc/wsl.conf` 改为 `generateResolvConf=true`，保留原有 `systemd=true`。备份并移除原静态 `/etc/resolv.conf`，WSL 已自动生成 `nameserver 10.255.255.254` 和 `search taildeb999.ts.net`；`shaokun.taildeb999.ts.net` 正确解析到 `100.92.227.64`，约 5.7 ms。
- **补齐 SSH 与服务环境。** 在 `.bashrc` 的交互判断之前加入 `~/.local/bin` 及代理环境，使非登录 SSH 命令也能找到 Linux `node`、`npm`、`codex`。已有 `personal-kit/proxy.bash` 的探测端口从 7897 改为 7900，直连例外包括本机、局域网、Tailscale 网段与域名、校园域名。新建 `/etc/systemd/system/codex-app-server.service.d/proxy.conf`，显式设置 Yard 常驻服务的 HTTP/HTTPS 代理及直连例外。
- **联网验证通过。** 原始 `wsl.exe --exec` 会话自动继承四个大小写 HTTP/HTTPS 代理变量；未额外传入代理参数时，百度 HTTP 200（约 1.85 s）、npm 仓库 HTTP 200（约 1.35 s）、OpenAI models HTTP 401（约 1.79 s）。SSH 会话、App 后端和 Yard 后端均含有效代理变量；Yard 服务为 `active`、`enabled`，`proxy_detect_windows_url` 返回 `http://127.0.0.1:7900`。
- **真实 Codex 请求通过。** 保留现有 Linux Node 24.16.0、npm 11.13.0、Codex 0.144.6 和各自原有认证、模型配置。分别用 Linux CLI 与 App 自管的 `0.169.0-alpha.11.1` 后端，在空临时目录以只读、ephemeral 模式请求只返回 `OK`，两次均退出 0、收到 `turn.completed`，耗时约 24 s、27 s。验证只临时降低该次推理强度，未变更默认模型设置，临时目录已清理。

Windows 备份位于 `C:\Users\Krual\AppData\Local\wsl-fix-backups\20261116-170239\`，含原注册表代理值、Clash `verge.yaml`，并记录 `.wslconfig` 原先不存在。Linux 备份位于 `/var/backups/wsl-network-fix-20261116-170239/`，含逐文件原件和 `manifest.json`。需要回退时，恢复 Windows 原代理和 Clash 文件、删除新增 `.wslconfig`；按 Linux 清单恢复原文件、删除新增服务 drop-in，执行 `systemctl daemon-reload`，空闲时重启 WSL。原 SSH 密钥、服务启用状态、内存和 CPU 上限均保留。

本次修复了已复现的代理、DNS 和运行环境问题。跨 Windows 盘的小文件开销见下方基准；尚未指定需要迁移的项目目录，具体应用的卡顿仍需结合发生时的工作目录和操作检查。

## 星曜当前修复结果

2026-11-16，已在 `dcf-xingyao` 的 Windows / Ubuntu 配置目录完成修复。操作前 WSL 仅有空闲 Codex 后端，没有构建、训练、下载或活跃 TCP 连接；配置完成后执行一次 `wsl --shutdown`，Windows Codex 的 WSL 后端已自动重连。

- **统一代理入口。** Windows 系统代理启用为现有 Clash 的 `127.0.0.1:7897`，Clash Verge 的 `verge.yaml` 同步 `enable_system_proxy: true`。新建 Windows 用户 `.wslconfig`，设置 `networkingMode=mirrored`、`dnsTunneling=true`、`autoProxy=true`。WSL 实际报告 `mirrored`，可连接 Windows 回环代理；无需手动指定网关地址。
- **自动继承环境。** 原始 `wsl.exe --exec` 会话已有大小写 HTTP/HTTPS 代理变量，Windows Codex 自动重连后的 WSL 后端同样含有效代理。WSL 请求 OpenAI models 返回 HTTP 401，约 2.86 s；百度 HTTP 200，约 0.12 s；npm 仓库 HTTP 200，约 2.02 s。MagicDNS 仍正确解析 LifeKernel 节点。
- **Linux 原生工具链。** 按 OpenAI 官方安装脚本安装独立版 Codex 0.169.0，入口 `/home/clingmoon/.local/bin/codex`，实际二进制与包位于 Linux ext4 的 `/home/clingmoon/.codex/packages/standalone/`。已有 Linux Node 24.19.0、npm 11.17.0 保留；登录 shell 和交互 shell 均命中 Linux Codex。
- **沿用现有认证与模型线路。** Linux `~/.codex/auth.json` 通过符号链接复用 Windows 既有认证文件；Linux `config.toml` 仅沿用当前模型、推理设置及 `fayu` provider 定义，未复制 Windows 项目路径与权限配置。未将凭据内容写入本记录或 Git。
- **验证完成。** 原生 app-server 的 initialize 握手成功；在空临时目录以只读、ephemeral 模式执行一次最小模型请求，返回 `OK`，退出码 0，无错误。验证时临时降低该次请求的推理强度，原有默认设置保留。临时测试目录及下载的安装脚本已清理。

Windows 原配置保存在 `C:\Users\Clingmoon\AppData\Local\wsl-fix-backups\20261116-154015\`：`before.json` 记录原系统代理值和 `.wslconfig` 原先不存在，`verge.yaml` 为原 Clash 配置副本。需要回退时，恢复该副本及原注册表代理值，删除本次新增的 `.wslconfig`，在空闲时重启 WSL；Linux Codex 为本次独立安装，可单独回退其入口、包目录、配置和认证符号链接，Windows 安装保留。

## 首次排查判断

首次排查时，两台 WSL 的普通公网访问通畅，OpenAI/ChatGPT 的直连路径超时；显式使用 Windows 上现有 Clash 后可以建立连接。小新验证了从 WSL 通过 Windows 网关接入代理，星曜的代理当时仅监听 Windows 回环地址，NAT 模式的 WSL 无法接入。

当时两台 WSL 均很空闲，swap 使用为零，CPU、内存和 I/O 的压力指标接近零。跨 Windows 挂载盘的小文件操作有显著开销。星曜另有 `codex` 误用 Windows npm 安装包的可复现错误。具体卡顿发生在哪个应用、哪个工作目录及哪个操作，用户尚未指定；这些已复现的问题应优先处理，繁忙时的界面卡顿仍需在发生现场对照。

## 首次排查网络实测

| 检查项 | 小新 | DCF 星曜 |
| --- | --- | --- |
| WSL / 发行版 | WSL 2.7.8，Ubuntu-24.04 | WSL 2.7.12，Ubuntu |
| 网络模式 | NAT，无用户 `.wslconfig` | NAT，无用户 `.wslconfig` |
| LifeKernel 至 Windows 的 Tailscale 路径 | 局域网直连，约 7–9 ms | 局域网直连，约 6–11 ms |
| WSL 百度 HTTPS GET | 约 0.09 s，HTTP 200 | 约 0.07–0.08 s，HTTP 200 |
| WSL GitHub HTTPS GET | 约 0.88–0.92 s，HTTP 200 | 约 0.83–1.21 s，HTTP 200 |
| WSL 直连 OpenAI/ChatGPT | TCP 连接超时，约 4 s 的测试上限 | TCP 连接超时，约 2.2 s |
| Windows 直连 OpenAI/ChatGPT | 约 3 s 的测试上限后超时 | 约 3 s 的测试上限后超时 |
| Windows 显式经现有 Clash 请求 OpenAI models | HTTP 401，约 1.1–1.9 s | HTTP 401，约 1.36 s |
| Windows 系统代理 | 关闭；保存端口 7897，实际可用代理端口 7900 | 关闭；现有代理端口 7897 |

这里的 OpenAI models 请求没有附加认证，HTTP 401 表示已经完成 TCP、TLS 和 HTTP 往返。星曜经 Windows 代理访问 ChatGPT 返回 HTTP 200，约 2.62 s。小新经 WSL 网关代理访问 ChatGPT 已收到 HTTP 200 及约 527 KB 内容，在 8 s 的测试上限处仍未完成传输；这个页面请求仍有后续传输耗时。

### 小新的代理与 DNS

- Windows Clash 的 7900 端口可用；从 WSL 访问 `127.0.0.1:7900` 被拒绝，访问当时 Windows 网关的 7900 端口成功。
- 通过 `http://<Windows网关>:7900`，WSL 请求 `https://api.openai.com/v1/models` 返回 HTTP 401，约 1.32 s；相同 WSL 环境直连会超时。网关地址应从 `ip route show default` 动态读取。
- SSH 非交互会话没有有效代理变量；现有 Linux 原生 Codex 服务及相关进程也未设置代理变量。设置终端代理时需要分别检查常驻服务的环境。
- `/etc/wsl.conf` 含 `generateResolvConf=false`，`/etc/resolv.conf` 固定为 `114.114.114.114`、`8.8.8.8`。普通域名解析多为几毫秒，但 `shaokun.taildeb999.ts.net` 解析失败，约 1.21 s。
- 固定公共 DNS 使这条 WSL 解析路径没有使用 Windows/Tailscale 的 MagicDNS；微软说明启用 DNS tunneling 时应保留自动生成 resolv.conf。

### 星曜首次排查的代理与 DNS

- Windows Clash 的 7897 仅监听 `127.0.0.1`，Windows 本机显式使用该端口时 OpenAI 和 ChatGPT 均可访问。
- WSL 的 `127.0.0.1:7897` 被拒绝，Windows 网关和 Windows 局域网地址的 7897 均超时；当前 NAT 模式下没有可用的 WSL 代理接入路径。
- 没有发行版 `/etc/wsl.conf`；自动生成的 resolv.conf 使用 DNS tunneling 地址 `10.255.255.254`。`shaokun.taildeb999.ts.net` 正确解析到 LifeKernel 的 Tailscale 地址，约 0.007 s。

## 资源、文件访问与启动耗时

两台 Windows 均有约 32 GB 物理内存，当时可用约 16–17 GiB。WSL 各自可见约 15.3 GiB 内存，小新实际使用约 820 MiB，星曜约 446 MiB，swap 均为零。Windows 系统盘分别仍有约 313 GiB 和 373 GiB 可用。

小新 Windows CPU 的多次快照约 11%–47%，ChatGPT、桌面和其他进程有活动；星曜约 0%–3%。小新 WSL 同期接近空闲。性能计数器中的单进程 CPU 值可跨多个逻辑核累计，不应将超过 100 的值直接当作整机占用率。Windows 磁盘队列快照为零。

小文件基准在各自 Linux home 和 Windows 用户临时目录分别创建 256 个 4 KiB 文件，再执行 1024 次 stat、逐文件读取与删除。使用同一段 Python，未做 fsync，属于缓存和文件操作路径的合成比较；耗时之比不可直接当作项目构建的提速倍数。

| 操作 | 小新 ext4 | 小新 Windows 9p | 星曜 ext4 | 星曜 Windows 9p |
| --- | --- | --- | --- | --- |
| 创建 256 个文件 | 0.0364 s | 2.1614 s | 0.0195 s | 1.0344 s |
| 1024 次 stat | 0.0046 s | 5.4602 s | 0.0019 s | 2.2457 s |
| 读取全部文件 | 0.0049 s | 1.9040 s | 0.0018 s | 0.9140 s |
| 删除全部文件 | 0.0048 s | 1.5199 s | 0.0024 s | 0.6462 s |

两台设备上 Bash 的干净启动约 2–4 ms，登录启动约 7–14 ms，交互初始化约 15–22 ms。当日未发现 shell 初始化长期卡顿。

从 LifeKernel 每次重新建立 SSH 并执行空命令，小新约 0.85–1.39 s，星曜 Windows SSH 再调用 WSL 约 0.40–0.63 s。小新入口包括两层 SSH 和一次 WSL 调用；这里包含完整的新连接成本，已经建立的长连接内执行命令无需每次支付这笔成本。

## 首次排查 Linux 工具链

- 小新登录 shell 使用 Linux home 下的 Node 24.16.0、npm 11.13.0、Codex 0.144.6；非登录 SSH shell 没有把 `~/.local/bin` 放入 PATH，直接运行 `node`、`npm`、`codex` 会找不到命令。后台服务应显式设置 PATH 或执行文件路径。
- 星曜已有 Linux Node 24.19.0、npm 11.17.0，登录 shell 可正常使用。原生 `~/.local/bin/codex` 不存在，`codex` 落到 `/mnt/c/Users/Clingmoon/AppData/Roaming/npm/`，执行 `codex --version` 可复现 `Missing optional dependency @openai/codex-linux-x64`。
- 两台 Windows Codex App 另外运行自己的 WSL Linux 后端，二进制位于 Windows 用户 `.codex/bin/wsl/` 挂载路径，版本为 `0.169.0-alpha.11.1`。该后端由 App 配套管理，终端 `PATH` 中的 Codex 独立维护；星曜终端当时的 npm 包错误已按上方记录修复。

## 后续使用与性能建议

1. **代理端口变化时同步各消费者。** 两台均已完成 mirrored 与自动代理配置；Windows App、SSH shell 和 systemd 服务的环境分别核对。小新服务 drop-in 和既有 `proxy` 命令当前使用 7900，后续修改 Clash 端口时一起更新。
2. **保持自动 DNS。** 两台均使用 WSL DNS tunneling，避免固定公共 DNS 覆盖 Tailscale 的 MagicDNS。网络模式与 DNS 配置变化需要在空闲时重启 WSL，并验证域名和实际联网。
3. **项目、依赖和高频文件操作留在 ext4。** Linux 项目使用 `/home/<user>/...`，`node_modules`、虚拟环境和构建目录也放在同一 Linux 文件系统。Windows 编辑器通过 WSL 集成访问文件。实际优化前先核对出问题的项目当前路径；App 自管后端目录沿用其安装管理方式。
4. **保留合理资源默认值。** 排查时 WSL 内存上限约为宿主机的一半，现有使用量很低；两台的内存/CPU 上限、swap、防火墙和杀毒软件均沿用原配置。两机已修复配置问题，繁忙时的界面或构建卡顿按现场负载继续定位。

上述建议依据微软的[跨文件系统说明](https://learn.microsoft.com/en-us/windows/wsl/filesystems)、[网络说明](https://learn.microsoft.com/en-us/windows/wsl/networking)、[配置说明](https://learn.microsoft.com/en-us/windows/wsl/wsl-config)及[DNS troubleshooting](https://learn.microsoft.com/en-us/windows/wsl/troubleshooting)。mirrored 与 autoProxy 是否适合现有 VPN、校园网及后台服务，需要按列出的实际行为验证。
