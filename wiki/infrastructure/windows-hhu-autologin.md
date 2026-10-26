---
type: Diagnostic Record
title: Windows 河海校园网自动登录
description: 小新 Windows 的 exe 与计划任务运行入口、2026-10-26 源码审查，以及本机旧会话恢复候选
tags: [infrastructure, windows, hhu, network, automation]
status: draft
generated:
  by: agent:jarvis
  at: 2026-10-26T19:23:16+08:00
sources:
  - id: owner-request
    resource: conversation://codex/01a177c0-64c2-7422-8ccd-b70a285125e4
    author: human:tang-shaokun
  - id: windows-readonly-review
    resource: command://ssh/XiaoXin/2026-10-26-hhu-autologin-readonly-review
    author: system:remote
  - id: task-instances-policy
    resource: https://learn.microsoft.com/en-us/windows/win32/api/taskschd/ne-taskschd-task_instances_policy
    author: Microsoft
---

2026-10-26，汤少坤要求 Windows 也能处理校园网终端名额被本机旧会话占用的问题，并指定检查自己编写的 `D:\Projects\Python\HHU_CampusNetwork_AutoLogin`。设备和 SSH 身份统一见[设备与访问](devices-and-access.md)，Linux 版本的启用状态见 [ThinkPad 记录](thinkpad-kde-desktop.md#hhu-终端名额与本机会话恢复)。

## 已核实的运行入口

当日通过 `XiaoXin` 使用现有独立密钥连接成功，主机为 `Krual-XiaoXinPro-14-AHP9`、用户为 `Krual`，保留严格主机密钥校验。

项目初始工作区干净，分支为 `main`，基线为 `293b24c955e99085aef7b414d385f15ee44a224a`；远端为 `https://github.com/Krual-T/HHU_CampusNetwork_AutoLogin.git`，默认分支为 `origin/main`。

计划任务 `HohaiAutoLogin` 使用 `SYSTEM`、最高权限执行 `C:\Program Files\HohaiAutoLogin\HohaiAutoLogin.exe`。网络配置事件 10000 和会话解锁状态 8 触发执行，允许多实例并行。检查快照中任务为 `Ready`，上次结果为 0，没有发现正在运行的目标 exe。

安装文件与项目中的 `dist\HohaiAutoLogin.exe` 已逐字节比较一致。`HohaiAutoLogin.spec` 指向 `src\fast_login.py`、关闭控制台；另一份 spec 也指向同一源码，但打开控制台。NSIS 安装入口为 `installer.nsi`。现有安装目录 `.env` 含账号、密码、服务、SSID 和 DEBUG 五项配置，DEBUG 关闭；本记录不保存配置内容。

校园 Wi-Fi 配置的随机 MAC 为关闭，当前无线 MAC 与永久 MAC 相同。只有一个物理 Wi-Fi 接口，当前英文 `netsh` 输出可被现有 SSID 正则识别。

## 源码审查

| 对象 | 已确认的问题及影响 |
| --- | --- |
| 终端超限 | `src/fast_login.py:201` 起只提交一次登录并记录响应，没有保存或回收本机旧会话。遇到终端超限后本轮结束。 |
| 认证确认 | `src/fast_login.py:138` 以 URL 含 `success` 判断在线，`:215` 以紧凑 JSON 字符串判断成功；提交后没有再次查询实际认证状态。 |
| 并发与触发 | `create_task.ps1:40` 使用 `Parallel`，源码没有单实例锁。网络和解锁事件密集触发时可能重叠提交；任务没有周期兜底。 |
| 凭据配置 | `src/configs.py:45`、`:49` 含非空凭据默认值，文件已被 Git 追踪。源码运行时在 `src` 查找 `.env`，现有配置位于项目根，可能使用默认值。 |
| 结果与日志 | `src/fast_login.py:229` 起的失败路径仍正常退出，任务结果 0 无法区分认证失败；DEBUG 模式会打印完整门户参数或响应。 |
| 切网与代理 | SSID 仅在入口核对，网络请求使用默认 `requests.Session`，没有覆盖环境代理。应在每次提交认证或下线前重新核对连接。 |

## 改进范围与交付状态

保留一次性 exe、计划任务和既有门户表单协议，补齐单实例、精确状态判断、认证后复查、有限重试与冷却。任务候选使用 `IgnoreNew`，已有实例运行时不启动新实例，并增加周期检查兜底。

旧会话恢复沿用 Linux 已准备的原则：正常认证后保存本机账号、实际 MAC 和 `userIndex`；明确收到终端超限时，先向校方接口核对三个身份字段，下线前再核对当前 SSID 与 MAC，仅注销对应单个会话。下线提交前保存冷却时间，响应丢失时暂停再次注销；身份无法确认时保留现场供自助服务处理。

Windows 改进版正在原机独立工作树准备，现有安装 exe、任务与 `.env` 尚未替换。测试使用离线响应，不主动断网或注销真实校园网会话。

原项目 `.venv` 指向已不存在的 `C:\miniconda3\python.exe`。已核实 `uv 0.9.7` 及其管理的 Python 3.11.14 可以运行；候选在独立工作树准备环境，保留原 `.venv`。
