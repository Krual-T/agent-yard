---
type: Diagnostic Record
title: ThinkPad KDE 桌面迁移与美化
description: Plasma 5.27 的 Mac 风格配置与回退；圆角应用切换器、中文苹果菜单已启用，Chrome 与 VS Code 红黄绿已验证，Codex 待重开验收
tags:
- infrastructure
- thinkpad
- kde
- plasma
- chrome
- fcitx5
- hhu
status: draft
generated:
  by: agent:jarvis
  at: '2026-11-06T23:09:00+08:00'
sources:
- id: before-organization-20261106
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/infrastructure/thinkpad-kde-desktop.md
  author: project:lifekernel
  title: 拆分前原文及完整来源
---

# ThinkPad KDE 桌面迁移与美化

2026-10-19，汤少坤要求检查新安装 KDE 后的 HHU 自动登录、输入法、Chrome 和其他可能受影响的配置，并补充了 KWallet 创建提示及 Snap 缺少主题的截图。检查对象为本机 `Shaokun.Tang-ThinkPad`；设备身份、安装完成状态与回退入口见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md#thinkpad-桌面切换)。

本页记录当日 09:32—10:12 的初次检查与后续修复，运行状态需要重新查询。桌面已成功切换，校园网认证和输入法主体正常；10:16 已调整插电合盖与闲置休眠策略。本人随后明确要求“密码我也想迁移到 kde”，已完成凭据迁移、默认密码服务切换与应用配置，并禁用失效的 Flatpak 输入法启动项。2026-10-21 已修复 HHU 文件权限并安装触发与失败恢复改进；Snap 图标主题仍待修复，ChatGPT 重启及下次系统登录尚待验收。

## 本机记录入口

本页汇总ThinkPad的KDE运行记录。外观配置、凭据迁移与应用恢复分别维护；网络、PID及应用健康均按原核查日期理解，使用时实时确认。

| 想查什么 | 入口 |
| --- | --- |
| 桌面风格、系统升级选择、键位、字体与应用窗口 | [外观与交互配置](/semantic/entities/infrastructure/thinkpad/desktop-appearance.md) |
| KWallet迁移、GNOME处理范围、应用及HHU恢复 | [凭据迁移与应用恢复](/semantic/entities/infrastructure/thinkpad/credentials-and-recovery.md) |
| 插电常驻、电源策略与当时基础检查 | 下方记录 |

## 插电常驻策略

2026-10-19，汤少坤明确要求 KDE 在充电时合盖不休眠。10:16 已将 `~/.config/powermanagementprofilesrc` 的 `[AC][HandleButtonEvents] lidAction` 从 `1` 改为 `0`，并移除 `[AC][SuspendSession]`，避免合盖后又因闲置 15 分钟自动挂起。此处“充电”按接入外部电源判断，包含电池已充满的情况。[本人要求](conversation://lifekernel/2026-10-19-kde-ac-lid-no-suspend)

| 模式 | 闲置调暗 | 闲置熄屏 | 闲置自动挂起 | 合盖动作 |
| --- | --- | --- | --- | --- |
| 插电 | 5 分钟 | 10 分钟 | 已关闭 | 不操作 |
| 电池 | 2 分钟 | 5 分钟 | 10 分钟 | 挂起 |
| 低电量 | 1 分钟 | 2 分钟 | 5 分钟 | 挂起 |

熄屏与调暗不暂停普通后台任务。KDE 自动锁屏、唤醒后锁屏均为关闭；`logind` 的合盖和空闲动作仍为 `ignore`，未发现活动专属电源配置。KDE 极低电量动作仍为挂起；UPower 另有 2% 电量触发 `HybridSleep` 的保护策略，本次均保留。

通过 PowerDevil 的 D-Bus `refreshStatus` 重载后，运行中的 `currentProfile` 返回 `AC`、`lidAction` 返回 `0`，KConfig 读取插电 `SuspendSession/idleTime` 确认为不存在；PowerDevil 服务继续运行。与原副本对比，改动仅涉及插电合盖与空闲挂起，电池、低电量和屏幕策略未变。尚未进行真实合盖或完整闲置时长的现场验证。[本机核验](command://local/2026-10-19-kde-ac-power-policy)

原配置备份在 `/home/Shaokun.Tang/.config/kde-ac-lid-backup.N8AHIe/powermanagementprofilesrc`。若需撤销本次修改，可按副本恢复上述插电两项并再次调用 `refreshStatus`；恢复整个副本前须检查是否已有后续设置变更。

## 已通过的基础检查

- **安装与会话**：Ubuntu 24.04.4、Plasma 5.27.12、GDM 自动登录、Plasma X11；安装日志包含完成标记，`dpkg --audit` 无输出。KWin OpenGL 合成器启用，内屏为 1920×1080、60 Hz。
- **网络**：NetworkManager、Tailscale、Mihomo、`netfilter-persistent` 在检查时运行正常；国内直连返回 HTTP 200，Google 直连连接重置，通过原有 `127.0.0.1:7897` 代理返回 HTTP 200。Chrome Profile 2 保有 ZeroOmega 扩展；不能用 GNOME 系统代理为 `none` 推断 Chrome 没有代理。
- **输入法连接**：图形会话具有 `GTK_IM_MODULE=fcitx`、`QT_IM_MODULE=fcitx`、`XMODIFIERS=@im=fcitx`；诊断可见 ChatGPT、Ghostty 等应用的 Fcitx 输入上下文。诊断器关于 GTK 查询工具缺失的提示已用模块文件与缓存核对，未据此误报 GTK 输入模块未安装。
- **音频与设备**：PipeWire、WirePlumber 正常，声卡、扬声器、麦克风、摄像头被识别；扬声器当前静音。蓝牙服务运行，软件与硬件均未屏蔽。未播放测试声、录音、开摄像头或配对设备。
- **桌面集成**：KDE Portal 提供文件选择、屏幕共享、截图等接口，Polkit agent 在运行。GTK Portal 的 Lockdown fallback 不等于 KDE Portal 整体失效。默认浏览器与 HTTP/HTTPS MIME 均指向 Chrome。
- **资源**：根盘约 343 GiB 可用，检查时内存约 4.3 GiB 可用，未见资源耗尽证据。

## 次要问题与边界

- **锁屏策略**：当前 KDE `Autolock=false`、`LockOnResume=false`，旧 GNOME `lock-enabled=true`。这是两套桌面的行为差异；关闭休眠与关闭锁屏是独立选择，后续应按本人使用方式明确决定。
- **Chrome 视频加速**：临时启动日志出现 `vaInitialize failed`；宿主未安装 `intel-media-va-driver`，未找到 `iHD`/`i965` VAAPI 驱动。浏览器窗口能打开，硬件视频解码未验收，可能影响播放时 CPU 占用与耗电。日志另有 NSS 根证书加载警告；本轮未完成网页 TLS 与所有站点登录状态的实测，不能据此断言证书库损坏。
- **旧音频服务别名**：`/etc/systemd/user/pipewire-session-manager.service` 仍指向旧 `pipewire-media-session`，该服务又在 `/etc/xdg/systemd/user` 中被屏蔽，导致别名 `LoadState=error`。实际 WirePlumber 正常；属于可清理的旧配置，当前未观察到声音设备缺失。
- **固件元数据刷新**：`fwupd-refresh` 在 09:41:51 和 10:09:44 唤醒后退出码 1，早晨数次刷新成功。具体失败原因未从服务日志取得，暂记为待复核，不推断为 KDE 安装缺包，也不执行固件升级。
- **局域网代理边界**：Mihomo 配置 `allow-lan: true`、绑定 `*`，监听 7897，主配置中未发现 authentication 字段。未取得 root 防火墙规则，`sudo -n iptables -S INPUT` 返回需要密码，因此不能断言其他校园网设备实际可连。若不需要分享代理，建议限制到本机；如需共享，明确允许范围和认证。
- **更新提示**：用户已有 `update-notifier.desktop` 的 `Hidden=true` 配置，属于原有通知选择；本轮未改变。
