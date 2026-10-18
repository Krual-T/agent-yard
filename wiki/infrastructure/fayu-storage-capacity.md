---
type: Note
title: Fayu 开发机磁盘容量排查
description: 2026-10-18 根盘告急，近期 DARPA 工作树与 Langfuse 构建产物的占用及回收边界
tags: [infrastructure, fayu, storage, worktrees]
status: draft
generated:
  by: system:jarvis
sources:
  - id: owner-report
    resource: conversation://codex/01a14cfa-b958-7f22-a885-a8f81dfe6420
    author: human:tang-shaokun
  - id: readonly-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-18-storage-capacity
    author: system:jarvis
  - id: earlier-capacity
    resource: fayu-langfuse-performance.md
    author: system:jarvis
---

# Fayu 开发机磁盘容量排查

2026-10-18，汤少坤反馈开发机存储告急，要求检查原因。本轮通过 `fayu-dev-tsk`、用户 `tsk` 检查主机 `iZ2ze51uio4oupbxi7ln58Z`；访问身份见[设备与访问](devices-and-access.md)。以下均为当日快照，后续清理前须重新核对。

## 容量与近期变化

- 北京时间约 11:09，根文件系统 `/dev/vda3` 为 ext4，容量约 295 GiB、已用约 281 GiB、普通用户可用约 2.2 GiB，`df` 显示 100%。约 12.2 GiB 属于空闲但不向普通用户开放的保留空间。inode 使用率约 30%，不是文件数量上限耗尽。
- [此前核查](fayu-langfuse-performance.md)记录：10 月 14 日已用约 245 GiB；10 月 15 日清理旧 Langfuse 备份和镜像后，可用约 31 GiB。本轮相较后者减少约 29 GiB。
- 11:09 与 11:13 的字节级 `df` 样本，已用量分别为 301,211,287,552 和 301,210,234,880 字节；该短窗口基本稳定，没有观察到持续快速写满。不能由这几分钟反推更早的写入速度。

## 已定位的近期大项

| 对象 | 当日目录占用 | 依据与解释 |
| --- | --- | --- |
| `/home/tsk/projects/worktrees/darpa` | 19.37 GiB | 27 个任务目录，父目录创建于 10 月 15 日 14:03，任务目录集中在 10 月 15—18 日；包含隔离开发的依赖和构建产物。 |
| `/home/tsk/worktrees/langfuse/reasoning-content` | 6.93 GiB | 10 月 16—17 日修复 Thinking 展示时的构建工作树；与部署主仓库均指向 `e249156f9`。 |
| 上项中的 `web/.next` | 4.39 GiB | 其中 `cache` 为 3.85 GiB，目录创建于 10 月 16 日 22:45；该行与上一行包含关系，不能重复相加。 |
| 上项中的根 `node_modules` | 2.45 GiB | 构建依赖，包含在 6.93 GiB 内。 |
| `/home/tsk/.cache/pnpm` | 2.07 GiB | 包管理缓存，目录最近修改于 10 月 16 日 22:37；单凭目录时间不能认定全部内容都是当天新增。 |

两处工作树目录合计约 26.30 GiB，时间与此次可用空间下降吻合，是已定位的主要近期占用来源。没有 10 月 15 日逐目录基线，且依赖可能使用硬链接，因此不能将这些目录的当前占用精确等同于新增物理容量或可释放空间。

DARPA 最大的任务目录包括 `benchmarking-evaluation` 约 2.75 GiB、`evaluation-management-ui` 约 1.51 GiB、`async-agent-messaging` 约 1.43 GiB、`agent-conversation-ui` 约 1.36 GiB。上述新目录中的前端 `.next` 合计约 2.46 GiB，已经包含在 19.37 GiB 中。

进一步实读：`benchmarking-evaluation` 中后端 `.venv` 约 0.96 GiB、前端 `.next` 约 1.22 GiB，还包含文档和研究材料副本；`knowledge-tools-todos` 的后端 `.test-impact` 约 0.45 GiB。工作树的占用不只是源码。

Git 另登记了 fullstack 30 个、后端 43 个工作树，含两个主工作树；部分前后端目录嵌套，不能把登记数量当成互相独立的完整副本数。旧 `.test-impact` 下仍有测试工作树、验收包副本与 pytest 临时目录。

## 背景占用与已排除的大项

- `du` 对 `/home/tsk` 的单次统计约 108.94 GiB，其中 `projects` 约 74.81 GiB、`.codex` 约 8.37 GiB、`worktrees` 约 6.97 GiB、`.cache` 约 4.91 GiB、`.vscode-server` 约 4.57 GiB。这些是现存占用，不能全部归因于最近三天。
- 共享 Python 包缓存 `/var/cache/uv` 约 29.01 GiB，主要在 `archive-v0`；目录由 `uvusers` 共享，不能作为 `tsk` 单人缓存直接清空。该值与虚拟环境可能存在硬链接重叠，不与用户目录机械相加。
- 系统日志 `/var/log` 约 7.00 GiB，其中 journal 约 3.91 GiB。普通 `messages` 轮转文件中，10 月 18 日归档约 1.7 GiB、10 月 11 日归档约 1.1 GiB；只能确认文件大小，当前账号无权读取其内容，未归因具体日志来源。
- Langfuse ClickHouse 数据卷约 1.466 GB（Docker 十进制口径），MinIO 约 358.8 MB。活跃 `events_full` 约 33.55 MiB、`events_core` 约 1.29 MiB；ClickHouse 诊断日志约 1.1 GiB。业务轨迹增长不足以解释约 29 GiB 的下降。
- 当日 03:20 的 Langfuse 七天保留任务日志以 `complete` 结束；运行中的 Web 容器仍使用 `100m × 3` 日志轮转。
- Docker 构建缓存约 953.5 MB；已停止的 Langfuse 构建、lint 容器可写层合计约 18 MB。构建产生的大文件实际留在宿主机工作树。
- `tsk` 无免密 sudo，其他用户私有目录和部分系统路径不可读，本轮不是全机逐字节归因；Docker 统计也不包含全部宿主机绑定目录与容器日志。

## 后续回收顺序

1. 优先处理已完成 Langfuse 构建留下的 `web/.next/cache`，约 3.85 GiB。已核对运行中 Web 容器 `Mounts=[]`，使用构建好的镜像，不挂载这份工作树。清理该缓存会使以后重新构建变慢，不应删除活动镜像或数据库卷。
2. 按任务核对 DARPA 工作树的合入状态、未提交内容和进程占用，再回收已结束任务的依赖、构建产物或工作树。不能依据目录日期直接删除整个任务，也不能把 Git 未跟踪的业务数据当作缓存。
3. 包管理缓存按实际使用与硬链接关系回收；保留源码、业务知识库文件、数据库和仍在使用的开发环境。工作树和产物需要有完成后的回收环节，否则仅清一次缓存还会再次累积。

本轮仅排查，没有删除远程文件、清理镜像、停止容器、重启服务或更改保留策略。
