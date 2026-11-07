# Pad 6 校园网自动登录

2026-11-07 已按本人授权在 Pad 6 安装并启用 `1.0.0`。复用现有 **DroidBridge Root 0.5.8（KernelSU 模块）** 调度，一个静态 ARM64 程序负责检查和认证。平板自行运行，电脑和 SSH 离线后仍可触发。

**当日晚间排查发现恢复缺口：** Android 将校园网禁用自动选择后，本程序会因未关联 Wi-Fi 而跳过；21:32 起第 500 轮自动任务又停留在 running。当前规则仍 enabled，修复尚未部署。完整时间线、原因与修复方向见[断网记录](../../../wiki/infrastructure/pad6-hhu-autologin.md#2026-11-07-下午断网排查)。

| 规则 | 触发条件 |
| --- | --- |
| `HHU / startup` | DroidBridge root backend 就绪（`runtime.ready`） |
| `HHU / network` | 默认网络变化（`network.default_changed`） |
| `HHU / periodic` | 每 60 秒 |

三条规则均调用 `/data/adb/hhu-login/hhu-login`，以 root 执行，单次命令超时 90 秒；程序总预算 80 秒，跨进程锁防止重复提交。当前程序依赖 Android 关联已保存的 `Hohai University`，系统禁用选网时缺少恢复处理。未关联或其他 SSID 时跳过；已在线时只探测并更新本机状态。

门户请求统一使用系统 curl、`--interface wlan0 --noproxy '*' --resolve eportal.hhu.edu.cn:80:10.96.0.155`。这组参数已在当前 ROM 和 VPN 路由下实测。门户协议及本机旧会话恢复约束见[迁移设计](../android-design.md)。

## 运行数据

`/data/adb/hhu-login/` 属于 root、权限 `0700`：

| 文件 | 权限与用途 |
| --- | --- |
| `hhu-login` | `0700`，单次检查/认证程序 |
| `config.json` | `0600`，SSID、账号、密码、运营商 |
| `session.json` | `0600`，仅本 Pad 的会话身份及两类五分钟冷却；原子更新并同步到磁盘 |
| `login.lock` | `0600`，运行互斥锁 |
| `installation.json` | `0600`，安装版本和本次三条自动化规则的 ID |

首次安装从 Windows 已有客户端 `C:\Program Files\HohaiAutoLogin\.env` 经 SSH 内存迁移凭据，并与 Pad 当前门户账号比对。未复制电脑的会话文件。凭据仅落在 Pad 的受限配置中，DroidBridge 规则只保存程序路径，日志不记录账号、密码或动态会话字段。

## 查看与回退

在本目录执行；本机已有 `ssh pad6` 配置，Pad 的 `~/.codex/config.toml` 提供 loopback MCP 入口和认证。部署工具读取认证到内存，不把 token 写到命令参数或临时文件。

```bash
python3 -B deploy.py status
ssh pad6 'su -c "/data/adb/hhu-login/hhu-login --check"'
```

`--check` 不要求凭据；已有配置时仅解析 SSID，不使用账号密码，不写锁或会话，不提交认证或下线。退出码：0 已认证，10 需认证，11 非目标或尚未关联，1 探测或格式错误。默认运行执行一次检查、必要时登录或恢复；`--version` 输出版本。

任务历史在 DroidBridge 三条规则中，`status` 显示近期执行状态。日志仅输出状态；排障时不要直接打印 `config.json`、`session.json`、MCP 配置或完整门户响应。

```bash
python3 -B deploy.py rollback
```

回退先禁用本次三条规则，取消并确认它们的在途任务停止，再删除规则和程序。保留受限配置、会话与停用收据；不改 DroidBridge、Clash、Tailscale 或 Wi-Fi 配置。安装失败时自动撤销本次新建内容。当前安装器只接受全新目录，遇到已有规则或目录会停止；回退后重装前须先处理保留数据。

## 构建与首次安装

Go 程序仅使用标准库，Pad 无需 Go、Python 或 Node。构建工具链使用 Go 1.22 及以上，本次为 Go 1.27.3；`.build/` 和 Python 缓存已忽略。

```bash
mkdir -p .build
go test -count=1 ./...
python3 -B -m unittest -v test_deploy.py
CGO_ENABLED=0 GOOS=linux GOARCH=arm64 go build -trimpath -ldflags='-s -w' -o .build/hhu-login .
uv run --script deploy.py install .build/hhu-login
```

首次安装还需要可访问 `ssh XiaoXin` 和上述 Windows 既有配置；`uv` 只在安装端加载 `python-dotenv`，不会给 Pad 安装依赖。安装器先上传临时候选并通过 MCP 验证 `--version` 和 `--check`，再核对账号、安装数据、创建禁用规则。正式程序检查与首次运行通过后才启用三条规则；临时目录随后删除。安装流程不会覆盖同名规则或已有安装目录。

## 验证记录

2026-11-07：18 项 Go 测试与 6 项部署测试通过，覆盖网络切换、并发、丢失响应、成功页确认、特殊字符、身份不符时不下线、下线前持久化冷却，以及启用前检查和失败回退。

实机候选与正式程序的 `--check` 均返回 0，首次普通运行退出 0，生成的独立会话与当前 Pad 账号、实际 MAC 相同；目录和文件的 root 属主及权限符合上表。三条规则均已启用。13:13:39 手工触发周期规则完成，13:14:38 的自然周期触发也完成（北京时间），当时门户认证正常。

外网探测中，Pad 默认 DNS 将 `www.baidu.com` 解析到 VPN 的 `198.18.0.0/15` 虚拟地址，root curl 请求超时；使用实时公网解析、绑定 `wlan0` 后 HTTPS 返回 200。校园网程序对门户固定解析，未调整现有 VPN。

当日晚间的真实 Wi-Fi 断开已暴露关联恢复缺口，周期调度也在第 500 轮卡住，详见本文开头。保持关联时认证过期后的重登、终端超限后的本机会话回收，以及重启、息屏和实际网络事件仍待验收。此次未主动断开 Wi-Fi 或注销现用校园会话。
