---
type: Diagnostic Record
title: Pad 6 校园网自动登录迁移
description: 11月17日实查：HHU周期任务仍卡在11月7日第500轮，当前门户已认证，Wi-Fi重连与持久调度修复尚未部署
tags: [infrastructure, pad6, android, linux, hhu, automation]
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
  - id: pad6-hhu-outage
    resource: command://ssh/pad6/2026-11-07-hhu-outage
    author: agent:jarvis
  - id: pad6-hhu-recheck-20261117
    resource: command://ssh/pad6/2026-11-17-hhu-readonly-recheck
    author: agent:jarvis
    title: 通过DroidBridge核对三条规则、卡住的Task、当前Wi-Fi和门户只读检查，确认11月7日起没有新周期执行
  - id: linux-hhu-outage
    resource: command://local/thinkpad/2026-11-07-hhu-outage
    author: agent:jarvis
  - id: droidbridge-settlement
    resource: https://github.com/zephyr7030/DroidBridge/blob/main/rust/crates/runtime/src/automation_execution.rs
    author: zephyr7030
  - id: droidbridge-retention
    resource: https://github.com/zephyr7030/DroidBridge/blob/main/rust/crates/persistence/src/atomic.rs
    author: zephyr7030
  - id: droidbridge-automation
    resource: https://github.com/zephyr7030/DroidBridge#automation-that-keeps-running-without-the-ai
    author: zephyr7030
---

2026-11-07，本人要求检查 Pad 6 的 root MCP，并判断如何把本机校园网脚本迁到平板自动运行，包括是否需要开发 KSU 模块；审过方案后明确回复“go 帮我弄好”。当日已完成安装启用。SSH 身份统一见[设备与访问](devices-and-access.md)，代码、查看和回退命令见 [Android 说明](../../scripts/hhu-login/android/README.md)，方案取舍与恢复约束见[迁移设计](../../scripts/hhu-login/android-design.md)。

当日从 LifeKernel 主机连接平板，核实它运行 Android 16 / API 36，架构 ARM64、设备代号 `pipa`。已有 KernelSU 和 DroidBridge Root 0.5.8；MCP 的 `context.status` 返回 ready，root 命令调用实际返回 `uid=0`，持久定时和 root 唤醒能力可用。设备侧操作规范在 `pad6:~/pad-agent/AGENTS.md`，DroidBridge 维护说明在同目录 `DROIDBRIDGE.md`；认证材料保留在设备受限配置中。

截至 2026-11-17 凌晨实查，当前安装仍复用 DroidBridge Root 调度器，`HHU / startup`、`HHU / network`、`HHU / periodic` 三条规则的 enabled 均为 true，分别响应开机就绪、默认网络变化和一分钟周期，调用 `/data/adb/hhu-login/hhu-login`。程序仍为静态 ARM64 版本 `1.0.0`。周期执行从 11 月 7 日 21:32 起停留在 running，此后没有新执行记录；修复尚未部署。程序已安装在 Pad 本地，持续调度与断网恢复仍存在下述故障。

凭据经 SSH 从 Windows 已安装客户端配置迁入，安装时与 Pad 当前校园门户账号比对一致。root 专属目录和程序权限为 `0700`，配置、独立会话、锁、安装收据均为 `0600`。没有迁移电脑会话；Pad 首次运行从自身成功页建立恢复记录。三条规则先禁用创建，通过检查后才启用；回退工具仅撤销本次规则和程序，保留受限数据。

安装时 18 项认证测试和 6 项部署测试通过。实机候选与正式程序的只读检查返回 0，首次普通运行退出 0，本机会话账号和实际 MAC 匹配。北京时间 13:13:39 手工触发周期规则完成，13:14:38 自然周期触发也完成。晚间自然故障排查暴露了 Wi-Fi 关联恢复与调度历史上限两个缺口；安装时的在线检查和短期定时验收未覆盖它们。本机终端超限回收、重启和息屏仍待验收。

实测表明校园门户请求需要同时处理路由和域名解析：核验时默认路由经过 VPN，绑定 `wlan0` 后门户 IP 探测成功并显示当时已认证；使用门户域名查询会话仍超时，增加 `--resolve eportal.hhu.edu.cn:80:10.96.0.155` 后成功。校方只读查询返回的会话标识与成功页相同，MAC 与 Pad 当前 Wi-Fi 的实际 MAC 相同。外网补测中，默认 DNS 返回 VPN 虚拟地址，root curl 超时；使用实时公网解析并绑定 `wlan0` 后访问 HTTPS 返回 200。在线状态不作为长期属性，排障时重新检查。Pad 的恢复状态必须独立建立，保留只注销经过账号、MAC、会话标识核对的本机旧会话这一约束，不迁移电脑上的会话状态。

## 2026-11-07 下午断网排查

本人晚间反馈 Pad 6 与本机 Linux 下午长时间断网，询问已有自动化为何未恢复，并表示记不清具体时间。以下时间均为北京时间，由两台设备日志核对，对应日志中 16:11 开始的长断线；更早的外网异常未登记端到端探测结果。

| 设备与时间 | 实际记录与恢复链 |
| --- | --- |
| Linux 12:00—16:11 | HHU service 持续约每 31 秒执行，未出现认证拒绝或探测失败。NetworkManager 一直关联校园 Wi-Fi，定时任务没有被关闭。日志未记录外网端到端可用性。 |
| Linux 16:11:25—21:50:32 | 16:11:25 开始重新关联 AP，三次无线认证未获响应；16:11:27 系统请求休眠，16:11:28 进入 s2idle。21:50:26 开盖唤醒，21:50:32 取得地址并自动登录校园门户成功。从唤醒到认证完成约 6 秒。 |
| Pad 16:11:32—21:49:54 | Wi-Fi connected state 在 16:11:32 退出，直到 21:49:54 才重新进入。系统记录校园网为 `NETWORK_SELECTION_DISABLED_NO_INTERNET_PERMANENT`，扫描选择会忽略它；21:49:53 曾重新启用选网，21:49:55 又被置为永久禁用。不能把“已保存网络”视为系统会继续自动关联。 |
| Pad 13:13—21:32 | 保留了 500 轮周期执行，499 轮 completed，21:32:39 的第 500 轮一直 running，之后没有新轮次。root MCP 与手动程序仍可用，现场没有残留的 HHU 进程。启动和网络事件规则均无执行历史。 |

Pad 的会话文件最后一次自动更新在 16:10:39。原认证程序对未关联 Wi-Fi 的情况直接跳过并返回 0，因此 16:11 之后的 completed 任务不代表设备已联网；它没有重新关联 Wi-Fi 的逻辑。这是本次迁移在恢复链上的遗漏。22:06 手动执行现有程序退出 0、确认门户已认证并更新了本机会话；此检查没有重连 Wi-Fi、改选网设置或注销会话。

源码分析指向与现场计数一致的历史上限缺口：DroidBridge 的自动化收尾将容器 Task 改为终态，只清理自动化摘要；持久层最多允许 500 条终态 Task。当时还保留了安装验证用的一条已取消任务，已有 499 条自动化终态，共 500 条；再结算一轮将超限。普通 Task 的收尾路径会裁剪历史，自动化收尾缺少这一步，该路径将无法结算并继续占用规则。此机制解释了现场第 500 轮一直 running、后续没有执行记录的现象，仍需在修复时补跨 500 轮回归。此问题发生于 21:32，应与下午的 Wi-Fi 选网阻塞按时间区分。机制依据见上方两项上游源码来源；尚未编译或替换上游模块。

Linux 的当前 timer 仍为 enabled、active/waiting；休眠期间不唤醒电脑执行认证，21:50 的自然恢复已验证，晚间额外只读探测也返回门户成功页。初次无线断开的现场诱因还缺 AP 侧日志；设备侧已经定位到关联丢失与恢复阻塞。

后续修复应补齐保存网络的有界重新关联，保留目标网络的 MAC 策略与其他配置，在 Wi-Fi 已开启、未连接其他 SSID 且目标可见时才尝试；不能只重复提交门户认证。调度层需修正上游历史裁剪，或改用独立 KSU 服务运行认证核心，并以跨越 500 轮的回归验收。当前记录为诊断结果，选网恢复与调度修复尚未部署。

## 2026-11-17 再次核查

本人反馈 Pad 上此前配置的 HHU 自动登录似乎未生效。北京时间 01:59—02:00 经 `ssh pad6` 与官方 DroidBridge MCP 只读核对，确认上述故障仍在：

- `context.status` 返回 runtime `ready`，root 命令和持久定时能力均 available。
- 三条规则仍 enabled；`HHU / periodic` 最近一轮开始于 **2026-11-07 21:32:39**，规则历史和对应 Task 均仍为 `running`；上一轮完成于 21:31:39。启动与网络事件规则的历史仍为空。
- 当前已连接 `Hohai University` 且持有 IPv4，已安装程序的 `--check` 返回 **0**，表示核查当时门户已有认证会话。
- `/data/adb/hhu-login/session.json` 的修改时间仍为 **2026-11-07 22:06**，对应当日晚间的手工运行；程序版本仍为 `1.0.0`，进程列表中没有残留的 `hhu-login`。
- 当次 canonical store 的 `tasks` 只剩这一条 running Task；500 条终态 Task 是 11 月 7 日的现场计数。旧终态记录减少后，卡住的自动化仍未自行恢复。

本次仅执行只读检查，确认持续调度失效及尚未部署修复的状态。修复仍需处理调度收尾与有界 Wi-Fi 重新关联，验收覆盖跨 500 轮、自然周期、息屏和重启，回退保留 Pad 的受限配置与独立会话。
