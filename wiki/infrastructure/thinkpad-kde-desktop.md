---
type: Diagnostic Record
title: ThinkPad KDE 桌面迁移排查
description: 2026-10-19 KDE 切换后的 HHU 自动登录、输入法、Chrome、钱包、Snap 主题和合盖休眠排查
tags: [infrastructure, thinkpad, kde, plasma, chrome, fcitx5, hhu]
status: draft
generated:
  by: agent:jarvis
  at: 2026-10-19T10:17:45+08:00
sources:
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

# ThinkPad KDE 桌面迁移排查

2026-10-19，汤少坤要求检查新安装 KDE 后的 HHU 自动登录、输入法、Chrome 和其他可能受影响的配置，并补充了 KWallet 创建提示及 Snap 缺少主题的截图。检查对象为本机 `Shaokun.Tang-ThinkPad`；设备身份、安装完成状态与回退入口见[设备与访问](devices-and-access.md#thinkpad-桌面切换)。

本页记录当日 09:32—10:12 的初次检查与后续修复，运行状态需要重新查询。桌面已成功切换，校园网认证和输入法主体正常；10:16 已按本人要求调整插电合盖与闲置休眠策略，详情见下方“插电常驻策略”。凭据后端、残留启动项、Snap 图标主题等问题仍待处理。

## 主要发现与处理建议

| 对象 | 已确认的事实与影响 | 建议及验证方式 |
| --- | --- | --- |
| 合盖与闲置休眠 | 原 GNOME 的插电、用电池闲置动作均为 `nothing`，`logind.conf` 的合盖动作也为 `ignore`。KDE PowerDevil 接管后，初次检查发现插电合盖及闲置 15 分钟均会挂起；日志确认 09:38、09:39、09:42 合盖后实际睡眠，最后一次于 10:09 恢复。 | 10:16 已关闭插电合盖挂起与空闲自动挂起，并完成配置重载与运行态核验；电池策略保持原值。当前规则、验证边界及回退见下方“插电常驻策略”。 |
| Chrome / ChatGPT 钱包 | 两个应用都在本次 KDE 会话中请求 KWallet，日志含应用名和 `using kwallet without parent window`。KWallet 未列出已创建的钱包；原 GNOME Secret Service 仍由 `gnome-keyring-daemon` 提供，默认 `login` 集合为已解锁。Chromium 会按桌面环境自动选择凭据后端。 | 建议这两个已有应用继续使用原 GNOME 后端，在各自入口统一添加 `--password-store=gnome-libsecret`。Chrome 临时启动测试成功；ChatGPT 需结束正在进行的工作后重启验收。原钱包、浏览器资料和加密数据应保留。 |
| Fcitx 5 / Rime | 原生 Fcitx 5、Rime 已加载，Qt 5/6、GTK 2/3/4 模块及图形会话变量齐全。用户启动目录另有 `org.fcitx.Fcitx5.desktop`，调用已卸载的 Flatpak `org.fcitx.Fcitx5`，每次登录报 `not installed`；实际工作的入口是 `fcitx5.desktop`。 | 禁用残留 Flatpak 启动项，保留原生入口及 Rime 词库、方案。当前英文状态属于输入法切换状态，不能单独认定中文输入失败；实际中文候选与提交仍需应用内验收。 |
| Snap 主题提示 | Snapd 查询显示 GTK `Breeze`、鼠标 `breeze_cursors`、声音 `freedesktop` 均为 `installed`；图标 `breeze`、`breeze-dark` 为 `available`，尚未安装。09:18 的补装尝试返回 `access denied`，09:33 切换深色图标后再次提示缺失。 | 补装 `icon-theme-breeze`，随后检查 Firefox 等 Snap 的 `icon-themes` 内容连接及主题 API；该包已通过 Snapd 商店查询确认存在、使用 strict confinement。主要影响 Snap 外观。 |
| HHU 自动登录 | `hhu-login.timer` 已启用，启动约 2 分钟后及每约 10 分钟检查；NetworkManager dispatcher 在目标无线连接建立时触发同一服务。09:35 左右只读网关检查到登录成功页；10:09:48 唤醒后，既有服务实际重新提交认证并记录 `Login successful!`、退出码 0。 | 功能验证通过，保留现有 timer + dispatcher。`hhu-login.service` 是 oneshot，执行后 `inactive` 正常；停用的 `hhu-monitor.service` 不表示当前触发链失效。本轮未人为断网、注销校园网或重跑登录。 |
| HHU 文件权限 | `/etc/hhu-login/config.sh` 包含认证变量，权限为 `0644`，其他本机账号可读；`/etc/hhu-login` 及登录脚本归普通用户所有，root 服务执行该可写脚本。检查只确认变量名与权限，未读取凭据值。 | 把目录、脚本及配置的所有权收归 root，配置限制为 `0600`；目录权限要同时收紧，避免只修改文件后仍可被目录所有者替换。保留 dispatcher 可提取目标 SSID 的运行方式并验证服务成功。属于既有权限问题，无法归因为本次 KDE 安装。 |
| ChatGPT 自启动 | 应用菜单的用户级 `chatgpt.desktop` 带有本人要求的 `CODEX_CLI_PATH`；`~/.config/autostart/chatgpt.desktop` 只执行 `/usr/bin/chatgpt`，两个入口配置不一致。 | 将自启动与菜单入口的 CLI 覆盖及凭据后端统一；以重启后的实际后端可执行路径和版本验收，不能仅凭 desktop 文件认定运行版本。 |

钱包选择机制见 [Chromium 官方文档](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/linux/password_storage.md)。Snap 弹窗的检测和安装行为见 [Canonical 主题监测代码](https://github.com/canonical/snapd-desktop-integration/blob/main/src/sdi-theme-monitor.c)。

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

插电电源策略已调整。其余修复顺序建议为：Chrome / ChatGPT 凭据及启动入口 → 残留输入法启动项 → Snap 图标主题与 HHU 权限。对设置文件先保存原副本，逐项应用并验收；恢复文件可撤销用户配置改动。Snap 主题包可单独卸载回退。root 文件的所有权与权限变更需记录原值，回退意味着重新引入本页已确认的权限问题。

系统级安装与权限修复需要在可输入系统密码的本机终端授权；除本人随后要求的插电电源策略外，其余修复尚待实施。
