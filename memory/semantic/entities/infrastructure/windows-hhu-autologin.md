---
type: Diagnostic Record
title: Windows 河海校园网自动登录
description: 小新的 Windows 校园网自动登录已启用本机旧会话恢复，遇到终端超限时按账号、MAC 和会话标识精确核对。另行发布的 v1.5.0 修复了安装器处理特殊字符的问题，未替换小新当时已安装的恢复版本。
tags:
- infrastructure
- windows
- hhu
- network
- automation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/windows-hhu-autologin.md
  title: Windows 河海校园网自动登录（重写前全文）
- resource: "conversation://codex/01a177c0-64c2-7422-8ccd-b70a285125e4"
  title: "Windows 河海校园网自动登录 · owner-request"
- resource: "https://github.com/Krual-T/HHU_CampusNetwork_AutoLogin/pull/1"
  title: "Windows 河海校园网自动登录 · windows-recovery-pr"
- resource: "https://github.com/Krual-T/HHU_CampusNetwork_AutoLogin/releases/tag/v1.5.0"
  title: "Windows 河海校园网自动登录 · windows-release-snapshot"
- resource: "https://github.com/Krual-T/HHU_CampusNetwork_AutoLogin/pull/2"
  title: "Windows 河海校园网自动登录 · windows-release-pr"
- resource: "https://learn.microsoft.com/en-us/windows/win32/api/taskschd/ne-taskschd-task_instances_policy"
  title: "Windows 河海校园网自动登录 · task-instances-policy"
---

# Windows 河海校园网自动登录

少坤自己编写的 `HHU_CampusNetwork_AutoLogin` 位于小新 `D:\Projects\Python\HHU_CampusNetwork_AutoLogin`。原程序遇到三台终端上限就结束，网络连接和解锁事件还可能触发并行提交。检查时无线 MAC 固定，适合用来核对本机旧会话。

## 怎样安全腾回本机名额

PR #1 合入 `main` 后已在小新安装启用。`HohaiAutoLogin` 计划任务以 SYSTEM 最高权限运行一次性 exe，连接、解锁及每分钟定时触发，采用 `IgnoreNew` 和单实例锁，执行上限 3 分钟。程序在认证后复查状态，正常在线时把账号、实际 MAC 和 `userIndex` 保存到 SYSTEM 专属目录。

只有校方明确返回终端超限，且接口中的三个字段全部匹配，程序才会再次检查 SSID 和 MAC，下线对应的单个旧会话。提交前先写冷却时间，避免响应丢失造成重复注销。身份存疑时留给自助服务处理。安装版只读检查和 SYSTEM 定时执行均成功，真实超限恢复尚待自然故障检验。回退可用安装目录下的 `backup-recovery-20261026-203954` 恢复旧 exe 和任务，保留 `.env`。

## v1.5.0 的分发改动

公开安装包 `HohaiAutoLogin_v1.5.0_Setup.exe` 改从 `dist\candidate` 取程序。NSIS 通过临时子进程环境变量传递凭据，PowerShell 写入带引号的 UTF-8 配置，程序关闭 dotenv 变量展开。美元符号、引号、反斜杠、空格和 Unicode 均经过安装到读取的实际测试。61 项离线测试通过，生产覆盖率 93.24%，发布包 SHA-256 与本地一致。

发布时小新仍运行 PR #1 的安装版本，主工作区 `dist` 根目录也留有旧 exe。新版源码和安装包已移除内置凭据，旧 Git 历史仍含原值，我已提醒少坤更换校园网密码。

延伸阅读　[设备与访问](/semantic/entities/infrastructure/devices-and-access.md) · [ThinkPad KDE 凭据迁移与应用恢复](/semantic/entities/infrastructure/thinkpad/credentials-and-recovery.md)

[《Windows 河海校园网自动登录》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/windows-hhu-autologin.md)
