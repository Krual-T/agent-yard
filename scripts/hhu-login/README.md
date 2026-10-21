# ThinkPad HHU 自动登录

本目录维护 `Shaokun.Tang-ThinkPad` 上的校园网自动登录。**2026-10-21 09:37 已按本人授权安装并启用，代码版本为 `0ac7b00`。** 本人确认主要症状为“使用中突然没网，Wi-Fi 仍连着”。账号、密码、运营商和目标 SSID 继续从本机 `/etc/hhu-login/config.sh` 读取；此配置不进入 Git。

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
| 登录被明确拒绝 | 停止本轮重试，5 分钟内继续探测但暂停提交认证 |
| 事件重复、timer 同时到期 | systemd 合并启动请求，文件锁防止手工运行并发 |

所有校园认证请求通过指定无线接口直连，绕过 HTTP 代理环境；保留现有门户地址、双重 URL 编码及表单字段。密码通过 stdin 传递给编码器和 curl；日志不写账号、密码、门户参数或完整响应。收到成功响应后，再查询一次门户成功页才记录认证已确认。

30 秒是上一次检查结束后的间隔，网络错误与系统调度会增加耗时。睡眠期间不会唤醒电脑；恢复连接时由事件触发，未发生连接事件则由恢复后的 timer 兜底。门户显示已认证只代表校园认证状态，不能保证所有外部网站可达。Wi-Fi 信号、DHCP、代理或上游互联网故障仍需要分别诊断。

事件语义依据 [NetworkManager dispatcher](https://networkmanager.dev/docs/api/latest/NetworkManager-dispatcher.html)；定时与睡眠语义依据 [systemd.timer](https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html)，已核对本机随包手册。

## 验证

在 LifeKernel 根目录运行：

```bash
python3 -B -m unittest discover -s scripts/hhu-login -p 'test_*.py' -v
for script in hhu-login.sh 99-hhu-login manage.sh; do bash -n "scripts/hhu-login/$script"; done
sudo systemd-analyze verify scripts/hhu-login/hhu-login.service scripts/hhu-login/hhu-login.timer
sudo bash scripts/hhu-login/hhu-login.sh --check
```

10 项隔离测试通过，覆盖在线不重复认证、非目标网络、短暂失败后恢复、连续失败的次数上限、真实成功状态确认、切网竞态、拒绝后的冷却、并发锁与 dispatcher 事件。安装后只读检查已在当前校园 Wi-Fi 上确认门户处于已认证状态；`--check` 不提交认证、不改运行状态，需认证时退出码为 10。系统配置权限已收紧，该命令需 root 读取配置。

安装后四个文件与仓库实现逐字节一致；service 运行成功，timer 已启用，日志确认 09:37:05、09:37:35、09:38:06、09:38:37 自动检查，间隔 30—31 秒。09:38:44 向已安装 dispatcher 传入模拟 `LIMITED` 事件，service 随即成功运行，之后 timer 于 09:39:14 继续运行。NetworkManager 进程保持原 PID 1074；校园 Wi-Fi 显示 `connected:full`，直连 HTTPS 检查返回 200。

尚未人为断开真实 Wi-Fi、退出校园网、挂起电脑或测试真实重新认证；不能把模拟通过等同于现场恢复验收。

## 安装与恢复

本次安装授权与管理员认证已完成。以后重新安装时，先查看活跃任务和 HHU 服务状态，确认操作不会打断正在运行的认证；使用已合入主工作区的脚本：

```bash
sudo bash /home/Shaokun.Tang/Projects/LifeKernel/scripts/hhu-login/manage.sh install
```

安装器针对当前已核实的 timer 软链接布局：`/etc/systemd/system/hhu-login.timer` → `/etc/hhu-login/systemd/hhu-login.timer`。替换四个文件，并把登录目录、脚本和配置权限收归 root；配置为 `0600`，目录为 `0700`。安装器暂时停止 HHU timer/service，随后重载 systemd 并启用更新，不重启 NetworkManager 或断开 Wi-Fi。

本次原脚本、dispatcher、service、timer，以及原权限和 timer 启用状态已保存在 root 专用 `/var/backups/hhu-login.kCfYfXFU/`（`0700`）；没有复制账号密码配置的内容。恢复原文件与权限时保留当前凭据内容；若四个目标文件已被后续修改，恢复入口停止并要求核对，避免覆盖新改动。安装中途报错会尝试恢复原配置。

```bash
sudo bash /var/backups/hhu-login.kCfYfXFU/manage.sh restore /var/backups/hhu-login.kCfYfXFU
```

安装已实机执行并验证，恢复入口通过语法检查但尚未实际回退。恢复后备份保留。后续仍需观察真实认证失效时的恢复表现；本次没有为测试而中断现用网络。
