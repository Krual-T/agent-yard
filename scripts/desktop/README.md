# Linux 应用一体化窗口按钮

`codex-unified-titlebar.mjs` 为本机 Codex `26.1013.40934` 的 Linux 主窗口与独立聊天窗口生成补丁包：关闭额外的系统标题行，在原有顶部区域添加左侧红黄绿按钮。它以已安装的 native-titlebar 补丁包为输入，不支持直接处理其他版本或未修改的官方包。

```bash
node scripts/desktop/codex-unified-titlebar.mjs SOURCE.asar NEW.asar
```

输入版本与两个主脚本替换位置必须匹配，输出文件必须不存在。只修改 `.vite/build/main-CLu1A25j.js` 和 `.vite/build/preload.js`；其他资源按原内容复制，维护 ASAR 已有的完整性元数据。主脚本与 preload 在生成时检查语法。

按钮使用窗口原有的关闭、最小化、最大化接口。IPC 只注册在 Linux 主窗口和独立窗口，只接受该窗口主 frame 的三个固定动作；未增加网页 bridge。顶部已有菜单或标题区域时预留按钮位置，无菜单的登录页提供拖动区域。快捷唤醒窗口保持原行为。

这是针对本机版本的补丁，应用升级可能覆盖它。升级后须重新检查源码与布局，不能把旧版包恢复到新版应用中。

## 本机安装与回退

本次候选包、安装前副本、安装和回退脚本位于：

`/home/Shaokun.Tang/.local/share/lifekernel/backups/codex-unified-titlebar.Py9dZb/`

最终候选为 `app-v3.asar`，将本人指出不合适的绿色 `+` 改为悬停时显示的斜向展开图标。脚本先逐字节比较当前包与预期版本，检测到其他修改就停止；安装到同目录临时文件后原子替换，不重启现用 App。

```bash
pkexec /bin/sh /home/Shaokun.Tang/.local/share/lifekernel/backups/codex-unified-titlebar.Py9dZb/install.sh
```

回退到此前有独立 KDE 标题行的版本：

```bash
pkexec /bin/sh /home/Shaokun.Tang/.local/share/lifekernel/backups/codex-unified-titlebar.Py9dZb/restore.sh
```

系统侧备份为 `/usr/lib/chatgpt/resources/app.asar.before-unified-titlebar-26.1013.40934`。更早的 `app.asar.before-native-titlebar-26.1013.40934` 是最初未加原生标题栏的版本，不是此次回退目标。回退脚本已检查语法，未在真实应用上执行。

## 验证范围

2026-10-20，本机隔离副本使用独立 user-data 与 Codex home 启动，不加载真实账号：

- 最终候选只改上述两文件，其余 21,200 个打包文件逐字节一致；其他条目的元数据保留。
- 窗口控制处理函数覆盖关闭、最小化、最大化、还原、退出全屏，以及子 frame 和其他平台／窗口类型的排除。
- 登录页实际显示按钮；点击最小化、最大化、还原、关闭均生效；拖动成功，110% 缩放时仍显示按钮。
- 已登录主界面、独立聊天窗口的布局，以及正式 App 完整重开后的效果尚待实际验收。当前有任务使用 Codex，不能为验收中断它们。

隔离启动时同时指定 `CODEX_ELECTRON_USER_DATA_PATH` 与 `--user-data-dir`，避免 Chromium 早期单实例逻辑复用真实窗口；临时路径需足够短以满足 Unix socket 路径限制。二进制与 `resources/app.asar` 使用实际副本，其他资源可只读复用系统文件。

## VS Code 一体化红黄绿

`vscode-traffic-lights.mjs` 与 `vscode-traffic-lights.css` 针对本机 VS Code `1.133.0`。保留 `window.titleBarStyle=custom`，将 `window.controlsStyle` 设为 `custom`；通过追加 CSS，将应用现有的三个操作按钮移到左侧并绘成红黄绿，给菜单预留位置。按钮事件仍由 VS Code 处理，不新增 IPC 或扩展。

```bash
node scripts/desktop/vscode-traffic-lights.mjs /usr/share/code/resources/app OUTPUT_DIRECTORY
```

生成器要求原 CSS 与 VS Code 既有完整性清单一致；输出修改后的 CSS，并只更新 `product.json` 中该 CSS 原有的校验项。应用升级后须重新核对，不直接重复使用旧文件。

本机原样式、原清单、私人设置备份与脚本位于 `/home/Shaokun.Tang/.local/share/lifekernel/backups/vscode-traffic-lights.wt8uFB/`，最终生成物在其 `final/` 子目录。`install.sh` 与 `restore.sh` 均经 `pkexec /bin/sh` 执行，先核对目标仍是预期版本。回退脚本恢复样式和清单；设置中重置 `window.controlsStyle` 即恢复默认按钮模式。不要整份覆盖之后可能已变更的用户设置。

隔离窗口验证了浅色和深色主题、800px 窄窗口、最小化、最大化、还原和关闭。绿色图标按本人反馈改为斜向展开标记。正式安装后已使用本人原设置打开空窗口，确认红黄绿与菜单、搜索框处于同一行，且未增加 KDE 标题行。

## Codex App 连接本机共享 daemon

`chatgpt-shared-daemon.sh` 用于 DT-Home 上的 Linux App：清除 `CODEX_CLI_PATH` 与强制 CLI 传输设置，确保共享 daemon 已启动，然后经稳定控制 socket 直接连接。App 的本地项目仍使用本地宿主；保留 KWallet 密码存储和传入的 deep link 参数。已有后台会复用，脚本不主动更新或重启它。

已安装为 `~/.local/bin/chatgpt-shared-daemon`。菜单文件 `~/.local/share/applications/chatgpt.desktop` 的 `Exec` 为 `/home/Shaokun.Tang/.local/bin/chatgpt-shared-daemon %U`，开机自启动 `~/.config/autostart/chatgpt.desktop` 使用同一路径且不带 `%U`。直接执行 `/usr/bin/chatgpt` 不会应用这项配置。

此路径已在 App `26.1013.40934` 和正在运行的 CLI `0.164.0` 上验证 WebSocket 初始化与实际 socket 对端。冷启动、后续 App 版本需另行验证。安装记录和原启动文件的回退入口见[设备与访问](../../wiki/infrastructure/devices-and-access.md#访问与数据边界)。
