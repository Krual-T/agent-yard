# ThinkPad HHU 自动登录

Pad 6 的 Android 实现已于 2026-11-07 安装启用，使用 DroidBridge Root 调度；构建、查看和回退入口见 [Android 说明](android/README.md)。

本目录维护 `Shaokun.Tang-ThinkPad` 上的校园网自动登录。**2026-10-21 09:37 已按本人授权安装并启用，代码版本为 `0ac7b00`。** 本人确认主要症状为“使用中突然没网，Wi-Fi 仍连着”。账号、密码、运营商和目标 SSID 继续从本机 `/etc/hhu-login/config.sh` 读取；此配置不进入 Git。

**2026-10-26 已按本人授权安装并启用本机旧会话恢复，实现提交为 `0dc68275`。** 五个安装文件与仓库实现逐字节一致，timer 已启用；只读检查确认当前校园认证有效，受限会话状态文件已生成。真实终端超限后的回收效果待自然故障验收。

**2026-11-07 自然恢复已验收：** 16:11:27 请求休眠，21:50:26 开盖唤醒，21:50:32 自动重新登录并确认校园认证成功。当天 12:00—16:11 定时检查持续执行；长时间离线与休眠区间重合，timer 不会唤醒已休眠的电脑。与 Pad 同次排查的时间线见[断网记录](../../wiki/infrastructure/pad6-hhu-autologin.md#2026-11-07-下午断网排查)。

## 已确认的问题

原 NetworkManager dispatcher 只处理固定无线接口的 `up` 事件，并把连接配置的名称当作 SSID。Wi-Fi 保持连接而门户认证失效时，只能依赖每约 10 分钟运行的 timer。原 `hhu-login.service` 总超时为 10 秒，而 SSID 查询、门户查询与登录请求各自可用 5 秒，耗时上限不匹配。

2026-10-21 09:11 的实际日志显示：无线连接成功后约 2 秒认证完成。因此本次证据支持修复触发覆盖和失败恢复，不能认定每次连接都失效。旧 `hhu-monitor.service` 已停用；本方案继续使用现有 dispatcher、oneshot service 和 timer。

## 改动后的行为

| 场景 | 当前行为 |
| --- | --- |
| 连接建立、IPv4 租约更新、连接重新应用 | dispatcher 非阻塞启动同一个 service |
| NetworkManager 报告 `PORTAL` 或 `LIMITED` | 触发检查；全局事件没有接口名和连接名也可处理 |
| 认证过期但没有网络事件 | 每次 service 结束约 30—31 秒后兜底检查；开机约 15 秒后开始 |
| 已在线 | 只查询门户状态，不重复认证；不主动扫描 Wi-Fi |
| 其他 SSID、Wi-Fi 未连接 | 跳过 HTTP；发送凭据前再次确认实际 SSID |
| 短暂网络错误 | 本轮最多尝试 3 次，重试前分别等待 2、5 秒；service 总上限为 90 秒 |
| 登录返回终端超限 `limit_users_Err` | 核对已保存旧会话的账号、MAC 和会话标识；校园网确认属于本机后，提交单个会话下线并重试登录 |
| 其他明确拒绝，或旧会话无法核对 | 停止本轮重试，5 分钟内继续探测但暂停提交认证 |
| 事件重复、timer 同时到期 | systemd 合并启动请求，文件锁防止手工运行并发 |

所有校园认证请求通过指定无线接口直连，绕过 HTTP 代理环境；保留现有门户地址、双重 URL 编码及表单字段。密码通过 stdin 传递给编码器和 curl；日志不写账号、密码、门户参数或完整响应。收到成功响应后，再查询一次门户成功页才记录认证已确认。

30 秒是上一次检查结束后的间隔，网络错误与系统调度会增加耗时。睡眠期间不会唤醒电脑；恢复连接时由事件触发，未发生连接事件则由恢复后的 timer 兜底。门户显示已认证只代表校园认证状态，不能保证所有外部网站可达。Wi-Fi 信号、DHCP、代理或上游互联网故障仍需要分别诊断。

事件语义依据 [NetworkManager dispatcher](https://networkmanager.dev/docs/api/latest/NetworkManager-dispatcher.html)；定时与睡眠语义依据 [systemd.timer](https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html)，已核对本机随包手册。

## 本机旧会话恢复

校方[常见问题](https://hhic.hhu.edu.cn/cjwt/list.htm)将 `limit_users_Err` 解释为认证终端超限，并提供自助服务下线终端的处理办法。2026-10-26 实读校园门户的 `AuthInterFace.js`，确认 `getOnlineUserInfo` 和 `logout` 均接受单个 `userIndex`。候选复用这组接口；账号密码继续用于现有登录请求，下线请求只携带经过核对的旧会话标识。

正常在线时，脚本把本机账号、无线 MAC 和成功页中的会话标识保存到 `/var/lib/hhu-login/session.json`，文件权限为 `0600`，目录权限为 `0700`。该目录由 systemd 的 `StateDirectory` 创建，重启后保留。文件包含动态会话信息，留在受限本机目录；日志和 Git 均不保存其内容，文件也不保存密码。

只有登录响应包含 `limit_users_Err` 时才进入恢复流程。脚本先检查保存的账号和 MAC 与本机一致，再向校园网查询旧会话，要求返回的账号、MAC 和会话标识全部吻合，提交下线前再次检查实际 SSID 和 MAC。2026-10-26 的真实只读查询返回 `result=wait`，同时返回匹配的 MAC、会话标识及非空账号；候选接受 `success` 和 `wait`，并始终核对这三个身份字段。每次提交下线前先保存五分钟冷却时间，响应丢失时也能避免重复提交。

候选需要先观察到一次本机已认证成功页。首次安装时已经无法登录、旧门户标识已失效，或校园网无法返回旧会话身份时，脚本记录需要使用自助服务处理。真实终端超限后的旧会话查询及回收效果仍待现场验收；当前没有主动下线、断开 Wi-Fi 或注销其他终端。

## 验证

在 LifeKernel 根目录运行：

```bash
python3 -B -m unittest discover -s scripts/hhu-login -p 'test_*.py' -v
for script in hhu-login.sh 99-hhu-login manage.sh; do bash -n "scripts/hhu-login/$script"; done
sudo systemd-analyze verify scripts/hhu-login/hhu-login.service scripts/hhu-login/hhu-login.timer
sudo bash scripts/hhu-login/hhu-login.sh --check
```

10 项隔离测试通过，覆盖在线不重复认证、非目标网络、短暂失败后恢复、连续失败的次数上限、真实成功状态确认、切网竞态、拒绝后的冷却、并发锁与 dispatcher 事件。安装后只读检查已在当前校园 Wi-Fi 上确认门户处于已认证状态；`--check` 不提交认证、不改运行状态，需认证时退出码为 10。系统配置权限已收紧，该命令需 root 读取配置。

2026-10-26 的 18 项隔离测试通过，新增覆盖终端超限后回收单个本机会话并重新登录、账号或 MAC 或会话不符时停止、缺少旧会话、下线响应丢失后的冷却、只读检查保持状态目录不变，以及查询期间切网。Shell 语法检查通过；使用客户端对真实 `getOnlineUserInfo` 的只读查询成功，返回的 MAC 与本机一致。安装器已以管理员身份完成 `systemd-analyze verify`。

当日安装后核对五个文件与仓库逐字节一致；timer 为 enabled、active/waiting，oneshot service 上次结果为 success、退出码为 0，结束后 inactive/dead 属于正常状态。`--check` 返回 0，确认门户已认证。`/var/lib/hhu-login/` 为 root 专属 `0700`，生成的 `session.json` 为 root 专属 `0600`；现有凭据配置仍为 `0600`。没有主动断网或提交真实下线请求。

2026-10-21 安装后四个文件与仓库实现逐字节一致；service 运行成功，timer 已启用，日志确认 09:37:05、09:37:35、09:38:06、09:38:37 自动检查，间隔 30—31 秒。09:38:44 向已安装 dispatcher 传入模拟 `LIMITED` 事件，service 随即成功运行，之后 timer 于 09:39:14 继续运行。NetworkManager 进程保持原 PID 1074；校园 Wi-Fi 显示 `connected:full`，直连 HTTPS 检查返回 200。

安装时未主动断开 Wi-Fi、退出校园网或挂起电脑。2026-11-07 已观察到真实休眠唤醒后的自动重新认证，时间线见本文开头；终端超限回收仍待自然故障验收。

## 安装与恢复

2026-10-21 的初版与 2026-10-26 的旧会话恢复更新均已安装。后续再次安装前先查看活跃任务和 HHU 服务状态，确认操作不会打断正在运行的认证；使用已合入主工作区的脚本：

```bash
sudo bash /home/Shaokun.Tang/Projects/LifeKernel/scripts/hhu-login/manage.sh install
```

安装器针对当前已核实的 timer 软链接布局：`/etc/systemd/system/hhu-login.timer` → `/etc/hhu-login/systemd/hhu-login.timer`。候选替换原有四个文件并增加 `hhu-session.py`，把登录目录、脚本和配置权限收归 root；配置为 `0600`，目录为 `0700`。安装器暂时停止 HHU timer/service，随后重载 systemd 并启用更新，不重启 NetworkManager 或断开 Wi-Fi。

安装器会备份原有文件，并记录新增文件在安装前是否存在。安装失败或执行备份中打印的 `restore` 命令时恢复旧文件与 timer 状态；安装前不存在的辅助脚本会被移除。凭据内容和已产生的受限会话状态保留。升级流程已实机执行，恢复入口未实际执行。

2026-10-26 更新前的五个目标文件、权限及 timer 状态保存在 `/var/backups/hhu-login.fl4jYmAr/`（root 专属 `0700`），其中标记 `hhu-session.py` 在安装前不存在。回到 2026-10-21 版本使用：

```bash
sudo bash /var/backups/hhu-login.fl4jYmAr/manage.sh restore /var/backups/hhu-login.fl4jYmAr
```

2026-10-21 初版安装前的原脚本、dispatcher、service、timer，以及原权限和 timer 启用状态保存在 root 专用 `/var/backups/hhu-login.kCfYfXFU/`（`0700`）；没有复制账号密码配置的内容。该历史入口核对四个目标文件，发现后续修改时停止，避免覆盖新改动。当前更新应优先使用上方 2026-10-26 的恢复入口。

```bash
sudo bash /var/backups/hhu-login.kCfYfXFU/manage.sh restore /var/backups/hhu-login.kCfYfXFU
```

安装已实机执行并验证，恢复入口通过语法检查但尚未实际回退。恢复后备份保留。后续仍需观察真实终端超限时的恢复表现；本次没有为测试而中断现用网络。
