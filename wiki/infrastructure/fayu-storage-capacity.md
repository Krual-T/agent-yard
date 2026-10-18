---
type: Note
title: Fayu 开发机磁盘容量排查与清理
description: 2026-10-18 清理 Langfuse 与已完成的 DARPA 工作树，根盘可用空间由 2.2 GiB 恢复至 30.6 GiB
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
  - id: authorized-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-18-storage-cleanup
    author: system:jarvis
  - id: earlier-capacity
    resource: fayu-langfuse-performance.md
    author: system:jarvis
---

# Fayu 开发机磁盘容量排查与清理

2026-10-18，汤少坤反馈开发机存储告急，要求检查原因，随后明确要求清理 Langfuse 和工作树。通过 `fayu-dev-tsk`、用户 `tsk` 操作主机 `iZ2ze51uio4oupbxi7ln58Z`；访问身份见[设备与访问](devices-and-access.md)。以下均为当日快照，后续清理前须重新核对。

## 2026-10-18 清理结果

北京时间 11:44 验收完成：根盘普通用户可用空间从 2,347,687,936 字节增加至 32,857,026,560 字节，即约 **2.2 → 30.6 GiB**，净回收约 **28.4 GiB**；`df` 使用率从 **100% 降至 90%**。这是清理窗口内整盘的净变化，包含同期其他进程的少量写入，不按目录大小机械相加。

| 清理对象 | 已完成操作 | Git 登记变化 |
| --- | --- | --- |
| Langfuse | 删除 `reasoning-content`、`retention` 两个已合入且无占用的工作树，以及四个已停止的 reasoning build/lint 容器；该阶段净回收约 5.2 GiB | 3 → 1，仅保留主工作区 |
| DARPA fullstack | 删除 26 个已合入、无未提交内容和运行占用的工作树 | 30 → 4，含主工作区 |
| DARPA backend | 按同样边界删除 31 个工作树，清掉依赖、测试临时目录及其他可重建产物 | 43 → 12，含主工作区 |

共移除 59 个工作树登记；前后端有目录嵌套，登记数不等于独立任务数。所有 Git 分支保留。部分测试把技能目录设为 `0555`，导致 `git worktree remove` 移除登记后未能删完文件；仅对本轮已核对的待删除目录恢复属主写权限，再完成残留删除。最终逐项确认 DARPA 删除清单的 57 个路径均不存在。

Langfuse 数据库卷、业务轨迹、活动镜像和七天保留策略未改动。验收时 Web 健康接口返回 `OK / 4.59.0`，DARPA 前端 `/login`、后端 `/docs` 均返回 HTTP 200；Langfuse 依赖容器与共享 sandbox 代理健康，容器启动时间早于本次清理且重启计数为 0。本轮未重启服务。主工作区仍为 fullstack `develop@f9066402`、backend `develop@ba936aaf`、Langfuse `main@e249156f9`，主工作区原有配置修改保留。

### 保留的工作树

DARPA 另保留 14 个辅助工作树及两个主工作区：

- **8 个有未提交内容**：`context-usage-work` 的前后端；后端 `.test-impact/` 下的 `context-abc.523oWv/source`、`knowledge-brief.LbsHzk`、`knowledge-static.AxsRS2`、`technology-project-analysis-check`、`worktrees/conversion-cleanup`、`worktrees/test-policy-20261014`。
- **3 个尚未合入**：后端 `.test-impact/delivery-methods.9HvET8`，以及 `pr-knowledge-agent-eval-20261017` 的前后端。
- **1 个包含实际业务数据**：后端 `.test-impact/worktrees/darpa-delivery-ingestion` 的 `data/knowledge` 是真实数据目录，不能按缓存回收。
- **2 个仍有运行依赖**：`benchmark-dataset-release` 的前后端。`sandbox-squid-proxy` 正挂载其后端 `docker/sandbox/squid.conf`，其他用户的 sandbox 仍使用该代理，因此保留整个任务目录。

### 恢复入口

开发机 `/home/tsk/backups/storage-cleanup-20261018/` 保留以下材料；目录权限为 `700`，文件为 `600`：

- `darpa-fullstack-before.txt`、`darpa-backend-before.txt`：清理前全部工作树的路径、HEAD 和分支。
- `darpa-removed.tsv`：实际移除的 57 个 DARPA 工作树及其 HEAD、分支。
- `langfuse-worktree-configs.tar.gz`：Langfuse reasoning 工作树原有的本地工具配置。可能含私有配置，仅留开发机备份，不进入 Git。

已提交源码可用保留分支或上述 HEAD 重新创建工作树；依赖、构建缓存和测试临时产物需重建。Langfuse 的 `dev/reasoning-content`、`dev/langfuse-retention` 分支也保留。

## 清理前的容量与近期变化

- 北京时间约 11:09，根文件系统 `/dev/vda3` 为 ext4，容量约 295 GiB、已用约 281 GiB、普通用户可用约 2.2 GiB，`df` 显示 100%。约 12.2 GiB 属于空闲但不向普通用户开放的保留空间。inode 使用率约 30%，不是文件数量上限耗尽。
- [此前核查](fayu-langfuse-performance.md)记录：10 月 14 日已用约 245 GiB；10 月 15 日清理旧 Langfuse 备份和镜像后，可用约 31 GiB。本轮相较后者减少约 29 GiB。
- 11:09 与 11:13 的字节级 `df` 样本，已用量分别为 301,211,287,552 和 301,210,234,880 字节；该短窗口基本稳定，没有观察到持续快速写满。不能由这几分钟反推更早的写入速度。

## 清理前定位的近期大项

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

## 后续回收边界

本轮没有清空共享 `/var/cache/uv`、包管理缓存或系统日志。后续仍应按合入状态、未提交内容、真实数据和进程、容器占用判断工作树能否删除，不能仅按目录日期回收。任务完成后的依赖与构建产物需要及时收尾，否则仍会重新积累；本轮没有新增自动清理任务或持久策略。
