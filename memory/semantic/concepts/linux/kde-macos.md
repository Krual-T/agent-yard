---
type: Research
title: KDE 5.27 对标 macOS：社区组合与本机取舍
description: ThinkPad 的 Plasma 5.27 桌面改造采用 WhiteSur 浅色体系，配合 Latte、MediumRoundedLight、Kpple Menu、Toshy 和 Touchégg。接近 macOS 操作习惯的关键在于 Dock 行为、按应用分组切换和按键映射。
tags:
- kde
- plasma
- macos
- whitesur
- latte
- fcitx5
- desktop
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/linux/kde-macos.md
  title: KDE 5.27 对标 macOS：社区组合与本机取舍（重写前全文）
- resource: "https://store.kde.org/p/1304239"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · medium-rounded-light"
- resource: "https://github.com/adhec/aquamediumicons"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · aqua-medium-icons"
- resource: "https://github.com/kppleos/org.kpple.kppleMenu"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · kpple-menu"
- resource: "conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · owner-request"
- resource: "https://www.reddit.com/r/unixporn/comments/1652kfu/plasma_first_rice_any_thoughts/"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · community-latte"
- resource: "https://www.reddit.com/r/unixporn/comments/1oqplsh/kde_yet_another_macos_rice/"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · community-plasma6"
- resource: "https://github.com/vinceliuice/WhiteSur-kde/blob/2022-05-01/latte-dock/WhiteSur.layout.latte"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · whitesur-layout"
- resource: "https://github.com/KDE/latte-dock/blob/master/README.md"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · latte"
- resource: "https://github.com/thep0y/fcitx5-themes-candlelight"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · candlelight"
- resource: "https://docs.kde.org/stable_kf6/en/kwin/kcontrol/kwintabbox/"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · switcher"
- resource: "https://github.com/JoseExposito/touchegg"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · touchegg"
- resource: "https://github.com/DomiLuebben/macOS-Dock-Plasmoid-Plasma-6"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · macOS Dock Plasmoid"
- resource: "https://psifidotos.blogspot.com/2022/07/latte-dock-farewell.html"
  title: "原作者说明"
- resource: "https://github.com/KDE/latte-dock/commit/926696056f3be842df5a0a2a74b004282aca80bb"
  title: "2026-09-08 同步提交"
- resource: "https://github.com/KDE/kdeplasma-addons/tree/Plasma/5.27/windowswitchers/big_icons"
  title: "KDE 5.27 Big Icons 源码"
- resource: "https://kde.org/announcements/plasma/5/5.24.0/"
  title: "Overview 与 KRunner 官方说明"
- resource: "https://userbase.kde.org/Plasma_application_launchers"
  title: "原生启动器选择"
- resource: "https://docs.kde.org/stable_kf6/en/dolphin/dolphin/panels.html"
  title: "Dolphin 面板手册"
- resource: "https://support.apple.com/en-nz/guide/mac-help/mchlb7beb9af/mac"
  title: "Apple 官方行为"
- resource: "https://github.com/RedBearAK/toshy"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · Toshy"
- resource: "https://github.com/JoseExposito/touchegg#faq"
  title: "KDE 5.27 对标 macOS：社区组合与本机取舍 · Touchégg FAQ"
---

# KDE 5.27 对标 macOS：社区组合与本机取舍

少坤要求先看社区怎样复现 macOS 桌面，再复用现成组件，快捷键冲突优先采用 Mac 习惯。社区截图里的外观和交互来自多层配置。WhiteSur 统一主题与图标，Kvantum 和 GTK 主题照顾不同应用，顶栏比例和托盘顺序还得单独调整。Plasma 6 的案例可借鉴布局，ThinkPad 当时运行的 Plasma 5.27 需要另核插件接口。

### 底部 Dock 与顶部菜单

原生面板能居中和自动隐藏，少了悬停时的抛物线放大。安装的 Latte Dock `0.10.9-1build2` 与 Plasma 5、Qt 5.15、KF5 匹配。我复用了 WhiteSur 的 `WhiteSur.layout.latte`，换成本机应用，采用 48 像素图标、1.5 倍放大和点状运行标记。Dock 自动隐藏，底部不预留工作区。短时运行已通过，原主维护者退出后仍有翻译和文档同步，长期稳定性待观察，原生面板配置留作回退。

1080p 屏幕保留 32 像素顶栏。左上角装了中文化的 Plasma 5 版 Kpple Menu，电源操作接 KDE 确认窗口。全屏 Application Dashboard 放在 Dock 首位。Fcitx5 候选框采用 Candlelight 的 `macOS-light`。

### 切换行为比图标更重要

少坤觉得 Big Icons 不够像 Mac，后来改用支持 `KWin.Switcher` 的 MediumRoundedLight。主切换器按最近使用排序，每个应用只显示一个入口，同应用窗口交给反引号组合和缩略图切换器。KDE 仍围绕窗口工作，应用无窗口时的驻留行为与 macOS 有差异。

Toshy 负责按应用转换快捷键，KRunner 承担搜索，KWin Overview 提供概览。Touchégg 已安装，可在 X11 触发桌面动作，实体触控板手感和动画跟随程度尚未测定。Dolphin 信息面板能预览文件，当时未找到适合这套版本的完整 Quick Look 替代。

延伸阅读　[ThinkPad KDE 外观与交互配置](/semantic/entities/infrastructure/thinkpad/desktop-appearance.md) · [KDE 对标 macOS：快捷键变更清单](/semantic/concepts/linux/kde-shortcuts.md)

[《KDE 5.27 对标 macOS：社区组合与本机取舍》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/linux/kde-macos.md)
