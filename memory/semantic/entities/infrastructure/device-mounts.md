---
type: Infrastructure Profile
title: SSHFS 挂载表与使用
description: 少坤在 ThinkPad 上通过 SSHFS 直接编辑远端项目，Git、检索、构建、测试和训练留在项目主机执行。挂载表统一管理 DATGS、DARPA 和蓝藻主仓库的入口。
tags:
- infrastructure
- sshfs
- mounts
- ssh
- datgs
- darpa
- cyanobacteria
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/device-mounts.md
  title: SSHFS 挂载表与使用（重写前全文）
- resource: "conversation://codex/01a218e1-6158-72f3-b38e-55f50f5f5fbb"
  title: "本人要求安装SSHFS并维护挂载表，先从DATGS和蓝藻开始，本机编辑、SSH到对应设备执行"
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/devices/mounts.tsv"
  title: "SSHFS 挂载表与使用"
---

# SSHFS 挂载表与使用

## 本机编辑，远端执行

在 LifeKernel 根目录运行 `python3 scripts/devices/mounts.py ensure datgs`，即可用 ThinkPad 上的编辑器打开远端文件。保存直接写回项目主机，省去复制源码和回传补丁。先读目标项目的 `AGENTS.md`，再通过 SSH 或 `mounts.py exec` 在远端根目录执行命令，例如 `python3 scripts/devices/mounts.py exec datgs -- sh -lc 'cd datgs-backend && git status --short'`。

`scripts/devices/mounts.tsv` 登记名称、SSH 别名、远端绝对路径和本机相对路径。以下远端目录均位于 `/home/tsk/projects/`，本机入口均位于 LifeKernel 的 `remotes/<SSH 别名>/` 下。

| 名称 | SSH 别名 | 两端目录名 |
| --- | --- | --- |
| `datgs` | `fayu-dev-tsk` | `datgs` |
| `darpa` | `fayu-dev-tsk` | `darpa_fullstack` |
| `cyanobacteria` | `hhu-lab-3090-tsk` | `cyanobacteria_mae` |

项目内的 `worktrees/` 随主目录挂载。工作树 `.git` 的绝对路径、DARPA 和蓝藻的外置工作树、蓝藻指向 `/data1/` 的数据链接都交给远端解析。

## 连接与性能

`list` 只列登记项。`ensure` 核对挂载来源和文件元数据，健康时复用，确认断开才卸载重挂，探测超时则保留现场。`umount <名称>` 遇占用会跳过。重启后按需挂载。

ThinkPad 当时使用用户目录安装的 SSHFS 3.7.3，关闭目录缓存和预读，属性与路径缓存超时设为零，同步写入，便于立即看到两端修改。代价是频繁访问小文件受网络延迟影响。每处做 10 次 4 KiB 原子保存并双向校验，DATGS、蓝藻主仓库及当时的蓝藻外置工作树分别耗时 15.636、1.800、1.923 秒，挂载连接收发合计约 112–115 KiB。批量检索、Git、依赖安装和训练都在远端做。

旧 `projects/fayu/datgs-backend` 已改为指向 `datgs/datgs-backend` 的相对链接。原约 1.7 GiB 克隆整目录保存在 `~/.local/share/lifekernel/backups/sshfs-projects-20261127/datgs-backend/`。恢复前核对链接目标，只移除链接，再移回备份。`projects/lab/` 的论文、专利和交付文档仍留本机。

[对话《少坤要求安装SSHFS并维护挂载表，先从DATGS和蓝藻开始，本机编辑、SSH到对应设备执行》](conversation://codex/01a218e1-6158-72f3-b38e-55f50f5f5fbb)

延伸阅读　[通用开发协作原则](/semantic/entities/projects/development.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《SSHFS 挂载表与使用》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/infrastructure/device-mounts.md)
