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
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/linux/kde-macos.md
  title: KDE 5.27 对标 macOS：社区组合与本机取舍（重写前全文）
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

[《KDE 5.27 对标 macOS：社区组合与本机取舍》的完整记录和引用](/archive/records/semantic/concepts/linux/kde-macos.md)
