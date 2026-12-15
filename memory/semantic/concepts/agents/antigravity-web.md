---
type: Research Report
title: Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案
description: 浏览器接续本机 Antigravity 工作可用官方 Remote Control，需要关机后继续执行则考虑 Remote Agents。少坤的 ThinkPad 曾以 `dt-home` 启用常驻远控，服务和登录验证通过，浏览器交互尚未实测。
tags:
- antigravity
- agy
- web
- remote-control
- acp
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/antigravity-web.md
  title: Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案（重写前全文）
- resource: "https://antigravity.google/docs/remote-control/"
  title: "Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案"
- resource: "https://antigravity.google/docs/cli/reference/"
  title: "Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案"
- resource: "https://antigravity.google/docs/remote-agents/"
  title: "Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案"
- resource: "https://antigravity.google/docs/ssh/"
  title: "Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案"
- resource: "https://antigravity.google/docs/changelog?tab=cli"
  title: "Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案"
- resource: "https://antigravity.google/blog/remote-control-for-antigravity"
  title: "Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案"
- resource: "https://github.com/sjadalarshd-gif/agy-web"
  title: "Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案"
- resource: "https://github.com/keremuysal/antigravity-web"
  title: "Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案"
- resource: "https://github.com/AFSlayer/antigravity-server"
  title: "Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案"
- resource: "https://antigravity.google.com"
  title: "Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案 · antigravity.google.com"
- resource: "https://antigravity.google/docs/remote-control/#remote-control-headless-daemon"
  title: "后台服务说明"
- resource: "https://antigravity.google/docs/remote-control/#cli-troubleshooting"
  title: "远控排查"
- resource: "https://antigravity.google/docs/remote-agents/#start-a-remote-agent-session"
  title: "CLI 远程会话说明"
---

# Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案

## 先看文件和工具在哪里

要接着处理本机未提交代码、服务器数据或已有 GPU 环境，选 Remote Control。浏览器负责查看、发消息和批准操作，命令仍在原主机执行，主机要保持联网。若使用桌面 App 直接连接远程 Linux 开发环境，还可选 Connect over SSH。

Remote Agents 在 Google 托管的隔离环境里运行，本机休眠后任务仍能继续。资料来自附加的 GitHub 仓库、Drive 或上传文件，本机目录和硬件不会自动带过去。调研时官方向个人 Google AI Pro、Ultra 订阅者逐步开放，CLI 要求至少1.4.12，入口为 `agy --remote-agent`。CLI 1.5.12 的更新说明指出，API Key 登录方式不支持这两种远程功能。

## ThinkPad 上的 `dt-home`

当时安装的 `agy 1.5.21` 没有独立的 `agy web` 命令。临时连接可用 `agy --remote-control`，已有会话输入 `/remote-control`，进程退出后连接结束。少坤要求常驻访问，执行助手用 `agy remote-control start --name "dt-home"` 注册了 Linux 用户服务 `antigravity-cli-daemon`。网页登录与 CLI 相同的 Google 账号，再从实例列表选择 `dt-home`。它独立于 Codex 会话，桌面 App 也有自己的登录状态。

首次登录检查超时，原因是后台服务没有继承终端代理。直连超时，经本机 `127.0.0.1:7897` 访问返回 HTTP 200。执行助手在服务的 `proxy.conf` 中单独配置代理并排除本地地址，重启后认证成功，服务已启用且运行中。排查时可用 `agy remote-control status` 和 `journalctl --user -u antigravity-cli-daemon -n 50`。主机和代理都要在线，当时尚未验证网页发信、工具批准和手机体验。

## 何时值得自托管

按各项目 README，`sjadalarshd-gif/agy-web` 通过 ACP 统一接入多种编码助手。`keremuysal/antigravity-web` 侧重本地历史检索和续聊，默认跳过工具权限确认。`AFSlayer/antigravity-server` 提供原界面与手机适配，其桌面伴随模式从 Antigravity 2.34.0 起失效。三者当时都未安装。

[《Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/antigravity-web.md)
