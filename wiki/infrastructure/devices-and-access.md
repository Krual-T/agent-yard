---
type: Infrastructure Profile
title: 设备与访问
description: 汤少坤的个人设备、服务器访问身份与 Tailscale 节点映射
tags: [infrastructure, devices, tailscale, ssh]
status: stable
generated:
  by: lifekernel-wiki/1
  at: 2026-08-14T22:41:51+08:00
verified:
  by: human:tang-shaokun
  at: 2026-08-14T22:41:51+08:00
sources:
  - id: owner-device-statement
    resource: conversation://lifekernel/2026-08-13-device-inventory
    author: human:tang-shaokun
    last_modified: 2026-08-13
  - id: local-tailscale-state
    resource: command://tailscale-status/2026-08-13
    author: system:tailscale
    last_modified: 2026-08-13
  - id: local-ssh-config
    resource: command://ssh-config/2026-08-13
    author: system:local
    last_modified: 2026-08-13
  - id: remote-fayu-inspection
    resource: command://ssh/fayu-dev-tsk/2026-08-13
    author: system:remote
    last_modified: 2026-08-13
  - id: hhu-lab-owner-confirmation
    resource: conversation://lifekernel/2026-08-14-hhu-lab-device
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: hhu-lab-ssh-verification
    resource: command://ssh/hhu-lab-tsk/2026-08-14
    author: system:remote
    last_modified: 2026-08-14
---

# 设备与访问

这份资料记录汤少坤需要长期识别的设备、服务器和稳定访问身份。节点在线状态、路由、流量和临时故障属于运行时信息，应在需要时通过 Tailscale 或目标系统重新查询，不以本页快照代替当前事实。

## Tailscale 网络

- Tailnet：`krual-t.github`。
- MagicDNS 后缀：`taildeb999.ts.net`。
- 登录账号：`Krual-T@github`。

## 节点

| 稳定对象 | Tailscale 节点 | 系统 | Tailscale IPv4 | 已确认关系与用途 |
| --- | --- | --- | --- | --- |
| 当前 LifeKernel 主机 | `Shaokun` | Linux | `100.92.227.64` | 本地系统主机名为 `Shaokun.Tang-ThinkPad`，硬件为 Lenovo ThinkPad T14 Gen 1；LifeKernel 当前运行于此主机。 |
| Fayu 开发服务器上的 Tailscale relay | `ts-relay-krual-bj` | Linux 容器 | `100.99.136.0` | 运行在可通过 SSH 别名 `fayu-dev-tsk` 访问的 Fayu 开发服务器上；它是该宿主机里的 `tailscale-relay-krual` 容器，不是另一台设备。 |
| 汤少坤的 Windows 设备 | `Krual-XiaoXinPro-14-AHP9` | Windows | `100.72.215.86` | 汤少坤确认这是自己的设备；具体型号与用途尚未说明。 |
| 汤少坤的手机 | `iphone183` | iOS | `100.91.111.72` | 汤少坤明确确认这是自己的手机。 |

以上节点清单由汤少坤确认应纳入 LifeKernel；`ts-relay-krual-bj` 与 `fayu-dev-tsk` 的同机映射、个人 Windows 设备和 `iphone183` 的归属来自汤少坤本人说明。[来源](conversation://lifekernel/2026-08-13-device-inventory) 远端运行态核对进一步确认：`fayu-dev-tsk` 指向的宿主机正在运行名为 `tailscale-relay-krual` 的 `tailscale/tailscale:v1.98.10` 容器，其 Tailscale 主机名和 IP 分别是 `ts-relay-krual-bj` 与 `100.99.136.0`。[来源](command://ssh/fayu-dev-tsk/2026-08-13)

## SSH 服务器

| 稳定对象 | 系统主机名 | 系统 | SSH 访问 | 已确认关系与用途 |
| --- | --- | --- | --- | --- |
| HHU-lab 实验室服务器 | `R740` | Ubuntu 20.04.5 LTS | `hhu-lab-tsk` → `tsk@192.168.134.154` | 河海大学实验室服务器；汤少坤确认应作为设备纳入 LifeKernel。使用独立 ED25519 身份文件，已验证公钥免密登录。 |

HHU-lab 的设备归属由汤少坤于 2026-08-14 确认。[来源](conversation://lifekernel/2026-08-14-hhu-lab-device) 同日通过 SSH 别名 `hhu-lab-tsk` 以 BatchMode 登录成功，远端报告系统主机名为 `R740`、系统为 Ubuntu 20.04.5 LTS。[来源](command://ssh/hhu-lab-tsk/2026-08-14)

## 访问与数据边界

- `fayu-dev-tsk` 是本机 `~/.ssh/config` 中 Fayu 开发服务器宿主机的访问别名，登录用户为 `tsk`，当前使用独立 SSH 身份文件。
- `hhu-lab-tsk` 是 HHU-lab 实验室服务器的 SSH 别名，登录用户为 `tsk`，当前使用独立 SSH 身份文件；其 `192.168.134.154` 地址属于访问配置，实际连接前仍应确认所在网络可达。
- `ts-relay-krual-bj` 是该服务器中使用 bridge 网络的 Tailscale relay 容器。其 Tailscale 地址不等同于宿主机 SSH 地址，也不应默认在 TCP 22 上提供 SSH 服务。
- Tailscale 节点名称和 IP 用于设备发现与私网访问。实际连接前应重新检查节点在线状态、ACL、目标服务和系统账号。
- LifeKernel 可以保存设备身份、用途、稳定主机名、网络地址、SSH 别名、登录用户名和认证方式说明。
- LifeKernel 不保存 SSH 私钥、密码、Tailscale 密钥、token、完整节点公钥或其他认证材料。
- 节点在线状态、最后出现时间、当前路由、流量计数和健康告警不作为长期资产属性固化。
