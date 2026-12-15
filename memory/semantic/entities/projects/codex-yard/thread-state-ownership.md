---
type: Diagnostic
title: Yard 状态归属与后端复用
description: Yard 尽量由 Codex app server 维护共享会话事实，浏览器负责显示和交互，旧 SSH 后端按协议能力保留兼容存储。侧栏排序、预热对话、重复项目和已读同步都需要保留后端身份与状态语义。
tags:
- codex-yard
- app-server
- state
- sidebar
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/codex-yard/thread-state-ownership.md
  title: Yard 状态归属与后端复用（重写前全文）
---

# Yard 状态归属与后端复用

少坤希望打开 Yard 就能找到刚完成的未读工作和仍在运行的对话，同时把普通首屏控制在最近 50 条。后端一次只能按一个键排序，所以首屏请求采用 `limit:50, sortKey:recency_at, useStateDbOnly:true`，Yard 将已加载结果按非运行未读、进行中、其余分档，档内按最近活动倒序。翻页后一起重排，置顶、自定义分组和手动顺序各自保留。

项目预览原有五条、Recents 二十条之外，还要显示已加载的运行中、未读、待输入或授权及当前打开的普通会话，按 ID 去重。完成通知到达后先保留原行，核实状态与回执再刷新，读取失败保留上一次结果并提示待同步。

## 共享状态怎样同步

支持相应协议的 app server 保存项目归属、历史、运行状态、已读、置顶、分组和普通待发队列。浏览器保留内存投影。CLI `0.156.0` 已验证项目与分组，已读回执需要 `0.164.0` 协议。缺项目接口的 `0.147.0` 和还缺分组接口的 `0.144.6` 继续使用 Yard 兼容存储。迁移输入等后端确认和本地保存成功后再清理，结果未知的写操作不自动重发。

长对话的最早未读轮次可能在更早分页。先取回执，再取最新历史，页面可见、有焦点、最新内容已显示且滚到底部时，携带 `expectedRevision` 确认已读。并发新消息由版本检查保护，设置页背后的对话保留蓝点。该修复 `690f01a4` 通过 454 项测试及真实 CLI `0.169.1` 双页验证，当轮尚未部署。

## 同名项目与空白聊天

两个 LifeKernel 来自后端同目录的不同项目 ID。移除空记录 `01a12bdf` 后，常用项目保留 129 条普通和 11 条归档会话。移除按钮缺失的 `projects` 宿主服务也已补齐上线。

空白 New chat 则来自预热通知。按 Codex App `26.1013.40934` 的做法，宿主按主机和预热 ID 隐藏记录，缓冲早到通知，首轮发送时发布同一 ID 一次。未使用预热满 10 分钟后核实运行状态和历史再清理，读取异常时保留，普通空对话照常显示。

[对话《反馈两个LifeKernel分组，并要求空白New chat在发送后更新为正式对话或保持隐藏》](conversation://codex/01a1ec3f-6ff0-7b02-94d6-5819b6bf5cbf) · [对话《少坤要求复用app server、最近50条排序、尽力查全额外维护状态并全部改好部署》](conversation://codex/01a1ea9c-fb05-75c1-82ed-f54afe62821a)

延伸阅读　[Codex Yard 11月交互与宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md)

[《Yard 状态归属与后端复用》的完整记录和引用](/archive/records/semantic/entities/projects/codex-yard/thread-state-ownership.md)
