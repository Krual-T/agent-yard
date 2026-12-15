---
type: Research
title: KDE 5.27 对标 macOS：社区组合与本机取舍
description: 复用 WhiteSur、Latte、Candlelight、MediumRoundedLight 和 Kpple Menu，记录 macOS 对标取舍与 Plasma 5 兼容边界
tags: [kde, plasma, macos, whitesur, latte, fcitx5, desktop]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:15+08:00"
sources:
  - id: medium-rounded-light
    resource: https://store.kde.org/p/1304239
    author: adhe
  - id: aqua-medium-icons
    resource: https://github.com/adhec/aquamediumicons
    author: adhe
  - id: kpple-menu
    resource: https://github.com/kppleos/org.kpple.kppleMenu
    author: Kpple
  - id: owner-request
    resource: conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73
    author: human:tang-shaokun
  - id: local-readonly
    resource: command://local/2026-10-20-kde-macos-components-and-shortcuts
    author: system:local
  - id: community-latte
    resource: https://www.reddit.com/r/unixporn/comments/1652kfu/plasma_first_rice_any_thoughts/
  - id: community-plasma6
    resource: https://www.reddit.com/r/unixporn/comments/1oqplsh/kde_yet_another_macos_rice/
  - id: whitesur-layout
    resource: https://github.com/vinceliuice/WhiteSur-kde/blob/2022-05-01/latte-dock/WhiteSur.layout.latte
  - id: latte
    resource: https://github.com/KDE/latte-dock/blob/master/README.md
  - id: candlelight
    resource: https://github.com/thep0y/fcitx5-themes-candlelight
  - id: switcher
    resource: https://docs.kde.org/stable_kf6/en/kwin/kcontrol/kwintabbox/
  - id: touchegg
    resource: https://github.com/JoseExposito/touchegg
---

# KDE 5.27 对标 macOS：社区组合与本机取舍

2026-10-20 调研。用户要求先看别人怎么做、如何对标，再复用现成方案。本文保存社区方案与取舍依据；随后本人已授权全面实施，并要求快捷键冲突优先 Mac。实际安装、验证和回退状态统一见[ThinkPad KDE 桌面记录](/semantic/entities/infrastructure/thinkpad/desktop-appearance.md#全面对标的执行状态)，按键对照见[快捷键变更清单](/semantic/concepts/linux/kde-shortcuts.md)。

**已按 WhiteSur 浅色体系落地，重点补齐 Dock 行为、输入法和窗口切换。** 调研时的原生面板已能居中、自动隐藏，但没有 Latte 的悬停放大；后续已用现成 Latte 布局接替，并安装 Toshy、Touchégg。下面保留社区选型依据；完整配置、实测与限制以上述桌面记录为准。

## 社区案例实际用了什么

| 案例 | 作者公开的组合 | 对本机有用的部分 |
| --- | --- | --- |
| [2023 年 unixporn 案例](https://www.reddit.com/r/unixporn/comments/1652kfu/plasma_first_rice_any_thoughts/) | WhiteSur-dark＋Latte Dock＋mcOS BS layout；评论建议进一步使用 Kvantum、左侧窗口按钮、较薄顶栏和 Global Menu | 复用整套主题与专用 Dock 布局；不要把截图中的 Dock 效果全归功于主题 |
| [Plasma 6.5.1 案例](https://www.reddit.com/r/unixporn/comments/1oqplsh/kde_yet_another_macos_rice/) | WhiteSur＋Kvantum＋WhiteSur 图标＋Inter；顶栏除 PlasMusic 外使用原生组件，调整顺序、留白和托盘显示；Firefox 另用 GWfox | 可借鉴统一字体、精简托盘和顶栏排列；作者明确使用 Plasma 6.5.1，插件和配置不能直接当成 5.27 安装清单 |

这些是可追查的作者自述，不是社区使用率统计。两例共同体现的做法是：先统一主题、图标和字体，再处理面板比例，最后补应用与交互。不同应用的自绘界面需要各自支持，安装一个全局主题并不意味着所有窗口自动一致。

## Dock：复用现成布局，试运行后接替原生面板

原生面板可以承担日常任务栏；针对 macOS 式悬停放大，选择 **Latte＋WhiteSur 自带布局**。Latte 官方提供抛物线放大，文档要求 Plasma ≥5.24、Qt 5.15 和 KF5，与本机版本体系一致。本机已安装 APT 的 `latte-dock 0.10.9-1build2`，短时运行及工作区验证通过，长期稳定性仍待使用观察。[Latte 官方说明](https://github.com/KDE/latte-dock/blob/master/README.md)

WhiteSur 已下载的 `2022-05-01` 标签内有 `latte-dock/WhiteSur.layout.latte`：使用 48 像素图标、较小边缘间距、悬停缩放和点状运行标记。它比自行改主题 SVG、写 QML 模拟 Dock 更直接。导入时只需把作者原有启动项换成本机有效应用，避免出现 Atom、Pamac 等不存在的图标。[原版布局文件](https://github.com/vinceliuice/WhiteSur-kde/blob/2022-05-01/latte-dock/WhiteSur.layout.latte)

| 路线 | 获得什么 | 本机判断 |
| --- | --- | --- |
| 原生面板 | KDE 原生任务管理、居中、浮动、自动隐藏 | 配置已备份，保留为回退；不期待只调面板尺寸就获得抛物线放大 |
| Latte＋WhiteSur 布局 | 专用 Dock、悬停放大、运行标记与布局导入 | 已接替底部面板，使用自动隐藏；48px 图标、1.5 倍放大，不预留底部工作区 |
| 新版 Plasma 6 Dock 插件 | 部分项目提供放大、文件夹栈等功能 | 例如 [macOS Dock Plasmoid](https://github.com/DomiLuebben/macOS-Dock-Plasmoid-Plasma-6) 明确面向 Plasma 6；不列入当前 5.27 的安装方案 |

维护边界需要准确表达：原主维护者于 2022-07-25 宣布退出。2026-10-20 读取官方 GitHub 镜像最近提交，仍能看到 2026-09 的翻译／文档同步，所以不能说此后完全没有提交；这些同步也不能证明功能维护与兼容性保障充分。这个事实支持“保留回退、先试运行”，不支持承诺稳定，也不支持仅因旧版本就断定不可用。[原作者说明](https://psifidotos.blogspot.com/2022/07/latte-dock-farewell.html) · [2026-09-08 同步提交](https://github.com/KDE/latte-dock/commit/926696056f3be842df5a0a2a74b004282aca80bb)

## 外观与操作的对应关系

下面的设置数值是针对本机 1080p 屏幕的建议，不是社区统一标准；软件是否已应用以桌面记录为准。

| macOS 目标 | 可复用的 KDE / Linux 方案 | 本机建议与边界 |
| --- | --- | --- |
| 窗口、控件、图标、红黄绿按钮 | WhiteSur KDE＋Kvantum＋WhiteSur GTK＋配套图标 | 基础已经安装，继续使用同一浅色体系；后续只处理实际不一致的应用 |
| 薄顶栏与全局菜单 | 原生应用菜单、Global Menu、弹性空白、托盘和时钟 | 保留目前 32 像素顶栏；精简常驻托盘，统一间距。菜单显示取决于具体应用的支持 |
| 输入法候选框 | **Candlelight 的 `macOS-light`** | 作者在 Fcitx5-Rime 上测试，正好对应本机；保留 Rime／雾凇，只换外观。SVG 异常时有同款 PNG 版 |
| 鼠标指针 | 已装 WhiteSur-cursors | 继续用配套指针；1080p 可从 24 像素试起，需要更易看清再用 32。无需重复换整套主题 |
| Cmd+Tab 的圆角图标横排 | 社区 **MediumRoundedLight** 切换器 | 首版使用 KDE Big Icons；本人反馈不够像 Mac 后，改用兼容 Plasma 5 的现成组件，保留应用分组并细化灰色选中块 |
| 左上角苹果系统菜单 | 社区 **Kpple Menu** | 本机已安装 Plasma 5 版并中文化，电源操作接 KDE 确认窗口；全屏应用列表移至 Dock |
| 按应用切换，再切应用内窗口 | 任务切换器的“每个应用仅一个窗口”＋当前应用窗口快捷键 | 主切换器按最近使用排序；本机已有 `Alt+Tab` 与 Alt＋反引号。KDE 仍以窗口为基础，不能完全复制无窗口应用的 macOS 行为 |
| Mission Control / Exposé | KWin Overview、窗口概览、桌面网格与屏幕边缘动作 | 本机已有相应特效，快捷键为 `Meta+W`、`Ctrl+F9/F10`、`Meta+F8`；可优先用 Overview 与左上热角，避免底边与 Dock 争用 |
| Spotlight | 原生 KRunner | 本机已经绑定 `Alt+Space`，适合直接复用应用搜索、计算、窗口定位等能力；不必先再装一个启动器 |
| Launchpad 类全屏应用入口 | 原生 Application Dashboard | 继续复用系统组件，现放在 Dock 首位；四指收拢入口保留 |
| 触控板多指操作 | **Touchégg 2.x＋Touché** | 官方支持 X11，可将手势映射到切桌面、显示桌面或快捷键；本机源里只有 1.1.1，不能照新版教程直接安装旧包。实际指势支持与手感待测 |
| Finder 的浏览与预览 | Dolphin 的位置侧栏、图标视图、缩略图、信息面板 | 优先整理现有界面；信息面板提供较大预览，但它不是空格弹出的 Quick Look。本轮未确认适合当前版本、成熟且即装即用的完整替代，不为此自行写桥接 |
| 字体、透明和动画 | Inter（可选）＋现有中文字体；KWin Blur、Magic Lamp 等 | 借鉴案例中的统一字体；透明、阴影与动画按可读性适度启用。本机已发现相应特效，不额外叠加圆角／模糊插件 |

组件依据：[Candlelight 原作者](https://github.com/thep0y/fcitx5-themes-candlelight) · [KDE 5.27 Big Icons 源码](https://github.com/KDE/kdeplasma-addons/tree/Plasma/5.27/windowswitchers/big_icons) · [KDE 任务切换器手册（正文修订版本 5.27）](https://docs.kde.org/stable_kf6/en/kwin/kcontrol/kwintabbox/) · [Overview 与 KRunner 官方说明](https://kde.org/announcements/plasma/5/5.24.0/) · [原生启动器选择](https://userbase.kde.org/Plasma_application_launchers) · [Touchégg 官方说明](https://github.com/JoseExposito/touchegg) · [Dolphin 面板手册](https://docs.kde.org/stable_kf6/en/dolphin/dolphin/panels.html)

后续切换器与菜单选型：2026-10-20 检查 [MediumRoundedLight](https://store.kde.org/p/1304239) 安装包仍采用 Plasma 5 的 `KWin.Switcher`；同作者 [Aqua Medium Icons](https://github.com/adhec/aquamediumicons) 当前源码使用 Plasma 6 的 `KWin.TabBoxSwitcher`、KWin 3.0 和 KSvg，未直接安装到本机。[Kpple Menu](https://github.com/kppleos/org.kpple.kppleMenu) 采用现成的苹果菜单结构，本机仅做中文标签、隐藏无效商店入口与命令适配。实际安装、视觉验证及局限见[桌面记录](/semantic/entities/infrastructure/thinkpad/desktop-appearance.md#应用切换器与苹果菜单细化)。

## 两个容易照搬错的操作

**Alt+Tab 要同时对齐显示和分组。** macOS 的 Command+Tab 切换应用，Command＋反引号切换当前应用的窗口。KDE 换成大图标只是外观变化，还需要勾选“每个应用仅一个窗口”，才能接近这个工作流。它选取应用最近激活的窗口，并没有改变 Linux 应用的退出、隐藏或后台运行机制。[Apple 官方行为](https://support.apple.com/en-nz/guide/mac-help/mchlb7beb9af/mac) · [KDE 官方选项](https://docs.kde.org/stable_kf6/en/kwin/kcontrol/kwintabbox/)

**输入法和启动器需要统一处理。** 初查时 Fcitx 的 `Super+space` 用于输入法分组，`Control+space` 用于触发。本人后续明确要求冲突优先 Mac，因此采用 [Toshy](https://github.com/RedBearAK/toshy) 的应用上下文映射：物理 Alt 当 Command、Win 当 Option，Command+Space 发给 KRunner 的 Alt+Space，Control+Space 单独对接 Fcitx。终端 Ctrl+C 保留中断。当前已启用，并补回 Fcitx 英文键盘入口，实际中文输入与切换通过；详见快捷键清单。

手势也要区分“触发动作”和“动画逐帧跟手”：Touchégg 可以发出 KWin 快捷键、触发切桌面等动作，但不能据此承诺达到 macOS 原生 Mission Control 的跟手效果。官方另明确不通过 Touchégg 提供浏览器双指前进／后退；不把三四指工作区操作与浏览器手势混为一谈。[Touchégg FAQ](https://github.com/JoseExposito/touchegg#faq)

## 初次实施顺序

1. **先补低成本且确定匹配的部分**：Candlelight 输入法皮肤、Big Icons 与按应用分组、Overview／热角；降低顶栏视觉密度。后续 Big Icons 已由 MediumRoundedLight 接替。
2. **单独试 Dock**：导入 WhiteSur 现成 Latte 布局，替换为本机启动项。运行稳定且视觉满意后再接替当前原生底部面板；已有原生配置与备份可用于回退。
3. **最后做手势与单个应用**：选择适配 Ubuntu 24.04 的 Touchégg 2.x 发布包，再检查本机触控板表现。浏览器、Qt 6、沙箱应用等按实际差异处理，不照抄 Plasma 6 教程或整包导入他人的系统配置。

上述安装已完成。Latte 长期稳定性、实体触控板手感和应用自绘界面覆盖仍有边界；不能仅据主题截图或一次启动宣称完全等同 macOS。
