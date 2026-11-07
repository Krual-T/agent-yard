# Pad 6 校园网自动登录迁移设计

状态：2026-11-07 已安装 `1.0.0` 和三条规则；当日晚间自然故障暴露了未关联 Wi-Fi 时缺少恢复、周期任务到第 500 轮卡住两处缺口，尚待修复。证据与修复方向见[断网记录](../../wiki/infrastructure/pad6-hhu-autologin.md#2026-11-07-下午断网排查)，操作入口见 [Android 说明](android/README.md)。

需求来源：本人要求操作 Pad 6，检查 root MCP，并判断本地校园网登录脚本如何迁移、采用哪种自动化方式。代码核查基线为 LifeKernel `c0cff051`，范围为本目录已有 Linux 实现；设备入口见[设备与访问](../../wiki/infrastructure/devices-and-access.md)。

## 选择与理由

采用 **DroidBridge Root 现有调度器 + 一个 Android ARM64 登录程序**。DroidBridge 已作为 KernelSU 模块安装，负责开机启动、网络事件、定时调度和 root 命令执行。认证程序以一次检查为单位退出，由它持有校园网凭据和本机恢复状态；整个自动化在设备本地运行，不调用模型，也不依赖电脑或 SSH 在线。

| 路径 | 本机条件与取舍 |
| --- | --- |
| 复用 DroidBridge Root | 当前已安装方案；0.5.8 在第 500 轮触发任务历史裁剪缺口，修复前不能继续作为已验证可靠的高频调度。 |
| 新建独立 KSU 模块 | 可沿用认证核心并绕开上述调度缺陷；需补保存网络的重新关联、运行日志及停用流程，现为后续修复的优先方向。 |
| Termux:Boot + 后台脚本 | 现有 SSH 入口依赖 Termux；这条路径还涉及解锁后应用数据可读、应用后台限制及缺失的 Python。校园网恢复采用 root 服务运行边界。 |

KSU 的脚本模块允许 `service.sh` 或 `boot-completed.sh` 启动任务，纯脚本无需修改 `/system`。因此后续确有脱离 DroidBridge 的需求时，原认证程序也可由 KSU 启动；本次不同时实现两套调度。[KernelSU 模块指南](https://kernelsu.org/guide/module.html)

## 设备上已经核实的条件

2026-11-07 通过 `ssh pad6` 检查，小米 Pad 6 为 Android 16 / API 36、ARM64，设备代号 `pipa`。`su -c id` 和 DroidBridge 的 `command.run(run_as=root)` 均返回 `uid=0`、SELinux 域 `u:r:ksu:s0`，SELinux 保持 Enforcing。`ksud --version` 返回 `3.2.2-10-legacy-42-g915b4872`。

- DroidBridge：`context.status(detail=full)` 返回 backend `ready`、版本 0.5.8，`command.root` 和 `automation.persistent_time` 可用，`magisk.wake_alarm` 可用；部署前 `automation.list` 返回空列表。
- 运行工具：存在 `/system/bin/curl` 和 `/data/adb/ksu/bin/busybox`，BusyBox 包含 `flock`、`timeout`、`awk`；当前 Termux 的 PATH 没有 Python 或 Node。
- Wi-Fi：核验时已连接 `Hohai University`，物理接口为 `wlan0`。`cmd wifi status` 能以 root 读取实际 SSID、MAC、IP 和关联状态。
- 路由与域名：默认查询校园门户地址走 `tun0`；指定 `oif wlan0` 时走校园无线网络。系统 curl 绑定 `wlan0`、关闭代理后，门户 IP 探测返回 HTTP 200 和 `/eportal/success.jsp`。同样参数访问域名的只读会话 API 连接超时；增加 `--resolve eportal.hhu.edu.cn:80:10.96.0.155` 后返回合法 JSON、`result=wait`，会话标识和实际 MAC 均与 Pad 当前会话相同，账号字段非空。检查时已认证。
- 保持现有 `pad6_clash_auto`、DroidBridge、Tailscale、Wi-Fi 配置及现用校园会话。调查与安装时均已在线，没有提交登录或下线请求。

上述网络状态是检查时的快照，部署或排障时重新读取。MCP token 只在检查进程内存中使用，未写入本文、日志或代码；设备上的受限配置继续负责保存它。

## 迁移已有代码的范围

已有入口是 [`hhu-login.sh`](hhu-login.sh)，旧会话恢复在 [`hhu-session.py`](hhu-session.py)。Linux 的 dispatcher、systemd service 和 timer 保持现状。

| 已有实现 | Android 上的处理 |
| --- | --- |
| `get_current_ssid()`、`local_mac()` 使用 `nmcli` | 改读 `/system/bin/cmd wifi status`，同时核对实际关联状态、SSID、MAC、IP。格式未知时停止认证。 |
| `probe()`、表单登录和二次状态确认 | 保留门户协议、探测地址、字段及双重百分号编码语义，HTTP 仍由系统 curl 执行；统一绑定物理网卡，并固定已验证的门户域名目标地址。 |
| Bash 与 Python 的 URL、JSON、状态处理 | 移入一个 Go 标准库实现的 ARM64 静态程序；避免给平板增加 Python、jq 或 Termux 运行时依赖。新程序需移植协议并补回归验证，不能把它描述为原脚本原样运行。 |
| systemd 合并触发 + `flock` | DroidBridge 负责触发，认证程序持有跨进程文件锁，合并三类任务并发。 |
| `remember()`、`recover()` | 保留本机账号、实际 MAC、会话标识的三重核对，以及下线提交前持久化五分钟冷却的规则。Pad 单独建立状态。 |

新程序提供默认的一次登录恢复、`--check` 只读检查和 `--version` 版本查询。部署目标为 `/data/adb/hhu-login/hhu-login`；程序不启动 HTTP 服务，不开放新端口。静态 Linux ARM64 构建已在这台 ROM 的隔离目录通过 `--version` 与 `--check`，正式安装后再次通过检查。

## 触发到完成

DroidBridge 每条规则只有一个 trigger，已建立并启用三条规则，均以 `command.run`、`run_as=root` 调用同一绝对路径：

| 规则名 | trigger | 用途 |
| --- | --- | --- |
| `HHU / startup` | `{"type":"event","name":"runtime.ready"}` | root backend 就绪后检查。 |
| `HHU / network` | `{"type":"event","name":"network.default_changed"}` | 默认网络变化后检查，包括可能由 VPN 引起的事件。 |
| `HHU / periodic` | `{"type":"interval","every_ms":60000}` | Wi-Fi 不变而认证过期时兜底。 |

这组 trigger 和 root command 的形态已与设备 `tools/list` 中的 schema 核对。事件名称来自[DroidBridge 上游说明](https://github.com/zephyr7030/DroidBridge#automation-that-keeps-running-without-the-ai)，实际网络事件派发、重启后的触发与息屏效果仍需验收。一分钟是配置周期，实际恢复耗时还受设备休眠、系统调度和请求超时影响。调度器自带唤醒机制；本方案不额外持有常驻唤醒锁。

一次调用按下列顺序执行：

1. 取得文件锁，读取实际 Wi-Fi。非目标 SSID、尚未关联或无有效 IPv4 时退出，不请求门户。启动阶段由后续网络事件或周期检查继续处理。
2. 探测、登录、旧会话查询与下线共用系统 curl 参数：`--interface wlan0 --noproxy '*' --resolve eportal.hhu.edu.cn:80:10.96.0.155`，并限制连接和总耗时。门户地址和这条解析映射作为当前实现常量，URL 保留原域名和 Host，不添加默认路由回退。只读探测门户；已认证时记录本机恢复状态、清除认证拒绝冷却，然后退出。`--interface` 不控制 DNS；固定域名目标使用 curl 的 [`--resolve`](https://curl.se/docs/manpage.html#--resolve)。
3. 未认证时，核对门户页和重定向脚本中的预期主机与路径，提取查询参数；发送凭据前再次读取 SSID、MAC、IP，任一变化就结束本轮。
4. 按原协议双重编码账号、密码、运营商和 queryString。密码和会话标识通过 curl stdin 传递；登录 POST 不跟随重定向。解析 JSON 结果，随后重新探测成功页，以成功页确认实际认证。
5. 短暂错误最多尝试三次，间隔沿用 2、5 秒；每次重试前先探测是否已经在线，处理“请求成功但响应丢失”。明确拒绝且未成功回收本机旧会话时，设置 `loginRetryAfter`，暂停认证提交五分钟，期间继续探测状态。
6. 只有明确出现 `limit_users_Err` 才尝试本机旧会话恢复：先比较保存账号和本机 MAC，再调用 `getOnlineUserInfo`，要求 `result` 为 `success` 或 `wait`，且返回账号、MAC、userIndex 均相同；下线前再读取当前 Wi-Fi。结果为 `fail` 或身份核对失败就停止恢复。
7. 单会话下线请求提交前先原子保存 `logoutRetryAfter`，进入五分钟下线冷却。响应丢失或未确认成功时保留冷却；确认成功后清除旧 index，不设置认证拒绝冷却，立即进入正常探测与登录。保存新的成功会话时也保留尚未到期的下线冷却。

`cmd wifi` 负责观察已关联网络。Android 继续负责加入已保存的 Wi-Fi；如果设备没有关联校园 Wi-Fi，检查结果应明确显示这一状态。本轮不加入强制重连、改 Wi-Fi 配置或关闭 VPN 的操作。设备旧维护说明曾记录开机后需手选已保存校园网的情况；该现象需在单独的真实启动验收中检查，不能由认证自动化的可行性推定已解决。

## 输入、状态与故障边界

`/data/adb/hhu-login/` 为 root 专属 `0700`。`config.json` 保存目标 SSID、账号、密码、运营商，`session.json` 保存本机账号、MAC、userIndex、`loginRetryAfter` 与 `logoutRetryAfter`，二者均为 `0600`；更新状态采用同目录临时文件加原子替换。两个截止时间分别供认证提交和旧会话下线消费：确认在线清除认证拒绝冷却，下线冷却在响应丢失、下线成功和保存新会话时均保留至到期。认证配置只由该程序读取，DroidBridge 规则里仅出现程序路径。

本次凭据取自 Windows 已安装客户端的受限 `.env`，经 SSH 只在迁移进程内存中解析，再与 Pad 当前门户账号比对后写入 Pad；内容不进入 Git、构建包或日志。**Linux、Windows 的 `session.json` 均不迁移**；Pad 只有观察到自己的成功页后才建立自己的恢复记录。首次登录已被名额限制且没有可核对的 Pad 旧会话时，返回需要人工处理的状态，保留其他设备连接。

普通运行跨进程锁覆盖整个认证和恢复过程；读状态、提交及写状态均在锁内。程序单轮总预算 80 秒，DroidBridge 命令超时设为 90 秒。DroidBridge 会在命令结束、超时或取消时终止其整个进程组，因此每次调用必须完成一轮后退出，不能通过后台子进程实现持久调度。

`--check` 不要求凭据；已有配置时仅解析 SSID，不使用账号密码，不写锁或状态、不提交认证或下线。退出码：0 为已认证；10 为需认证；11 为非目标或尚未关联；1 为探测/格式错误。普通模式将冷却、非目标网络、并发已在处理视为本轮跳过，真实失败返回非零。程序日志仅记录状态，不输出账号、密码、MAC、queryString、userIndex、完整门户响应或含查询参数的 URL；执行耗时由 DroidBridge 任务历史记录。

已认证的判断应归一化路径后精确匹配成功页，并核对预期协议、主机和端口；不能用 URL 中包含 `success` 或 JSON 字符串片段作为认证结果。JSON 和 URL 由标准库解析，百分号编码须保持 Python `quote(..., safe="")` 的空格 `%20` 语义。

## 验证、启用与回退

设备连接、root 直接与 MCP 命令、调度能力检查、Wi-Fi 读取、绑定物理网卡的真实门户探测，以及固定门户域名目标后的本机会话只读核对均已通过。实现位于 [`android/`](android/README.md)，包含 Go 认证程序、MCP 部署/状态/回退工具及离线测试。

18 项 Go 测试和 6 项部署测试通过：在线不重登、非目标网络无 HTTP、切网期间不发凭据、实际 MAC 变化、超时后的重新探测、成功页确认、特殊字符双重编码、并发只提交一次、明确拒绝后的冷却、本机旧会话三字段不符时不下线、字段吻合但 `result=fail` 时不下线、下线响应丢失仍保留冷却、成功回收后立即重新登录并保留下线冷却、检查完成前规则始终禁用，以及 `--check` 没有任何写入。部署测试还覆盖中途启用失败的撤销和回退时先禁用再取消任务。

安装器先将候选二进制放设备隔离临时目录，由 MCP 以 root 跑 `--check`；测试目录随后清理。正式启用时读取既有自动化并避免覆盖同名无关记录，安装 root 专属程序和配置，再以 `enabled=false` 创建三条规则，立即保存 API 返回的 ID；revision 在变更前实时获取。安装后的真实 `--check` 返回 0 或 10、网络及门户格式均符合预期，再完成一次正常运行和在线确认后，逐条启用。任何一步失败即先禁用本次新建规则、取消并确认相关在途任务终止，然后撤销这些规则并移除本次新建的程序与配置；已有设备模块不参与替换。

2026-11-07 实机候选与正式程序的 `--check` 均返回 0，首次正常运行退出 0。Pad 独立生成的会话账号与当前门户账号相同，MAC 与实际 Wi-Fi 相同；目录、程序为 root `0700`，配置、会话、锁和安装收据为 root `0600`。三条规则均已启用；北京时间 13:13:39 的手动周期触发和 13:14:38 的自然周期触发均完成，当时门户已认证。当日晚间自然故障的关联恢复失败与第 500 轮调度卡住见本文开头，修复尚未部署。

启用后先观察自然到期和网络变化，再在本人可恢复现场的情况下验收息屏、重启、无网到可用、VPN 启停等场景。远程检查期间不通过主动断网或注销现用校园会话制造故障。终端超限的真实恢复另行观察；离线模拟通过与现场恢复分别记录。

回退通过 `automation.get` 读取当前 revision，再对本次创建的三条规则执行 `set_enabled(false)`，取消它们已经启动的任务并确认停止。随后可以删除这三条规则与新程序；root 专属配置和状态由本人决定保留或删除。保留已有 DroidBridge 和 `pad6_clash_auto`，Wi-Fi、VPN 和现有 SSH 的设置不需要恢复。

本人在方案与回退入口展示后明确回复“go 帮我弄好”，已据此完成本次持久安装和启用。后续查看与回退使用 [`android/deploy.py`](android/deploy.py)，具体命令见 Android 说明。
