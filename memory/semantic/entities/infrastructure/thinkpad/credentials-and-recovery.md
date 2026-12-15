---
type: Note
title: ThinkPad KDE 凭据迁移与应用恢复
description: GNOME到KWallet迁移、应用恢复、HHU连接与当时核查过程
tags:
- infrastructure
- thinkpad
- kde
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:56+08:00"
sources:
- id: original-record
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/infrastructure/thinkpad-kde-desktop.md
  author: project:lifekernel
---

# ThinkPad KDE 凭据迁移与应用恢复

本页保存带日期的配置与核查记录，运行状态按原确认时间理解。总览见[ThinkPad KDE记录](/semantic/entities/infrastructure/thinkpad-kde-desktop.md)。

## 主要发现与处理建议

| 对象 | 已确认的事实与影响 | 建议及验证方式 |
| --- | --- | --- |
| 合盖与闲置休眠 | 原 GNOME 的插电、用电池闲置动作均为 `nothing`，`logind.conf` 的合盖动作也为 `ignore`。KDE PowerDevil 接管后，初次检查发现插电合盖及闲置 15 分钟均会挂起；日志确认 09:38、09:39、09:42 合盖后实际睡眠，最后一次于 10:09 恢复。 | 10:16 已关闭插电合盖挂起与空闲自动挂起，并完成配置重载与运行态核验；电池策略保持原值。当前规则、验证边界及回退见下方“插电常驻策略”。 |
| Chrome / ChatGPT 钱包 | 初次检查时应用按 KDE 环境请求尚未创建的 KWallet，原凭据仍在 GNOME Keyring。本人已创建有密码保护的 `kdewallet`，13 条旧凭据与 Chrome / Chromium 原生密钥已迁入，默认 Secret Service 已由 KWallet 接管。 | Chrome / ChatGPT 的持久启动入口已固定为 `kwallet5`；Chrome 保存密码与 Cookie 解密通过，并已启动原 Profile 2。ChatGPT 当前进程保持运行，重启后登录状态仍待验收。详见下方“凭据迁移结果”。 |
| Fcitx 5 / Rime | 原生 Fcitx 5、Rime 已加载，Qt 5/6、GTK 2/3/4 模块及图形会话变量齐全。用户启动目录另有 `org.fcitx.Fcitx5.desktop`，调用已卸载的 Flatpak `org.fcitx.Fcitx5`，每次登录报 `not installed`；实际工作的入口是 `fcitx5.desktop`。 | 已备份并为残留 Flatpak 启动项设置 `Hidden=true`，保留原生入口及 Rime 词库、方案。2026-10-20 已在 Qt 临时文档中验收中文候选和提交，详见全面对标状态；其他应用未据此逐一认定通过。 |
| Snap 主题提示 | Snapd 查询显示 GTK `Breeze`、鼠标 `breeze_cursors`、声音 `freedesktop` 均为 `installed`；图标 `breeze`、`breeze-dark` 为 `available`，尚未安装。09:18 的补装尝试返回 `access denied`，09:33 切换深色图标后再次提示缺失。 | 补装 `icon-theme-breeze`，随后检查 Firefox 等 Snap 的 `icon-themes` 内容连接及主题 API；该包已通过 Snapd 商店查询确认存在、使用 strict confinement。主要影响 Snap 外观。 |
| HHU 自动登录 | 2026-10-19 唤醒后、2026-10-21 09:11 连接后均曾实际认证成功。本人确认主要问题是使用中突然没网但 Wi-Fi 仍连接。 | 2026-10-21 09:37 已安装事件补充、30 秒兜底及有限重试；真实 timer 连续运行和模拟受限事件触发已验证，详见下节。`hhu-login.service` 为 oneshot，执行后 `inactive` 正常；旧 monitor 继续停用。 |
| HHU 文件权限 | 原认证配置为 `0644`，登录目录及脚本归普通用户所有，root 服务执行该脚本。 | 2026-10-21 已把目录、脚本及配置收归 root，配置限制为 `0600`、目录为 `0700`；实机权限核验通过，原权限保留在本次备份中。 |
| ChatGPT 自启动 | 菜单与自启动的 CLI 覆盖已于 2026-10-29 按本人新要求撤销，改为共享 daemon 启动器。 | 本地 App 已实际连到 Yard 的后台，保留 `kwallet5`；当前配置、验证边界和回退见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md#访问与数据边界)。 |

钱包选择机制见 [Chromium 官方文档](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/linux/password_storage.md)。Snap 弹窗的检测和安装行为见 [Canonical 主题监测代码](https://github.com/canonical/snapd-desktop-integration/blob/main/src/sdi-theme-monitor.c)。

### HHU 触发与失败恢复

2026-10-21，本人反馈这台电脑的 HHU 自动登录触发不够好，随后确认症状为“使用中突然没网，Wi-Fi 仍连着”，并明确要求开始修改。检查确认原服务总超时仅 10 秒，而 SSID 查询、门户查询与登录请求各自最多使用 5 秒；SSID 查询默认可能触发扫描。证据支持修复等待较长、恢复事件不足和时间预算不匹配的问题，尚不能判定本人此前某一次故障一定由校园认证失效导致。[本人说明与安装授权](conversation://codex/01a15c03-6c0b-7582-991f-7ab986c048cb)

09:37 已安装代码版本 `0ac7b00`，保留已有校园认证协议，复用 dispatcher、service、timer：连接建立、IPv4 租约更新、连接重新应用及 `PORTAL`／`LIMITED` 状态变化均可触发；每次检查结束约 30—31 秒后兜底；最多 3 次尝试，间隔 2、5 秒。仅在目标 SSID 且门户要求认证时提交，明确拒绝后暂停提交 5 分钟，已在线时只探测。实现、安装与恢复入口见 [HHU 脚本说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/hhu-login/README.md)。

10 项隔离测试、Bash 语法和 systemd 配置检查通过。本人完成管理员认证后，四个系统文件与仓库版本逐字节比对一致，目录与配置权限核验通过。日志确认 09:37:05、09:37:35、09:38:06、09:38:37 自动检查，间隔 30—31 秒；09:38:44 给已安装 dispatcher 传入模拟 `LIMITED` 事件，service 随即成功执行，timer 随后继续运行。门户只读检查显示已认证，直连 HTTPS 返回 200，NetworkManager 保持原进程，Wi-Fi 显示 `connected:full`。[实机安装与验证](command://local/2026-10-21-hhu-login-installation-and-runtime-verification)

没有为验证而主动断网、注销校园认证或挂起电脑，真实重新认证与长期恢复效果仍待自然故障场景检验。原四个文件、权限及 timer 状态已备份到 `/var/backups/hhu-login.kCfYfXFU/`，目录权限为 `0700`；当前凭据内容未改，也未复制进备份。恢复入口见脚本说明，尚未实际回退。

2026-10-21 安装后的健壮性复核：09:37—09:51 的正常检查均成功，证明调度与已在线路径可运行，不能据此证明真实掉认证的恢复。现有代码只凭门户成功页 URL 判断认证有效，没有检验外网连通性；`result=fail` 统一冷却 5 分钟且冷却期间退出 0，缺少失败原因和当前状态的区分。下一步优先建议把认证状态、直连外网状态和需人工处理的拒绝分别呈现，再完善按原因重试；这些建议尚未实现。

复用现有隔离夹具的补测结果：登录响应丢失但会话已建立时，脚本会先复查，只有 1 次登录提交并成功退出；登录返回成功但成功页延迟更新的模拟中，共提交了 2 次登录，说明“等待状态生效”与“重新认证”应分开；人为构造的临时拒绝响应也进入 5 分钟冷却，下一轮退出 0。后两项为模拟验证，没有据此认定校园网当天实际返回过延迟或临时拒绝。

实读校方页面 JavaScript 确认已有 `getOnlineUserInfo`、`keepalive` 等接口。只读调用前者返回 `result=success`、`isSuccessService=true`，返回会话标识与当前会话匹配；该接口可作为下一步认证核验的候选，仍需验证离线和错误响应的语义。登录客户端实际处理验证码、首次改密和运营商信息等分支，现有脚本未区分这些需要人工处理的情况。成功页仅在 `keepaliveInterval>0` 时定时保活，而本次会话查询该字段为 `null`，尚无依据把掉线归因于缺少心跳。没有保存或展示会话标识、账号、余额等接口数据，也没有调用保活、退出或重新登录接口。

### HHU 终端名额与本机会话恢复

2026-10-26，本人反馈平常连接校园网，这台电脑断线后重连会遇到三台终端上限，系统仍认为旧终端在线，并询问能否自动下线自己。当天只读检查确认当前无线 MAC 与网卡出厂 MAC 一致，连接未配置每次随机 MAC，扫描随机化已关闭。旧认证会话残留是当前优先排查方向，具体故障尚未通过现场在线列表确认；校方 FAQ 将 `limit_users_Err` 解释为认证终端超限，并建议通过自助服务下线终端。

本机旧会话恢复复用原自动登录流程：正常在线时保存受限本机会话信息，明确终端超限后核对账号、MAC 和旧会话标识，再提交单个会话下线并重新认证。18 项隔离测试通过，真实查询接口返回了与本机相符的 MAC 和会话标识。本人随后明确授权启用，并要求检查 Windows 现有自动登录程序。

2026-10-26，本人提供管理员认证后，已安装并启用实现提交 `0dc68275`。五个系统文件与仓库逐字节一致；timer 为 enabled、active/waiting，oneshot service 上次执行成功；只读检查确认门户已认证，受限会话文件已生成且为 root 专属 `0600`。真实旧会话回收待自然故障验收，本轮没有主动断网或下线。适用范围和本次备份 `/var/backups/hhu-login.fl4jYmAr/` 的恢复入口统一见 [HHU 脚本说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/hhu-login/README.md#本机旧会话恢复)。

## GNOME 卸载与配置接续方案

2026-10-19，汤少坤质疑逐应用修补是否解决了根本问题，提出“不必迁移”或“写脚本同步到 KDE”的可能性，随后补充“gnome 可能要卸载了”。目前尚未确定卸载范围，也未授权执行卸载；不能把这一表述记成已决定删除全部 GNOME 组件。[本轮讨论](conversation://codex/01a151c3-6752-7112-99b4-34a27ea1fa26)

讨论初期曾提出保留独立 GNOME Keyring 的方案；本人随后明确选择将密码迁到 KDE，当前方案已改为一次性迁移至 KWallet。共用的服务与应用资料继续原位使用，不常驻同步两套凭据库。此次迁移不等同于授权卸载 GNOME 桌面或删除原钥匙串。

10:26—10:27 的包依赖和模拟事务确认：

- 当前登录管理器仍为 GDM，`sddm` 未安装。GDM 明确依赖 `gnome-shell`；模拟移除 `ubuntu-desktop`、`ubuntu-desktop-minimal`、`ubuntu-session`、`gnome-shell` 会连带删除 GDM 及相关扩展，共 10 个包。因此实际卸载前应先安装并配置替代登录管理器，例如 SDDM，并验证能够进入 Plasma。
- `gnome-keyring` 的包依赖不要求保留 GNOME Shell。模拟同时保留 Keyring、引入 `sddm` 和 `sddm-theme-breeze`、移除上述 GNOME 桌面包，依赖解析成功；这仅证明包组合可成立，尚未验证新登录入口与钥匙串解锁。模拟事务还选择了 Keyring 相关更新，不能直接把输出当作已经批准的实际安装范围。
- 移除桌面元包后，APT 把大量软件标为自动安装且不再需要，其中包括字体、指纹、打印和其他应用组件。后续清理应先确认仍需的软件及其安装标记，不能直接删除这份候选列表中的全部软件包。这次依赖模拟未执行软件变更；后续仅安装了下方所列的 3 个钱包相关包，未卸载桌面、执行 `autoremove` 或切换登录管理器。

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

## 本轮执行与后续入口

09:32—10:12 的初次检查只查询配置、状态和日志，并做临时启动与网络验证；未安装包、创建 KWallet、修改自启动或切换默认凭据后端。10:16 的电源配置变更已单列于上方。没有读取或导出校园网密码、钱包内容、Chrome Cookie 和浏览器保存密码。

09:36 通过临时用户服务 `kde-audit-chrome-20261019.service`，使用原 Profile 2 与 `--password-store=gnome-libsecret` 打开 Chrome；X11 确认 `about:blank - Google Chrome` 窗口。启动了既有 Kimi WebBridge daemon，扩展曾成功连接；10:10 Chrome 已退出，连接随之消失。未据此把网页加载、账号登录和真实中文输入标成已通过。

后续已完成插电电源策略、KWallet 凭据迁移及应用入口对齐、失效 Flatpak 输入法启动项禁用；2026-10-20 又完成 Mac 风格配置和 Qt 中文输入验收。2026-10-21 已修复 HHU 文件权限，并安装触发与失败恢复改进；真实认证失效后的恢复仍需观察。Snap 图标主题仍待修复；还需验收 ChatGPT 下次重启、自动登录后的钱包解锁，以及真正卸载 GNOME 前的替代登录管理器。
