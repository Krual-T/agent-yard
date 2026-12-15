---
type: Diagnostic
title: Yard 特定对话进入慢与插件查询超时
description: Yard 特定对话打开慢有两条已复现的原因。冷恢复曾被联网插件查询阻塞约 30 秒，前端也曾丢弃先返回的历史；修复后，本机浏览器点击目标对话到显示历史用时 365 毫秒。
tags:
- codex-yard
- performance
- plugins
- memory
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/conversation-load-timeout.md
  title: Yard 特定对话进入慢与插件查询超时（重写前全文）
- resource: "conversation://codex/01a1fc76-758f-76f1-b394-61f3092b455d"
  title: "截图反馈特定对话进入慢及Codex响应超时，要求排查新功能与内存"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-load-timeout-20261121/diagnosis.json"
  title: "正式8765与真实daemon的请求计时、内核OOM及插件联网失败记录"
- resource: "git://lifekernel/c23ed58cc89134eecb4a86eb2c7fe19281698d86/projects/codex-yard/src/native/server.ts"
  title: "11月21日11:37独立插件接入为新建、分叉与冷恢复增加同步plugin/installed查询"
- resource: "https://github.com/openai/codex/blob/main/codex-rs/app-server/src/request_processors/plugins.rs"
  title: "上游plugin/installed合并本地与远端安装清单，plugin/list另读取推荐插件"
- resource: "git://lifekernel/4cad882698b2aab16659c1cfa2d9a52e1ead8ed2/projects/codex-yard/src/native/plugins.ts"
  title: "默认只读本地插件清单，设置可开启云端查询并配置独立代理"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/plugin-network-20261121/deployment/live-verification.json"
  title: "正式8765的默认开关、本地清单及原报错对话冷恢复计时"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-click-20261121/report.json"
  title: "16时的正式服务接口计时及源代码首屏丢弃逻辑复现"
- resource: "git://lifekernel/9062fe198bf88fc35b057d217fc5be913acc6c3b/projects/codex-yard/src/workspace/conversation.tsx"
  title: "首屏历史独立显示，会话恢复和运行记录在后台补齐，并合并并发读取"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-loading-20261121/deployment/live-verification.json"
  title: "ee708784正式部署后的浏览器点击计时与请求次数"
---

# Yard 特定对话进入慢与插件查询超时

## 先区分冷恢复和历史读取

少坤反馈日程和设置迁移对话进入慢，偶尔提示 Codex 响应超时。正式 8765 运行 `369c3a46`、CLI 为 `0.169.1` 时，目标对话读元数据只用 15 毫秒，最近两轮摘要用 17 毫秒，`thread/resume` 却等了 30,032 毫秒。已驻留 daemon 的另一条对话恢复只用 42 毫秒。

差异来自 `sessionToolsConfig()`。冷恢复、新建、分叉及部分供应商切换会先等 `plugin/installed` 合并远端安装清单，网络失败后还没等到本地结果，Yard 就超时了。改用限定本地市场的 `plugin/list` 仍会等待云端推荐。

修复后默认从目标主机配置、安装缓存和本地市场读插件。Settings → Plugins → Cloud plugin access 可开启云端查询并指定本机 HTTP 代理。代理由临时 CLI 在启动时读取，关闭、换代理或空闲 30 秒后退出，SSH 主机沿用自己的网络。正式复测读取 11 个插件耗时 22.7 毫秒，目标对话冷恢复耗时 287.6 毫秒。

## 让已保存的历史先显示

联网等待消除后，少坤仍感到点击慢。`useConversation()` 启动恢复时立刻递增 `revision`，导致先返回的历史被丢弃。页面随后等恢复、历史重读和全部运行记录，输入框还会再发一次恢复请求。

部署版 `ee708784` 让历史读取与恢复并行。元数据和最近两轮摘要依次读取，保证已读确认对应实际显示的内容。正文和输入框共享一次恢复，运行记录在后台按轮并行、轮内按游标翻页。导航目录按主机和对话缓存 30 秒，最多 32 个目录，有实际变化时失效。

474 项自动化测试通过。正式服务本机浏览器点击后 365 毫秒显示历史，整页首次打开用时 582 毫秒，元数据、摘要和恢复各一次。用户设备的网络与渲染耗时未测。

主机约有 7.4 GiB 内存和 2 GiB swap，当天发生过 5 次全局内存耗尽，涉及 RustFS、plasmashell 和 Chrome。内存压力为零时仍能复现插件超时。原截图时缺少同步采样，这次保留了原内存配置。

[上游plugin/installed合并本地与远端安装清单，plugin/list另读取推荐插件](https://github.com/openai/codex/blob/main/codex-rs/app-server/src/request_processors/plugins.rs) · [仓库记录《11月21日11:37独立插件接入为新建、分叉与冷恢复增加同步plugin/installed查询》](git://lifekernel/c23ed58cc89134eecb4a86eb2c7fe19281698d86/projects/codex-yard/src/native/server.ts)

[《Yard 特定对话进入慢与插件查询超时》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/conversation-load-timeout.md)
