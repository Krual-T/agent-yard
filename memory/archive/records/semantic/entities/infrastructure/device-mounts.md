---
type: Infrastructure Profile
title: SSHFS 挂载表与使用
description: DATGS、DARPA 与蓝藻项目的按需 SSHFS 挂载、本机编辑、远端执行与旧克隆恢复入口
tags: [infrastructure, sshfs, mounts, ssh, datgs, darpa, cyanobacteria]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:04:12+08:00"
sources:
  - resource: conversation://codex/01a218e1-6158-72f3-b38e-55f50f5f5fbb
    author: human:tang-shaokun
    title: 本人要求安装SSHFS并维护挂载表，先从DATGS和蓝藻开始，本机编辑、SSH到对应设备执行
  - resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/devices/mounts.tsv
    author: project:lifekernel
  - resource: command://local/2026-11-27-sshfs-device-mounts
    author: agent:jarvis
    title: 三个挂载的双向读写、原子保存、SSH执行主机及传输量验证
---

# SSHFS 挂载表与使用

在 ThinkPad 用本机工具直接编辑按需挂载的文件；Git、代码检索、依赖安装、构建、测试和训练都通过 SSH 在对应主机执行。动手前先读[通用开发协作原则](/semantic/entities/projects/development.md)和目标项目 `AGENTS.md`。不要把远端源码拷到本机 `tmp/` 改完再打补丁回远端。

## 挂载表

主机和路径映射统一维护在 [`scripts/devices/mounts.tsv`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/devices/mounts.tsv)。每行依次为名称、SSH 别名、远端绝对路径和相对 LifeKernel 根目录的本机路径；SSH 别名及身份沿用[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)，凭据继续留在原 SSH 配置中。

| 名称 | 远端根目录 | 本机入口（相对 LifeKernel 根） |
| --- | --- | --- |
| `datgs` | `fayu-dev-tsk:/home/tsk/projects/datgs` | `remotes/fayu-dev-tsk/datgs/` |
| `darpa` | `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack` | `remotes/fayu-dev-tsk/darpa_fullstack/` |
| `cyanobacteria` | `hhu-lab-3090-tsk:/home/tsk/projects/cyanobacteria_mae` | `remotes/hhu-lab-3090-tsk/cyanobacteria_mae/` |

```bash
# 以下命令在 LifeKernel 根目录执行。
python3 scripts/devices/mounts.py list
python3 scripts/devices/mounts.py ensure datgs      # 按名称挂载；已有且健康则复用
python3 scripts/devices/mounts.py umount datgs      # 普通卸载；目标被占用时提示并跳过

# exec 总是在登记的远端主机、远端根目录运行，也可直接使用 ssh。
python3 scripts/devices/mounts.py exec datgs -- sh -lc 'cd datgs-backend && git status --short'
python3 scripts/devices/mounts.py exec cyanobacteria -- hostname
ssh fayu-dev-tsk 'cd /home/tsk/projects/datgs/datgs-backend && git status --short'
```

编辑前运行 `ensure <项目名>`。工具先从 Linux 的 `/proc/self/mountinfo` 确认挂载来源，再探测文件元数据；确认传输端点断开时先普通卸载再挂。超时或其他探测错误不触发卸载。工具拒绝覆盖非空目录或卸载不同来源的文件系统；`list` 只显示挂载登记，不探测健康。

项目根内的 `worktrees/` 随主目录可见，不单独挂载；远端工作树 `.git` 中的绝对路径由远端主机解析。DARPA 团队约定的外置工作树、蓝藻旧外置工作树不在新入口范围内，通过 SSH 查看其真实路径。

任务结束时可运行 `umount <项目名>`，只做普通卸载，不用 `-f` 或 `-l`。如果目录正被占用，保留挂载并跳过。重启机器后按需重新运行 `ensure`，未配置开机自启。旧 `projects/fayu/` 和 `projects/lab/` 挂载不由新表管理。

## 安装与连接参数

ThinkPad 没有免交互 sudo 权限，本次下载 Ubuntu noble 的 `sshfs 3.7.3-1.1build3` 软件包（45,278 字节），解压到 `~/.local/lib/sshfs-3.7.3/`，由 `~/.local/bin/sshfs` 链接到其中二进制。实际版本为 SSHFS 3.7.3，复用系统 libfuse 3.14.0 与 `/dev/fuse`。安装缓存位于 `~/.cache/lifekernel/packages/sshfs/`。

连接参数由 [`mounts.py`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/devices/mounts.py) 维护：

| 参数 | 设置与目的 |
| --- | --- |
| `dir_cache` | 默认 `yes` 改为 `no`，每次获取当前目录内容 |
| `attr_timeout`、`entry_timeout` | 默认 1 秒改为 0 秒，及时看到远端属性与路径变化 |
| `direct_io`、`no_readahead`、`sshfs_sync` | 开启，关闭内核文件内容缓存和推测预读，同步提交编辑写入 |
| `reconnect` | 开启断线重连；连接失败期间文件操作可能等待或报错，先恢复连接再继续编辑 |
| SSH 连接 | 复用现有密钥与主机公钥校验，`BatchMode=yes`；连接超时10秒，15秒保活、连续3次失败判定失联 |

这组参数优先保证跨端修改及时可见。文件大小和网络往返决定传输量与操作延迟。挂载本身按需读取，日常只打开具体文件；批量 `rg`、`git diff`、数据处理在远端完成。蓝藻 `data` 等指向远端 `/data1/` 的绝对符号链接保留原样，数据集和权重通过远端路径使用。

## 2026-11-27 验证

在当时测试的三个挂载中分别创建唯一临时文件，执行10次4 KiB原子保存并逐次本机读回；随后通过 SSH 校验内容、反向修改并核对本机立即可见，最后删除并在远端确认消失。SSH执行返回的实际主机与目录均符合挂载表。

| 入口 | 挂载连接发出／收到的 TCP 载荷 | 整轮耗时 |
| --- | --- | --- |
| DATGS | 61,516／53,516 字节，合计约112 KiB | 15.636秒 |
| 蓝藻主仓库 | 62,760／53,820 字节，合计约114 KiB | 1.800秒 |
| 蓝藻外部工作树 | 64,176／54,000 字节，合计约115 KiB | 1.923秒 |

计数来自三个挂载专用 SFTP 连接的 Linux TCP 统计，包含 SSH/SFTP 开销，独立 SSH 校验连接和 IP/TCP 首部另计；耗时包含远端校验。此结果对应本次小文件试跑，图片、权重、依赖与整库读取按实际字节另计。卸载后重挂、读取工作树文件，以及拒绝覆盖非空本地目录也已验证。回执保存于[本机验证文件](/home/Shaokun.Tang/.local/share/lifekernel/backups/sshfs-projects-20261127/verification.json)。

## 本地副本迁移与恢复

`projects/fayu/datgs-backend` 原来是干净的旧只读克隆，HEAD 为 `6afe40460bde1ca6752326029f9fc3892b29769a`，约1.7 GiB；其当前提交也存在于远端仓库。本次将完整目录移至 `~/.local/share/lifekernel/backups/sshfs-projects-20261127/datgs-backend/`，保留 `.git`、忽略的 `.venv/` 和 `uv.lock`，原路径改为相对符号链接 `datgs/datgs-backend`。该操作移出了工作区的重复副本，备份仍占用磁盘。

恢复命令与迁移回执保存在[备份说明](/home/Shaokun.Tang/.local/share/lifekernel/backups/sshfs-projects-20261127/README.md)。先确认旧入口仍为本次链接，再只移除链接并将备份目录移回。

`projects/lab/` 中既有的论文、专利、评测与交付文档属于本地材料；本次为蓝藻远端代码新增挂载入口，这些材料继续保留。LifeKernel 自有源码也按原仓库边界维护。
