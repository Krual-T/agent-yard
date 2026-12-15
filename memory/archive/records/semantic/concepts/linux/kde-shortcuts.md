---
type: Configuration Record
title: KDE 对标 macOS：快捷键变更清单
description: 记录 Toshy 的 Alt=Command、Win=Option 映射、原快捷键、冲突处理与回退入口；当前运行状态见 ThinkPad 桌面记录
tags: [kde, macos, shortcuts, toshy]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:20:18+08:00"
sources:
  - id: switcher-and-apple-menu-validation
    resource: command://local/2026-10-20-kde-switcher-and-apple-menu-validation
    author: system:local
  - id: clipboard-panel-shortcut
    resource: conversation://codex/01a1576a-cd11-74c2-9154-46090a933c14
    author: human:tang-shaokun
  - id: clipboard-panel-validation
    resource: command://local/2026-10-20-clipboard-panel-shortcut
    author: system:local
  - id: screenshot-workflow-validation
    resource: command://local/2026-10-20-kde-ui-borders-dock-and-screenshot-release-validation
    author: system:local
  - id: owner
    resource: conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73
    author: human:tang-shaokun
  - id: original-settings
    resource: command://local/2026-10-20-kde-macos-shortcuts-backup
    author: system:local
  - id: toshy
    resource: https://github.com/RedBearAK/toshy
  - id: apple
    resource: https://support.apple.com/en-us/102650
---

# KDE 对标 macOS：快捷键变更清单

本文保存已安装的 Mac 映射配置与安装时的验收结果。**配置是否正在生效，以[桌面记录的最新排查](/semantic/entities/infrastructure/thinkpad/desktop-appearance.md#键位恢复为-linux-原生)为准。** 用户完成系统认证后，Toshy、Latte、Touchégg 已设置登录自启；下表记录配置，“已配置”与“逐键实测”分开说明。桌面组件及版本见[桌面记录](/semantic/entities/infrastructure/thinkpad/desktop-appearance.md#全面对标的执行状态)。

本人要求“全部对标，快捷方式也对标；如果有冲突，采用 Mac 的，然后把被修改的原快捷方式列个清单”。范围包括系统交互、浏览器、文件管理和终端；不升级系统。[本轮授权](conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73)

## 键帽与 Mac 名称

采用 Toshy 对 Windows 键盘的标准物理位置映射。表中默认使用左侧修饰键：

| Mac 名称 | 这台 ThinkPad 上实际按的键 | 原来的含义 |
| --- | --- | --- |
| ⌘ Command | **Alt**，紧邻空格 | Alt |
| ⌥ Option | **Win** | KDE Meta / Super |
| ⌃ Control | **Ctrl** | Linux Ctrl |
| ⇧ Shift | **Shift** | Shift |

Ctrl 的底层键码由应用上下文决定：普通 GUI 中用于 Mac Control 行为，终端中保留真正的 Ctrl。这样终端 Ctrl+C 仍可中断命令，复制改用 ⌘C。本轮按左侧修饰键验收；右侧修饰键还受 Toshy 多语言选项影响，未逐项验收。

Toshy 向应用发送 Linux 原生组合；多数应用内的设置界面仍会显示 `Ctrl+C` 等原名称。这不表示物理按键没有改变。不会全局把所有应用内部快捷键逐一改写。[Toshy 上游](https://github.com/RedBearAK/toshy)

## 系统动作对照

| 功能 | 原物理快捷键 | Mac 新快捷键 | 实际键帽／处理 |
| --- | --- | --- | --- |
| 搜索、启动应用 | Alt+Space / Alt+F2 | ⌘Space | Alt+Space；继续用 KRunner |
| 切换应用 | Alt+Tab | ⌘Tab | Alt+Tab；MediumRoundedLight 圆角横排图标，每个应用一个入口 |
| 反向切换应用 | Alt+Shift+Tab | ⇧⌘Tab | Alt+Shift+Tab |
| 切换同应用窗口 | Alt+反引号 | ⌘反引号 | Alt+反引号；移到缩略图备用切换器 |
| 反向切同应用窗口 | Alt+Shift+反引号 | ⇧⌘反引号 | Alt+Shift+反引号 |
| 桌面概览 | Win+W | ⌃↑ | Ctrl+↑；KWin Overview |
| 当前应用窗口概览 | Ctrl+F7 | ⌃↓ | Ctrl+↓；KWin Exposé |
| 左／右虚拟桌面 | Win+Ctrl+←/→ | ⌃←/→ | Ctrl+←/→；三块横排桌面 |
| 显示桌面 | Win+D | ⌘F3 | Alt+F3；原 Alt+F3 窗口操作菜单让出此组合，可从标题栏右键打开 |
| 最小化窗口 | Win+PageDown | ⌘M | Alt+M |
| 隐藏当前应用 | 无独立应用级动作 | ⌘H | Alt+H；当前方案近似为最小化当前窗口 |
| 真正全屏 | 未绑定 | ⌃⌘F | Ctrl+Alt+F；新增 KWin 底层 Ctrl+Win+F，覆盖 Toshy 默认“最大化”近似 |
| 关闭窗口／退出 | Alt+F4、应用 Ctrl+Q | ⌘Q | Alt+Q；具体按应用规则，部分应用只是关窗口 |
| 关闭标签页／窗口 | Ctrl+W | ⌘W | Alt+W；依应用默认行为 |
| 锁屏 | Win+L | ⌃⌘Q | Ctrl+Alt+Q |
| 退出会话确认 | Ctrl+Alt+Delete | ⇧⌘Q | Shift+Alt+Q；保留确认界面 |
| 处理卡住的应用 | Ctrl+Esc 的系统活动窗口 | ⌥⌘Esc | Win+Alt+Esc；打开进程窗口，用户再选择结束对象 |
| Emoji | Win+. | ⌃⌘Space | Ctrl+Alt+Space |
| 剪贴板历史 | Win+V 传统菜单 | 本机扩展 ⌃V | 普通 GUI 中左 Ctrl+V；打开顶栏已有的 Clipboard 预览面板，支持图片缩略图；不是 macOS 标准组合 |
| 输入法中英文切换 | Ctrl+Space；Fcitx 单独左 Shift | ⌃Space | Ctrl+Space；对接 Fcitx，补回英文键盘入口，保留雾凇 |
| 输入法反向切换 | 未设置输入法反向枚举 | ⇧⌃Space | Shift+Ctrl+Space；已补 Fcitx 反向枚举 |
| 全屏截图 | Shift+Print | ⇧⌘3 | Shift+Alt+3；Spectacle |
| 区域截图 | Win+Shift+Print | ⇧⌘4 | Shift+Alt+4；复用 Toshy 的截图检测模块 |
| 窗口截图 | Win+Print / Win+Ctrl+Print | ⇧⌘4 后按 Space | 再点击目标窗口；已实测 |
| 截图控制界面 | Print | ⇧⌘5 | Shift+Alt+5；只打开工具，不先截图；当前 Spectacle 不等于 macOS 录屏控制台 |
| 截图到剪贴板 | 应用内设置／操作 | 上述截图组合再加 ⌃ | 全屏／区域／窗口均已实测，使用 Spectacle 的复制参数 |
| 打开文件搜索入口 | Win+E 打开 Dolphin | ⌥⌘Space | Win+Alt+Space；打开 Dolphin，近似 Finder 搜索入口 |
| 呼出 Dock | 新装 Latte 原默认 Win+反引号 | ⌥⌘D | Win+Alt+D；呼出 Latte，**不等同于切换自动隐藏设置** |
| 全屏应用列表 | 原 Meta 单键／Alt+F1 打开 Kickoff | Dock 首个应用列表图标、四指收拢 | 原生 Application Dashboard 已移到 Latte；Meta 单键菜单禁用，底层 Alt+F1 不变 |

Mac 侧的命名与目标动作参照 [Apple 快捷键说明](https://support.apple.com/en-us/102650)。新增映射只补上当前 KDE/Fcitx 与上游默认不一致的部分；应用切换脚本来自 Toshy 内置的 Application Switcher。

截图默认保存到 `~/Desktop/`；加 Control 的版本只复制图片。**区域框选后松手即可完成**，Escape 取消；选区显示放大镜，不保留上次选区。后台保存／复制恢复原生通知，⇧⌘5 只打开工具，方便继续截图或编辑。复用 Toshy 的 4→Space 模式切换；既有区域分支命令覆盖修复保留，修复范围与升级注意见本机备份 README。

2026-10-20 后续调整没有新增快捷键冲突，改变的是原组合的完成流程：框选从“松手后按 Enter”改为“松手完成”；⇧⌘5 从调用 Print 改为直接启动 `spectacle -g -l`；6 个后台保存／复制命令移除 `-n`，恢复原生通知。

2026-10-20 12:12，用户同意将剪贴板历史的键盘入口统一到顶栏预览面板。原 Ctrl+V 经过 Toshy 输出 Meta+V，触发 Klipper 传统菜单；该菜单将图片作为菜单图标绘制，会受当前隐藏菜单图标的主题设置影响。现已通过 KDE 原生接口清空 `show-on-mouse-pos` 的活动绑定，将 Meta+V 绑定到容器 8、组件 13 的 `org.kde.plasma.clipboard`。运行态与持久配置一致，调用新动作后确认顶栏面板显示图片缩略图。两种入口共享同一份历史，没有清空或迁移记录，也没有重启桌面。终端 Ctrl+V 仍由终端处理；Alt+V 仍是粘贴。[授权](conversation://codex/01a1576a-cd11-74c2-9154-46090a933c14)、[验证](command://local/2026-10-20-clipboard-panel-shortcut)

单项备份与回退脚本在 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-clipboard-panel.XdkQVr`。脚本只恢复这两个绑定，已通过语法检查，未执行回退。

## 应用内常用快捷键

| 功能／应用 | 原 Linux 操作 | Mac 新操作（⌘=Alt，⌥=Win） |
| --- | --- | --- |
| 复制、剪切、粘贴、全选 | Ctrl+C/X/V/A | ⌘C/X/V/A |
| 撤销、重做 | Ctrl+Z、Ctrl+Shift+Z 或 Ctrl+Y | ⌘Z、⇧⌘Z；按应用规则 |
| 保存、打开、打印、查找 | Ctrl+S/O/P/F | ⌘S/O/P/F |
| 新标签页、恢复关闭标签页 | Ctrl+T、Ctrl+Shift+T | ⌘T、⇧⌘T |
| 新窗口、隐私窗口 | Ctrl+N、Ctrl+Shift+N | ⌘N、⇧⌘N；浏览器上下文 |
| 浏览器地址栏、刷新 | Ctrl+L、Ctrl+R | ⌘L、⌘R |
| 浏览器前进／后退 | Alt+→/← | ⌘]/[ |
| 上一个／下一个标签页 | Ctrl+PageUp/PageDown | ⇧⌘[/] |
| 选择第 1—9 个标签页 | Ctrl+1…9 | ⌘1…9；浏览器上下文 |
| 开发者工具 | Ctrl+Shift+I | ⌥⌘I |
| 行首／行尾 | Home/End | ⌘←/→ |
| 文档开头／结尾 | Ctrl+Home/End | ⌘↑/↓ |
| 按词移动、扩展选区 | Ctrl+←/→，再加 Shift | ⌥←/→，再加 ⇧ |
| 删除前一个单词 | Ctrl+Backspace | ⌥Backspace |
| 删除到行首 | 应用各异 | ⌘Backspace；依应用规则 |
| 应用偏好设置 | 各应用菜单／组合 | ⌘,；上游支持的应用可用 |
| 终端复制／粘贴 | Ctrl+Shift+C/V | ⌘C/V |
| 终端中断命令 | Ctrl+C | ⌃C，物理 Ctrl+C 保持 |
| Dolphin 重命名 | F2 | Enter；由上游 Finder 模式处理 |
| Dolphin 打开所选项 | Enter | ⌘↓ |
| Dolphin 上一级目录 | Alt+↑ | ⌘↑ |
| Dolphin 新建目录 | F10（KF5） | ⇧⌘N |
| Dolphin 移到回收站 | Delete | ⌘Backspace |
| Dolphin 图标／详细列表／紧凑视图 | Ctrl+1/3/2 | ⌘1/2/3；第三项不等于 Finder 分栏 |
| Dolphin 显示隐藏文件 | Alt+. | ⇧⌘.；复用文件管理器映射 |

这些是已启用的上游规则和本机默认的对照，不代表每个应用都已逐条验收。应用专属规则可能覆盖通用规则；主要实测范围见下文。

## 冲突与被让出的原操作

1. **原 Win 键不再作为 KDE Meta 使用**：Win+E、Win+L、Win+D、Win+W、Win+数字等旧肌肉记忆会改变。常用动作已在上表给出 Mac 入口；KDE 专有的活动切换、桌面网格、按任务栏位置启动等，不另占用 Mac 的主组合，仍可通过界面或 KRunner 操作。
2. **原 GUI Ctrl 组合不继续当复制粘贴入口**：统一使用 ⌘；Ctrl 保留 Mac Control 编辑行为、系统概览和终端控制。浏览器 Alt+←/→ 改为 ⌘[/]，Alt+F4 改为 ⌘Q。
3. **Ctrl+方向键优先切桌面／概览**：原 Linux 的按词移动改用 ⌥方向键，IDE 的同键操作也让给 Mac 系统动作。
4. **⌘H 与 ⌘M 优先窗口管理**：原 Ctrl+H 查找替换或浏览器历史、Ctrl+M 等功能不在这两个 Mac 组合上触发；按上游各应用规则改用相应 Mac 组合或应用菜单。
5. **⌃⌘F 优先全屏**：覆盖 Toshy KDE 默认的“最大化”映射，避免把两个不同状态混为一谈。
6. **⌃Space 优先 Fcitx**：覆盖 Toshy 默认的 KDE 键盘布局切换；应用补全的同键会让出。原 Fcitx 的 Win+Space 分组键不再作为主要入口。已移除 Fcitx 外层的单独左 Shift 触发；雾凇内部 `Shift_L: commit_code` 属于 Rime 方案，仍保留，不能把两层设置混为一谈。
7. **保留 Linux 默认绑定作为映射目的地**：不因物理键位改变就批量清空 `kglobalshortcutsrc`，否则 Toshy 发出的事件会失效。清单记录的是用户实际按键的变化。
8. **清理 Latte 新增冲突**：安装时添加的 27 项有效绑定已取消，包括 Meta+Z/X/C/B/N/M/逗号、Meta+Ctrl+数字及字母、Meta+A 设置、Meta+反引号呼出。它们会抢占 Toshy 映射后的 Control 组合。Dock 点击、固定应用及 ⌥⌘D 入口保留。

## 直接修改的配置项

| 配置对象 | 修改前 | 修改后 |
| --- | --- | --- |
| KWin 真全屏 | `Window Fullscreen` 无绑定 | 底层 `Meta+Ctrl+F`，由 ⌃⌘F 触发 |
| 当前应用窗口切换 | `Alt+反引号`、`Alt+~` 绑定主切换器 | 迁到同名 Alternative 动作；主切换器两项禁用，备用界面用缩略图网格 |
| KWin Meta 单键 | 打开应用菜单 | 实施时禁用，避免单独 Control／Option 被解释成菜单操作；后续状态见[桌面记录](/semantic/entities/infrastructure/thinkpad/desktop-appearance.md#键位恢复为-linux-原生) |
| 剪贴板历史入口 | `show-on-mouse-pos=Meta+V`；顶栏组件无全局绑定 | 旧动作清空，`activate widget 13=Meta+V`；组件 `[Shortcuts] global=Meta+V` |
| Fcitx `AltTriggerKeys` | `Shift_L` | 清空；仅影响 Fcitx 外层 |
| Fcitx `EnumerateBackwardKeys` | 空 | `Control+Shift+space` |
| Fcitx 输入列表 | 实施时仅有 `rime` | `keyboard-us`＋`rime`；恢复真实中英文切换，雾凇方案和词库不变 |
| Latte 全局快捷键 | 新装后有 27 项有效默认绑定 | 清空这些冲突绑定；Toshy 直接调用其“呼出 Dock”动作 |
| Plasma 应用菜单 | Kickoff，Meta／Alt+F1；第一版改为顶栏 Dashboard | 顶栏现为 Kpple 系统菜单；Dashboard 移到 Dock，Alt+F1 从 plasmashell 的 `activate widget 24` 迁到 lattedock 的 `activate widget 3`，四指收拢不变 |
| KWin 主切换器外观 | `TabBox/LayoutName=big_icons` | `MediumRoundedLight`；应用分组、Alt+Tab 和 Alt+Shift+Tab 绑定不变 |

`kglobalshortcutsrc` 中其他空值由 KDE 从空字符串规范化为 `none`，不算新增或取消动作。应用内部仍保存原生 Linux 快捷键，由 Toshy 转换物理按键。

## 已通过的实测

- 用临时 evdev 键盘发出物理组合，经过 Toshy 后核对普通 GUI 的 ⌘C/V、⌥方向键、⌘行首；终端上下文的 ⌘C/V 输出 Ctrl+Shift+C/V，Ctrl+C 保留。终端部分使用 Ghostty 窗口类别的独立探针，未执行真实终端中断命令。
- 在真实 KWrite 临时文档中完成复制、粘贴，⌃Space 切至雾凇，输入并提交“你好”，再切回英文输入 `nihao`；候选皮肤已截图核对。
- 真全屏切换、左右切桌面已实测；桌面配置为 3 个。⌘Space 打开 KRunner；⌘Tab 新的 MediumRoundedLight 面板已通过物理事件与截图核对。
- 全屏、区域、窗口截图分别保存文件与复制图片，图片尺寸与目的地验证通过。区域截图复测确认是裁剪图，而非整屏。
- 后续流程复测：物理 Alt+Shift+4 松手保存的选区、Ctrl+Alt+Shift+4 松手复制的选区均与实际起止坐标吻合；复制未同时保存文件。Alt+Shift+5 只打开工具，未保存截图。
- Latte 自动隐藏、悬停放大与原生呼出动作已检查；底部不预留工作区。
- 后续菜单调整：苹果图标鼠标点击展开中文 Kpple Menu；Latte 原生应用列表入口和 `activate widget 3` 均打开 Dashboard。此次没有新增用户快捷键；菜单内部动作和切换器反向切换未逐项实测。

锁屏、退出会话和结束进程不为测试而实际触发。反向输入枚举、各应用专属快捷键及实体手势尚未逐项实测；手势配置解析和服务连接已通过。

## 回退与边界

在应用菜单中搜索并启动 **“恢复普通键位”**，即可暂停 Toshy，在本次登录期间恢复 Linux 原生键位；右键该入口可重新启用 Mac 键位，下次登录也会自动启用。外观保持当前设置。

原始配置：`/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-macos-full.IlU5hL`。其中保存原 `kglobalshortcutsrc`、`kwinrc`、Fcitx 配置及面板配置；`final-config/` 是完成后的副本。完整恢复说明和脚本见该目录 `README.md`、`restore.sh`；已通过 Bash 语法检查，未执行回退。

后续切换器与菜单的单项备份、回退说明见[桌面记录](/semantic/entities/infrastructure/thinkpad/desktop-appearance.md#应用切换器与苹果菜单细化)；不要用旧的整份快捷键配置覆盖后续剪贴板等调整。

已知边界：Linux 的应用退出和应用级隐藏、无窗口应用驻留、Quick Look、Finder 分栏、全屏独占一个 Space、逐帧跟手动画，不能仅靠主题和快捷键做到完全一致。远程桌面／虚拟机默认由 Toshy 上游排除，以免对远端重复映射。硬件 Fn／亮度／音量键按本机硬件保留；不新增强制关机、无确认删除等操作来凑“全部”。
