---
type: Diagnostic Record
title: Windows 河海校园网自动登录
description: 小新本机会话恢复已启用，v1.5.0 安装包已发布，61 项测试通过，支持安装凭据中的特殊字符
tags: [infrastructure, windows, hhu, network, automation]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:14+08:00"
sources:
  - id: owner-request
    resource: conversation://codex/01a177c0-64c2-7422-8ccd-b70a285125e4
    author: human:tang-shaokun
  - id: windows-readonly-review
    resource: command://ssh/XiaoXin/2026-10-26-hhu-autologin-readonly-review
    author: system:remote
  - id: windows-candidate-validation
    resource: command://ssh/XiaoXin/2026-10-26-hhu-autologin-candidate-validation
    author: system:remote
  - id: windows-recovery-pr
    resource: https://github.com/Krual-T/HHU_CampusNetwork_AutoLogin/pull/1
    author: agent:jarvis
  - id: windows-release-snapshot
    resource: https://github.com/Krual-T/HHU_CampusNetwork_AutoLogin/releases/tag/v1.5.0
    author: system:github
  - id: windows-release-pr
    resource: https://github.com/Krual-T/HHU_CampusNetwork_AutoLogin/pull/2
    author: agent:jarvis
  - id: task-instances-policy
    resource: https://learn.microsoft.com/en-us/windows/win32/api/taskschd/ne-taskschd-task_instances_policy
    author: Microsoft
---

2026-10-26，汤少坤要求 Windows 也能处理校园网终端名额被本机旧会话占用的问题，并指定检查自己编写的 `D:\Projects\Python\HHU_CampusNetwork_AutoLogin`。设备和 SSH 身份统一见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)，Linux 版本的启用状态见 [ThinkPad 记录](/semantic/entities/infrastructure/thinkpad/credentials-and-recovery.md#hhu-终端名额与本机会话恢复)。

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

2026-10-26，本人进一步要求更新 Git 仓库，并在查看测试与回退方案后明确选择合并并安装。[PR #1](https://github.com/Krual-T/HHU_CampusNetwork_AutoLogin/pull/1) 已以普通 merge 合入 `main`，合并提交为 `fa58e444ed5f1387dfcc60e10c169666bf8211a0`。实现提交为 `6f193b58dd8602d4d02e0264f6136e2eb828efca`；补齐升级、回退命令出错即停止后的来源分支头为 `6ce316bc4c07f0f90f4ae7330574a197ddb4d6d5`，基线为 `293b24c955e99085aef7b414d385f15ee44a224a`。

开发工作树为 `D:\Projects\Python\worktrees\HHU_CampusNetwork_AutoLogin\hhu-own-session-recovery`，来源分支为 `user/tangshaokun/hhu-own-session-recovery`。原项目的 `main` 已快进到上述合并提交，工作区干净。已验证的 11,717,504 字节 exe 安装于 `C:\Program Files\HohaiAutoLogin\HohaiAutoLogin.exe`，与候选构建逐字节一致；构建产物、`.env`、状态与日志均未进入 Git。验证日志归档后，开发工作树已回收，来源分支与提交保留。

55 项离线测试通过，生产模块覆盖率为 93.24%；ruff 检查、格式检查、隔离 PyInstaller 构建通过。真实门户返回 `/eportal/./success.jsp`，现已按标准路径归一后匹配，保留主机、协议和端口约束；源码和候选 exe 的真实只读 `--check` 均返回 0、确认在线。

打包解包检查确认配置模块来自候选工作树，未包含旧凭据常量或 `.env`。任务预览、Task Scheduler COM XML 内存往返以及实际注册定义核验通过：三个触发器、每分钟一次、`IgnoreNew`、三分钟执行上限、SYSTEM/Highest。六份构建、测试与只读验证日志归档于 `C:\Program Files\HohaiAutoLogin\backup-recovery-20261026-203954\validation\`。测试使用模拟响应，没有主动断网或提交真实登录、下线请求。

新版已安装并启用，原 `.env` 保留。安装版只读检查返回 0；SYSTEM 任务实际运行结果为 0，20:41:59 的后续定时执行同样成功，下一次执行时间为 20:42:58。SYSTEM 专属状态文件已保存非空账号、会话标识及有效 MAC；使用 SYSTEM 账户验证目录关闭继承、目录和文件均仅授权 SYSTEM，并且只输出验证布尔值。临时验证任务已注销，没有保存或展示会话内容。

首次安装校验使用管理员账户读取 SYSTEM 专属状态，访问被拒后自动恢复了旧 exe 与任务定义；随后改用 SYSTEM 验证并完成安装。当前回退备份为 `C:\Program Files\HohaiAutoLogin\backup-recovery-20261026-203954\`，含旧 exe 与 `task.xml`，目录仅授权 SYSTEM 与管理员。按仓库 README 的回退步骤使用该目录即可恢复原安装，不覆盖 `.env`。真实终端超限后的本机旧会话回收待自然故障验收。

主工作区原有的三份忽略文件 `AGENTS.md`、`HohaiAutoLogin.spec`、`uv.lock` 在快进前已移入 `C:\Program Files\HohaiAutoLogin\backup-recovery-20261026-203610\source-before-upgrade\` 保留，再接收仓库的新版本。原 `.venv` 未修改。原非空凭据默认值已从新源码移除，Git 历史仍保留旧值；已提醒本人更换校园网密码。

原项目 `.venv` 指向已不存在的 `C:\miniconda3\python.exe`。已核实 `uv 0.9.7` 及其管理的 Python 3.11.14 可以运行；候选在独立工作树准备环境，保留原 `.venv`。

## Release 分发状态

2026-10-26，本人要求上传新版后，[v1.5.0](https://github.com/Krual-T/HHU_CampusNetwork_AutoLogin/releases/tag/v1.5.0) 已公开发布并设为最新版，附件为 `HohaiAutoLogin_v1.5.0_Setup.exe`，大小 11,582,073 字节。标签指向 `0424acb8e1f0e49ad50c5061d67a618a75aaf5f0`，即 [PR #2](https://github.com/Krual-T/HHU_CampusNetwork_AutoLogin/pull/2) 的普通合并提交；来源提交为 `7ac80b2ff064d615bec01312e922dc70e0960788`，基线为 PR #1 的合并提交。旧 Release 保留。仓库尚未配置 `.github/workflows` 自动发布流程。

发布准备将 `installer.nsi` 版本更新为 `v1.5.0`，打包输入改为文档中实际构建的 `dist\candidate\HohaiAutoLogin.exe`，并包含新版 `create_task.ps1` 和 `.env.example`。原安装器把账号密码拼进 PowerShell 命令，现改为通过临时子进程环境变量传入数据，再生成带引号的 UTF-8 配置；传入后清除临时变量。程序关闭 dotenv 变量展开，使 `${NAME}` 等密码内容保持原样。

新增六类密码回归用例，实际编译临时 NSIS 安装器，在临时目录跑通 NSIS、PowerShell 和程序配置读取，覆盖美元符号、引号、反斜杠、空格及 Unicode。全部 61 项离线 Windows 测试通过，生产覆盖率 93.24%；ruff、PyInstaller 和 NSIS 构建通过。新 exe 的真实只读 `--check` 返回 0。解包后确认配置模块与发布源码一致，无内置凭据或嵌入 `.env`；安装包内 exe、任务脚本、模板与构建输入逐字节一致。发布后将 GitHub 返回的 SHA-256 与本地安装包的校验值比较，确认一致，替代缓慢的整包回下载校验。

Windows 原项目 `main` 已快进到上述发布合并提交，工作区干净。安装包和 11,718,024 字节的新 exe 归档于 `D:\Projects\Python\release-artifacts\HHU_CampusNetwork_AutoLogin\v1.5.0\`；发布工作树 `D:\Projects\Python\worktrees\HHU_CampusNetwork_AutoLogin\release-v1.5.0` 已回收，来源分支保留。临时 Git 网络隧道已关闭。本轮发布未替换已安装的恢复版本或计划任务，也没有提交真实登录、下线请求。原主工作区 `dist\HohaiAutoLogin.exe` 仍为旧版；新安装器使用 `dist\candidate`，避免误打包该文件。
