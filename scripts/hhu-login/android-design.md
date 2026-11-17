# Pad 6 校园网自动登录实现说明

2026-11-17 部署 `1.1.0`：KernelSU 独立服务持续触发，ARM64 Go 程序完成已保存 Wi-Fi 的有界重连和门户认证。操作、构建及回退入口见 [Android 说明](android/README.md)，故障历史和实机验收统一见 [Pad 记录](../../wiki/infrastructure/pad6-hhu-autologin.md)。Linux 的 dispatcher、systemd service 和 timer 沿用原实现。

## 设备与调度

Pad 6 为 Android 16 / API 36、ARM64 `pipa`，已有 KernelSU、系统 curl、BusyBox 和 DroidBridge Root 0.5.8。DroidBridge 用于部署时的官方 root 操作；旧版 HHU 三条规则已停用。独立模块 `/data/adb/modules/hhu_login` 使用 KernelSU 的开机 `service.sh` 入口，运行时无需模型、电脑、Termux 或用户解锁。

启动脚本与 Go 守护进程分别持有文件锁，保证单实例。守护进程立即检查一轮，再使用包含休眠时间、可唤醒设备的 `CLOCK_BOOTTIME_ALARM` 等待 60 秒。每轮持有 90 秒内核超时的唤醒锁，正常结束即释放；认证程序预算 80 秒，父进程 85 秒强制终止该轮进程组。失败轮次结束后继续调度，守护进程异常退出后脚本等待 5 秒再启动。

服务只覆盖最新 `service.json`，日志最多两份约 64 KiB。该路径避免累计自动化 Task 的历史上限。DroidBridge 0.5.8 在第 500 轮无法收尾的机制与现场证据保存在故障记录，原模块未在此次升级中替换。

KernelSU 接口依据见[模块说明](https://kernelsu.org/guide/module.html)；唤醒时钟与 `CAP_WAKE_ALARM` 要求见 [timerfd_create](https://man7.org/linux/man-pages/man2/timerfd_create.2.html)。候选部署前在实机检查时钟与唤醒锁可用性。

## Wi-Fi 关联恢复

一次普通运行先取得 `login.lock`，再检查 Wi-Fi。目标已关联或 Wi-Fi 关闭时直接进入后续检查或跳过；未关联时运行一个 root `app_process` Java 适配器，调用 Android 16 的 `IWifiManager`。Java 通过反射使用当前 ROM 已有的 Wi-Fi framework，无需安装 APK。

适配器确认 Wi-Fi 开启、没有其他已连接或正在连接的网络；按 SSID 查找允许自动加入的唯一已保存网络 ID，同一 ID 的 open/OWE 表示去重处理。目标须在 30 秒内扫描结果中可见，旧扫描会先触发一次扫描并最多等 3 秒。连接前重新核对关联状态、保存项和自动加入偏好，再调用 `enableNetwork(id, true, "com.android.shell")`。它复用已有配置；Go 程序随后最多等 16 秒取得有效关联与 IPv4。

当前接口的行为来自 Android 16 的 [WifiServiceImpl](https://android.googlesource.com/platform/packages/modules/Wifi/+/refs/heads/android16-release/service/java/com/android/server/wifi/WifiServiceImpl.java)。`enableNetwork(..., true, ...)` 按已有 ID 进入连接流程，保留 MAC 策略、代理、IP 和安全配置。目标不可见、自动加入已关闭或检测到切网时，本轮跳过，后续周期继续观察。

## 门户认证与本机会话

`cmd wifi status` 提供实际 SSID、MAC、IPv4 和 supplicant 状态；格式未知或数据不完整时停止认证。门户探测、登录、查询和下线共用系统 curl 参数：`--interface wlan0 --noproxy '*' --resolve eportal.hhu.edu.cn:80:10.96.0.155`。该组合已在现有 VPN 路由下实测，域名目标固定到校园门户 IP；curl 各请求限制连接与总耗时。

认证遵循已有 Linux 版 `hhu-login.sh`、`hhu-session.py` 的协议和恢复约束：

1. 先探测门户。预期协议、主机、端口及归一化成功页路径完全匹配后，才认定已在线，记录本机会话并清除认证拒绝冷却。
2. 未认证时核对门户重定向目标和查询参数；提交凭据前再次核对 SSID、MAC、IPv4，避免切网期间发送。
3. 账号、密码、运营商、queryString 使用双重百分号编码，空格保持 `%20`；敏感参数走 curl stdin，登录 POST 不跟随重定向。随后以实际成功页确认结果。
4. 短暂错误最多尝试三次，间隔 2、5 秒；每次重试先重新探测，覆盖请求成功而响应丢失。明确拒绝后设置五分钟认证冷却，期间持续探测。
5. 只有 `limit_users_Err` 才尝试回收 Pad 的旧会话。保存账号与当前实际 MAC 一致，并且 `getOnlineUserInfo` 返回 `success` 或 `wait`、账号/MAC/userIndex 三者一致，才允许下线；提交前还要复核 Wi-Fi。
6. 下线请求提交前先原子保存五分钟下线冷却。响应丢失仍保留；确认成功后清除旧 index 并立即重新登录，保存新成功会话时保留尚未到期的下线冷却。

`config.json` 与 `session.json` 位于 root 专属目录，文件 `0600`；状态更新使用同目录临时文件、fsync 和原子替换。Pad 保留自己的会话记录，其他设备的会话不参与恢复。日志仅记录固定状态，不打印凭据、MAC、动态会话信息、完整门户响应或私密 URL。

## 部署与验收

`deploy.py upgrade` 先通过 SSH 上传隔离候选，再以官方 MCP 验证版本、只读门户探测、内核唤醒与 Wi-Fi 接口。通过后备份原程序、模块、安装收据及规则启用状态，停止原调度，再安装正式程序与禁用的新模块；正式检查与普通运行成功后启动服务，并确认首轮心跳和 PID。

DroidBridge 遗留任务无法取消时，先停用旧规则，再证明没有 HHU 进程且登录锁空闲，保留该条历史元数据。已完成的历史条目直接略过，避免查询已裁剪的 Task。BusyBox ash 执行启动与停止脚本，保留文件锁所用的描述符。升级失败自动恢复上一版本与规则状态，凭据和独立会话原地保留；临时候选随后清理。

离线回归覆盖原认证协议与恢复限制，以及跨越 500 轮、失败后继续执行、互斥、有界日志、时钟取消、已保存网络设置保留和部署回退。实机验收的实际时间、断网恢复、息屏观察及尚待验证的场景记录在 Wiki，避免把实现能力写成已发生的验收结果。
