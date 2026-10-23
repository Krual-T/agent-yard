---
type: Audit
title: Fayu 开发机磁盘占用与 DATGS 工作树回收
description: 记录开发机容量、Docker 与共享缓存占用，回收 DATGS 五棵旧工作树和 RAG 工作树，保留分支、证据及重构现场
tags: [development, datgs, darpa, ragservice, worktree, disk, docker]
status: stable
generated:
  by: agent:jarvis
  at: 2026-10-23T16:15:49+08:00
sources:
  - id: request
    resource: conversation://codex/01a16375-6c58-7563-ac44-f7b5e501c994
    author: human:tang-shaokun
  - id: disk-audit
    resource: command://ssh/fayu-dev-tsk/2026-10-23-disk-usage-audit
    author: agent:jarvis
  - id: datgs-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-23-datgs-worktree-cleanup
    author: agent:jarvis
  - id: rag-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-23-rag-worktree-cleanup
    author: agent:jarvis
---

# Fayu 开发机磁盘占用与 DATGS 工作树回收

2026-10-23 15:43–16:15，仅检查 Fayu 开发机 `fayu-dev-tsk`，以 `tsk` 登录；没有连接 DATGS 或 DARPA 的测试、生产服务器。本轮回收 DATGS 五棵实际工作树、RAG 一棵工作树，清除 DATGS 三条失效登记。源码分支、独有提交、未提交现场和需要保留的测试资料均已保存。

此前 DARPA 与 LifeKernel 的回收清单及规则执行链路见[工作树总盘点](2026-10-23-worktree-inventory.md)。加上此前二十一棵，本会话累计回收二十七棵实际工作树，另清除三条失效登记；不包含本任务临时文档树和其他任务自行完成的回收。

## 磁盘实测

16:15:49 的根文件系统为 `/dev/vda3`，ext4：

| 项目 | 实测 |
| --- | ---: |
| 总容量 | 316,667,379,712 字节，约 295 GiB |
| 已用 | 292,795,506,688 字节，约 273 GiB |
| 普通用户可用 | 10,782,191,616 字节，约 10.0 GiB |
| `df` 使用率 | 97% |
| 普通用户不可使用的保留空间 | 约 12.2 GiB，按 `statfs` 的 free 与 available 差额核算 |
| inode 使用率 | 首次检查为 36% |

首次检查可用约 9.2 GiB；中途并发写入使可用空间降至约 7.6 GiB、使用率 98%。本轮第一批回收前可用 8,943,112,192 字节，结束为 10,782,191,616 字节。期间其他任务也有写入、构建和回收，差值是文件系统快照，不能全部归因于本次操作。

### 目录占用

以下使用 `du -x -B1`，不跟随符号链接。项目总量来自清理期间的一次扫描，具体子目录存在包含关系；共享 uv 缓存和虚拟环境可能使用硬链接，分开扫描的结果也不能相加。项目目录曾观察到五个约 0.1–0.3 GiB 的 `darpa-async-*` 临时目录，随后复查时已由其他操作移除，没有算成本任务清理成果。

| 目录 | 约占用 | 解释与本次处理 |
| --- | ---: | --- |
| `/home/tsk/projects` | 58.8 GiB | 清理期间总量；包含下列项目、依赖、数据和工作树 |
| `/home/tsk/projects/darpa_fullstack` | 31.2 GiB | 包含后端、前端、运行证据和归档 |
| `darpa_fullstack/darpa_backend/data` | 17.9 GiB | 应用数据，需按业务用途判断保留周期 |
| `darpa_fullstack/service/.run/worktree-archive-20261023` | 4.0 GiB | 已回收工作树的原始证据、日志与现场材料，继续保留 |
| `darpa_fullstack/darpa_backend/.test-impact` | 2.7 GiB | 测试与研究证据，未删除 |
| `/home/tsk/projects/worktrees` | 5.9 GiB | 回收后的实测，主要为 DARPA 四个活跃主题；DATGS 目录已空 |
| `/home/tsk/projects/industry_chain_backend` | 6.8 GiB | 其中虚拟环境约 6.5 GiB，未处理 |
| `/home/tsk/projects/datgs-frontend` | 3.6 GiB | `.next` 约 1.7 GiB、`node_modules` 约 1.5 GiB，保留 |
| `/home/tsk/projects/datgs-backend` | 3.2 GiB | 主开发与重构现场，保留 |
| `/home/tsk/projects/ragservice` | 3.1 GiB | 主要为虚拟环境，保留 |
| `/var/cache/uv` | 29.2 GiB | `uv cache dir` 返回的共享包缓存；保留，避免重复下载 |
| `/home/tsk`，排除 `projects` | 24.4 GiB | 包含下面的工具、会话和下载材料 |
| `/home/tsk/.codex` | 7.0 GiB | 会话约 3.3 GiB；`logs_2.sqlite` 文件约 1.9 GiB；没有修改会话或数据库 |
| `/home/tsk/.local` | 6.1 GiB | 其中 pnpm 约 3.1 GiB、LifeKernel 工具约 1.5 GiB、Zed 约 1.0 GiB |
| `/home/tsk/.vscode-server` | 4.5 GiB | CLI/server 约 3.8 GiB，其余为扩展和运行数据 |
| `/home/tsk/downloads/darpa-20261010` | 3.0 GiB | 下载材料，未核实是否有唯一原件，保留 |
| `/var/log` | 至少 8.3 GiB | 可读取目录的下限；journal 约 4.0 GiB，另有较大的 messages 历史文件 |
| `/usr` | 14.3 GiB | 系统软件与工具，未处理 |

DARPA 目录下另外几十个旧主题目录大多只剩 4 KiB 空目录；三个有残留结构的目录仅有空目录或指向主工作区规则的符号链接。它们没有工作树登记，占用很小，本轮未为目录数量进行批量删除。

### Docker 占用

Docker data root 为 `/var/lib/docker`，存储驱动 `overlay2`。完整 `docker system df` 在约二十五分钟后返回；期间镜像和 BuildKit 元数据可单独读取。下表以完整统计为准，使用十进制 GB 转换为 GiB：

| 类型 | 数量／使用中 | 容量 | Docker 报告可回收 |
| --- | --- | ---: | ---: |
| 镜像 | 38／17 | 19.7 GiB | 12.4 GiB |
| 容器写入层 | 51／44 | 0.2 GiB | 0 |
| 本地数据卷 | 603／39 | 5.9 GiB | 约 95 MiB |
| 构建缓存 | 183／0 | 3.9 GiB | 3.9 GiB |

表内合计约 29.6 GiB，未包含宿主机上的 Docker JSON 日志和 bind mount 数据。逐条累加 BuildKit 的 `Size` 会得到约 12.4 GiB，其中含与镜像共享的记录；不能把这个数再加到镜像容量上。

564 个未被容器引用的卷仅占约 95 MiB；大量卷为空。已有若干 Testcontainers 容器从九月持续运行，属于需要核对使用者与生命周期的资源。没有停止它们，没有执行全局 prune，也没有删除共享下载缓存或运行时镜像。镜像当前没有容器引用仍可能被后续 sandbox 任务使用。

通过现有 Langfuse 容器只读核实：ClickHouse 数据约 1.8 GiB、ClickHouse 文件日志约 1.9 MiB、PostgreSQL 数据约 66 MiB，已包含在数据卷统计中。Langfuse 的 Docker 日志配置为 `100m × 3`；`sandbox-squid-proxy` 的 `json-file` 配置为空，daemon 未设置全局日志选项，其实际宿主机日志大小尚未读取。

### 尚未覆盖的容量

当前 `tsk` 没有免密 sudo 权限，`/root`、其他用户家目录及 Docker 宿主机目录不能直接读取。Docker 卷与写入层已通过 API 得到总量，Docker JSON 日志和其他账号目录仍没有完整容量；本页不是全盘逐字节对账。`tsk` 可见的已删除但仍打开文件中，主要为一个约 33 MiB 的旧 VS Code 可执行文件，没有发现该账号持有的巨量已删除文件。

后续完整归账需要管理员只读统计上述受限目录。实际回收优先判断旧日志、下载材料、过期工具版本和证据归档的保留需求；继续保留可复用的依赖下载缓存。工作树归档的 4.0 GiB 可在确认外部保存位置与恢复方式后迁出开发机。

## DATGS 工作树处理

本轮抓取的远端目标为 `origin/develop@81a855d0` 和 `origin/nanwang/develop@6fb6218d`。本地主工作区为重构中的 `develop@4dfe9618`，没有将远端版本合入或覆盖该现场。

| 工作树 | 已核实的交付依据 | 处理 |
| --- | --- | --- |
| `worktrees/datgs/context-compact-pr` | `ab32cf17` 的完整 tree 等于远端 develop；合并 PR #909 | 已回收；保存测试证据和忽略的 `uv.lock` |
| `worktrees/datgs/nanwang-context-compact` | `d3b20a4c` 的 tree 等于 PR #908 合并提交 `63994b95`，当前南网目标包含它 | 已回收；保存 `.test-impact/` 和 `.tmp/` |
| `datgs-backend-nanwang-citations` | `f169124b` 经冲突处理 `50ea5b3d` 进入 PR #838 的 `97679624`，当前目标包含 | 已回收；源码干净，忽略内容仅缓存 |
| `datgs-backend-test-governance` | 原五个提交整理为 `88b28748` 等正式提交，随后经 PR #765 的 `501136ec` 交付 | 已回收；保留原分支及忽略的 `uv.lock` |
| `worktrees/datgs/context-compact` | 20 个主题路径中 6 个等于目标，14 个为 #909 已替换的旧实现、Prompt、许可或测试 | 已回收；保存未提交删除的快照、测试证据和忽略的 `uv.lock` |
| `datgs-backend` | 本地重构分支，包含四个未跟踪脚本 | 保留 |
| `datgs-backend-nanwang` | 长期独立环境，systemd、配置、凭据及隧道入口仍引用它 | 保留 |

上表路径均位于开发机 `/home/tsk/projects/` 下。所有回收前重新核对 Git 状态、分支、交付内容、可见进程 cwd／命令／打开文件及容器挂载，使用普通 `git worktree remove`。没有删除原分支、强制删除工作树或改写共享历史。

测试治理原提交为 `8aa198b0`、`e5cf0d17`、`747668b6`、`d233088c`、`1842d589`。根据[原治理记录](../../../projects/datgs/test-governance.md)，这些改动展开到日常目录后整理为 `88b28748`，继续由 `6b06c5d1`、`a5408d58`、`0604c127`、`97c8ff1c` 完成工具迁移与结构化测试要求。实时核对交付提交均已进入目标，并实读原治理入口与整理版本的内容关系。

旧摘要 `07954fa2` 的剩余差异是旧 Pi Prompt／许可、8192 预算、旧摘要可见性逻辑及相应测试说明。唯一未提交改动为未暂存删除 `tracked.txt`，原文件只有一行 `initial`。通过 `git stash create` 保存内容及原暂存区，建立恢复分支，核对内容后普通切换至同内容快照再回收；未把恢复快照作为业务成果合入目标。

DATGS 归档位于 `/home/tsk/projects/datgs-backend/.test-impact/worktree-archive-20261023/`，Git 忽略，权限 `700`，本轮结束约 2.4 MiB。子目录为 `context-compact-pr`、`nanwang-context-compact`、`nanwang-citations`、`test-governance`、`context-compact`；保存相应原分支、HEAD、忽略项、证据和必要 patch。

恢复旧摘要未提交现场使用分支 `user/tangshaokun/archive-20261023-datgs-context-compact`，快照 `0b9a6aa8c3562164089563cf54a9fd1a7ec85187`；第一父提交为原 HEAD，第二父提交保存原暂存区。原 `dev/datgs-context-compact@07954fa2` 保留。

### 失效登记

| 原登记 | 保护与清理 |
| --- | --- |
| `/home/tsk/projects/datgs-backend-codex-recover-deploy` | 目录已消失；保留 `codex/recover-deploy-precheck@b28afe90`，其修复尚未交付目标；核对 index 与 HEAD 相同后清除登记 |
| `/tmp/datgs-architecture-first.uJrsNR` | 目录已消失；`f920d51e` 和独有父提交原来没有分支保护，先建立 `user/tangshaokun/archive-20261023-datgs-architecture-first` 再清除登记 |
| `/tmp/datgs-qt-baseline.tm5WEd` | `.git` 已消失；`fcc5d456` 已进入 develop，残留仅为 `.pyc`；清理缓存与空目录后清除登记 |

执行 prune 前再次核对失效集合仅含上表三项，先 dry-run 再正式清除。没有删除这些记录对应的 Git 提交。

## RAG 与其他项目

`/home/tsk/projects/darpa_fullstack/.dev/paddleocr-async/worktrees/ragservice` 为隐藏在 DARPA `.dev/` 中的 RAG 工作树。其 HEAD `2c69898f` 与 RAG 主 `develop` 相同，源码干净，只有日志和可重建缓存，无可见进程或容器占用。日志及来源信息移至 DARPA 归档的 `ragservice-paddleocr/` 后普通回收，`codex/paddleocr-async` 分支保留。RAG 当前仅登记 `/home/tsk/projects/ragservice` 主工作区。

开发机的 `datgs-frontend`、`dify-plugins`、`industry_chain_backend`、`langfuse`、`dify-plugin-repackaging` 均未登记额外工作树；`/home/tsk/.codex/worktrees` 下没有发现额外 Git 工作树。

16:13 的 DARPA 仍有四个主题、七个工作树：`data-loading-performance-isolated`、`workspace-image-zoom`、`model-token-config` 和 `persona-director-souls-clean`。前两个是用户明确保留的任务；后两个正在被新任务使用。人物 clean 的 fullstack 已从早前 `fd0a5fa7` 前进到 `56701782`，后端已为 `5b0bd6d6`；运行中的 `sandbox-squid-proxy` 仍挂载该主题配置。本轮保留这些目录。

南网 API、worker、隧道与 Redis 在 15:46–15:49 被其他操作停止，本任务没有执行停止、重启、部署或配置修改。保留长期环境不代表服务当时仍在运行。

本次一次性核对与清理脚本保存在 LifeKernel 忽略目录 `tmp/worktree-audit-20261023/`：`docker_usage.py`、`cleanup_datgs.sh`、`finish_datgs_cleanup.sh`、`cleanup_rag_worktree.sh`。清理脚本绑定当时的路径和提交，已经执行完成，不能作为通用清理命令重复运行。
