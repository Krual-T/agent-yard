---
type: Diagnostic Record
title: Pad 6 校园网自动登录迁移
description: 已核实 DroidBridge Root 和校园门户直连，拟复用现有调度器迁移认证程序，尚未部署
tags: [infrastructure, pad6, android, hhu, automation]
status: draft
generated:
  by: agent:jarvis
sources:
  - id: owner-request
    resource: conversation://codex/01a1b435-507e-7ab1-94bd-84e1c34f526b
    author: human:tang-shaokun
  - id: pad6-readonly-inspection
    resource: command://ssh/pad6/2026-11-07-hhu-readonly-inspection
    author: agent:jarvis
  - id: droidbridge-automation
    resource: https://github.com/zephyr7030/DroidBridge#automation-that-keeps-running-without-the-ai
    author: zephyr7030
---

2026-11-07，本人要求检查 Pad 6 的 root MCP，并判断如何把本机校园网脚本迁到平板自动运行，包括是否需要开发 KSU 模块。SSH 身份统一见[设备与访问](devices-and-access.md)，Linux 认证实现与迁移设计分别见[现有脚本说明](../../scripts/hhu-login/README.md)和[Android 迁移设计](../../scripts/hhu-login/android-design.md)。

当日从 LifeKernel 主机连接平板，核实它运行 Android 16 / API 36，架构 ARM64、设备代号 `pipa`。已有 KernelSU 和 DroidBridge Root 0.5.8；MCP 的 `context.status` 返回 ready，root 命令调用实际返回 `uid=0`，持久定时和 root 唤醒能力可用。设备侧操作规范在 `pad6:~/pad-agent/AGENTS.md`，DroidBridge 维护说明在同目录 `DROIDBRIDGE.md`；认证材料保留在设备受限配置中。

Jarvis 当前建议复用已安装的 DroidBridge Root 调度器，使用开机就绪、默认网络变化和一分钟周期三条规则调用同一个 Android 登录程序。完整职责、迁移取舍、数据与恢复规则、验证及回退集中维护在迁移设计中。本轮仅完成实机只读调查和设计，尚未编写、安装或启用 Android 登录程序或自动化规则。

实测表明校园门户请求需要同时处理路由和域名解析：核验时默认路由经过 VPN，绑定 `wlan0` 后门户 IP 探测成功并显示当时已认证；使用门户域名查询会话仍超时，增加 `--resolve eportal.hhu.edu.cn:80:10.96.0.155` 后成功。校方只读查询返回的会话标识与成功页相同，MAC 与 Pad 当前 Wi-Fi 的实际 MAC 相同。在线状态不作为长期属性；部署时重新检查。Pad 的恢复状态必须独立建立，保留只注销经过账号、MAC、会话标识核对的本机旧会话这一约束，不迁移电脑上的会话状态。
