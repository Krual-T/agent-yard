---
type: Configuration Record
title: KDE 对标 macOS：快捷键变更清单
description: ThinkPad 的 Mac 键位方案用 Toshy 将左 Alt、Win、Ctrl 分别映射为 Command、Option、Control。普通应用用 Alt+V 粘贴，左 Ctrl+V 打开带图片预览的剪贴板历史，终端保留 Ctrl+C 中断。
tags:
- kde
- macos
- shortcuts
- toshy
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/linux/kde-shortcuts.md
  title: KDE 对标 macOS：快捷键变更清单（重写前全文）
- resource: "conversation://codex/01a1576a-cd11-74c2-9154-46090a933c14"
  title: "KDE 对标 macOS：快捷键变更清单 · clipboard-panel-shortcut"
- resource: "conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73"
  title: "KDE 对标 macOS：快捷键变更清单 · owner"
- resource: "https://github.com/RedBearAK/toshy"
  title: "KDE 对标 macOS：快捷键变更清单 · toshy"
- resource: "https://support.apple.com/en-us/102650"
  title: "KDE 对标 macOS：快捷键变更清单 · apple"
---

# KDE 对标 macOS：快捷键变更清单

少坤要求在不升级系统的前提下统一 Mac 操作习惯，冲突时优先 Mac。安装时 Toshy、Latte 和 Touchégg 已设登录自启。以下用左侧键帽表示，⌘ 是 Alt，⌥ 是 Win，⌃ 是 Ctrl，⇧ 是 Shift。Toshy 按应用转换按键，设置界面仍可能显示 Linux 原组合。保留这些底层绑定，映射才能生效。

### 最容易按错的组合

| 动作 | 原操作 | 改造后 |
|---|---|---|
| 复制、粘贴 | Ctrl+C/V | ⌘C/V，终端也用这组 |
| 按词移动 | Ctrl+←/→ | ⌥←/→ |
| 切桌面、总览、当前应用概览 | Win+Ctrl+方向键、Win+W、Ctrl+F7 | ⌃←/→、⌃↑、⌃↓ |
| 显示桌面、锁屏 | Win+D、Win+L | ⌘F3、⌃⌘Q |
| 真全屏 | 未绑定 | ⌃⌘F |
| Dolphin 重命名、打开 | F2、Enter | Enter、⌘↓ |

⌘Space 打开 KRunner，⌘Tab 切应用，⌘加反引号切同应用窗口。⌘H 近似为最小化当前窗口，⌘Q 在部分应用只关窗口。原 Alt+F3 窗口菜单可从标题栏右键打开。Latte 新增的 27 项冲突绑定已清除，⌥⌘D 呼出 Dock。

普通 GUI 的左 Ctrl+V 经 Toshy 发出 Meta+V，改接顶栏 Clipboard 预览面板，图片缩略图已验证，历史沿用原数据。终端 Ctrl+V 仍归终端。⌃Space 切英文键盘与雾凇，移除了 Fcitx 外层单按左 Shift 的触发，保留 Rime 内部 `commit_code`。

⇧⌘3 截全屏，⇧⌘4 框选松手完成，接 Space 可点选窗口，Esc 取消。默认存到 `~/Desktop/`，加 ⌃ 只复制。⇧⌘5 只打开 Spectacle。三种截图的保存与复制、KWrite 中英文切换、真全屏和桌面切换均已实测。终端中断只核对了键码，右侧修饰键及应用专属规则未逐项验证。

启动“恢复普通键位”可暂停 Toshy，右键入口可重新启用，下次登录自动启用。完整备份在 `~/.local/share/lifekernel/backups/kde-macos-full.IlU5hL`，恢复旧配置会覆盖后续剪贴板等调整。

延伸阅读　[ThinkPad KDE 外观与交互配置](/semantic/entities/infrastructure/thinkpad/desktop-appearance.md)

[《KDE 对标 macOS：快捷键变更清单》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/linux/kde-shortcuts.md)
