---
type: Diagnostic Record
title: Pad 6 校园网自动登录迁移
description: 已在 Pad 6 启用 DroidBridge 三类触发和 ARM64 校园网程序，当前在线及自然周期完成，真实故障恢复待观察
tags: [infrastructure, pad6, android, hhu, automation]
status: stable
generated:
  by: agent:jarvis
sources:
  - id: owner-request
    resource: conversation://codex/01a1b435-507e-7ab1-94bd-84e1c34f526b
    author: human:tang-shaokun
  - id: pad6-readonly-inspection
    resource: command://ssh/pad6/2026-11-07-hhu-readonly-inspection
    author: agent:jarvis
  - id: pad6-hhu-install
    resource: command://ssh/pad6/2026-11-07-hhu-install
    author: agent:jarvis
  - id: droidbridge-automation
    resource: https://github.com/zephyr7030/DroidBridge#automation-that-keeps-running-without-the-ai
    author: zephyr7030
---

2026-11-07，本人要求检查 Pad 6 的 root MCP，并判断如何把本机校园网脚本迁到平板自动运行，包括是否需要开发 KSU 模块；审过方案后明确回复“go 帮我弄好”。当日已完成安装启用。SSH 身份统一见[设备与访问](devices-and-access.md)，代码、查看和回退命令见 [Android 说明](../../scripts/hhu-login/android/README.md)，方案取舍与恢复约束见[迁移设计](../../scripts/hhu-login/android-design.md)。

当日从 LifeKernel 主机连接平板，核实它运行 Android 16 / API 36，架构 ARM64、设备代号 `pipa`。已有 KernelSU 和 DroidBridge Root 0.5.8；MCP 的 `context.status` 返回 ready，root 命令调用实际返回 `uid=0`，持久定时和 root 唤醒能力可用。设备侧操作规范在 `pad6:~/pad-agent/AGENTS.md`，DroidBridge 维护说明在同目录 `DROIDBRIDGE.md`；认证材料保留在设备受限配置中。

当前复用已有 DroidBridge Root 调度器，`HHU / startup`、`HHU / network`、`HHU / periodic` 三条规则均已启用，分别响应开机就绪、默认网络变化和一分钟周期，调用 `/data/adb/hhu-login/hhu-login`。程序为静态 ARM64 版本 `1.0.0`，独立在设备运行，无需电脑或模型参与。沿用已有 KSU 模块承担 root 和调度，未新增独立模块。

凭据经 SSH 从 Windows 已安装客户端配置迁入，安装时与 Pad 当前校园门户账号比对一致。root 专属目录和程序权限为 `0700`，配置、独立会话、锁、安装收据均为 `0600`。没有迁移电脑会话；Pad 首次运行从自身成功页建立恢复记录。三条规则先禁用创建，通过检查后才启用；回退工具仅撤销本次规则和程序，保留受限数据。

18 项认证测试和 6 项部署测试通过。实机候选与正式程序的只读检查返回 0，首次普通运行退出 0，本机会话账号和实际 MAC 匹配。北京时间 13:13:39 手工触发周期规则完成，13:14:38 自然周期触发也完成。真实认证过期重登、本机终端超限回收、实际网络事件、重启和息屏仍待自然验收；本次未主动断网、注销现用会话或变更其他模块。

实测表明校园门户请求需要同时处理路由和域名解析：核验时默认路由经过 VPN，绑定 `wlan0` 后门户 IP 探测成功并显示当时已认证；使用门户域名查询会话仍超时，增加 `--resolve eportal.hhu.edu.cn:80:10.96.0.155` 后成功。校方只读查询返回的会话标识与成功页相同，MAC 与 Pad 当前 Wi-Fi 的实际 MAC 相同。外网补测中，默认 DNS 返回 VPN 虚拟地址，root curl 超时；使用实时公网解析并绑定 `wlan0` 后访问 HTTPS 返回 200。在线状态不作为长期属性，排障时重新检查。Pad 的恢复状态必须独立建立，保留只注销经过账号、MAC、会话标识核对的本机旧会话这一约束，不迁移电脑上的会话状态。
