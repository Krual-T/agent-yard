# Pad 6 校园网自动登录

2026-11-17 已升级并启用 `1.1.0`。KernelSU 独立服务负责持续检查，Go ARM64 程序负责 Wi-Fi 恢复和门户认证。程序、凭据和调度均在 Pad 本地，电脑和 SSH 可以离线。

旧版故障是 DroidBridge 第 500 轮任务无法收尾，以及 Android 禁用校园网选网后缺少重新关联。此次改用独立服务，并通过 Android 已保存网络的 ID 发起连接。旧三条 HHU 规则保留并停用，历史与修复证据见 [Pad 记录](../../../wiki/infrastructure/pad6-hhu-autologin.md)。

## 自动恢复

KernelSU 开机执行 `/data/adb/modules/hhu_login/service.sh`，该脚本维持一个 `hhu-login --daemon`。守护进程每轮结束后设置 60 秒的 `CLOCK_BOOTTIME_ALARM`，到时唤醒检查；每轮持有最多 90 秒的唤醒锁，完成即释放。认证程序总预算 80 秒，父进程在 85 秒终止整轮进程组；失败后继续下一轮，守护进程退出后由脚本重启。

Wi-Fi 已开启、没有连接其他网络、存在唯一允许自动加入的校园网保存项、近期扫描可见目标时，程序调用 Android 16 的 `enableNetwork(savedId, true, caller)` 重新关联。保存项的 MAC、IP、代理和安全设置保持原值；Wi-Fi 关闭、连接中、其他 SSID 或目标不可见时跳过。取得校园 Wi-Fi 的有效 IPv4 后，才进入门户检查与认证。

门户请求继续使用系统 curl，绑定 `wlan0`、关闭代理，并固定解析 `eportal.hhu.edu.cn:80:10.96.0.155`。跨进程锁、认证与下线的五分钟冷却、本机旧会话的账号/MAC/userIndex 三重核对继续生效。协议和异常处理见[实现说明](../android-design.md)。

## 运行数据

`/data/adb/hhu-login/` 为 root `0700`，文件按下表限制权限：

| 文件 | 用途 |
| --- | --- |
| `hhu-login`（0700）、`hhu-wifi.jar`（0600） | 认证与服务程序、Android 已保存 Wi-Fi 接口适配 |
| `config.json`、`session.json`（0600） | 原有凭据及 Pad 独立会话；升级和回退均原地保留 |
| `login.lock`、`daemon.lock`、`service.lock`（0600） | 分别防止认证、守护进程和启动脚本重复执行 |
| `service.json`（0600） | 最新一轮的 PID、计数、起止时间及退出码，原子覆盖 |
| `service.log`、`service.log.1`（0600） | 状态日志，每份约 64 KiB，最多两份 |
| `supervisor.pid`、`installation.json`（0600） | 启动脚本 PID，以及版本、调度方式、旧规则和备份入口 |
| `backups/<编号>/`（0700） | 升级前程序、模块、收据和规则启用状态，不回滚凭据或会话 |

KernelSU 模块只有 `module.prop`、`service.sh` 和 `skip_mount`，无需挂载系统目录。日志不含账号、密码、MAC、动态会话字段或完整门户响应。

## 状态与回退

在本目录执行，安装端需已有 `ssh pad6`。部署工具通过 SSH 在内存中读取 Pad 的 loopback MCP 配置，使用官方 DroidBridge 执行设备检查和停用旧规则。

```bash
python3 -B deploy.py status
ssh pad6 'su -c "/data/adb/hhu-login/hhu-login --check"'
python3 -B deploy.py rollback
```

`status` 同时核对门户、旧规则和新服务 PID。`--check` 只读，退出码为 0 已认证、10 需认证、11 未关联目标、1 探测错误；它不重连、不登录、不写会话。`--check-runtime` 检查唤醒时钟、临时有界唤醒锁和已保存 Wi-Fi 接口；默认执行一次完整恢复，`--daemon` 持续运行。

回退停止新服务，恢复最近备份的程序、模块、安装收据和旧规则启用状态。当前备份是有已知调度缺陷的 `1.0.0`，适合撤销本次部署。凭据和本机会话保持当前内容。设备上的 DroidBridge、Clash 和 Tailscale 模块继续沿用现有安装。

## 构建与升级

需要 Go 1.22 及以上、JDK 和 D8。本次使用 Go 1.22.2、JDK 17、D8 8.5.35，构建依赖与产物放在忽略的 `.build/`。Pad 无需安装开发工具。

```bash
mkdir -p .build/java
go test -count=1 -timeout=45s ./...
python3 -B -m unittest -v test_deploy.py
javac --release 8 -d .build/java WifiReconnect.java WifiReconnectTest.java
java -cp .build/java WifiReconnectTest
java -cp "$R8_JAR" com.android.tools.r8.D8 --min-api 26 \
  --output .build/hhu-wifi.jar .build/java/WifiReconnect.class
CGO_ENABLED=0 GOOS=linux GOARCH=arm64 go build -trimpath -ldflags='-s -w' -o .build/hhu-login .
python3 -B deploy.py upgrade .build/hhu-login .build/hhu-wifi.jar
```

`upgrade` 接受已有 1.0.0 或 1.1.0 安装。它先在 Pad 临时目录验证候选，再保存回退副本、停止原调度、替换文件，正式检查和首轮运行通过后启动服务。失败自动恢复升级前状态。DroidBridge 0.5.8 遗留 running 记录取消无效时，须确认 HHU 进程不存在且认证锁空闲，才允许保留记录并切换；已完成历史无需重新查询已被裁剪的 Task。旧版 `install` 入口仅保留给 1.0.0 首次安装。

## 验证记录

2026-11-17：23 项 Go 协议与服务回归、10 项 Java Wi-Fi 行为检查、11 项部署测试通过。服务回归连续运行 1100 轮，在第 500、501 轮注入失败后继续完成；另验证时钟取消、日志轮转、只读检查、互斥与失败回退。

Pad 上候选及正式程序的 `--check-runtime` 均通过，部署首轮及后续自然周期均退出 0，门户检查已认证。实际断开 Wi-Fi 后，独立服务在 33 秒内自动重连并确认门户认证；保存网络的 MAC、IP/代理和安全设置均保持原值。守护进程自动重启、单实例和息屏下的自然周期也已验证，整机重启自启与深度挂起唤醒留待验收。完整结论见 [11 月 17 日修复记录](../../../wiki/infrastructure/pad6-hhu-autologin.md#2026-11-17-修复与重新部署)。
