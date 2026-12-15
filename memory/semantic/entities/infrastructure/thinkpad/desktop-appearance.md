---
type: Note
title: ThinkPad KDE 外观与交互配置
description: 少坤希望 ThinkPad 在保留 Plasma 5 的前提下尽量贴近 macOS，优先复用成熟方案。外观、Dock、输入法和多款应用已调整，后续发现 Toshy 停止后未自动恢复，Mac 键位仍需修复。
tags:
- infrastructure
- thinkpad
- kde
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/infrastructure/thinkpad/desktop-appearance.md
  title: ThinkPad KDE 外观与交互配置（重写前全文）
---

# ThinkPad KDE 外观与交互配置

少坤觉得升级 Plasma 6 牵涉太多，选择留在 Ubuntu 24.04.4、Plasma 5.27.12／X11。他喜欢 Mac 的整体风格，希望先研究社区做法，快捷键冲突时优先采用 Mac 习惯，并列清改动。

## 桌面和应用

WhiteSur 搭配 Kvantum，32px 顶栏放中文 Kpple Menu、全局菜单、托盘和时钟。Latte Dock 采用 48px 图标、1.5 倍悬停放大、3px 底边距和自动隐藏，应用列表放最左侧。1920×1080 屏幕的工作区恢复到 1920×1048。关闭 KWin `screenedge` 消除了唤出前的蓝光，其他闪烁未复现。Chrome 重复图标靠补齐 `StartupWMClass=Google-chrome` 解决。

少坤希望红黄绿按钮融入应用顶部，单独增加约 34px 标题栏显得割裂。Chrome 选 GTK 主题后重开仍保留按钮。VS Code 1.133.0 采用自绘控件和 CSS 补丁，正式窗口已验证。Codex 26.1013.40934 已装一体化补丁，独立副本操作通过，正式登录界面及独立聊天窗口待重开检查。升级后需重新核对补丁。飞书和 WPS 尚未找到可靠入口。

## 输入和键位

界面用 SF Pro Text 10、中文回退苹方 SC，Fcitx 用 14pt，代码字体保留原组合。Candlelight 浅色 SVG 的候选文字与高亮左边距统一为 18px。Rime 测试中按键处理中位数仅 2.315ms，KWin 却把候选框当作弹出菜单播放动画。关闭淡入淡出后，显示稳定中位数从 243.4 降至 78.7ms，消失从 427.6 降至 26.1ms。少坤反馈“明显更跟手了”。

Toshy 将左 Alt、Win、Ctrl 分别映射为 ⌘、⌥、⌃。⌘Tab 按应用切换，⇧⌘4 框选松手保存，加 Control 复制，⇧⌘5 打开工具。后来会话监测器主动停服超时，服务进入 `failed`，恢复逻辑只识别 `inactive`，复查时已回到 Linux 键位。恢复时还要检查单按 Meta 唤出 Latte 菜单与 Ctrl+Space 的冲突。内置触控板另用 Xorg 产品名规则恢复自然滚动，因为 KDE 会优先识别 Logitech 接收器。

延伸阅读　[KDE 5.27 对标 macOS：社区组合与本机取舍](/semantic/concepts/linux/kde-macos.md) · [KDE 对标 macOS：快捷键变更清单](/semantic/concepts/linux/kde-shortcuts.md) · [ThinkPad KDE 桌面迁移与美化](/semantic/entities/infrastructure/thinkpad-kde-desktop.md)

[《ThinkPad KDE 外观与交互配置》的完整记录和引用](/archive/records/semantic/entities/infrastructure/thinkpad/desktop-appearance.md)
