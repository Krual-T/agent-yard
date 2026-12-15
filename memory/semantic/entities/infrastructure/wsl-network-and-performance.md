---
type: Diagnostic Record
title: 小新与星曜 WSL 网络和性能排查
description: 小新和星曜的 WSL 曾能访问普通网站，却直连 OpenAI 超时。切换镜像网络、接通各自的 Clash 并修复工具环境后，两机真实 Codex 请求均成功。跨 Windows 挂载盘的小文件操作是另一项实测明显的性能开销。
tags:
- infrastructure
- wsl
- windows
- network
- performance
- xiaoxin
- xingyao
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/wsl-network-and-performance.md
  title: 小新与星曜 WSL 网络和性能排查（重写前全文）
- resource: "https://learn.microsoft.com/en-us/windows/wsl/networking"
  title: "小新与星曜 WSL 网络和性能排查"
- resource: "https://learn.microsoft.com/en-us/windows/wsl/filesystems"
  title: "小新与星曜 WSL 网络和性能排查"
- resource: "https://learn.microsoft.com/en-us/windows/wsl/wsl-config"
  title: "小新与星曜 WSL 网络和性能排查"
- resource: "https://learn.microsoft.com/en-us/windows/wsl/troubleshooting"
  title: "小新与星曜 WSL 网络和性能排查"
- resource: "https://learn.chatgpt.com/docs/codex/cli"
  title: "小新与星曜 WSL 网络和性能排查"
- resource: "https://learn.chatgpt.com/docs/windows/wsl"
  title: "小新与星曜 WSL 网络和性能排查"
---

# 小新与星曜 WSL 网络和性能排查

## 先分清网络、进程环境和文件路径

两机初查都用 NAT，百度和 GitHub 正常，Windows 与 WSL 直连 OpenAI／ChatGPT 都超时。显式走 Clash 后，未带认证的 models 请求返回 401，说明 TCP、TLS 和 HTTP 已走通。两机当时 WSL 的 CPU、内存和 I/O 压力接近零，swap 未使用。

这次修复在 Windows 和 Clash Verge 同时启用系统代理，`.wslconfig` 设置 `networkingMode=mirrored`、`dnsTunneling=true`、`autoProxy=true`，确认空闲后重启 WSL。两台机器的代理端口和工具入口有区别。

- **小新**实际监听 `127.0.0.1:7900`，旧配置写着 7897。恢复自动生成 `resolv.conf` 后，MagicDNS 重新可用。非交互 SSH 要在 `.bashrc` 交互判断前补齐代理和 `~/.local/bin`，Yard 的 `codex-app-server.service` 另设代理和直连例外。Linux CLI 0.144.6 与 App 配套后端 0.169.0-alpha.11.1 各自请求成功，约 24 秒和 27 秒。
- **星曜**的 Clash 只监听 `127.0.0.1:7897`，原先 NAT 下无法接入。终端还误用了 Windows npm 的 Codex，缺少 Linux 依赖。改装 ext4 上的 Linux 独立版 0.169.0，复用既有认证和模型线路，握手与真实请求均通过。后续 Yard 升级排查时环境已有变化，重查时应重新确认服务实际继承的配置。

## 卡顿时先看项目在哪个盘

同样创建 256 个 4 KiB 文件并做 1024 次 `stat`，小新 ext4 与 Windows 9p 的 `stat` 耗时分别为 0.0046、5.4602 秒，星曜为 0.0019、2.2457 秒。Linux 项目、依赖、虚拟环境和构建目录宜放在 `/home`，Windows 编辑器通过 WSL 集成访问。该测试未做 `fsync`，实际构建收益要看工作负载。少坤当时未指定卡顿的应用、目录和操作，未迁移项目或调整资源上限。

延伸阅读　[星曜 Yard 部署与兼容性排查](/semantic/entities/infrastructure/dcf-xingyao-yard.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《小新与星曜 WSL 网络和性能排查》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/wsl-network-and-performance.md)
