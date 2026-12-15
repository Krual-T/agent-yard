---
type: Note
title: Codex Yard 10月部署与迁移历史
description: Codex Yard 从 LifeKernel 中的 AgentWorkbench 独立发布，采用固定的官方编译界面、TypeScript 网页宿主和共享 Codex daemon。10 月的交付实现了仅安装 CLI 即可部署，并在迁移版回退时保住了真实会话、工具和个人数据。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/deployment-history-2026-10.md
  title: Codex Yard 10月部署与迁移历史（重写前全文）
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/agent-task-workbench.md"
  title: "Codex Yard 10月部署与迁移历史 · original-record-1"
- resource: "https://github.com/Krual-T/codex-yard/pull/6"
  title: "Codex Yard 10月部署与迁移历史 · PR #6"
- resource: "conversation://codex/01a17fe5-99fa-71c0-a890-9b869366290e"
  title: "本次反馈"
- resource: "https://github.com/Krual-T/codex-yard/pull/3"
  title: "Codex Yard 10月部署与迁移历史 · PR #3"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/40616291772"
  title: "Codex Yard 10月部署与迁移历史 · main CI"
- resource: "conversation://codex/01a17e1c-9a26-7421-b21f-c5bcad85f40d"
  title: "本次反馈与排查"
- resource: "https://github.com/Krual-T/codex-yard/pull/2"
  title: "Codex Yard 10月部署与迁移历史 · PR #2"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/40584954818"
  title: "Codex Yard 10月部署与迁移历史 · main CI"
- resource: "conversation://codex/01a17db0-13e8-7cb0-887d-8bf2cf08d5df"
  title: "本人澄清"
- resource: "https://github.com/Krual-T/codex-yard/pull/1"
  title: "Codex Yard 10月部署与迁移历史 · PR #1"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/40589202826"
  title: "Codex Yard 10月部署与迁移历史 · PR CI"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/40589186671"
  title: "Codex Yard 10月部署与迁移历史 · push CI"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/40590163158"
  title: "Codex Yard 10月部署与迁移历史 · main CI"
- resource: "https://github.com/Krual-T/codex-yard"
  title: "Codex Yard 10月部署与迁移历史 · Krual-T/codex-yard"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/40531764346"
  title: "Codex Yard 10月部署与迁移历史 · CI"
- resource: "http://127.0.0.1:8765/"
  title: "本机8765"
- resource: "https://shaokun.taildeb999.ts.net:8765/"
  title: "Codex Yard 10月部署与迁移历史 · Tailscale HTTPS8765"
- resource: "https://github.com/Krual-T/codex-yard/blob/bf1ac09183c29f3521dd5d7c23d20f36f38f3f1c/README.zh-CN.md"
  title: "当前部署来源的 README"
---

# Codex Yard 10月部署与迁移历史

## 独立发布与部署约定

少坤选定 Codex Yard 这个名字，希望保留与 Codex 的联系，也给新增功能留出空间。项目以 LifeKernel `dfe5bc8a` 的源码快照另起历史，公开发布到 `Krual-T/codex-yard`。自有代码采用 MIT。我设计的双色 Y 标识用两条汇合的分支表现协作。产品先做好基本对话，再考虑需求分配、生产者—消费者队列和 Agent 状态总览。早期三页原型尚未实现真实调度。

少坤要求只有 CLI 的机器也能直接部署。首发后，固定 App `26.1013.40934` 的 `webview/` 和工具适配器共 20,206 个文件、约 531.2 MiB 原样纳入 Git，保留上游许可，普通 clone 即可取得。CLI `0.163.0` 通过本机、SSH、文件、终端和浏览器验收，`0.164.0` 在 Linux x64、Node.js `24.16.0`、屏蔽桌面 App 的环境完成自动启动和真实模型往返。

## 网页怎样接续桌面对话

宿主使用严格 TypeScript，自有界面用 React。每页按主机独立连接，本机走 Unix socket，远端经 SSH 接入同一用户、同一 `CODEX_HOME` 的 daemon。停止一轮后原实例仍可能持有写锁，独立 stdio 旧会话需由原实例释放或转发。网页退出只关闭自身连接，回执丢失时不自动重发写请求。

正式 8765 接通了官方终端、文件、临时侧聊、Mini、图片粘贴、交互可视化和 Chrome 元素引用。旧会话改名另补本机动态工具入口。平板侧栏经过触屏模拟，个人 Windows Chrome 和 iPhone 真机仍缺验收。配置快照引导后 HTTP 首开 5.65 秒、刷新约 2.9 秒，未达到可输入的 2 秒目标。

## 迁移版回退

PR #6 关闭后，正式服务从迁移版 b9 恢复到 `bf1ac091`，沿用 `projects/agents-workbench/.local`、固定工具 socket 和共享 daemon。23 个附加工作树已回收，旧会话依赖的适配器另存并保留原路径符号链接。HTTP、Tailscale HTTPS、两台 SSH 主机、12 项工具目录及只读调用通过复验，浏览器原有数据未改写。迁址后的运行提交和进程记在 `projects/codex-yard/.local/deployment.json`。

延伸阅读　[Codex 基本对话体验拆解与 AGENTS 实施顺序](/semantic/entities/projects/codex-yard/design/2026-10-23-codex-chat.md) · [Agent Yard](/semantic/entities/projects/agent-yard.md)

[《Codex Yard 10月部署与迁移历史》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/deployment-history-2026-10.md)
