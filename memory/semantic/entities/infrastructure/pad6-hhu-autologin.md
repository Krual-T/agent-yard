---
type: Diagnostic Record
title: Pad 6 校园网自动登录迁移
description: Pad 6 的校园网自动登录曾同时遇到 Android 停止选择校园 Wi-Fi 和 DroidBridge 周期任务卡住。1.1.0 改由独立 KernelSU 服务调度，实机断网后 33 秒内重新关联，保留了原有网络设置。
tags:
- infrastructure
- pad6
- android
- linux
- hhu
- automation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/pad6-hhu-autologin.md
  title: Pad 6 校园网自动登录迁移（重写前全文）
- resource: "conversation://codex/01a1b435-507e-7ab1-94bd-84e1c34f526b"
  title: "Pad 6 校园网自动登录迁移 · owner-request"
- resource: "https://github.com/zephyr7030/DroidBridge/blob/main/rust/crates/runtime/src/automation_execution.rs"
  title: "Pad 6 校园网自动登录迁移 · droidbridge-settlement"
- resource: "https://github.com/zephyr7030/DroidBridge/blob/main/rust/crates/persistence/src/atomic.rs"
  title: "Pad 6 校园网自动登录迁移 · droidbridge-retention"
- resource: "https://github.com/zephyr7030/DroidBridge#automation-that-keeps-running-without-the-ai"
  title: "Pad 6 校园网自动登录迁移 · droidbridge-automation"
---

# Pad 6 校园网自动登录迁移

## 先恢复 Wi-Fi，再检查门户

少坤的 Pad 6 运行 Android 16，设备代号 `pipa`。初版 `1.0.0` 借助 DroidBridge Root 0.5.8 定时登录。长断网那天下午 16:11，Android 将校园网标成 `NETWORK_SELECTION_DISABLED_NO_INTERNET_PERMANENT`，此后选网会忽略它。程序遇到未关联状态就跳过并返回 0，所以任务显示完成时平板仍可能离线。同期 Linux 进入 s2idle，开盖后约 6 秒即自动认证，最初无线断开的原因还缺 AP 日志。

晚上 21:32，Pad 第 500 轮周期任务一直停在 `running`。当时 499 条已完成任务加一条已取消任务，恰好达到持久层 500 条终态上限。源码显示自动化收尾缺少普通任务的历史裁剪步骤。后来旧记录减少，调度仍未恢复，现场也没有残留登录进程。

## 1.1.0 如何恢复连接

升级后停用三条旧 HHU 规则，由 `/data/adb/modules/hhu_login/service.sh` 启动独立服务，程序在 `/data/adb/hhu-login/`。每轮结束后用 `CLOCK_BOOTTIME_ALARM` 等待 60 秒，单轮预算 80 秒，父进程在 85 秒终止超时进程组，唤醒锁最长 90 秒。

只有 Wi-Fi 开启、未连其他网络、没有正在切网且近期可见唯一允许自动加入的 `Hohai University` 保存项时，才复用保存 ID 重连，保留随机 MAC、IP、代理和安全设置。VPN 会同时影响路由和 DNS，实测门户查询需绑定 `wlan0` 并将 `eportal.hhu.edu.cn:80` 解析到 `10.96.0.155`。Pad 独立建立会话，回收旧会话须核对账号、实际 MAC 和会话标识，并遵守五分钟冷却。

离线连续跑完 1,100 轮，第 500、501 轮注入失败后仍继续调度。实机确认断开后，服务在 33 秒内重新关联并确认门户已认证。杀掉守护进程后约 5 秒自动恢复，息屏期间完成两轮。期间内核挂起计数未增加，深度挂起唤醒、整机重启自启、门户真实过期和终端超限回收仍缺实机验证。

延伸阅读　[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《Pad 6 校园网自动登录迁移》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/pad6-hhu-autologin.md)
