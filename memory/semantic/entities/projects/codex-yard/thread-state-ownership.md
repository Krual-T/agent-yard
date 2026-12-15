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
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/thread-state-ownership.md
  title: Yard 状态归属与后端复用（重写前全文）
- resource: "conversation://codex/01a1fc1f-a12e-7d53-80d0-39b142969f12"
  title: "反馈侧栏五条限制漏看运行对话及点开完成对话后蓝点残留，要求保证稳定并批准实施"
- resource: "git://lifekernel/56a3b8ed/projects/codex-yard/docs/state-ownership.md"
  title: "已加载重要会话越过预览限制，同主机刷新代次和完成状态确认"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-visibility-20261121-56a3b8ed/source.json"
  title: "合并源码9d1c4f68在App与个人配置不可见时通过453项测试及页面和真实CLI验收"
- resource: "git://lifekernel/690f01a4/projects/codex-yard/docs/state-ownership.md"
  title: "最新历史页可确认更早的未读轮次，失败允许重试，隐藏对话保留未读"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-visibility-20261121-56a3b8ed/blue-badge/source.json"
  title: "长对话蓝点残留的修复前复现与干净源码验收记录"
- resource: "conversation://codex/01a1fbdd-1d32-7690-b752-b80e3d00d071"
  title: "要求复查后端维护对话状态及左侧排序，并反馈点开对话后运行圆圈消失"
- resource: "git://lifekernel/c7825d6a/projects/codex-yard/docs/state-ownership.md"
  title: "新工作区补齐后端已读和最近活动投影、分页重排、手动顺序及带revision的阅读确认"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/mobile-notification-20261121/validation/mobile-notification-cli/result.json"
  title: "CLI0.169.1双页面验证已读写回、外部已读与未读、刷新、后台完成及运行圆圈保留"
- resource: "conversation://codex/01a1ea9c-fb05-75c1-82ed-f54afe62821a"
  title: "本人要求复用app server、最近50条排序、尽力查全额外维护状态并全部改好部署"
- resource: "git://lifekernel/39947232/projects/codex-yard/docs/state-ownership.md"
  title: "共享状态迁移实现、完整存储归属清单与版本边界"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/standalone-source.json"
  title: "干净源码归档及隐藏桌面App与个人配置后的独立验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/deployment/legacy-read-preflight.json"
  title: "正式数据121条本机遗留引用的定向只读预检"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/standalone/sidebar-cli-0156/result.json"
  title: "真实CLI0.156在App不可见时的项目与侧栏迁移验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/standalone/final-39947232"
  title: "最终干净归档在CLI0.156与0.164重启后迁移有效历史及清理陈旧引用"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/deployment/deployment-result.json"
  title: "39947232正式部署、HTTP与HTTPS检查及daemon通知配置保留"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/state-unification-20261118/deployment/production-ui.json"
  title: "正式HTTPS页面渲染验证，页面异常和会话写入均为零"
- resource: "conversation://codex/01a1ec3f-6ff0-7b02-94d6-5819b6bf5cbf"
  title: "反馈两个LifeKernel分组，并要求空白New chat在发送后更新为正式对话或保持隐藏"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-drafts/diagnosis.json"
  title: "只读project/list及定向thread/list确认同目录的两条项目记录，第二条无普通或归档会话"
- resource: "git://lifekernel/30bef11b/projects/codex-yard/src/native/sidebar-state-renderer.ts"
  title: "在原版最近对话和摘要投影中过滤空白预热对话，首条消息仍沿用原身份"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-drafts/validation"
  title: "修复前复现与三种发送入口验收，以及隐藏App和个人配置后的独立CLI验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-drafts/official-lifecycle/src-DsLVGakC.js"
  title: "从同版本官方App包读取的宿主模块，含预热可见性管理与通知路由"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-drafts/official-lifecycle/official-probe.json"
  title: "原样执行官方预热跟踪类的隔离探针，验证隐藏、发布、通知乱序与过期处理"
- resource: "git://lifekernel/0bd7e90b/projects/codex-yard/src/native/prewarmed-threads.ts"
  title: "按官方宿主生命周期跟踪预热ID、缓冲早到通知、首轮发布及安全清理"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/prewarm-lifecycle"
  title: "真实CLI双页面生命周期与清理、三种新建入口和干净归档独立验证"
- resource: "conversation://codex/01a1f23b-fe23-7f90-872a-1cec614b7d90"
  title: "反馈两个LifeKernel且空项目无法移除，截图显示Failed to remove LifeKernel"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/duplicate-project-removal-20261119/after.json"
  title: "原生项目删除后的目录复查与既有普通、归档会话归属保留"
- resource: "git://lifekernel/7d720f4e/projects/codex-yard/src/native/browser-projects.ts"
  title: "接通本机项目服务，按身份处理同目录项目并兼容撤销后的原生ID别名"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/duplicate-project-removal-20261119/validation.json"
  title: "干净源码在App及个人配置不可见时通过353项测试、真实CLI与固定界面验收"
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

[《Yard 状态归属与后端复用》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/thread-state-ownership.md)
