---
type: Diagnostic Record
title: ThinkPad KDE 桌面迁移与美化
description: 少坤的 ThinkPad 迁到 Plasma 5.27 后，插电合盖和闲置均保持后台运行，电池模式仍自动挂起。密码服务已迁到 KWallet，校园网和输入法完成了基础检查，部分应用仍需在重启或重新登录后验证。
tags:
- infrastructure
- thinkpad
- kde
- plasma
- chrome
- fcitx5
- hhu
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/thinkpad-kde-desktop.md
  title: ThinkPad KDE 桌面迁移与美化（重写前全文）
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/infrastructure/thinkpad-kde-desktop.md"
  title: "拆分前原文及完整来源"
- resource: "conversation://lifekernel/2026-10-19-kde-ac-lid-no-suspend"
  title: "本人要求"
---

# ThinkPad KDE 桌面迁移与美化

## 插电时让后台任务继续运行

少坤说的“充电时合盖不休眠”包括接着电源但电池已经充满的情况。ThinkPad 迁到 Ubuntu 24.04.4、Plasma 5.27.12 的 X11 会话后，我在 `~/.config/powermanagementprofilesrc` 把 `[AC][HandleButtonEvents]` 的 `lidAction` 从 `1` 改为 `0`，同时移除 `[AC][SuspendSession]`，否则合盖后闲置 15 分钟仍会挂起。

| 供电状态 | 调暗／熄屏 | 闲置挂起 | 合盖 |
| --- | --- | --- | --- |
| 插电 | 5／10 分钟 | 关闭 | 不操作 |
| 电池 | 2／5 分钟 | 10 分钟 | 挂起 |
| 低电量 | 1／2 分钟 | 5 分钟 | 挂起 |

PowerDevil 经 `refreshStatus` 重载后读回 `AC` 和 `lidAction=0`，尚未实测合盖及完整闲置时长。UPower 保留 2% 电量触发 `HybridSleep` 的保护。KDE 当时自动锁屏和唤醒锁屏均关闭，与旧 GNOME 设置不同。回退时可从 `~/.config/kde-ac-lid-backup.N8AHIe/` 取回插电两项设置并重载。

## 桌面迁移后的应用差异

密码已迁入 KWallet 并切换默认服务。Fcitx 能识别 ChatGPT、Ghostty 的输入上下文，失效的 Flatpak 输入法启动项已禁用。HHU 自动登录修复了文件权限并补强触发和失败恢复。Chrome 仍是默认浏览器，Profile 2 保留 ZeroOmega，实测经本机 7897 代理访问 Google 成功。Mihomo 当时允许局域网访问并监听所有地址，主配置未见认证项，宿主防火墙规则尚未核实。

圆角应用切换器和中文苹果菜单已启用，Chrome、VS Code 的红黄绿窗口按钮已验证。Codex、ChatGPT 重开及系统重新登录后的表现尚待确认。Snap 图标主题仍缺失，Chrome 出现 `vaInitialize failed`，当时未找到 Intel VAAPI 驱动，硬件视频解码尚未验证。

[仓库记录《拆分前原文及完整来源》](git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/infrastructure/thinkpad-kde-desktop.md)

延伸阅读　[ThinkPad KDE 外观与交互配置](/semantic/entities/infrastructure/thinkpad/desktop-appearance.md) · [ThinkPad KDE 凭据迁移与应用恢复](/semantic/entities/infrastructure/thinkpad/credentials-and-recovery.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《ThinkPad KDE 桌面迁移与美化》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/thinkpad-kde-desktop.md)
