---
type: Investigation
title: ThinkPad Yard 与 SSH 间歇连接失败
description: 2026年11月25日核对小新到ThinkPad的连接，发现反复OOM导致SSH重启，以及自建中继关闭STUN后持续Rebind
tags: [thinkpad, yard, ssh, tailscale, oom]
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-25T15:39:00+08:00
sources:
  - id: connection-diagnosis
    resource: command://local/2026-11-25-yard-ssh-tailscale-diagnosis
    author: agent:jarvis
    title: ThinkPad系统日志、进程资源组、Tailscale状态及从小新回连的只读核查
  - id: connection-report
    resource: conversation://lifekernel/2026-11-25-yard-ssh-connectivity
    author: human:tang-shaokun
    title: 本人反馈最近反复无法连接Yard和SSH，并确认方向为小新到ThinkPad
---

# ThinkPad Yard 与 SSH 间歇连接失败

2026-11-25，汤少坤反馈最近反复连不上 Yard，SSH 也失败，并确认连接方向为小新 → ThinkPad 的 Yard／DT-Home。设备与账号入口见[设备与访问](../devices-and-access.md)。本次完成诊断和连接验证，未修改系统、SSH、Yard、中继或 Tailscale 配置，未停止业务进程。

## 已确认的主要故障机制

ThinkPad 多次发生全机内存耗尽，OOM 事件随后触发 `ssh.service` 停止和自动重启，能够解释 SSH 短时不可登录。发生内存争用时，Yard 同机运行，也受到主机停顿影响；15:27:56 的 Tailscale 代理日志还记录了 Yard 本地上游连接重置。

- 主机可见物理内存约 7.4 GiB，交换空间 2 GiB；本次多轮采样交换空间持续接近 100%。15:30 负载为 `17.55 / 51.34 / 35.61`，15:30 后内存 PSI 的 300 秒 `full` 为 31.91%。15:36 资源压力已经回落，可用内存约 2.5 GiB，交换空间仍满。
- 可检索的 SSH 服务日志中，11 月 18 日有 2 次、23 日有 1 次、25 日有至少 7 次 `Failed with result 'oom-kill'`。25 日包括 14:10:00、14:38:18、14:38:28、14:38:45、14:53:31、14:59:20、15:12:38；当日部分时段日志存在积压与 watchdog，计数按实际检索结果保留。
- `/etc/ssh/sshd_config:85` 为 `UsePAM no`。Yard、常驻 Codex 后端及由它们启动的浏览器和工具进程都实际位于 `/system.slice/ssh.service`，没有通过 PAM 会话管理进入独立登录会话资源组。SSH 服务的 `OOMPolicy=stop`、`Restart=on-failure`，该组内存峰值为 6,895,869,952 字节，约 6.42 GiB。
- 15:12:38，内核明确记录 `chrome` 被 OOM 杀掉，`task_memcg=/system.slice/ssh.service`；同秒 `ssh.service` 记录 OOM 失败，15:12:40 重新监听 22 端口。服务策略对组内 OOM 的处理与 [systemd 官方说明](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html#OOMPolicy=)一致。
- `ssh.service` 还使用 `KillMode=process`；业务子进程能跨 SSH 主进程重启继续存活，需要按所属后端管理其生命周期。

## 内存占用的上游线索

15:33 左右的进程快照中，SSH 资源组内 69 个 `MainThread` 进程合计约 1,805 MiB RSS、1,021 MiB swap；5 个 Codex 进程约 524 MiB RSS；13 个 Chrome 进程约 567 MiB RSS。RustFS 当时约 1,368 MiB RSS，也在当天多次被 OOM 杀掉后重新运行。RSS 汇总包含共享页，不作为全机独占内存的精确加总。

其中 43 个 MCP 工具进程仍引用 11 月 18—25 日不同的 Yard 部署快照，父进程均为同一常驻 Codex 后端（当时 PID 2220244，11 月 18 日启动）。这给出了应检查的会话资源回收范围。是否仍有会话需要这些工具，以及工具何时应被释放，留待后续核对；本轮保留全部业务进程。

## Tailscale 的另一项异常

本机 Tailscale 为 1.104.6，服务自 11 月 11 日持续运行，本轮 `NRestarts=0`，即时状态为 `Running`、`Health=[]`。当前 DERP Map 仅含北京 Krual 区域 901，地址为 Fayu 开发服务器，`DERPPort=5005`、`STUNPort=-1`、IPv6 关闭。

`STUNPort=-1` 关闭公网地址探测，当前地图没有其他 STUN 节点。日志约每 20—30 秒交替记录 `named node "901a" has no v4 address`、`last netcheck reported send error. Rebinding.`，随后重新发现小新直连地址。`tailscale netcheck` 返回 `UDP: false`、未发现公网 IPv4，北京中继仍可达，延迟 23.6 ms。

[官方字段定义](https://github.com/tailscale/tailscale/blob/main/tailcfg/derpmap.go)确认 `-1` 关闭 STUN；[netcheck 实现](https://github.com/tailscale/tailscale/blob/main/net/netcheck/netcheck.go)会跳过这个端口，[magicsock 实现](https://github.com/tailscale/tailscale/blob/main/wgengine/magicsock/magicsock.go)将未能发送探测的结果用于下一轮 Rebind。主线实现与本机日志相符；当前客户端标示的构建提交未从公开仓库取到，源码对照范围为官方主线。

同网络小新与 ThinkPad 的实际 UDP 直连可用。公网 STUN 的临时对照复用官方 DERP Map，按 [Tailscale 请求实现](https://github.com/tailscale/tailscale/blob/main/net/stun/stun.go)生成含 `SOFTWARE=tailnode` 与 FINGERPRINT 的请求：新加坡节点在 76 ms 内返回有效响应，事务 ID 匹配；自建中继 UDP 3478 与香港节点在 2 秒内未收到响应。Fayu 主机监听检查也未发现 3478 服务。公网 UDP 存在已实测可用的探测路径，后续可据此补齐 STUN，再通过持续连接测试评价改善。未改动现有 DERP Map。

15:27:56 另出现协调服务器 3 分 39 秒、中继 2 分 53 秒未响应的告警，同秒恢复；当时系统还有 journald watchdog 与 OOM。保留这一时间关联，具体超时中有多少来自主机停顿、多少来自网络，尚未做单变量对照。

## 连接验证

以下为 11 月 25 日 15:31—15:35 的短时测试，持续稳定性仍需处理上述故障后观察。

| 检查 | 结果 |
| --- | --- |
| ThinkPad → 小新，5 次 Tailscale ping | 全部直连成功，12—34 ms |
| 小新 Windows → ThinkPad，4 次 Tailscale ping | 全部直连成功，19—64 ms |
| 小新 WSL 的 `ssh DT-Home hostname` | 密钥登录成功，返回 ThinkPad 主机名 |
| 小新 WSL 的 `ssh hhu-dt-home hostname` | 校园网入口登录成功，返回同一主机名 |
| 小新访问 `https://shaokun.taildeb999.ts.net:8765/` | HTTP 200，约 0.114 秒 |
| Yard 本地 `/api/status` | `connected=true`、`error=null`，后端 0.169.1 |

直接向 Tailscale IP 的 8765 端口发送明文 HTTP 会返回 400，该端口由 Tailscale Serve 提供 HTTPS；正式验证使用上表 HTTPS 域名。

## 后续处理建议，尚未实施

1. 核对已加载会话与工具进程，优先回收确认闲置的工具；将 Yard、Codex 与工具生命周期纳入独立用户服务管理，避免业务 OOM 反复触发 SSH 服务重启。
2. 评估恢复 `UsePAM yes`，同时保留密钥认证约束；调整前备份 SSH 配置、检查有效配置和 PAM 会话行为，保留原连接，通过新连接验证后再结束旧连接。回退为原配置并重新加载。
3. 根据正常并发占用，评估将 swap 从 2 GiB 增至 8 GiB，作为突发缓冲。执行前检查磁盘和文件系统，分文件新增并验证；回退时在内存允许的条件下停用新增 swap、移除对应 fstab 条目。
4. 在现有自建中继方案中补齐可达的 STUN 服务。先查明服务部署与 UDP 放行条件，备份 DERP Map，再将 `STUNPort=-1` 改为实测可达端口；核对 `netcheck`、Rebind 日志和小新持续 SSH／Yard 连接。回退恢复原地图与本次新增服务配置。

验收应覆盖实际并发负载，确认新的 OOM／SSH 重启不再出现，并观察持续 SSH 与 Yard HTTPS／WebSocket。涉及持久配置及共享服务操作时，按当前授权、活跃任务和回滚条件执行。
