---
type: Diagnostic Record
title: ThinkPad KDE 桌面迁移与美化
description: Plasma 5.27 的 Mac 风格配置与回退；圆角应用切换器、中文苹果菜单已启用，Chrome 与 VS Code 红黄绿已验证，Codex 待重开验收
tags: [infrastructure, thinkpad, kde, plasma, chrome, fcitx5, hhu]
status: draft
generated:
  by: agent:jarvis
  at: 2026-10-26T19:23:16+08:00
sources:
  - id: hhu-self-session-enable-approval
    resource: conversation://codex/01a177c0-64c2-7422-8ccd-b70a285125e4
    author: human:tang-shaokun
  - id: hhu-self-session-recovery-inspection
    resource: command://local/2026-10-26-hhu-mac-and-session-readonly-inspection
    author: system:local
  - id: hhu-device-limit-faq
    resource: https://hhic.hhu.edu.cn/cjwt/list.htm
    author: 河海大学网络安全与信息化办公室
  - id: toshy-session-recovery-diagnosis
    resource: command://local/2026-10-24-toshy-session-monitor-failed-recovery-diagnosis
    author: system:local
  - id: keyboard-regression-owner-feedback
    resource: conversation://codex/01a16987-2e99-7f31-81a8-fb974158fa20
    author: human:tang-shaokun
  - id: hhu-robustness-review
    resource: conversation://codex/01a15c03-6c0b-7582-991f-7ab986c048cb
    author: agent:jarvis
  - id: hhu-current-auth-interface
    resource: http://10.96.0.155:8080/eportal/interface/index_files/js/AuthInterFace.js
    author: 河海大学校园网登录页面
  - id: hhu-current-login-client
    resource: http://10.96.0.155:8080/eportal/interface/index_files/pc/login_bch.js
    author: 河海大学校园网登录页面
  - id: hhu-trigger-recovery-approval
    resource: conversation://codex/01a15c03-6c0b-7582-991f-7ab986c048cb
    author: human:tang-shaokun
  - id: hhu-trigger-recovery-installation
    resource: command://local/2026-10-21-hhu-login-installation-and-runtime-verification
    author: system:local
  - id: hhu-trigger-recovery-candidate
    resource: conversation://codex/01a15c03-6c0b-7582-991f-7ab986c048cb
    author: agent:jarvis
  - id: switcher-and-apple-menu-validation
    resource: command://local/2026-10-20-kde-switcher-and-apple-menu-validation
    author: system:local
  - id: medium-rounded-light
    resource: https://store.kde.org/p/1304239
    author: adhe
  - id: kpple-menu
    resource: https://github.com/kppleos/org.kpple.kppleMenu
    author: Kpple
  - id: vscode-traffic-lights-installation
    resource: command://local/2026-10-20-vscode-traffic-lights-installation
    author: system:local
  - id: unified-titlebar-installation
    resource: command://local/2026-10-20-codex-unified-titlebar-installation
    author: system:local
  - id: chrome-gtk-reopen-confirmation
    resource: conversation://codex/01a1570a-03a2-7842-aafb-ed6229eab7e8
    author: human:tang-shaokun
  - id: typing-latency-owner-feedback
    resource: conversation://codex/01a1578c-e1cf-7000-b012-3665396e7c5f
    author: human:tang-shaokun
  - id: typing-latency-validation
    resource: command://local/2026-10-20-fcitx-rime-latency-and-kwin-popup-ab-test
    author: system:local
  - id: apple-font-installation
    resource: command://local/2026-10-20-apple-font-installation-and-runtime-validation
    author: system:local
  - id: apple-pingfang-catalog
    resource: https://mesu.apple.com/assets/macos/com_apple_MobileAsset_Font7/com_apple_MobileAsset_Font7.xml
    author: Apple
  - id: unified-titlebar-validation
    resource: command://local/2026-10-20-chrome-gtk-unified-titlebar-validation
    author: system:local
  - id: ime-margin-and-chrome-grouping
    resource: command://local/2026-10-20-fcitx-margin-chrome-dock-grouping-validation
    author: system:local
  - id: apple-fonts
    resource: https://developer.apple.com/fonts/
    author: Apple
  - id: apple-system-fonts
    resource: https://developer.apple.com/fonts/system-fonts/
    author: Apple
  - id: ui-and-screenshot-refinement
    resource: command://local/2026-10-20-kde-ui-borders-dock-and-screenshot-release-validation
    author: system:local
  - id: codex-native-titlebar-recovery
    resource: conversation://codex/01a1570a-03a2-7842-aafb-ed6229eab7e8
    author: human:tang-shaokun
  - id: codex-native-titlebar-installed-check
    resource: command://local/2026-10-20-codex-native-titlebar-installed-check
    author: system:local
  - id: touchpad-runtime-persistence
    resource: command://local/2026-10-20-thinkpad-touchpad-scroll-restore
    author: system:local
  - id: macos-install-validation
    resource: command://local/2026-10-20-kde-macos-install-and-physical-shortcut-validation
    author: system:local
  - id: whitesur-install-verification
    resource: command://local/2026-10-20-kde-whitesur-install-and-verification
    author: system:local
  - id: owner-desktop-customization
    resource: conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73
    author: human:tang-shaokun
  - id: kwallet-migration-verification
    resource: command://local/2026-10-19-kwallet-migration-and-application-decryption
    author: system:local
  - id: vscode-keyring-backend
    resource: https://code.visualstudio.com/docs/configure/settings-sync
    author: Microsoft
  - id: removal-dependency-simulation
    resource: command://local/2026-10-19-gnome-removal-simulation
    author: system:local
  - id: gnome-keyring-startup
    resource: https://wiki.gnome.org/Projects/GnomeKeyring/RunningDaemon
    author: GNOME
  - id: kwallet-import-and-login
    resource: https://docs.kde.org/stable_kf6/en/kwalletmanager/kwalletmanager/introduction.html
    author: KDE
  - id: owner-ac-lid-request
    resource: conversation://lifekernel/2026-10-19-kde-ac-lid-no-suspend
    author: human:tang-shaokun
  - id: ac-power-policy-verification
    resource: command://local/2026-10-19-kde-ac-power-policy
    author: system:local
  - id: owner-audit-request
    resource: conversation://codex/01a151c3-6752-7112-99b4-34a27ea1fa26
    author: human:tang-shaokun
  - id: local-audit
    resource: command://local/2026-10-19-kde-post-install-audit
    author: system:local
  - id: chromium-password-storage
    resource: https://chromium.googlesource.com/chromium/src/+/HEAD/docs/linux/password_storage.md
    author: Chromium
  - id: snap-theme-monitor
    resource: https://github.com/canonical/snapd-desktop-integration/blob/main/src/sdi-theme-monitor.c
    author: Canonical
---

# ThinkPad KDE 桌面迁移与美化

2026-10-19，汤少坤要求检查新安装 KDE 后的 HHU 自动登录、输入法、Chrome 和其他可能受影响的配置，并补充了 KWallet 创建提示及 Snap 缺少主题的截图。检查对象为本机 `Shaokun.Tang-ThinkPad`；设备身份、安装完成状态与回退入口见[设备与访问](devices-and-access.md#thinkpad-桌面切换)。

本页记录当日 09:32—10:12 的初次检查与后续修复，运行状态需要重新查询。桌面已成功切换，校园网认证和输入法主体正常；10:16 已调整插电合盖与闲置休眠策略。本人随后明确要求“密码我也想迁移到 kde”，已完成凭据迁移、默认密码服务切换与应用配置，并禁用失效的 Flatpak 输入法启动项。2026-10-21 已修复 HHU 文件权限并安装触发与失败恢复改进；Snap 图标主题仍待修复，ChatGPT 重启及下次系统登录尚待验收。

## 美化与升级选择

2026-10-20，汤少坤了解 Plasma 6 的系统升级路线后表示“升级系统太复杂了，还是先用现在的版本吧”。当前决定是继续使用 Ubuntu 24.04.4 与 Plasma 5.27.12，暂缓系统升级，美化围绕现有版本选择兼容方案。[本人选择](conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73)

随后在 KDE 桌面美化讨论中明确表示“整体我喜欢 mac 的风格”，桌面外观优先参考 macOS。看过 WhiteSur 浅色方案后要求“开始安装”，已于当日完成配置。[本人偏好与安装授权](conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73)

初次安装结果：WhiteSur 窗口装饰与 Kvantum 控件、WhiteSur-alt 浅色 Plasma 面板、WhiteSur-light 图标、WhiteSur-cursors 鼠标、WhiteSur-Light GTK 主题与配套壁纸。KDE 资源采用上游 `WhiteSur-kde` 的 `2022-05-01` 标签；当时新增 Kvantum、sassc 及所需依赖共 5 个包，没有系统升级。顶部为 32 像素状态栏，底部先使用 KDE 原生面板；保留系统托盘和有效固定应用，移除已不存在的 Discover 启动项。后续全面对标时已用 Latte 接替底部面板，见下节。

00:33 本人反馈 Dock 不够美观、底部留白太大。初版 64 像素高、固定 640 像素宽且始终显示，会占用全屏底部 72 像素工作区。随后将 Dock 调整为 56 像素高、居中浮动、自动隐藏，宽度在 320—760 像素内随内容调整；移除末尾的分隔与“显示桌面”按钮，`Meta+D` 快捷键保留。实际验证 `_NET_WORKAREA` 从 `(0,32,1920,976)` 恢复为 `(0,32,1920,1048)`，鼠标移至底边能唤出 Dock，截图确认窗口已铺到底部。调整前配置另存于本机 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-dock-adjust.CPOekH`；这是针对反馈的调整，尚未收到本人对新效果的评价。

随后本人要求全方位参考 macOS，包括输入法皮肤、Dock、鼠标和 Alt+Tab，并明确“先思考别人怎么做、怎么对标，不要自己造轮子”。调研形成了 WhiteSur 配套 Latte 布局、Candlelight 输入法皮肤和 KDE 原生窗口交互的组合；依据见[社区方案调研](../research/kde-macos-customization/调研报告.md)。本人随后明确授权“全部对标，快捷方式也对标；如果有冲突，采用 Mac 的”，并要求列出被修改的原快捷键。因此已从只读调研转入实施，当前状态见下节。[本人要求与授权](conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73)

运行验证确认 Plasma 服务正常、面板排列和壁纸配置生效、KWin 加载 WhiteSur 与左侧红黄绿按钮；临时 Dolphin 窗口实际加载 `libkvantum.so`，截图确认浅色控件和圆角显示正常，验证后已关闭该窗口。GTK 图标、鼠标、按钮位置及浅色偏好已对齐；已打开的应用可能需要重新打开，采用自绘界面、Qt 6、Snap 或 libadwaita 的应用未逐一验证，也未强制覆盖 libadwaita 样式。[本机安装验证](command://local/2026-10-20-kde-whitesur-install-and-verification)

安装前外观与面板配置保存在本机 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-whitesur.518sWh`（目录权限 0700，不进入 Git）。需要回到安装前布局时，在当前 KDE 用户会话执行 `bash /home/Shaokun.Tang/.local/share/lifekernel/backups/kde-whitesur.518sWh/restore.sh`。恢复脚本会先保留替换前的配置，再恢复备份并重启桌面 shell；主题资源与依赖包保留。脚本已通过语法检查，未实际执行回退；具体说明见该目录 `README.md`。

## 全面对标的执行状态

2026-10-20，用户完成桌面的系统管理员认证后，**安装和主要交互配置已完成**。此前 01:17 的等待状态已结束。系统保持 Ubuntu 24.04.4、Plasma 5.27.12 / X11；KWin 包版本为 5.27.11，没有升级系统。

| 项目 | 已落实与验证 |
| --- | --- |
| 输入法 | Candlelight 的 `macOS-light`、`macOS-dark` 已安装，Classic UI 使用浅色 SVG 版，关闭系统强调色覆盖；后续对齐候选文字与高亮左边距，消除首项白边，见下方记录。补回 Fcitx 的 `keyboard-us` 英文入口，与 `rime` 共存，修复只有中文引擎时中英文切换不完整的问题。Ctrl+Space 已在真实 Qt 文档中验证中文候选、“你好”上屏和切回英文；Rime 方案、词库、Ghostty 配置未改。 |
| 指针、字体、文件打开 | WhiteSur-cursors 24px；KDE 与 GTK 起初使用 Inter 10，用户随后要求安装并启用苹果字体，现为 SF Pro Text 10＋苹方 SC 中文回退，详见下方安装记录；双击打开文件。 |
| 窗口与桌面 | Magic Lamp 已加载，Squash 已关闭；Overview 左上热角；3 个横排虚拟桌面。Application Switcher 1.7 已启用，⌘Tab 使用 MediumRoundedLight 圆角横排图标、每应用一项，⌘反引号走当前应用的备用缩略图切换器。真全屏和左右切桌面已实测。 |
| 触控板、鼠标 | ThinkPad Synaptics 的自然滚动、轻点点击和 clickfinger 双指按压右键已恢复，运行时 xinput 值核对通过；已补充设备重建时使用的原生 Xorg 规则，见下方“触控板滚动方向恢复”。Logitech 与 MCHOSE 鼠标沿用此前的自然滚动配置。 |
| 顶栏 | 32px 顶栏依次为 Apple 图标的 Kpple Menu、Global Menu、弹性空白、系统托盘、月日星期时钟；不显示秒。苹果图标展开中文系统菜单；原 Application Dashboard 已移至 Dock，继续复用 Ubuntu 原版组件。 |
| 系统安装 | 实际为 0 升级、44 新增、0 移除；Latte 0.10.9、kwin-addons 5.27.11、Inter 4.0、Touchégg 2.0.18 和 Toshy 依赖已安装，`dpkg --audit` 通过。Toshy 官方 uinput／输入设备规则已生效，无需把用户加入 input 组。 |
| 键盘 | Toshy 上游 `a07f6f6`、xwaykeyz 1.27.0 已安装。Mac 映射为左 Alt=⌘、左 Win=⌥、左 Ctrl=⌃；安装时通过 KWrite 复制粘贴、中英文切换和终端上下文探针验收。2026-10-24 复查时改键服务已停止，原因和当前状态见下方“键位恢复为 Linux 原生”。 |
| Dock | Latte 已接替原生底部面板，采用 WhiteSur 作者布局：48px 图标、1.5 倍悬停放大、3px 底边距、圆角半透明背景、点状运行标记、自动隐藏。最左新增全屏应用列表入口，其后为应用图标。最大化工作区为 `(0,32,1920,1048)`，底部留白已消除；清理了 27 项新加的冲突快捷键。 |
| 手势 | Touchégg 系统服务与用户客户端已运行，配置解析和连接通过。三指上／下滑为概览／当前应用窗口，左右滑切桌面；四指展开显示桌面、收拢打开应用列表。浏览器双指捏合映射缩放。实际手指操作和跟手程度未代用户验收。 |
| 截图 | ⇧⌘3 全屏、⇧⌘4 区域、⇧⌘4 后 Space 选窗口；加 Control 改为复制图片。6 种保存／复制组合已验证，默认保存到桌面。后续改为区域框选松手完成，恢复原生通知，⇧⌘5 只打开工具；区域保存／复制与工具入口再次实测，见下方细化记录。复用 Toshy 的截图模块，既有命令覆盖修复继续保留。 |

原快捷键、新按键、实际改写配置和验证边界见[快捷键变更清单](../research/kde-macos-customization/快捷键变更清单.md)。常用配置入口为：Dock 右键 → 编辑停靠栏；系统设置 → 窗口管理 → 任务切换器／桌面特效；Fcitx 配置 → 附加组件 → 经典用户界面。

登录自启包括 Toshy 用户服务与启动项、`org.kde.latte-dock.desktop`、Touchégg 系统服务和系统提供的用户自启。安装当日运行状态已检查；完整注销再登录及长期稳定性当时尚未实测。本轮没有注销或重启整机。

接近 Mac 不等于改变 Linux 应用机制：⌘H 仅近似最小化当前窗口，部分 ⌘Q 只关闭窗口；⌥⌘D 为呼出 Dock，不是切自动隐藏开关。全屏不会独占 Space；Quick Look、Finder 分栏和无窗口应用驻留未复制。原生 Qt 标题栏已使用 WhiteSur 红黄绿按钮；自绘界面需按应用处理，不能统一认为必须增加系统标题栏。Chrome 一体化红黄绿已在实际资料目录生效，本人确认重开后仍在；Codex 融合补丁已安装，等待正式 App 完整重开后验收，见下节。GTK 全局菜单辅助模块在剪贴板测试程序中出现加载警告，未据此宣称所有 GTK 应用的全局菜单都正常。

应用菜单搜索“恢复普通键位”可暂停 Toshy；入口的右键动作可重新启用 Mac 键位，下次登录也会自动启用。完整备份与恢复说明在 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-macos-full.IlU5hL`：`.config/` 为原始备份，`supplemental/` 为实施途中单项备份，`final-config/` 为完成后的关键配置。`restore.sh` 先保存恢复前状态，再回到本轮开始时的 WhiteSur＋原生 Dock，停止并禁用本轮映射／Dock／手势自启，软件资源保留；Fcitx 只恢复本轮热键，不覆盖后续雾凇方案和输入列表。脚本已通过 Bash 语法检查，未实际执行。

### 键位恢复为 Linux 原生

2026-10-24，本人反馈近期按键像是恢复为原生键位，并提到此前按 Ctrl+Space 切输入法时，先按 Ctrl 会弹出其他界面。实查本机 `toshy-config.service` 为 `failed`、`Result=timeout`，没有运行中的 xwaykeyz；Mac 映射配置和登录自启仍保留。此次只排查，未重新启用映射或修改桌面配置。[本人反馈](conversation://codex/01a16987-2e99-7f31-81a8-fb974158fa20)

日志与当前会话监测脚本给出了以下因果链：

- 10 月 23 日 11:55:14，会话监测器记录 `Stopping config service because no valid session found (login screen?)`，随后主动停止改键服务。这条记录说明当时未识别到有效会话，未进一步确认其触发条件。
- 11:55:55，systemd 开始停止服务；11:57:25 停止超时并强制结束，服务落入 `failed` 状态。
- 已安装的 `scripts/tshysvc-sessmon` 在桌面会话恢复活跃时，仅对 `CFG_SERVICE_STATUS == inactive` 执行恢复，遗漏 `failed`，因此服务一直没有重新启动。systemd 的 `Restart=always` 也不会撤销一次主动停止操作，符合[官方说明](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html#Restart=)。

Ctrl 弹菜单另有一处已确认的配置冲突：`kwinrc` 的 `[ModifierOnlyShortcuts] Meta` 当前指向 `org.kde.lattedock,/Latte,org.kde.LatteDock,activateLauncherMenu`；Toshy 在普通 GUI 中将左 Ctrl 映射为左 Meta。单键菜单入口已启用，与安装时禁用 Meta 单键的约定不一致。这个组合可能解释本人所述误弹菜单，具体按键时序尚未复现。Fcitx 的输入法触发仍是 `Control+space`。后续恢复 Mac 键位时，应同时处理会话监测对失败状态的遗漏与单键菜单冲突；本次未实施修复。[本机日志、服务与配置排查](command://local/2026-10-24-toshy-session-monitor-failed-recovery-diagnosis)

### 应用切换器与苹果菜单细化

2026-10-20，本人反馈 Alt+Tab 界面难看，要求同时修改左上角菜单。此前 Big Icons 只实现了横排图标和应用分组，苹果图标仍打开全屏应用列表，不能称为视觉和菜单用途都已对齐 Mac。[本人反馈与授权](conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73)

现采用适配 Plasma 5 的社区 [MediumRoundedLight](https://store.kde.org/p/1304239)：圆角横排图标面板、灰色无描边选中块，保留每应用一项与原快捷键。没有安装同作者当前仅用 Plasma 6 API 的 Aqua Medium Icons。上游选中图形做了小幅样式调整；另配置应用名后缀提取和普通字重，后两项尚未单独完成运行画面验收，不把已有短标题截图作为证明。

顶栏改用 [Kpple Menu 1.3](https://github.com/kppleos/org.kpple.kppleMenu)，本机中文化后显示“关于本机、系统设置、强制退出、睡眠、重新启动、关机、锁定屏幕、退出登录”。重启、关机和退出登录接入 KDE 确认窗口；强制退出打开系统监视器。本机没有可用的软件商店，因此隐藏其入口。全屏 Application Dashboard 移到 Dock 第一个位置，Alt+F1 的归属迁到 Latte，四指收拢的实际操作不变。

物理 Alt+Tab 经 Toshy 后的新面板和灰色选择块已截图确认；鼠标点击苹果图标可展开中文菜单；Latte 应用列表入口和对应快捷动作均已打开实测。工作区仍为 `(0,32,1920,1048)`。菜单内部命令和 D-Bus 接口已核对，未逐项点击；新切换器反向切换、注销再登录尚未单独验收。[本机验证](command://local/2026-10-20-kde-switcher-and-apple-menu-validation)

本轮原配置、上游原版、最终配置和截图保存在 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-mac-switch-menu.DkzEuo/`。`README.md` 提供按组件回退说明，避免用整份旧配置覆盖其他聊天的后续调整。当前效果更接近 Mac，仍是 KDE 组件，并非原生 macOS 界面。

### Codex App：一体化补丁已安装，正式窗口待重开验收

2026-10-20，本人要求续接误关的右侧侧聊，明确目标是让 Codex App 使用 Mac 风格的左上角三个窗口按钮，并回忆曾运行安装程序。本轮通过本机安装日志和应用包恢复进度，未恢复已关闭侧聊的正文。[本人说明](conversation://codex/01a1570a-03a2-7842-aafb-ed6229eab7e8)

系统日志确认 09:55:20 通过 `pkexec` 执行了 `/bin/sh /tmp/codex-native-titlebar.idytZv/install.sh`，应用包于 09:55:24 更新。这是此前让 KDE 增加独立标题行的补丁；临时安装目录复查时已不存在。

- 当前应用版本：`26.1013.40934`，启动入口 `/usr/bin/chatgpt`，实际资源位于 `/usr/lib/chatgpt/resources/`。
- 此前修改文件：`/usr/lib/chatgpt/resources/app.asar` 内的 `.vite/build/main-CLu1A25j.js`。
- 原版备份：`/usr/lib/chatgpt/resources/app.asar.before-native-titlebar-26.1013.40934`。

此前补丁让 Linux 主窗口和独立窗口采用 `titleBarStyle: default`，由 KDE 绘制装饰；缩放及主题变化时的 `setTitleBarOverlay` 调用仅保留给 Windows。快捷唤醒窗口仍保持无边框。主脚本语法检查通过，窗口配置函数的 Linux 主窗口、独立窗口返回值均已核对。[安装与代码核验](command://local/2026-10-20-codex-native-titlebar-installed-check)

最初检查的主进程 PID `60908` 早于补丁安装，尚未加载修改。后续本人的截图和新进程 PID `383094` 的窗口属性确认原生装饰已显示：窗口 `0x3800004` 的 `_NET_FRAME_EXTENTS` 为 `0,0,34,0`，上方多出约 34px 的 WhiteSur 标题栏，左侧为关闭、最小化、最大化。主窗口外观已验证；缩放及独立窗口尚未重新实测。本次续查没有代用户退出或重启 App。

本人随后反馈标题栏与下方内容“有点割裂”，希望能放在一起，也提到 Chrome、飞书、WPS 和 VS Code 的一致性问题，并授权“一个一个处理吧，开始改”。此前补丁没有把应用内菜单、导航融入同一行，因此继续制作一体化补丁。[本人反馈与授权](conversation://codex/01a1570a-03a2-7842-aafb-ed6229eab7e8)

随后通过 `pkexec` 安装了一体化候选 `app-v2.asar`：Linux 主窗口和独立窗口使用隐藏标题栏，在原顶部区域放置左侧红黄绿；只修改主脚本和 preload 两个文件，其余 21,200 个打包文件逐字节一致。关闭操作调用原窗口接口，保留应用关闭流程。本人指出绿色的 `+` 不太对劲后，已改为悬停时显示的斜向展开图标，在隔离窗口确认渲染，再安装最终的 `app-v3.asar`。源码、实现边界与命令见[补丁说明](../../scripts/desktop/README.md)。[本机安装与验证](command://local/2026-10-20-codex-unified-titlebar-installation)

独立副本已通过登录页显示、最小化、最大化、还原、关闭、拖动和 110% 缩放的实际操作验证。正式 App 仍由旧进程运行，其他活跃任务使用它，因此本轮没有重启；已登录主界面和独立聊天窗口的最终布局尚未验收，不能据隔离登录页测试标为全部完成。

本轮安装前备份为 `/usr/lib/chatgpt/resources/app.asar.before-unified-titlebar-26.1013.40934`；候选、副本和 `restore.sh` 位于 `/home/Shaokun.Tang/.local/share/lifekernel/backups/codex-unified-titlebar.Py9dZb/`。回退脚本先逐字节核对当前包仍为本轮补丁，再原子恢复此前 KDE 独立标题栏版本，不重启 App；已检查脚本语法，未执行回退。应用升级可能覆盖补丁；升级后须重新核对，不能用旧备份覆盖新版。

### Chrome：一体化红黄绿已生效，重开保持

2026-10-20，先用本机 Chrome `155.0.8059.84-1` 的独立资料目录验证自绘框架与 GTK 主题；随后应用到实际 `~/.config/google-chrome/Profile 2/Preferences`。实际配置为 `browser.custom_chrome_frame=true`、`extensions.theme.system_theme=1`，主题 ID 为空。当前使用竖向标签页，所以红黄绿与地址栏／顶部工具栏同一行。[本机验证](command://local/2026-10-20-chrome-gtk-unified-titlebar-validation)

首次修改后曾再次丢失红黄绿，复查时主题已回到 `user_color_theme_id`、`system_theme=0`。本人在 Chrome「设置 → 外观」重新选择 GTK 后，Chrome 保存了系统主题并清除了原灰度／自定义配色状态；不能据此断定唯一根因。本人随后明确确认“重新打开后还在”，该项重开验收通过。[本人确认](conversation://codex/01a1570a-03a2-7842-aafb-ed6229eab7e8)

原配置备份为 `/home/Shaokun.Tang/.local/share/lifekernel/backups/chrome-unified-titlebar.g6wuJR/Preferences.before`，含私人配置，不进入 Git。若以后只调整标题栏，应改对应设置，不整份覆盖可能已更新的浏览器资料。

### VS Code：红黄绿已融合，正式窗口已验证

2026-10-20，本机 VS Code `1.133.0` 的隔离测试确认 `window.controlsStyle=native` 仍显示右侧黑色窗口符号，不跟随 WhiteSur 红黄绿。保留原 `window.titleBarStyle=custom`，在实际 `~/.config/Code/User/settings.json` 仅新增 `window.controlsStyle=custom`，并保留原换行格式。[官方按钮选项](https://code.visualstudio.com/updates/v1_99)

样式补丁只在 `workbench.desktop.main.css` 末尾追加 Linux 标题栏 CSS，将现有按钮移到左侧并留出菜单位置，使用原有点击处理；同步维护 `product.json` 中该 CSS 既有校验项，其余清单内容未改。绿色图标与 Codex 一样，按本人反馈使用斜向展开标记。生成器与边界见[补丁说明](../../scripts/desktop/README.md#vs-code-一体化红黄绿)。

浅色、深色和 800px 窄窗口已验证；最小化、最大化、还原、关闭均在隔离窗口触发成功。安装后已使用本人原设置打开正式空窗口，截图确认红黄绿、菜单和搜索框同排；X11 没有额外 KDE 标题行。[本机安装与验证](command://local/2026-10-20-vscode-traffic-lights-installation)

原样式、清单、私人设置及 `install.sh`、`restore.sh` 在 `/home/Shaokun.Tang/.local/share/lifekernel/backups/vscode-traffic-lights.wt8uFB/`。回退脚本会先检查当前文件仍为此次修改，然后恢复样式和清单；设置中重置 `window.controlsStyle` 即恢复默认按钮模式。脚本已检查语法，未执行回退。应用升级会覆盖或改变资源，不能把旧包覆盖到新版。

### 飞书、WPS：待处理

初查飞书已安装的 `lark_settings` 未发现窗口装饰或按钮位置配置，应用主体使用本地库与资源包；WPS `12.1.2.29183` 的现有用户配置未发现相关选项，已查看的 `KWindowTitleBar` 皮肤项仅包含标题字体与颜色。尚未找到能够可靠实现左侧红黄绿融合的入口，未修改这两个应用，也未据这次有限检查认定它们完全不支持。

macOS 本身允许工具栏位于标题栏下方，或与标题栏融合；独立两行并非平台的强制要求。[Apple 工具栏指南](https://developer.apple.com/design/human-interface-guidelines/toolbars)。后续应以减少额外标题行、保留可用窗口操作为目标，按各应用能力选择方案。

### 窗口边框、Dock 蓝光与截图流程细化

2026-10-20，用户反馈系统设置与文件管理器内部控件、布局粗糙，要求兼顾内容边框细节；Dock 唤出前出现蓝色闪光，偶尔闪烁；截图主要是框选、保存和复制流程不顺手。继续在现有 WhiteSur、Kvantum、Latte 和 Spectacle 上调整，没有安装新工具或升级系统。[本人反馈](conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73)

- **窗口内部**：关闭整窗与文件区透明，避免后方文字穿透；修正主题中一个无效的非活动背景色。布局间距由 2px 调至 6px，边距由 4px 调至 8px；按钮和菜单减少图标，工具栏只显示图标。Dolphin 隐藏底部状态栏，侧栏经原生分隔线缩至约 195px，图标保持 22px。
- **边框**：使用 Kvantum 的 `remove_extra_frames` 并关闭 `GenericFrame`，去掉文件／列表区多余的凹陷框；输入框、按钮、焦点轮廓以及 WhiteSur 的窗口圆角与阴影保留。重新打开的 Dolphin 和系统设置已查看真实效果。应用自己的布局和自绘界面不会因此变成 Finder 或 macOS 设置，不能承诺 1:1。[Kvantum 配置说明](https://raw.githubusercontent.com/tsujan/Kvantum/master/Kvantum/doc/Theme-Config)
- **Dock**：关闭并卸载 KWin `screenedge` 视觉特效，保留 Latte 的边缘触发和自动隐藏。运行态确认特效已卸载，鼠标移至底边仍能唤出 Dock，工作区仍是 `(0,32,1920,1048)`。其他偶发闪烁未复现，不据此宣称全部消除。
- **截图**：启用松手完成、选区放大镜、不记忆上次选区；后台截图命令移除 `-n`，恢复原生通知。⇧⌘5 改用 `spectacle -g -l`，只打开工具；保存与加 Control 复制继续走独立目的地。手动保存／复制后关闭工具的选项位于 `[GuiConfig]`。[Spectacle 23.08.5 配置定义](https://raw.githubusercontent.com/KDE/spectacle/v23.08.5/src/Gui/SettingsDialog/spectacle.kcfg)

实测通过：原生区域截图 301×201；物理 Alt+Shift+4 松手保存 395×192，与实际鼠标起止坐标吻合；Ctrl+Alt+Shift+4 松手复制 302×201，未额外创建文件；Alt+Shift+5 打开工具，未保存截图。测试期间用户鼠标与模拟输入发生过干扰，最终按真实坐标核对，未把不一致的尝试计为成功。自己的预览窗口已关闭，测试生成的桌面文件已移到临时验证目录。[本机验证](command://local/2026-10-20-kde-ui-borders-dock-and-screenshot-release-validation)

本轮备份、配置副本与效果图位于 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-ui-refine.uwSYto`。`restore.sh` 可撤销本轮六份配置，先保存恢复前状态；Dolphin 侧栏宽度另存于应用窗口布局，需用界面拖回。旧完整恢复脚本也已补充 Kvantum 与 Spectacle 偏好的撤销。两个脚本通过语法检查，未实际运行回退。

### 输入法白边、Mac 字体与 Dock 应用合并

2026-10-20，用户指出输入法首个候选左侧露白，询问 Mac 系统字体，并反馈同一应用在 Dock 中分开显示。[本人反馈](conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73)

- **输入法**：Candlelight 的候选文字左边距为 20px，高亮左边距为 18px，首项因此露出约 2px 底色。将浅色、深色主题的 `[InputPanel/TextMargin] Left` 改为 18，保留原 SVG 素材。浅色主题在真实 KWrite / Rime 候选框中验证：首项白边消失，第二项高亮正常；深色只同步配置，未单独验收。上游提供的 PNG 版本在本机出现圆角拉伸，试用后恢复 SVG，未启用的 PNG 目录移到备份中。
- **Dock**：按应用分组本来已启用，Chrome 的用户级 desktop 覆盖缺少窗口匹配字段。已在 `~/.local/share/applications/google-chrome.desktop` 主入口补上 `StartupWMClass=Google-chrome` 并重建 KDE 入口缓存；原 KWallet 启动参数保留。用独立临时 Chrome 资料目录打开两个窗口，已合到原固定图标并显示两个运行点，无需重启 Latte。未修改 Latte 分组开关；其他应用若有不同的窗口标识，不能据此次测试认定全部已解决。
- **字体**：Mac 西文界面常用 SF Pro，简体中文字体包括苹方（PingFang SC），代码场景有 SF Mono。[Apple 字体说明](https://developer.apple.com/fonts/)、[系统字体列表](https://developer.apple.com/fonts/system-fonts/)。Linux 技术上能加载相应字体，Plasma 5.27 不是安装障碍；但 Apple 下载页附有使用范围限制，社区搬运包不能视为开放许可。该阶段暂时保留 Inter＋Noto Sans CJK，以及 Fcitx 的 `CustomGM Mixed 14`；用户随后明确要求安装并启用 SF Pro 与苹方，已完成下方切换。

修正前配置、完成后配置和首项／第二项候选、Dock 对照图保存在 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-ui-polish.wl4FoB`；`restore.sh` 可撤销两份皮肤边距和 Chrome 入口改动，先保留恢复前文件。脚本通过语法检查，未实际执行回退。`classicui.conf` 与 Latte 布局最终保持原内容，自己的 KWrite 和独立 Chrome 测试服务已停止。[本机验证](command://local/2026-10-20-fcitx-margin-chrome-dock-grouping-validation)

### SF Pro 与苹方已安装启用

2026-10-20，用户表示用于非商业使用，并明确要求“帮我安装这两个字体并启用”。已在本机用户目录安装，无需管理员权限或系统升级；非商业用途不等同于已确认符合 Apple 全部许可条件。[本人授权](conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73)

- **来源**：SF Pro 取自 [Apple 官方 DMG](https://devimages-cdn.apple.com/design/resources/download/SF-Pro.dmg)，包版本 `27.0.1789118100`；安装 Text 系列 18 个字体文件及常规、斜体两个可变字体。苹方由 [Apple Font7 官方目录](https://mesu.apple.com/assets/macos/com_apple_MobileAsset_Font7/com_apple_MobileAsset_Font7.xml) 定位 Build `10M7626` 并从 Apple CDN 下载原始 `PingFang.ttc`，含 SC／TC／HK／MO 各 6 个字重。未执行社区安装脚本。
- **系统界面**：KDE 的通用文字、菜单、工具栏、任务栏和标题使用 `SF Pro Text 10`，小字号为 9pt；GTK 2／3／4、GSettings 和 X11 XSettings 同步。Fontconfig 无衬线默认 SF Pro Text，中文明确回退到 PingFang SC。
- **输入法与终端**：Fcitx 候选和菜单为 `SF Pro Text 14`＋苹方中文，Candlelight 皮肤及修正后的候选边距保留。原 `CustomGM Mixed`、`monospace` 别名设为强优先级，继续使用 Google Sans Code＋Maple Mono CN，Ghostty 配置未改。
- **生效与验证**：GTK 运行态默认字体返回 SF Pro Text 10；Pango 常规、粗体的中英文分别匹配 SF Pro Text 和苹方，未发现缺字；临时 Qt 原生窗口实际加载两套字体。已发送 KDE 原生字体刷新通知。Fcitx 单独重载配置后仍缓存旧字体，随后通过原生 D-Bus Restart 重启，进程映射确认加载 SF Pro Text Regular 和 PingFang.ttc。候选截图未完整捕获，未将最终外观记为已验收。其他已打开且缓存旧字体的应用需重新打开，未注销或重启桌面。[本机验证](command://local/2026-10-20-apple-font-installation-and-runtime-validation)

字体位于 `~/.local/share/fonts/Apple-SF-Pro/` 和 `~/.local/share/fonts/Apple-PingFang/`。原配置、最终配置、官方包信息及回退脚本位于 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-apple-fonts.AJTw70`；`restore.sh` 先保留恢复前状态，再恢复 7 份配置和 2 个 GSettings 字体值，保留字体文件。脚本通过语法检查，未实际执行回退。

### 中文候选框迟滞：关闭弹出窗口淡入淡出

2026-10-20，本人反馈多个软件打字慢或卡，主要出现在中文拼音、候选词出现和选词时。排查确认 KWin 的弹出窗口淡入淡出明显增加了候选框的显示与消失时间。关闭该项后，本人实际输入并反馈“明显更跟手了”。已保存为长期配置。[本人反馈](conversation://codex/01a1578c-e1cf-7000-b012-3665396e7c5f)

本机为 KWin 5.27.11 / X11、60 Hz 内屏、Intel 硬件合成、Fcitx5 5.1.7＋Rime／雾凇。候选窗口实测类型为 `_NET_WM_WINDOW_TYPE_POPUP_MENU`，没有跳过关闭动画的属性，符合已加载 `kwin4_effect_fadingpopups` 的匹配条件。本机该效果代码设置出现动画 150 ms、消失动画 600 ms。[Fcitx 窗口类型实现](https://raw.githubusercontent.com/fcitx/fcitx5/5.1.7/src/ui/classic/xcbinputwindow.cpp)

测试复制当前方案、编译词典和皮肤，在私有 D-Bus 会话启动独立 Fcitx5，不读取或写入日常用户词库。1,116 次按键处理的中位数为 2.315 ms、P95 为 7.998 ms、最大为 22.367 ms，测试样本未复现明显的候选计算停顿；`nihao` 候选和“你好”上屏通过。随后在真实 X11/KWin 上使用相同皮肤与字体，交替启用／停用淡入淡出，各测 3 次，取中位数：

| 显示阶段 | 开启淡入淡出 | 关闭后 |
| --- | --- | --- |
| 候选框显示到稳定状态 | 243.4 ms | 78.7 ms |
| 候选框消失到接近背景 | 427.6 ms | 26.1 ms |

显示测试按屏幕像素距最终状态的差异判断稳定，阈值为候选框信号的 3%，采样间隔约 10–20 ms。这是固定样本的候选框显示对照，不代表物理按键到屏幕的完整延迟。实时采样未发现持续大量换页；虽然 2 GiB swap 当时接近用满，不能单凭占用认定为本次主因。Toshy 普通字符走快速直通路径，未调整键位映射。

已在 `~/.config/kwinrc` 的 `[Plugins]` 增加 `kwin4_effect_fadingpopupsEnabled=false`，并通过 D-Bus 即时卸载效果；配置和运行态均确认关闭。此项同时影响菜单和提示框的淡入淡出。模糊、神灯、切桌面等其他特效、字体、皮肤和词库保持原值；测试实例均已退出。[本机验证](command://local/2026-10-20-fcitx-rime-latency-and-kwin-popup-ab-test)

修改前配置、测量摘要及 `restore.sh` 位于 `/home/Shaokun.Tang/.local/share/lifekernel/backups/typing-latency.ILBJgrnc/`。恢复脚本只删除本次新增配置键并重新加载该效果，不整份覆盖桌面配置；已通过 Bash 语法检查，未执行回退。也可在 KDE 系统设置的桌面特效中重新启用“弹出窗口淡入淡出”。

### 触控板滚动方向恢复

2026-10-20，用户反馈双指上下滚动与之前 Windows 的习惯相反。复查发现 `touchpadxlibinputrc` 保存的自然滚动、轻点点击和双指按压右键都已启用，但内置 `Synaptics TM3471-020` 的实际 XInput 值分别为 `0`、`0`、`1,0`，已退回驱动默认值。当前会话已恢复为 `1`、`1`、`0,1`，即内容随双指同向移动、轻点点击、按手指数判断右键；未调整 Touchégg 手势。[运行态核验](command://local/2026-10-20-thinkpad-touchpad-scroll-restore)

KDE Plasma 5.27 的 X11 后端只管理枚举到的第一个触控板；本机 `Logitech USB Receiver` 也被识别为 TOUCHPAD，排在内置 Synaptics 前面。这解释了仅写 KDE 配置无法保证内置触控板恢复的问题。[KDE 上游实现](https://raw.githubusercontent.com/KDE/plasma-desktop/Plasma/5.27/kcms/touchpad/backends/x11/xlibbackend.cpp)

用户完成系统认证后，已安装 `/etc/X11/xorg.conf.d/90-lifekernel-touchpad.conf`，使用 Xorg/libinput 原生 InputClass，按产品名只匹配内置触控板。目标文件 root:root、0644，与准备的规则一致；当前运行值核验通过。规则用于设备以后重新创建时恢复设置，没有为验证而注销、重启 Xorg 或强制重连；真实手指体验待用户确认。

单项备份与说明位于 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-touchpad.U8PebI`。原完整回退脚本也已更新：先确认系统规则未被后续修改，再经管理员认证将其移入本次恢复备份，随后恢复旧桌面设置。脚本通过 Bash 语法检查，未执行回退。

## 主要发现与处理建议

| 对象 | 已确认的事实与影响 | 建议及验证方式 |
| --- | --- | --- |
| 合盖与闲置休眠 | 原 GNOME 的插电、用电池闲置动作均为 `nothing`，`logind.conf` 的合盖动作也为 `ignore`。KDE PowerDevil 接管后，初次检查发现插电合盖及闲置 15 分钟均会挂起；日志确认 09:38、09:39、09:42 合盖后实际睡眠，最后一次于 10:09 恢复。 | 10:16 已关闭插电合盖挂起与空闲自动挂起，并完成配置重载与运行态核验；电池策略保持原值。当前规则、验证边界及回退见下方“插电常驻策略”。 |
| Chrome / ChatGPT 钱包 | 初次检查时应用按 KDE 环境请求尚未创建的 KWallet，原凭据仍在 GNOME Keyring。本人已创建有密码保护的 `kdewallet`，13 条旧凭据与 Chrome / Chromium 原生密钥位置已迁入，默认 Secret Service 已由 KWallet 接管。 | Chrome / ChatGPT 的持久启动入口已固定为 `kwallet5`；Chrome 保存密码与 Cookie 解密通过，并已启动原 Profile 2。ChatGPT 当前进程保持运行，重启后登录状态仍待验收。详见下方“凭据迁移结果”。 |
| Fcitx 5 / Rime | 原生 Fcitx 5、Rime 已加载，Qt 5/6、GTK 2/3/4 模块及图形会话变量齐全。用户启动目录另有 `org.fcitx.Fcitx5.desktop`，调用已卸载的 Flatpak `org.fcitx.Fcitx5`，每次登录报 `not installed`；实际工作的入口是 `fcitx5.desktop`。 | 已备份并为残留 Flatpak 启动项设置 `Hidden=true`，保留原生入口及 Rime 词库、方案。2026-10-20 已在 Qt 临时文档中验收中文候选和提交，详见上方全面对标状态；其他应用未据此逐一认定通过。 |
| Snap 主题提示 | Snapd 查询显示 GTK `Breeze`、鼠标 `breeze_cursors`、声音 `freedesktop` 均为 `installed`；图标 `breeze`、`breeze-dark` 为 `available`，尚未安装。09:18 的补装尝试返回 `access denied`，09:33 切换深色图标后再次提示缺失。 | 补装 `icon-theme-breeze`，随后检查 Firefox 等 Snap 的 `icon-themes` 内容连接及主题 API；该包已通过 Snapd 商店查询确认存在、使用 strict confinement。主要影响 Snap 外观。 |
| HHU 自动登录 | 2026-10-19 唤醒后、2026-10-21 09:11 连接后均曾实际认证成功。本人确认主要问题是使用中突然没网但 Wi-Fi 仍连接。 | 2026-10-21 09:37 已安装事件补充、30 秒兜底及有限重试；真实 timer 连续运行和模拟受限事件触发已验证，详见下节。`hhu-login.service` 为 oneshot，执行后 `inactive` 正常；旧 monitor 继续停用。 |
| HHU 文件权限 | 原认证配置为 `0644`，登录目录及脚本归普通用户所有，root 服务执行该脚本。 | 2026-10-21 已把目录、脚本及配置收归 root，配置限制为 `0600`、目录为 `0700`；实机权限核验通过，原权限保留在本次备份中。 |
| ChatGPT 自启动 | 原菜单入口带有本人要求的 `CODEX_CLI_PATH`，自启动入口曾缺少该覆盖。 | 两个入口现均保留 `/home/Shaokun.Tang/.local/bin/codex` 的 CLI 覆盖并使用 `--password-store=kwallet5`；当前进程未重启，实际后端可执行路径和版本仍需重启后验收。 |

钱包选择机制见 [Chromium 官方文档](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/linux/password_storage.md)。Snap 弹窗的检测和安装行为见 [Canonical 主题监测代码](https://github.com/canonical/snapd-desktop-integration/blob/main/src/sdi-theme-monitor.c)。

### HHU 触发与失败恢复

2026-10-21，本人反馈这台电脑的 HHU 自动登录触发不够好，随后确认症状为“使用中突然没网，Wi-Fi 仍连着”，并明确要求开始修改。检查确认原服务总超时仅 10 秒，而 SSID 查询、门户查询与登录请求各自最多使用 5 秒；SSID 查询默认可能触发扫描。证据支持修复等待较长、恢复事件不足和时间预算不匹配的问题，尚不能判定本人此前某一次故障一定由校园认证失效导致。[本人说明与安装授权](conversation://codex/01a15c03-6c0b-7582-991f-7ab986c048cb)

09:37 已安装代码版本 `0ac7b00`，保留已有校园认证协议，复用 dispatcher、service、timer：连接建立、IPv4 租约更新、连接重新应用及 `PORTAL`／`LIMITED` 状态变化均可触发；每次检查结束约 30—31 秒后兜底；最多 3 次尝试，间隔 2、5 秒。仅在目标 SSID 且门户要求认证时提交，明确拒绝后暂停提交 5 分钟，已在线时只探测。实现、安装与恢复入口见 [HHU 脚本说明](../../scripts/hhu-login/README.md)。

10 项隔离测试、Bash 语法和 systemd 配置检查通过。本人完成管理员认证后，四个系统文件与仓库版本逐字节比对一致，目录与配置权限核验通过。日志确认 09:37:05、09:37:35、09:38:06、09:38:37 自动检查，间隔 30—31 秒；09:38:44 给已安装 dispatcher 传入模拟 `LIMITED` 事件，service 随即成功执行，timer 随后继续运行。门户只读检查显示已认证，直连 HTTPS 返回 200，NetworkManager 保持原进程，Wi-Fi 显示 `connected:full`。[实机安装与验证](command://local/2026-10-21-hhu-login-installation-and-runtime-verification)

没有为验证而主动断网、注销校园认证或挂起电脑，真实重新认证与长期恢复效果仍待自然故障场景检验。原四个文件、权限及 timer 状态已备份到 `/var/backups/hhu-login.kCfYfXFU/`，目录权限为 `0700`；当前凭据内容未改，也未复制进备份。恢复入口见脚本说明，尚未实际回退。

2026-10-21 安装后的健壮性复核：09:37—09:51 的正常检查均成功，证明调度与已在线路径可运行，不能据此证明真实掉认证的恢复。现有代码只凭门户成功页 URL 判断认证有效，没有检验外网连通性；`result=fail` 统一冷却 5 分钟且冷却期间退出 0，缺少失败原因和当前状态的区分。下一步优先建议把认证状态、直连外网状态和需人工处理的拒绝分别呈现，再完善按原因重试；这些建议尚未实现。

复用现有隔离夹具的补测结果：登录响应丢失但会话已建立时，脚本会先复查，只有 1 次登录提交并成功退出；登录返回成功但成功页延迟更新的模拟中，共提交了 2 次登录，说明“等待状态生效”与“重新认证”应分开；人为构造的临时拒绝响应也进入 5 分钟冷却，下一轮退出 0。后两项为模拟验证，没有据此认定校园网当天实际返回过延迟或临时拒绝。

实读校方页面 JavaScript 确认已有 `getOnlineUserInfo`、`keepalive` 等接口。只读调用前者返回 `result=success`、`isSuccessService=true`，返回会话标识与当前会话匹配；该接口可作为下一步认证核验的候选，仍需验证离线和错误响应的语义。登录客户端实际处理验证码、首次改密和运营商信息等分支，现有脚本未区分这些需要人工处理的情况。成功页仅在 `keepaliveInterval>0` 时定时保活，而本次会话查询该字段为 `null`，尚无依据把掉线归因于缺少心跳。没有保存或展示会话标识、账号、余额等接口数据，也没有调用保活、退出或重新登录接口。

### HHU 终端名额与本机会话恢复

2026-10-26，本人反馈平常连接校园网，这台电脑断线后重连会遇到三台终端上限，系统仍认为旧终端在线，并询问能否自动下线自己。当天只读检查确认当前无线 MAC 与网卡出厂 MAC 一致，连接未配置每次随机 MAC，扫描随机化已关闭。旧认证会话残留是当前优先排查方向，具体故障尚未通过现场在线列表确认；校方 FAQ 将 `limit_users_Err` 解释为认证终端超限，并建议通过自助服务下线终端。

本机旧会话恢复复用原自动登录流程：正常在线时保存受限本机会话信息，明确终端超限后核对账号、MAC 和旧会话标识，再提交单个会话下线并重新认证。18 项隔离测试通过，真实查询接口返回了与本机相符的 MAC 和会话标识。本人随后明确授权启用，并要求检查 Windows 现有自动登录程序。

2026-10-26，本人提供管理员认证后，已安装并启用实现提交 `0dc68275`。五个系统文件与仓库逐字节一致；timer 为 enabled、active/waiting，oneshot service 上次执行成功；只读检查确认门户已认证，受限会话文件已生成且为 root 专属 `0600`。真实旧会话回收待自然故障验收，本轮没有主动断网或下线。适用范围和本次备份 `/var/backups/hhu-login.fl4jYmAr/` 的恢复入口统一见 [HHU 脚本说明](../../scripts/hhu-login/README.md#本机旧会话恢复)。

## GNOME 卸载与配置接续方案

2026-10-19，汤少坤质疑逐应用修补是否解决了根本问题，提出“不必迁移”或“写脚本同步到 KDE”的可能性，随后补充“gnome 可能要卸载了”。目前尚未确定卸载范围，也未授权执行卸载；不能把这一表述记成已决定删除全部 GNOME 组件。[本轮讨论](conversation://codex/01a151c3-6752-7112-99b4-34a27ea1fa26)

讨论初期曾提出保留独立 GNOME Keyring 的方案；本人随后明确选择将密码迁到 KDE，当前方案已改为一次性迁移至 KWallet。共用的服务与应用资料继续原位使用，不常驻同步两套凭据库。此次迁移不等同于授权卸载 GNOME 桌面或删除原钥匙串。

10:26—10:27 的包依赖和模拟事务确认：

- 当前登录管理器仍为 GDM，`sddm` 未安装。GDM 明确依赖 `gnome-shell`；模拟移除 `ubuntu-desktop`、`ubuntu-desktop-minimal`、`ubuntu-session`、`gnome-shell` 会连带删除 GDM 及相关扩展，共 10 个包。因此实际卸载前应先安装并配置替代登录管理器，例如 SDDM，并验证能够进入 Plasma。
- `gnome-keyring` 的包依赖不要求保留 GNOME Shell。模拟同时保留 Keyring、引入 `sddm` 和 `sddm-theme-breeze`、移除上述 GNOME 桌面包，依赖解析成功；这仅证明包组合可成立，尚未验证新登录入口与钥匙串解锁。模拟事务还选择了 Keyring 相关更新，不能直接把输出当作已经批准的实际安装范围。
- 移除桌面元包后，APT 把大量软件标为自动安装且不再需要，其中包括字体、指纹、打印和其他应用组件。后续清理应先确认仍需的软件及其安装标记，不能把这份候选列表直接全部删除。这次依赖模拟未执行软件变更；后续仅安装了下方所列的 3 个钱包相关包，未卸载桌面、执行 `autoremove` 或切换登录管理器。

| 对象 | 接续方式 |
| --- | --- |
| HHU 自动登录、Fcitx / Rime、Chrome 资料目录 | 使用现有系统服务和用户数据，不复制到另一份“KDE 配置”。HHU 权限和输入法残留入口按已发现的问题修复。 |
| 登录入口 | 先让 SDDM 等替代管理器承担登录、会话选择及所需的自动登录，再移除 GDM 与 GNOME Shell。 |
| 电源、锁屏、快捷键、主题 | 只转换确认需要继承的行为，写入 KDE 对应配置。插电常驻策略已经单独完成，不用旧 GNOME 值覆盖该成果。 |
| 凭据 | 已选择 KWallet，完成一次性迁移和默认服务切换；保留 GNOME 原库作为回退来源，后续新增凭据由 KWallet 保存。 |

脚本适合承担已确定范围的配置对齐：先列出差异、备份待改设置，按明确映射写入 KDE，重复运行不产生重复入口，并提供恢复方式。它不应常驻同步整个 `~/.config`，也不能把两个钱包文件直接互拷。KWallet 官方导入说明针对自身钱包及归档，未提供可据此承诺 GNOME 凭据无损迁入的通用步骤；应用使用的条目和密钥是否兼容仍需验证。[KWallet 官方说明](https://docs.kde.org/stable_kf6/en/kwalletmanager/kwalletmanager/introduction.html)

自动登录和钱包解锁需要一起处理：常规 PAM 解锁依赖用户登录时输入的密码，无密码登录不能仅靠“钱包密码与登录密码一致”保证解锁。本次保留 GDM 自动登录，下次开机可能需要在系统窗口手动解锁 KWallet 一次；登录密码和钱包密码均未发送到聊天。下次登录的 PAM 行为尚未实测。[GNOME 启动机制](https://wiki.gnome.org/Projects/GnomeKeyring/RunningDaemon)

## 凭据迁移结果

2026-10-19，本人创建 `kdewallet` 并在系统终端完成授权安装；随后在切换默认服务后再次手动解锁钱包。迁移通过本机 Secret Service / KWallet 接口完成，秘密仅在进程内存和本机会话总线上流转，没有导出明文或把凭据加入 Git。[本机迁移与验证](command://local/2026-10-19-kwallet-migration-and-application-decryption)

| 对象 | 已完成与实际验证 |
| --- | --- |
| 原 GNOME `login` 集合 | 13 条持久凭据全部迁入；逐条比对原始字节和检索属性。5 条空标签补为迁移标签；同 5 条二进制秘密原误标为 `text/plain`，改存 `application/octet-stream`，避免 KWallet 的 UTF-8 转换破坏内容。原库保留。 |
| Chrome / Chromium 原生密钥 | 在 `Chrome Keys / Chrome Safe Storage` 和 `Chromium Keys / Chromium Safe Storage` 放置对应原密钥，未生成替代密钥、覆盖冲突或删除其他目标条目。 |
| 默认密码服务 | 用户级 `~/.local/share/dbus-1/services/org.freedesktop.secrets.service` 指向 `/usr/bin/kwalletd5`。GNOME daemon 的用户 service / socket 已停止并 mask，GNOME secrets 自启动入口已用 `Hidden=true` 覆盖。切换后 `org.freedesktop.secrets` 与 `org.kde.kwalletd5` 的 owner、PID 相同；普通 libsecret 客户端读回 13 条原凭据全部一致。 |
| Chrome 旧资料 | 从 KWallet 读出的原生密钥成功解密 Profile 2 的 22 条保存密码、80 条 v11 Cookie，失败均为 0；另有 2 条 v10 Cookie 和 2 条空密码记录未依赖本次密钥验证。早先首次验证的 Cookie 数为 53，后续快照为 80。已用 `--password-store=kwallet5` 启动原 Profile 2，窗口正常；通过既有 WebBridge 读取 HTTPS 测试页，页面正常加载。未据此保证每个网站会话仍有效。 |
| VS Code | `~/.vscode/argv.json` 设置 `"password-store": "gnome-libsecret"`，通过通用 Secret Service 读取 KWallet 内的原 `Code` 密钥；名称不表示仍由 GNOME Keyring 承载。该密钥与 Chromium 密钥不同，不能直接切到共用的 Chromium 原生条目。现有 2 条 `secret://` 数据解密全部通过，未关闭运行中的编辑器。[官方后端说明](https://code.visualstudio.com/docs/configure/settings-sync) |
| ChatGPT | 菜单与自启动统一为原 CLI 覆盖加 `--password-store=kwallet5`。本轮不结束当前应用，重启后的账号与后端版本尚未验收。 |
| 系统接入 | 安装 `kwalletmanager`、`libpam-kwallet5`、`libpam-kwallet-common`，只新增这 3 个包。7 个 `/etc/pam.d/gdm-*` 文件中的 `pam_gnome_keyring.so` 已替换为 `pam_kwallet5.so`，原 `optional`、`auto_start` 及其余规则保留。GDM 自动登录不变。 |

本机 KWallet 5.115 支持 Secret Service，但不提供 Secret Portal。用户级 `~/.config/xdg-desktop-portal/kde-portals.conf` 保留 `default=kde` 并设置 `org.freedesktop.impl.portal.Secret=none`，避免旧 GNOME Portal 定义对 KWallet 调用不存在的接口。重载后 Portal 服务运行正常，文件选择、屏幕共享、截图接口仍在；依赖 Secret Portal 且无其他凭据后端的沙箱应用仍有兼容边界，不能宣称这类接口已由 KDE 接替。

SSH agent 仍是 `/run/user/1000/gnupg/S.gpg-agent.ssh`；被停止的 GNOME daemon 启动参数只含 `pkcs11,secrets`。原 `user.keystore` 保留；GNOME PKCS#11 集成未单独验收。

回退资料：

- 用户配置及加密钱包备份：`/home/Shaokun.Tang/.local/share/lifekernel/backups/gnome-to-kwallet.F2UXIh`，目录权限 `0700`。包含原 GNOME keyrings、迁入前 KWallet、ChatGPT 两个入口、VS Code argv、kwalletrc 和失效的 Flatpak 输入法启动项。
- 7 个原 GDM PAM 文件：`/var/backups/gnome-to-kwallet.GrHu39`，root 所有、目录权限 `0700`。
- 撤销配置时先检查后续变化：恢复相应入口及 PAM 规则；撤销本轮新增的 Secret Service 覆盖、Chrome 用户 desktop、Portal 配置和 GNOME secrets 自启动屏蔽；取消 GNOME service / socket 的 mask 并重新启用服务。需协调退出当前 KWallet 后再让 GNOME 取得默认服务名，防止两个服务争用。
- 恢复旧备份会丢失备份之后的新增凭据，因此不能直接用旧钱包覆盖当前钱包；先核对和保留新增项。本轮没有删除原库、卸载 GNOME 或重启整机。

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

## 本轮执行与后续入口

09:32—10:12 的初次检查只查询配置、状态和日志，并做临时启动与网络验证；未安装包、创建 KWallet、修改自启动或切换默认凭据后端。10:16 的电源配置变更已单列于上方。没有读取或导出校园网密码、钱包内容、Chrome Cookie 和浏览器保存密码。

09:36 通过临时用户服务 `kde-audit-chrome-20261019.service`，使用原 Profile 2 与 `--password-store=gnome-libsecret` 打开 Chrome；X11 确认 `about:blank - Google Chrome` 窗口。启动了既有 Kimi WebBridge daemon，扩展曾成功连接；10:10 Chrome 已退出，连接随之消失。未据此把网页加载、账号登录和真实中文输入标成已通过。

后续已完成插电电源策略、KWallet 凭据迁移及应用入口对齐、失效 Flatpak 输入法启动项禁用；2026-10-20 又完成上方 Mac 风格配置和 Qt 中文输入验收。2026-10-21 已修复 HHU 文件权限，并安装触发与失败恢复改进；真实认证失效后的恢复仍需观察。Snap 图标主题仍待修复；还需验收 ChatGPT 下次重启、自动登录后的钱包解锁，以及真正卸载 GNOME 前的替代登录管理器。
