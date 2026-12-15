---
type: Note
title: ThinkPad KDE 外观与交互配置
description: 10月20日起的macOS风格、键位、应用窗口、字体及输入法配置记录
tags:
- infrastructure
- thinkpad
- kde
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:32:25+08:00"
sources:
- id: original-record
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/infrastructure/thinkpad-kde-desktop.md
  author: project:lifekernel
---

# ThinkPad KDE 外观与交互配置

本页保存带日期的配置与核查记录，运行状态按原确认时间理解。总览见[ThinkPad KDE记录](/semantic/entities/infrastructure/thinkpad-kde-desktop.md)。

## 美化与升级选择

2026-10-20，汤少坤了解 Plasma 6 的系统升级路线后表示“升级系统太复杂了，还是先用现在的版本吧”。当前决定是继续使用 Ubuntu 24.04.4 与 Plasma 5.27.12，暂缓系统升级，美化围绕现有版本选择兼容方案。[本人选择](conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73)

随后在 KDE 桌面美化讨论中明确表示“整体我喜欢 mac 的风格”，桌面外观优先参考 macOS。看过 WhiteSur 浅色方案后要求“开始安装”，已于当日完成配置。[本人偏好与安装授权](conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73)

初次安装结果：WhiteSur 窗口装饰与 Kvantum 控件、WhiteSur-alt 浅色 Plasma 面板、WhiteSur-light 图标、WhiteSur-cursors 鼠标、WhiteSur-Light GTK 主题与配套壁纸。KDE 资源采用上游 `WhiteSur-kde` 的 `2022-05-01` 标签；当时新增 Kvantum、sassc 及所需依赖共 5 个包，没有系统升级。顶部为 32 像素状态栏，底部先使用 KDE 原生面板；保留系统托盘和有效固定应用，移除已不存在的 Discover 启动项。后续全面对标时已用 Latte 接替底部面板，见下节。

00:33 本人反馈 Dock 不够美观、底部留白太大。初版 64 像素高、固定 640 像素宽且始终显示，会占用全屏底部 72 像素工作区。随后将 Dock 调整为 56 像素高、居中浮动、自动隐藏，宽度在 320—760 像素内随内容调整；移除末尾的分隔与“显示桌面”按钮，`Meta+D` 快捷键保留。实际验证 `_NET_WORKAREA` 从 `(0,32,1920,976)` 恢复为 `(0,32,1920,1048)`，鼠标移至底边能唤出 Dock，截图确认窗口已铺到底部。调整前配置另存于本机 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-dock-adjust.CPOekH`；这是针对反馈的调整，尚未收到本人对新效果的评价。

随后本人要求全方位参考 macOS，包括输入法皮肤、Dock、鼠标和 Alt+Tab，并明确“先思考别人怎么做、怎么对标，不要自己造轮子”。调研形成了 WhiteSur 配套 Latte 布局、Candlelight 输入法皮肤和 KDE 原生窗口交互的组合；依据见[社区方案调研](/semantic/concepts/linux/kde-macos.md)。本人随后明确授权“全部对标，快捷方式也对标；如果有冲突，采用 Mac 的”，并要求列出被修改的原快捷键。因此已从只读调研转入实施，当前状态见下节。[本人要求与授权](conversation://codex/01a154e1-0f6a-7ee3-aaa1-fdae4d92fe73)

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

原快捷键、新按键、实际改写配置和验证边界见[快捷键变更清单](/semantic/concepts/linux/kde-shortcuts.md)。常用配置入口为：Dock 右键 → 编辑停靠栏；系统设置 → 窗口管理 → 任务切换器／桌面特效；Fcitx 配置 → 附加组件 → 经典用户界面。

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

最初检查的主进程 PID `60908` 启动于补丁安装前，尚未加载修改。后续本人的截图和新进程 PID `383094` 的窗口属性确认原生装饰已显示：窗口 `0x3800004` 的 `_NET_FRAME_EXTENTS` 为 `0,0,34,0`，上方多出约 34px 的 WhiteSur 标题栏，左侧为关闭、最小化、最大化。主窗口外观已验证；缩放及独立窗口尚未重新实测。本次续查没有代用户退出或重启 App。

本人随后反馈标题栏与下方内容“有点割裂”，希望能放在一起，也提到 Chrome、飞书、WPS 和 VS Code 的一致性问题，并授权“一个一个处理吧，开始改”。此前补丁没有把应用内菜单、导航融入同一行，因此继续制作一体化补丁。[本人反馈与授权](conversation://codex/01a1570a-03a2-7842-aafb-ed6229eab7e8)

随后通过 `pkexec` 安装了一体化候选 `app-v2.asar`：Linux 主窗口和独立窗口使用隐藏标题栏，在原顶部区域放置左侧红黄绿；只修改主脚本和 preload 两个文件，其余 21,200 个打包文件逐字节一致。关闭操作调用原窗口接口，保留应用关闭流程。本人指出绿色的 `+` 不太对劲后，已改为悬停时显示的斜向展开图标，在隔离窗口确认渲染，再安装最终的 `app-v3.asar`。源码、实现边界与命令见[补丁说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/desktop/README.md)。[本机安装与验证](command://local/2026-10-20-codex-unified-titlebar-installation)

独立副本已通过登录页显示、最小化、最大化、还原、关闭、拖动和 110% 缩放的实际操作验证。正式 App 仍由旧进程运行，其他活跃任务使用它，因此本轮没有重启；已登录主界面和独立聊天窗口的最终布局尚未验收，不能据隔离登录页测试标为全部完成。

本轮安装前备份为 `/usr/lib/chatgpt/resources/app.asar.before-unified-titlebar-26.1013.40934`；候选、副本和 `restore.sh` 位于 `/home/Shaokun.Tang/.local/share/lifekernel/backups/codex-unified-titlebar.Py9dZb/`。回退脚本先逐字节核对当前包仍为本轮补丁，再原子恢复此前 KDE 独立标题栏版本，不重启 App；已检查脚本语法，未执行回退。应用升级可能覆盖补丁；升级后须重新核对，不能用旧备份覆盖新版。

### Chrome：一体化红黄绿已生效，重开保持

2026-10-20，先用本机 Chrome `155.0.8059.84-1` 的独立资料目录验证自绘框架与 GTK 主题；随后应用到实际 `~/.config/google-chrome/Profile 2/Preferences`。实际配置为 `browser.custom_chrome_frame=true`、`extensions.theme.system_theme=1`，主题 ID 为空。当前使用竖向标签页，所以红黄绿与地址栏／顶部工具栏同一行。[本机验证](command://local/2026-10-20-chrome-gtk-unified-titlebar-validation)

首次修改后曾再次丢失红黄绿，复查时主题已回到 `user_color_theme_id`、`system_theme=0`。本人在 Chrome「设置 → 外观」重新选择 GTK 后，Chrome 保存了系统主题并清除了原灰度／自定义配色状态；不能据此断定唯一根因。本人随后明确确认“重新打开后还在”，该项重开验收通过。[本人确认](conversation://codex/01a1570a-03a2-7842-aafb-ed6229eab7e8)

原配置备份为 `/home/Shaokun.Tang/.local/share/lifekernel/backups/chrome-unified-titlebar.g6wuJR/Preferences.before`，含私人配置，不进入 Git。若以后只调整标题栏，应改对应设置，不整份覆盖可能已更新的浏览器资料。

### VS Code：红黄绿已融合，正式窗口已验证

2026-10-20，本机 VS Code `1.133.0` 的隔离测试确认 `window.controlsStyle=native` 仍显示右侧黑色窗口符号，不跟随 WhiteSur 红黄绿。保留原 `window.titleBarStyle=custom`，在实际 `~/.config/Code/User/settings.json` 仅新增 `window.controlsStyle=custom`，并保留原换行格式。[官方按钮选项](https://code.visualstudio.com/updates/v1_99)

样式补丁只在 `workbench.desktop.main.css` 末尾追加 Linux 标题栏 CSS，将现有按钮移到左侧并留出菜单位置，使用原有点击处理；同步维护 `product.json` 中该 CSS 既有校验项，其余清单内容未改。绿色图标与 Codex 一样，按本人反馈使用斜向展开标记。生成器与边界见[补丁说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/desktop/README.md#vs-code-一体化红黄绿)。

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
- **生效与验证**：GTK 运行态默认字体返回 SF Pro Text 10；Pango 常规、粗体的英文和中文分别匹配 SF Pro Text 和苹方，未发现缺字；临时 Qt 原生窗口实际加载两套字体。已发送 KDE 原生字体刷新通知。Fcitx 单独重载配置后仍缓存旧字体，随后通过原生 D-Bus Restart 重启，进程映射确认加载 SF Pro Text Regular 和 PingFang.ttc。候选截图未完整捕获，未将最终外观记为已验收。其他已打开且缓存旧字体的应用需重新打开，未注销或重启桌面。[本机验证](command://local/2026-10-20-apple-font-installation-and-runtime-validation)

字体位于 `~/.local/share/fonts/Apple-SF-Pro/` 和 `~/.local/share/fonts/Apple-PingFang/`。原配置、最终配置、官方包信息及回退脚本位于 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-apple-fonts.AJTw70`；`restore.sh` 先保留恢复前状态，再恢复 7 份配置和 2 个 GSettings 字体值，保留字体文件。脚本通过语法检查，未实际执行回退。

### 中文候选框迟滞：关闭弹出窗口淡入淡出

2026-10-20，本人反馈多个软件打字慢或卡，主要出现在中文拼音、候选词出现和选词时。排查确认 KWin 的弹出窗口淡入淡出明显增加了候选框的显示与消失时间。关闭该项后，本人实际输入并反馈“明显更跟手了”。已保存为长期配置。[本人反馈](conversation://codex/01a1578c-e1cf-7000-b012-3665396e7c5f)

本机为 KWin 5.27.11 / X11、60 Hz 内屏、Intel 硬件合成、Fcitx5 5.1.7＋Rime／雾凇。候选窗口实测类型为 `_NET_WM_WINDOW_TYPE_POPUP_MENU`，没有跳过关闭动画的属性，符合已加载 `kwin4_effect_fadingpopups` 的匹配条件。本机该效果代码设置出现动画 150 ms、消失动画 600 ms。[Fcitx 窗口类型实现](https://raw.githubusercontent.com/fcitx/fcitx5/5.1.7/src/ui/classic/xcbinputwindow.cpp)

测试复制当前方案、编译词典和皮肤，在私有 D-Bus 会话启动独立 Fcitx5，不读取或写入日常用户词库。1,116 次按键处理的中位数为 2.315 ms、P95 为 7.998 ms、最大为 22.367 ms，测试样本未复现明显的候选计算停顿；`nihao` 候选和“你好”上屏通过。随后在真实 X11/KWin 上使用相同皮肤与字体，交替启用／停用淡入淡出，各测 3 次，取中位数：

| 显示阶段 | 开启淡入淡出 | 关闭后 |
| --- | --- | --- |
| 候选框显示到稳定状态 | 243.4 ms | 78.7 ms |
| 候选框消失到接近背景 | 427.6 ms | 26.1 ms |

显示测试按屏幕像素与最终状态的差异判断是否稳定，阈值为候选框信号的 3%，采样间隔约 10–20 ms。这是固定样本的候选框显示对照，不代表物理按键到屏幕的完整延迟。实时采样未发现持续大量换页；虽然 2 GiB swap 当时接近用满，不能单凭占用认定为本次主因。Toshy 普通字符走快速直通路径，未调整键位映射。

已在 `~/.config/kwinrc` 的 `[Plugins]` 增加 `kwin4_effect_fadingpopupsEnabled=false`，并通过 D-Bus 即时卸载效果；配置和运行态均确认关闭。此项同时影响菜单和提示框的淡入淡出。模糊、神灯、切桌面等其他特效、字体、皮肤和词库保持原值；测试实例均已退出。[本机验证](command://local/2026-10-20-fcitx-rime-latency-and-kwin-popup-ab-test)

修改前配置、测量摘要及 `restore.sh` 位于 `/home/Shaokun.Tang/.local/share/lifekernel/backups/typing-latency.ILBJgrnc/`。恢复脚本只删除本次新增配置键并重新加载该效果，不整份覆盖桌面配置；已通过 Bash 语法检查，未执行回退。也可在 KDE 系统设置的桌面特效中重新启用“弹出窗口淡入淡出”。

### 触控板滚动方向恢复

2026-10-20，用户反馈双指上下滚动与之前 Windows 的习惯相反。复查发现 `touchpadxlibinputrc` 保存的自然滚动、轻点点击和双指按压右键都已启用，但内置 `Synaptics TM3471-020` 的实际 XInput 值分别为 `0`、`0`、`1,0`，已退回驱动默认值。当前会话已恢复为 `1`、`1`、`0,1`，即内容随双指同向移动、轻点点击、按手指数判断右键；未调整 Touchégg 手势。[运行态核验](command://local/2026-10-20-thinkpad-touchpad-scroll-restore)

KDE Plasma 5.27 的 X11 后端只管理枚举到的第一个触控板；本机 `Logitech USB Receiver` 也被识别为 TOUCHPAD，排在内置 Synaptics 前面。这解释了仅写 KDE 配置无法保证内置触控板恢复的问题。[KDE 上游实现](https://raw.githubusercontent.com/KDE/plasma-desktop/Plasma/5.27/kcms/touchpad/backends/x11/xlibbackend.cpp)

用户完成系统认证后，已安装 `/etc/X11/xorg.conf.d/90-lifekernel-touchpad.conf`，使用 Xorg/libinput 原生 InputClass，按产品名只匹配内置触控板。目标文件 root:root、0644，与准备的规则一致；当前运行值核验通过。规则用于设备以后重新创建时恢复设置，没有为验证而注销、重启 Xorg 或强制重连；真实手指体验待用户确认。

单项备份与说明位于 `/home/Shaokun.Tang/.local/share/lifekernel/backups/kde-touchpad.U8PebI`。原完整回退脚本也已更新：先确认系统规则未被后续修改，再经管理员认证将其移入本次恢复备份，随后恢复旧桌面设置。脚本通过 Bash 语法检查，未执行回退。
