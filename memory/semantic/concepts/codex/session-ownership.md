---
type: Research Note
title: Codex 跨客户端会话占用与宿主歧义：上游进展
description: Codex 多客户端接续会话时，要分别排查后台持有写锁和同一线程匹配多个宿主。对少坤当时的设备，两地统一连接 DT-Home 的同一个 SSH 后台，是已有验证支持的做法。
tags:
- codex
- app-server
- ssh
- session
- troubleshooting
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/codex/session-ownership.md
  title: Codex 跨客户端会话占用与宿主歧义：上游进展（重写前全文）
---

# Codex 跨客户端会话占用与宿主歧义：上游进展

## 会话结束后为什么仍被占用

OpenAI 维护者 `etraut-openai` 解释过，不同 app-server 各有内存状态，跨进程单写入保护能避免冲突。一个回合结束后，后台仍可能持有会话。当时 Desktop 会自行启动 app-server，CLI 与 Remote Control 则可以通过连接同一实例共享会话。两个后台即使使用同一份 CLI，仍有各自的会话所有权。

社区在 `0.162.1` 上报告过关闭远程界面后占用持续、重启 daemon 后重新取得原锁的情况。VS Code Remote-SSH 断线后，旧 extension host 也可能在宽限期内存活。切换后台前应先完成原会话工作，找到实际持有者，让它正常退出或解除订阅。共享后台还有其他任务时，避免整体停服，也不要删除活动锁文件。若能接受独立对话，可用 fork 延续历史。

`thread_unload_delay_secs` 只有在线程无订阅者且无活动时才开始计时。已发布源码中，`0.162.1` 默认 60 秒，`0.163.0` 又为 1800 秒。可设为零，修改后需重启后台。持续重新订阅或仍有活动轮时，设零也无法立即接管。当时本机用户配置和 LifeKernel 项目配置均未发现顶层覆盖，Desktop 端效果未实测。

## 自动改名为什么会找错宿主

local 与回环 SSH 都能找到同一个 `threadId` 时，单凭 ID 调用会报 `Ambiguous Codex thread id`。侧栏手动改名路径携带宿主，可作临时选择，本机尚未验收。长期需要 App 沿调用链传递宿主身份。`lazycodex #82` 的修复处理了归档失败后的日志和清理。核查至 CLI `0.163.0` 和 App `26.1007` 时，仍未找到覆盖这两类问题的完整修复声明。

延伸阅读　[Codex 对话标题插件：标题格式、侧栏主题与运行维护](/semantic/entities/projects/codex-task-title-organizer.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《Codex 跨客户端会话占用与宿主歧义：上游进展》的完整记录和引用](/archive/records/semantic/concepts/codex/session-ownership.md)
