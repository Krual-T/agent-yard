---
type: Audit
title: Fayu 开发机磁盘占用与 DATGS 工作树回收
description: 记录开发机工作树回收及约 11.86 GiB 文件清理，说明旧异步任务仓库副本的来源与删除、系统日志权限及剩余 147 MiB 归档材料
tags: [development, datgs, darpa, ragservice, worktree, disk, docker]
status: stable
generated:
  by: agent:jarvis
  at: 2026-10-23T21:32:43+08:00
sources:
  - id: empty-directory-cleanup-request
    resource: conversation://codex/01a168ef-32c0-7e21-b240-e39a178c99db
    author: human:tang-shaokun
  - id: empty-directory-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-23-darpa-empty-directory-cleanup
    author: agent:jarvis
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
  - id: deletion-candidates
    resource: command://ssh/fayu-dev-tsk/2026-10-23-disk-deletion-candidates
    author: agent:jarvis
  - id: disk-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-23-approved-disk-cleanup
    author: agent:jarvis
  - id: async-copy-deletion
    resource: command://ssh/fayu-dev-tsk/2026-10-23-remove-async-copy-archive
    author: agent:jarvis
---

# Fayu 开发机磁盘占用与 DATGS 工作树回收

2026-10-23 15:43–16:15，仅检查 Fayu 开发机 `fayu-dev-tsk`，以 `tsk` 登录；没有连接 DATGS 或 DARPA 的测试、生产服务器。本轮回收 DATGS 五棵实际工作树、RAG 一棵工作树，清除 DATGS 三条失效登记。源码分支、独有提交、未提交现场和需要保留的测试资料均已保存。

此前 DARPA 与 LifeKernel 的回收清单及规则执行链路见[工作树总盘点](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md)。加上此前二十一棵，本会话累计回收二十七棵实际工作树，另清除三条失效登记；不包含本任务临时文档树和其他任务自行完成的回收。

## 磁盘实测

**17:56:45 追加删除五份旧仓库的压缩包后：可用 18,449,047,552 字节，约 17.2 GiB；使用率 94%。** 本次删除对象的分配块累计 12,738,846,720 字节，约 **11.86 GiB**，包括工具旧版、构建缓存、重复 PPT、交付压缩包、归档中的 pytest 临时目录和五份旧异步任务仓库的压缩包。当前已用空间为 285,128,650,752 字节。

17:34:42 前两批清理完成时可用约 17.4 GiB，删除对象累计约 10.95 GiB；17:56 追加删除的仓库压缩包占约 0.91 GiB。并发任务仍在写入，最新可用空间不等于此前可用空间加本次删除量。

17:15:30 第一批删除前可用 7,506,104,320 字节，约 7.0 GiB、使用率 98%；17:15:31 第一批结束为 16,033,447,936 字节，约 14.9 GiB、使用率 95%。其余任务持续写入和回收，文件系统快照差值不全部归因于本次操作。

16:54:05 只读盘点时，可用约 7.9 GiB、使用率 98%。用户随后授权执行清理，并明确允许删除交付压缩包。

此前 16:15:49 的根文件系统为 `/dev/vda3`，ext4：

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

以下是 15:43–16:15 的目录快照，后续删除情况见“追加清理”。使用 `du -x -B1`，不跟随符号链接；具体子目录存在包含关系，共享 uv 缓存和虚拟环境也可能使用硬链接，分开扫描的结果不能相加。项目目录曾观察到五个约 0.1–0.3 GiB 的 `darpa-async-*` 临时目录，随后复查时已由其他操作移除，没有算成本任务清理成果。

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

**21:32 已按本人要求清理 DARPA 的全部 48 个历史主题残留目录。** 清理前，45 个主题目录直接为空；`benchmarking-research-specialist`、`knowledge-tools-todos`、`sse-http-loop-ablation` 各有一个 `darpa_fullstack` 空目录或仅含规则链接的目录。前两个主题中共保留三个符号链接，目标为主工作区的 `.agents` 与 `AGENTS.md`；全部目录内没有普通文件，也没有 Git 工作树登记，未发现可见进程或容器挂载占用。[本人授权](conversation://codex/01a168ef-32c0-7e21-b240-e39a178c99db)

逐一核对并删除三个链接后，使用 `rmdir` 删除三个子目录与 48 个主题目录。`/home/tsk/projects/worktrees/darpa/` 父目录保留且已确认为空，占用从 208 KiB 降为 4 KiB。主工作区的规则文件仍存在；前后端均只登记各自的主工作区，HEAD 分别为 `36a7134e`、`ab766f46`，均与清理前一致。这批残留目录在下午的容量盘点中因占用很小而保留，本次已完成回收。[清理核验](command://ssh/fayu-dev-tsk/2026-10-23-darpa-empty-directory-cleanup)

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

后续完整归账需要管理员只读统计上述受限目录。可复用的依赖下载缓存继续保留。工作树归档经本次删除 pytest 临时目录和旧仓库压缩包后剩余约 147 MiB，具体材料见后文。

## 追加清理：约 11.86 GiB

16:42–16:56 完成候选核实；用户随后要求清理，并明确“压缩包是可以删除的”。17:15–17:34 执行两批删除，清理前重新检查可见进程、打开文件、容器挂载及准确目标，清理后确认目标已移除、应保留对象仍存在。共享 uv／pnpm 下载缓存、运行中的工具版本、正式前端构建和活跃工作树均保留。

### 已删除工具旧版与构建缓存：约 4.5 GiB

| 对象 | 删除前占用 | 已核实依据与删除范围 |
| --- | ---: | --- |
| 四个闲置 VS Code Server 版本 | 2.60 GiB | 1.133.0、1.141.1、1.141.2、1.142.0；可见进程和打开文件均指向 1.143.0／1.143.1。只回收下表四个版本目录，保留全局扩展与用户数据 |
| Codex 0.145.0 升级残留 | 0.34 GiB | `/home/tsk/.codex/cli-upgrade-20260905-tMhIeA/npm-stale-codex-0.145.0/`；当前 CLI 来自 `.npm-global`，App Server 来自独立的 0.156.0 releases。未发现旧包的进程、打开文件或已查用户启动入口引用；父目录中的 `config.toml` 备份保留 |
| DATGS 前端 webpack 缓存 | 1.59 GiB | `/home/tsk/projects/datgs-frontend/.next/cache/webpack/`，1,711,960,064 字节；未发现可见编译进程或该缓存的打开文件。只删该缓存，保留 `.next/server`、`.next/static`、`node_modules`；下一次构建会重新编译，不需要重新下载依赖 |

VS Code 目录均位于 `/home/tsk/.vscode-server/cli/servers/`：

| 版本 | 已回收的目录名 |
| --- | --- |
| 1.133.0 | `Stable-a5b500951314efd502d07465bd138dfbd714a960` |
| 1.141.1 | `Stable-7baac39ec3ca969dab74ac12c097f6a486e46593` |
| 1.141.2 | `Stable-16507d91be0dc1ce4f94c04d4d0430210b8685d9` |
| 1.142.0 | `Stable-6d62b1d5dace93a33b3a6d3eca1317bd5e15bcb1` |

运行中保留 `Stable-2d0b7506a36c1d6db9a466440131a8e01eab2289`（1.143.0）和 `Stable-e646868227c3e3a9e3f24277c8c7220be42c0be7`（1.143.1）。删除旧版后，未来若用相应旧版客户端连接，该版服务端可能重新下载。

### 已删除重复测试原件：约 0.41 GiB

后端 `.test-impact/diagnosis-20261013-ppt/` 有两组 PPT 原件副本。逐文件 `cmp` 确认以下七份与同组 `production/source.pptx` 完全相同，均只有一个硬链接；未发现可见进程打开它们：

- `75b282da-dc6d-406f-bd59-cb8d02e23983/`：`direct`、`memory4g`、`trace`、`file256m` 下各有一份 85,264,918 字节的 `source.pptx`。
- `09834d33-5c32-450e-8fed-ab4ba3c78065/`：`direct`、`memory4g`、`trace` 下各有一份 32,021,613 字节的 `source.pptx`。

这七份合计约 0.41 GiB，已删除；每组 `production/source.pptx` 保留并在清理后确认存在。各实验的 JSONL、系统调用日志与转换结果继续保留；以后复现时从保留原件恢复相应实验路径。完整来源见[PPT 排障记录](/episodic/2026/10/13/investigations/darpa/2026-10-13-concurrency-retry-and-failure-diagnosis.md)。

### 已删除交付压缩包：约 3.04 GiB

按用户明确授权删除 `/home/tsk/downloads/darpa-20261010/DARPA实际数据交付_2026-10-09.7z`，原文件为 3,267,913,026 字节；删除前核对路径、类型、文件大小与占用，删除后确认不存在。已解压的交付目录仍在，详见[交付包保存位置](/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md#保存位置)。未新建该压缩包的恢复副本。

以上第一批删除六个目录、八个文件，分配块合计 8,567,373,824 字节，约 **7.98 GiB**。工具可按版本重新安装，构建缓存可以重新生成；PPT 可从保留原件恢复。

### 归档中的 pytest 临时目录：已删除约 2.98 GiB

归档的 `.test-impact/tmp/` 总计约 3.01 GiB，其中还混有诊断日志、wheel 和安装验证副本。实际只删除以下十个主题内的 `.test-impact/tmp/pytest-of-tsk/`，合计 3,194,626,048 字节，约 **2.98 GiB**：

- `context-compact-pr/darpa_backend`、`workspace-canonical-paths/darpa_backend`、`persona-directors-middle/darpa_backend`、`persona-directors-modern/darpa_backend`。
- `persona-director-souls-main/backend`、`persona-validation/backend`、`persona-director-souls-release/backend`、`persona-sample-packages/backend`、`persona-directors-early/backend`、`persona-context-memory/backend`。

这些路径下只有 `pytest-N` 测试运行目录及 `pytest-current` 链接，包含测试临时 Git 仓库、fixture 和生成的资源包。例如 `test_large_resource_package_pr0/.../数据.bin` 是 33 MiB 的测试输入；正式测试入口 `scripts/test.sh` 将 `TMPDIR` 指向 `.test-impact/tmp`。

部分应用 bundle 测试把临时目录设为 `0555`，首次普通删除留下约 52.8 MiB 的只读残留。确认全部残留目录仍属于 `tsk` 后，只给上述十个路径内部的目录补充属主写权限，再完成删除；未修改文件权限、外部目录或系统权限。十个目录全部移除，周边日志、报告、人物研究原件、patch 与 wheel 保留。pytest 临时目录可通过重新运行相应测试生成；当时保留的仓库压缩包已按后续授权删除，见下一节。

### 五份旧异步任务仓库副本：已删除约 0.91 GiB

用户明确要求删除五份仓库副本。17:56 删除 `/home/tsk/projects/darpa_fullstack/service/.run/worktree-archive-20261023/async-copies/repositories.tar.gz`，逻辑大小为 976,837,724 字节，分配块为 **976,846,848 字节，约 0.91 GiB**；随后移除空的 `async-copies/` 目录，未新建恢复副本。

压缩包内为 `darpa-async-merge.JRE7Xp`、`darpa-async-validation.02fIbo`、`darpa-async-agents.EUcZ2I`、`darpa-async-final.MqS1Bx`、`darpa-async-check.jBmhc6` 五份旧临时仓库。[10 月 15 日异步子代理实施记录](/semantic/concepts/agents/async-subagents.md#6-实施记录)明确记录使用其中的 `darpa-async-merge.JRE7Xp/backend`，任务分支为 `dev/async-agent-messaging`。压缩包中的 Git HEAD reflog 共读到五条 clone 来源记录，其中一条明确来自 `/home/tsk/projects/darpa_fullstack/darpa_backend`。这批副本与旧异步开发、整合和验证任务有关；源码、Git 对象及验证环境一起进入了归档。

删除前已确认文件为 `tsk` 所有的普通文件、只有一个硬链接，路径未经过符号链接，可见打开文件检查无引用，文件本身不是挂载点。删除后确认压缩包及上述五个 `/home/tsk/projects/darpa-async-*` 原目录均不存在，DARPA 正式后端 Git 工作区仍有效。本轮没有删除正式仓库或分支。

此前流式盘点显示，压缩包中的常规文件解压后合计约 1.76 GiB：`.test-impact` 约 0.96 GiB（含 `validation-venv`），Git 对象等约 284 MiB，源码及其他约 414 MiB，另有数据、pyc 和少量日志。包内源码现场和验证材料随整包删除。

### 工作树归档剩余材料：约 147 MiB

`/home/tsk/projects/darpa_fullstack/service/.run/worktree-archive-20261023/` 从 4,325,482,496 字节降为 **154,005,504 字节，约 147 MiB**。剩余内容如下：

| 材料 | 占用与具体内容 | 当前处理 |
| --- | --- | --- |
| 人物研究原件 | Duncan 提名／听证会 PDF 与文本、`strategic-computing-1983.pdf`、NASA 历史材料、Ruina／Fields／Walker 等人物来源，分散于 early、middle、modern 和 director-research 主题 | 保留 |
| 未提交现场与源码恢复材料 | `staged.patch`、`unstaged.patch`、`snapshot.txt`、原分支／HEAD／状态记录，及 ownership 未跟踪文档 | 保留；对应恢复分支仍在 |
| 测试与排障证据 | pytest 报告、JSON／JSONL、连续对话与摘要失败证据、启动和安装诊断日志、少量数据与旧 wheel／安装验证副本 | 保留 |

### 系统日志：已查保留设置，尚未删除

| 对象 | 已测占用 | 判断 |
| --- | ---: | --- |
| `/var/log/messages-*` | 2.93 GiB | 已轮转日志；其中 `messages-20261018` 约 1.69 GiB、`messages-20261011` 约 1.01 GiB。文件为 root 所有、权限 600；由管理员按故障追溯保留期限删除或压缩。当前 `messages` 保留 |
| `/var/log/journal/` 中含 `@` 的历史 journal 文件 | 3.84 GiB | 按文件分配块统计，另有约 0.16 GiB 活跃文件。建议由管理员通过 journal 原生 vacuum 按保留时长或容量处理；3.84 GiB 是历史文件总量，实际释放取决于保留范围 |

已轮转的系统日志合计约 **6.77 GiB**。`/etc/logrotate.conf` 实际设置为 `weekly`、`rotate 8`，`compress` 未开启；`/etc/logrotate.d/syslog` 沿用该设置，轮转后通知 rsyslog。现有八份 messages 轮转文件符合配置，建议优先压缩已关闭的历史文件，保留诊断时间范围。

journald 没有显式 `SystemMaxUse`／`MaxRetentionSec` 设置。可读取的 26 份 journal 文件覆盖 **2026-10-21 04:39:32 至 2026-10-23 17:27:08**；其余系统文件只能读取元数据，全部历史文件的最后修改日期均为 10 月 21–23 日。当前建议保留这些近期记录；如后续确需限制容量，由管理员用 journal 原生 vacuum 处理历史文件。8,323 条日志来自 `datgs-nanwang-api.service`、优先级为 info；统计范围限于当前账号可读的最近一万条。

权限检查为：`tsk` 不在管理员／systemd-journal 组，`sudo -n -l` 返回需要密码；messages 为 root 所有、权限 600，journal 文件为 root 所有、权限 640，目录没有 `tsk` 写权限。系统日志与现有保留配置尚未修改。

Langfuse 的 `4.59.0-evaluation-1` 在当前 `web/LOCAL_BUILD.md` 中明确作为回滚镜像，继续保留；运行中为 `4.59.0-evaluation-2`。更旧的 `4.59.0-reasoning-1` 没有容器引用，可作为后续镜像整理候选，独占层约 0.34 GiB；其标称总大小包含共享层，不应全计入释放量。按需 sandbox 镜像与共享构建缓存暂不列入优先清理。

### 测试目录的容量口径

删除 PPT 副本之前，单独扫描后端 `.test-impact/` 约为 6.85 GiB；与此前项目合并扫描中的 2.7 GiB 不同，主要受扫描顺序和跨目录硬链接去重影响。`darpa-readiness-20261010/` 单独显示约 4.36 GiB，其中单链接文件约 0.13 GiB；[交付审计记录](/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md)明确说明大批原件与正式交付目录共用硬链接，删除测试路径不会释放仍被交付目录引用的原件。

`data-loading-performance-20261022`、当天新增 PDF 对比与线性化材料关联仍在进行的任务；其他 JSONL、测试报告与排障结果也有 Wiki 引用。除上面已逐文件核实的 PPT 副本外，未把整个 `.test-impact/` 认定为可删缓存。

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

测试治理原提交为 `8aa198b0`、`e5cf0d17`、`747668b6`、`d233088c`、`1842d589`。根据[原治理记录](/semantic/entities/projects/datgs/test-governance.md)，这些改动展开到日常目录后整理为 `88b28748`，继续由 `6b06c5d1`、`a5408d58`、`0604c127`、`97c8ff1c` 完成工具迁移与结构化测试要求。实时核对交付提交均已进入目标，并实读原治理入口与整理版本的内容关系。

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
