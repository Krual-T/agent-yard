---
type: Diagnostic Record
title: Pad 6 校园网自动登录迁移
description: 11月17日升级1.1.0，改用KernelSU独立唤醒服务并恢复已保存校园Wi-Fi；旧HHU规则已停用，实机验收见正文
tags: [infrastructure, pad6, android, linux, hhu, automation]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:15+08:00"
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
  - id: pad6-hhu-repair-20261117
    resource: command://ssh/pad6/2026-11-17-hhu-repair
    author: agent:jarvis
    title: 1.1.0候选验证、正式升级、自然周期与断网恢复验收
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

2026-11-07，本人要求检查 Pad 6 的 root MCP，并判断如何把本机校园网脚本迁到平板自动运行，包括是否需要开发 KSU 模块；审过方案后明确回复“go 帮我弄好”。当日已完成安装启用。SSH 身份统一见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)，代码、查看和回退命令见 [Android 说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/hhu-login/android/README.md)，方案取舍与恢复约束见[迁移设计](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/hhu-login/android-design.md)。

当日从 LifeKernel 主机连接平板，核实它运行 Android 16 / API 36，架构 ARM64、设备代号 `pipa`。已有 KernelSU 和 DroidBridge Root 0.5.8；MCP 的 `context.status` 返回 ready，root 命令调用实际返回 `uid=0`，持久定时和 root 唤醒能力可用。设备侧操作规范在 `pad6:~/pad-agent/AGENTS.md`，DroidBridge 维护说明在同目录 `DROIDBRIDGE.md`；认证材料保留在设备受限配置中。

2026-11-17，本人再次要求“修复并重新部署”。北京时间 10:01 已升级为静态 ARM64 `1.1.0`，由独立 KernelSU 模块 `hhu_login` 维持唤醒检查，旧 `HHU / startup`、`HHU / network`、`HHU / periodic` 三条规则均已停用。程序位于 `/data/adb/hhu-login/`，开机入口为 `/data/adb/modules/hhu_login/service.sh`。本次补上已保存校园 Wi-Fi 的有界重新关联，运行时继续使用 Pad 自己的受限凭据与会话。当前验收范围见[修复记录](#2026-11-17-修复与重新部署)。

凭据经 SSH 从 Windows 已安装客户端配置迁入，安装时与 Pad 当前校园门户账号比对一致。root 专属目录和程序权限为 `0700`，配置、独立会话、锁、安装收据均为 `0600`。没有迁移电脑会话；Pad 首次运行从自身成功页建立恢复记录。首次安装的三条规则先以禁用状态创建，通过检查后才启用。现行升级工具备份原程序、模块与规则状态，失败时恢复；凭据和本机会话原地保留。

安装时 18 项认证测试和 6 项部署测试通过。实机候选与正式程序的只读检查返回 0，首次普通运行退出 0，本机会话账号和实际 MAC 匹配。北京时间 13:13:39 手工触发周期规则完成，13:14:38 自然周期触发也完成。晚间自然故障排查暴露了 Wi-Fi 关联恢复与调度历史上限两个缺口；安装时的在线检查和短期定时验收未覆盖它们。首次安装时未验收本机终端超限回收、重启和息屏；后续实测结果见修复记录。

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

后续修复应补齐保存网络的有界重新关联，保留目标网络的 MAC 策略与其他配置，在 Wi-Fi 已开启、未连接其他 SSID 且目标可见时才尝试；不能只重复提交门户认证。调度层需修正上游历史裁剪，或改用独立 KSU 服务运行认证核心，并通过跨越 500 轮的回归测试验收。截至 11 月 7 日，对此次断网故障仅完成了诊断；11 月 17 日已据此部署独立 KSU 服务与已保存网络重连。

## 2026-11-17 再次核查

本人反馈 Pad 上此前配置的 HHU 自动登录似乎未生效。北京时间 01:59—02:00 经 `ssh pad6` 与官方 DroidBridge MCP 只读核对，确认上述故障仍在：

- `context.status` 返回 runtime `ready`，root 命令和持久定时能力均 available。
- 三条规则仍 enabled；`HHU / periodic` 最近一轮开始于 **2026-11-07 21:32:39**，规则历史和对应 Task 均仍为 `running`；上一轮完成于 21:31:39。启动与网络事件规则的历史仍为空。
- 当前已连接 `Hohai University` 且持有 IPv4，已安装程序的 `--check` 返回 **0**，表示核查当时门户已有认证会话。
- `/data/adb/hhu-login/session.json` 的修改时间仍为 **2026-11-07 22:06**，对应当日晚间的手工运行；程序版本仍为 `1.0.0`，进程列表中没有残留的 `hhu-login`。
- 当次 canonical store 的 `tasks` 只剩这一条 running Task；500 条终态 Task 是 11 月 7 日的现场计数。旧终态记录减少后，卡住的自动化仍未自行恢复。

凌晨仅执行只读检查，确认持续调度失效。本人随后授权修复与重新部署，当日上午完成下述升级。

## 2026-11-17 修复与重新部署

已部署 `1.1.0`，认证核心继续使用原协议、跨进程锁、本机旧会话三字段核对与五分钟冷却。新增独立 KernelSU 服务，每轮结束后用 `CLOCK_BOOTTIME_ALARM` 等待 60 秒，唤醒后持有最多 90 秒的内核超时唤醒锁，完成即释放。单轮程序预算 80 秒，父进程 85 秒终止整轮进程组；失败后继续调度，守护进程退出后由启动脚本重启。状态仅覆盖最新心跳，日志最多两份约 64 KiB。

Wi-Fi 开启且未连接其他网络时，适配器核对唯一允许自动加入的校园网保存 ID 和近期可见性，复用保存 ID 发起连接；连接前再复核状态，保留 MAC、IP、代理和安全设置。用户关闭 Wi-Fi、正在切网、已连接其他 SSID 或目标不可见时跳过。实现和操作入口统一在 [Android 说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/hhu-login/android/README.md)维护。

正式切换前，候选与正式程序的内核唤醒、唤醒锁、Android 16 Wi-Fi 接口及门户检查均通过。旧运行任务取消后仍保持 running，现场确认没有实际 HHU 进程且登录锁空闲后，保留这条元数据并停用三条旧规则；DroidBridge、Clash、Tailscale 模块沿用原安装。升级前备份为 `/data/adb/hhu-login/backups/1794880844010040224`，`deploy.py rollback` 可恢复当时 1.0.0 的程序与规则状态。

离线回归通过：Go 协议与服务测试、10 项 Java 行为检查、11 项部署测试。服务连续执行 1100 轮，第 500、501 轮注入失败后仍继续完成；覆盖日志轮转、时钟取消、互斥、只读检查、设置保留和失败回退。设备 10:01:19 首轮完成，10:02—10:06 的自然周期持续退出 0，门户检查已认证。

10:09 的实际断网测试先禁用校园网保存项并明确断开关联，由 Pad 本地测试进程观察到 disconnected 后开始等待；独立服务在 33 秒内重新关联，10:09:25 日志出现 `Reconnecting saved campus Wi-Fi`，10:09:27 已确认门户认证，测试的 100 秒本地恢复兜底未介入。前后核对保存网络 ID、随机 MAC、MAC 策略、IP/代理和安全设置均相同。首次测试没有实际断开关联，已修正验证方式后重新执行，验收采用第二次结果。

10:11 主动终止守护进程，启动脚本约 5 秒后自动启动新进程并完成检查；重复启动立即跳过，保持单实例。10:11:29—10:13:58 停止 SSH 操作，设备前后均为 `mWakefulness=Asleep`，其间两个自然周期完成且退出 0。此段内核 suspend 成功计数保持 427795，深度挂起唤醒留待实际验收。程序、配置、状态、日志和模块属主均为 root，权限符合运行约定；测试临时文件已清理，最终门户只读检查为 0。

本次未重启整机。开机入口已安装，整机重启自启、真实门户过期重登及终端超限后的本机会话回收留待后续场景验收；这些路径的离线认证约束测试已通过。
