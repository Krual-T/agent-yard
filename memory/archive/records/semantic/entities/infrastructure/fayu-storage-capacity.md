---
type: Note
title: Fayu 开发机磁盘容量排查与清理
description: 2026-10-18 累计清理 73 个工作树，根盘可用空间由 2.2 GiB 恢复至 34.4 GiB；共享代理配置已迁回主工作区
tags: [infrastructure, fayu, storage, worktrees]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:25:38+08:00"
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
  - id: retained-worktree-review
    resource: command://ssh/fayu-dev-tsk/2026-10-18-retained-worktree-review
    author: system:jarvis
  - id: followup-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-18-followup-worktree-cleanup
    author: system:jarvis
  - id: test-copy-removal-and-pr-check
    resource: command://ssh/fayu-dev-tsk/2026-10-18-test-copy-removal-and-pr-check
    author: system:jarvis
  - id: benchmark-final-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-18-benchmark-final-cleanup
    author: system:jarvis
  - id: earlier-capacity
    resource: /semantic/entities/infrastructure/fayu-langfuse-performance.md
    author: system:jarvis
---

# Fayu 开发机磁盘容量排查与清理

2026-10-18，汤少坤反馈开发机存储告急，要求检查原因，随后明确要求清理 Langfuse 和工作树。通过 `fayu-dev-tsk`、用户 `tsk` 操作主机 `iZ2ze51uio4oupbxi7ln58Z`；访问身份见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。以下均为当日快照，后续清理前须重新核对。

## 2026-10-18 清理结果

截至北京时间 **14:47**，累计移除 **73 个工作树登记**，根盘普通用户可用空间从 **2.2 GiB 增至 34.4 GiB**，净增加约 **32.2 GiB**，使用率 **100% → 88%**。DARPA 前后端和 Langfuse 均仅保留各自主工作区；共享代理配置已迁回 DARPA 主目录，最后两个 `benchmark-dataset-release` 工作树也已删除。全部 Git 分支保留，服务健康检查通过。下文按执行时间记录依据和恢复位置。

### 首轮清理（11:44）

北京时间 11:44 验收完成：根盘普通用户可用空间从 2,347,687,936 字节增加至 32,857,026,560 字节，即约 **2.2 → 30.6 GiB**，净回收约 **28.4 GiB**；`df` 使用率从 **100% 降至 90%**。这是清理窗口内整盘的净变化，包含同期其他进程的少量写入，不按目录大小机械相加。

| 清理对象 | 已完成操作 | Git 登记变化 |
| --- | --- | --- |
| Langfuse | 删除 `reasoning-content`、`retention` 两个已合入且无占用的工作树，以及四个已停止的 reasoning build/lint 容器；该阶段净回收约 5.2 GiB | 3 → 1，仅保留主工作区 |
| DARPA fullstack | 删除 26 个已合入、无未提交内容和运行占用的工作树 | 30 → 4，含主工作区 |
| DARPA backend | 按同样边界删除 31 个工作树，清掉依赖、测试临时目录及其他可重建产物 | 43 → 12，含主工作区 |

共移除 59 个工作树登记；前后端有目录嵌套，登记数不等于独立任务数。所有 Git 分支保留。部分测试把技能目录设为 `0555`，导致 `git worktree remove` 移除登记后未能删完文件；仅对本轮已核对的待删除目录恢复属主写权限，再完成残留删除。最终逐项确认 DARPA 删除清单的 57 个路径均不存在。

Langfuse 数据库卷、业务轨迹、活动镜像和七天保留策略未改动。验收时 Web 健康接口返回 `OK / 4.59.0`，DARPA 前端 `/login`、后端 `/docs` 均返回 HTTP 200；Langfuse 依赖容器与共享 sandbox 代理健康，容器启动时间早于本次清理且重启计数为 0。本轮未重启服务。主工作区仍为 fullstack `develop@f9066402`、backend `develop@ba936aaf`、Langfuse `main@e249156f9`，主工作区原有配置修改保留。

### 首轮清理时保留的工作树

DARPA 另保留 14 个辅助工作树及两个主工作区：

- **8 个有未提交内容**：`context-usage-work` 的前后端；后端 `.test-impact/` 下的 `context-abc.523oWv/source`、`knowledge-brief.LbsHzk`、`knowledge-static.AxsRS2`、`technology-project-analysis-check`、`worktrees/conversion-cleanup`、`worktrees/test-policy-20261014`。
- **3 个 HEAD 不在 develop 祖先链中**：后端 `.test-impact/delivery-methods.9HvET8`，以及 `pr-knowledge-agent-eval-20261017` 的前后端；这项初筛尚未判断改动是否以其他提交进入开发分支，进一步复核见下节。
- **1 个包含实际业务数据**：后端 `.test-impact/worktrees/darpa-delivery-ingestion` 的 `data/knowledge` 是真实数据目录，不能按缓存回收。
- **2 个仍有运行依赖**：`benchmark-dataset-release` 的前后端。`sandbox-squid-proxy` 正挂载其后端 `docker/sandbox/squid.conf`，其他用户的 sandbox 仍使用该代理，因此保留整个任务目录。

### 保留项复核（11:57，仅判断）

本人进一步要求判断哪些已经没有用途，并恢复每个目录的任务背景。本轮只读核对 14 个工作树的实际文件、提交历史、部署记录和进程、容器引用，没有继续删除。判断为：**9 个可以清理工作树，3 个建议先归档少量内容后清理，2 个须先迁移容器绑定配置**。这里的清理对象是工作目录，Git 分支与 PR 继续保留。

| 工作树／数量 | 原来完成什么 | 判断与依据 |
| --- | --- | --- |
| `context-usage-work` 前后端，2 个 | 对话记忆容量圆环、上下文用量持久化和自动整理状态 | 可以清理。前端 10 个改动／新增文件与 `2001992d` 一致；后端 16 个改动文件与 `e5fdb2d7` 一致；两提交均已进入 `develop`，后续容量规则和展示也已部署。 |
| `context-abc.523oWv/source`，1 个 | 统一应用上下文构造器的抽象接口 | 可以清理。6 个改动文件与已合入的 `b67e56a4` 完全一致。 |
| `knowledge-static.AxsRS2`，1 个 | 将固定 DARPA 知识库说明改为静态文本，去掉条件模板 | 可以清理。5 个改动文件与已合入的 `6d2c5b3f` 完全一致。 |
| `knowledge-brief.LbsHzk`，1 个 | 精简给模型的知识库、工具和资料关系说明 | 可以清理。功能与已合入的 `c284abd2` 一致，仅缺少最终补写的验证记录。 |
| `technology-project-analysis-check`，1 个 | 将对标 Skill 改成“科技项目发现与对标分析”，加入发现和比较方法 | 可以清理。代码、Skill 和测试与已合入的 `743d3778` 一致，仅说明文档仍写“验证待执行”。 |
| `delivery-methods.9HvET8`，1 个 | 按调研、比较、报告类型组织方法与文件交付指导 | 可以清理。其 HEAD `e4ca0249` 与已合入 `af4b4cca` 的全部差异仅为一份文档中的最终验证记录；没有独有功能代码。 |
| `pr-knowledge-agent-eval-20261017` 前后端，2 个 | 为前端 PR #11、后端 PR #32 整理知识库、Agent 协作、评测等成果 | 可以清理工作树，保留分支与 PR。两目录均干净，无进程引用；本地来源分支与远程跟踪引用分别为 `f9c72961`、`f61ca9af`，以后可以重建。PR 提交与 `develop` 的提交身份或部分文件有差异，不将其描述为全部已合入。 |
| `conversion-cleanup`，1 个 | 修复 Office 转换超时后残留 LibreOffice 子进程的问题 | 先归档故障现场的源码与必要记录，再清理。当前 `baseline/initial` 提交来自当时测试误改 Git 状态；实际修复在 `dev/conversion-cleanup-validated@507a4f7e` 完成并已合入、部署。 |
| `test-policy-20261014`，1 个 | 按变更影响选择提交、推送测试，统一测试规则 | 先归档故障现场的源码与必要记录，再清理。同样是 Git 环境隔离故障留下的目录；正式成果已由 `2b204878`、`777cd65c` 合入。 |
| `darpa-delivery-ingestion`，1 个 | DARPA 原始交付资料入库、解析和资源访问核查 | 单独保存下述 3 个文件后可清理；代码已合入，未发现进程引用。知识文件 34 个，共约 4.59 MiB，其中 31 个与主目录同路径文件逐字节一致。 |
| `benchmark-dataset-release` 前后端，2 个 | 发布两套共 24 道正式评测题、参考答案与评分材料 | 开发任务已经完成、代码已合入，工作树干净；目前共享 `sandbox-squid-proxy` 仍绑定后端配置文件，需先通过既有服务流程迁移绑定并验证，不能直接删除。 |

三个尚未在主目录相同路径找到的文件合计 **357,779 字节，约 349 KiB**，原来均位于开发机 `/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/darpa-delivery-ingestion/data/knowledge/objects/8cc68ae0-616a-4808-9ac8-fa985462b250/883fe263-057e-454d-bbfa-fa8fba2c4c43/parsed/`：`IUMfEDtPCw63cddjszJcog`、`2VcvimZjVbkbNxM9g7TdAw.md`、`zSKG0fkjYqgpi_hQPHlslw`。11:57 复核时尚未执行归档，也未核对其他路径的副本；后续已完成备份与清理，见下节。

两处 Git 故障现场各有 2,254 个 data 文件，均与主目录同路径文件逐字节一致；没有发现这部分数据独有或不同的文件。目录中大量“未跟踪”主要与测试改写 HEAD、index 有关，不能据此判断存在数百项未完成需求。历史依据见[转换修复与故障现场](/archive/records/semantic/entities/projects/darpa/2026-10-13-conversion-cleanup-design.md)、[测试门禁修复](/episodic/2026/10/14/investigations/darpa/2026-10-14-testing-policy-audit.md)。对话容量用途见[上下文整理](/semantic/entities/projects/darpa/agent/context-memory.md)，PR 用途见[发布记录](/semantic/entities/projects/darpa/development-history.md)。

### 继续清理（12:10）

本人明确要求执行清理，并询问“保存 3 个文件后可以清理”的含义。重新核对候选 HEAD、未提交状态和容器、进程占用后，已删除上述 **9 个可回收工作树，以及完成归档的 3 个工作树**，共 fullstack **2 个**、backend **10 个**。逐项确认 12 个路径均已不存在，主工作区 HEAD、原有修改和全部本地分支引用保持不变。

本阶段根盘可用空间从 **32,811,028,480 字节**增加至 **36,225,245,184 字节**，净增加 **3,414,216,704 字节，约 3.2 GiB**。最终使用率为 **89%**。两个 Git 故障现场分别保存了源码、数据和必要记录的压缩归档；其他目录保存了改动补丁、未跟踪源码、需要保留的本地文件及 Git 工作树元数据。所有备份共占约 **103.2 MiB**，位于开发机 `/home/tsk/backups/storage-cleanup-20261018/followup-worktrees/`。

“保存 3 个文件”指将旧导入目录内尚未发现同路径副本的解析产物单独复制到备份区，核对内容一致后再删除旧工作树。已完成复制和 `cmp` 逐字节核对，没有执行知识库导入或覆盖操作。文件类型已通过 `file` 和 Markdown 标题确认：

| 文件 | 类型与内容 | 大小 |
| --- | --- | --- |
| `2VcvimZjVbkbNxM9g7TdAw.md` | UTF-8 Markdown；DARPA SPRINT X-Plane Demonstration Project 招标公告，编号 `HR001123S0031`，日期 2023-03-09 | 100,306 字节 |
| `IUMfEDtPCw63cddjszJcog` | PNG 图片，825 × 569 | 165,309 字节 |
| `zSKG0fkjYqgpi_hQPHlslw` | PNG 图片，1871 × 813 | 92,164 字节 |

三文件曾单独备份到上述备份目录的 `delivery-unique-files/` 下，保留从 `data/knowledge/objects/` 开始的完整原相对路径；14:34 按本人进一步要求删除，见下节。两张图片未进行视觉内容判断。

用途追查确认：三文件来自 2026-10-09 [真实材料导入演示](/episodic/2026/10/09/investigations/darpa/2026-10-09-real-material-demo.md)中的同一份 `SPRINT-_HR001123S0031_Final.docx`，属于 `DARPA test 知识库` 的早期解析产物。Markdown 第 878、884 行分别通过 `resource://` 引用上述两个 PNG。正文用于阅读展示、分段、摘要与检索索引，图片用于展示、OCR 和图片描述处理。这份文档于 10 月 10 日在主目录完成[重新解析与图片处理修复](/semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md#日志与图片质量核查2026-10-10)；[10 月 16 日评测发布记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md#资料基线)确认旧测试库已无文档，评测资料已对应主知识库。

`benchmark-dataset-release` 两个工作树继续保留：`sandbox-squid-proxy` 仍挂载其后端 `docker/sandbox/squid.conf`，其他用户的 `sandbox-session-2a1f5881` 仍在运行。本轮未迁移绑定或重启代理。12:10 验收时 Langfuse 返回 `OK / 4.59.0`，DARPA 前端 `/login`、后端 `/docs` 均为 HTTP 200；Langfuse 依赖容器和代理健康，容器身份、启动时间和重启次数与清理前一致。

### 删除测试副本与核对 PR（14:34）

本人确认旧测试解析文件无需保留并要求删除。已删除 `delivery-unique-files/` 中上述三个文件及空目录，同时从 `darpa-delivery-ingestion/local-files.tar.gz` 中移除三个同路径副本。压缩包其余 40 个文件逐字节核对保持一致，其中包含原始 `SPRINT-_HR001123S0031_Final.docx`，需要时可以重新解析；本轮备份已不再保存这三个早期解析文件。

通过云效 `yx pr view` 和 Git 远程分支查询，核对仍保留的 `benchmark-dataset-release` 前后端工作树。两边工作树均干净，HEAD 均为相应 PR 最新来源分支的祖先；工作树可达、PR 不可达的提交数量均为 **0**。

| 仓库 | 工作树 HEAD | PR 远程来源分支 HEAD | PR 与状态 |
| --- | --- | --- | --- |
| fullstack | `4e52c12ed21198cf276baf77250d053aba340a5c` | `f9c72961b859a0f6daec1e12fda25406ecadb0ec` | [前端 #11](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/11)，待合并、无冲突 |
| backend | `17161a73868590ed0d1117451ea8a0fd080d196e` | `f61ca9af17d1b0040be4720db48c28f91127058c` | [后端 #32](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/32)，待合并、无冲突 |

两个 PR 的来源分支均为 `user/tangshaokun/20261017_feat_darpa_platform`，目标均为 `main`。工作树提交已完整进入 PR；PR 自身尚未合并到 `main`。同次核对确认共享代理仍健康运行并挂载上述后端配置，因此两个工作树继续保留。

### 迁移代理并删除最后两个工作树（14:47）

本人继续要求删除 `benchmark-dataset-release` 前后端工作树。实读确认主目录与旧工作树中的 `docker/sandbox/docker-compose.yml`、`squid.conf` 逐字节相同；代理没有正在处理的 TCP 连接，关联的 `sandbox-session-2a1f5881` 仅运行保活循环，未执行业务命令。通过主目录现有 Compose 入口，仅重建 `squid-proxy`，将配置挂载源改为 `/home/tsk/projects/darpa_fullstack/darpa_backend/docker/sandbox/squid.conf`。

代理沿用原镜像、`172.28.0.2` 地址、`sandbox_squid-cache` 和 `sandbox_squid-logs` 数据卷。迁移后状态为 `healthy`，经代理访问 PyPI 的真实 HTTPS 请求返回 HTTP 200；其他容器身份、启动时间和重启次数与迁移前完全一致，未重启其他用户的 sandbox 或 DARPA 前后端。

重新确认两树干净、HEAD 未变且无容器挂载或进程引用后，先删除嵌套后端工作树，再删除外层 fullstack 工作树及空任务目录。两路径均已不存在，两仓库各只剩主工作区。全部本地分支引用、主工作区 HEAD、未提交状态与补丁逐项比较保持一致；fullstack 原有 `.vscode/settings.json` 修改保留。验收时 Langfuse 返回 `OK / 4.59.0`，DARPA 前端 `/login` 和后端 `/docs` 均返回 HTTP 200。

本阶段根盘普通用户可用空间由 **36,190,629,888 字节**增加至 **36,943,355,904 字节**，净回收 **752,726,016 字节，约 0.70 GiB**，最终使用率 **88%**。两个目录删除前 `du` 合计约 1.65 GiB，不将目录占用直接视为整盘净回收量。验收记录、知识快照等必要本地文件已归档并通过 `tar --compare` 核对；连同 Git、容器及容量记录，备份约 **3.6 MiB**，位于 `/home/tsk/backups/storage-cleanup-20261018/benchmark-final/`。依赖环境和测试临时缓存未归档，可按保留分支重建。

### 恢复入口

开发机 `/home/tsk/backups/storage-cleanup-20261018/` 保留以下材料；目录权限为 `700`，文件为 `600`：

- `darpa-fullstack-before.txt`、`darpa-backend-before.txt`：清理前全部工作树的路径、HEAD 和分支。
- `darpa-removed.tsv`：实际移除的 57 个 DARPA 工作树及其 HEAD、分支。
- `langfuse-worktree-configs.tar.gz`：Langfuse reasoning 工作树原有的本地工具配置。可能含私有配置，仅留开发机备份，不进入 Git。
- `followup-worktrees/candidates.json`、`followup-worktrees/removed.tsv`：继续清理的 12 个工作树、HEAD、分支与实际删除记录。
- `followup-worktrees/conversion-cleanup/source-and-records.tar.gz`、`followup-worktrees/test-policy-20261014/source-and-records.tar.gz`：两个 Git 故障现场的源码与记录，已通过 `tar --compare` 核对。依赖与构建缓存不在归档范围内。
- `followup-worktrees/` 各任务子目录：暂存／未暂存补丁、必要本地文件归档和 Git 工作树元数据；另保存前后工作树、磁盘、主仓库与容器状态供查阅。
- `benchmark-final/`：最后两个工作树的本地文件归档、工作树与分支前后记录、`removed.tsv`、代理迁移前后状态及容量验收。`fullstack-local-files.tar.gz`、`backend-local-files.tar.gz` 保存必要验收记录与知识快照，源码由保留分支恢复。

已提交源码可用保留分支或上述 HEAD 重新创建工作树；依赖、构建缓存和测试临时产物需重建。Langfuse 的 `dev/reasoning-content`、`dev/langfuse-retention` 分支也保留。

## 清理前的容量与近期变化

- 北京时间约 11:09，根文件系统 `/dev/vda3` 为 ext4，容量约 295 GiB、已用约 281 GiB、普通用户可用约 2.2 GiB，`df` 显示 100%。约 12.2 GiB 属于空闲但不向普通用户开放的保留空间。inode 使用率约 30%，不是文件数量上限耗尽。
- [此前核查](/semantic/entities/infrastructure/fayu-langfuse-performance.md)记录：10 月 14 日已用约 245 GiB；10 月 15 日清理旧 Langfuse 备份和镜像后，可用约 31 GiB。本轮相较后者减少约 29 GiB。
- 11:09 与 11:13 的字节级 `df` 样本，已用量分别为 301,211,287,552 和 301,210,234,880 字节；该短窗口基本稳定，没有观察到持续快速写满。不能由这几分钟反推更早的写入速度。

## 清理前定位的近期大项

| 对象 | 当日目录占用 | 依据与解释 |
| --- | --- | --- |
| `/home/tsk/projects/worktrees/darpa` | 19.37 GiB | 27 个任务目录，父目录创建于 10 月 15 日 14:03，任务目录集中在 10 月 15—18 日；包含隔离开发的依赖和构建产物。 |
| `/home/tsk/worktrees/langfuse/reasoning-content` | 6.93 GiB | 10 月 16—17 日修复 Thinking 展示时的构建工作树；与部署主仓库均指向 `e249156f9`。 |
| 上项中的 `web/.next` | 4.39 GiB | 其中 `cache` 为 3.85 GiB，目录创建于 10 月 16 日 22:45；该行所列占用已包含在上一行中，不能重复相加。 |
| 构建工作树根目录下的 `node_modules` | 2.45 GiB | 构建依赖，包含在 6.93 GiB 内。 |
| `/home/tsk/.cache/pnpm` | 2.07 GiB | 包管理缓存，目录最近修改于 10 月 16 日 22:37；单凭目录时间不能认定全部内容都是当天新增。 |

两处工作树目录合计约 26.30 GiB，时间与此次可用空间下降吻合，是已定位的主要近期占用来源。没有 10 月 15 日逐目录基线，且依赖可能使用硬链接，因此不能将这些目录的当前占用精确等同于新增物理容量或可释放空间。

DARPA 最大的任务目录包括 `benchmarking-evaluation` 约 2.75 GiB、`evaluation-management-ui` 约 1.51 GiB、`async-agent-messaging` 约 1.43 GiB、`agent-conversation-ui` 约 1.36 GiB。上述新目录中的前端 `.next` 合计约 2.46 GiB，已经包含在 19.37 GiB 中。

进一步实读：`benchmarking-evaluation` 中后端 `.venv` 约 0.96 GiB、前端 `.next` 约 1.22 GiB，还包含文档和研究材料副本；`knowledge-tools-todos` 的后端 `.test-impact` 约 0.45 GiB。工作树的占用不只是源码。

Git 另登记了 fullstack 30 个、后端 43 个工作树，含两个主工作树；部分前后端目录嵌套，不能把登记数量当成互相独立的完整副本数。旧 `.test-impact` 下仍有测试工作树、验收包副本与 pytest 临时目录。

## 背景占用与已排除的大项

- `du` 对 `/home/tsk` 的单次统计约 108.94 GiB，其中 `projects` 约 74.81 GiB、`.codex` 约 8.37 GiB、`worktrees` 约 6.97 GiB、`.cache` 约 4.91 GiB、`.vscode-server` 约 4.57 GiB。这些是现存占用，不能全部归因于最近三天。
- 共享 Python 包缓存 `/var/cache/uv` 约 29.01 GiB，主要在 `archive-v0`；目录由 `uvusers` 共享，不能作为 `tsk` 单人缓存直接清空。该缓存中的文件与虚拟环境中的文件可能通过硬链接共享存储空间，不与用户目录机械相加。
- 系统日志 `/var/log` 约 7.00 GiB，其中 journal 约 3.91 GiB。普通 `messages` 轮转文件中，10 月 18 日归档约 1.7 GiB、10 月 11 日归档约 1.1 GiB；只能确认文件大小，当前账号无权读取其内容，未归因具体日志来源。
- Langfuse ClickHouse 数据卷约 1.466 GB（Docker 十进制口径），MinIO 约 358.8 MB。活跃 `events_full` 约 33.55 MiB、`events_core` 约 1.29 MiB；ClickHouse 诊断日志约 1.1 GiB。业务轨迹增长不足以解释约 29 GiB 的下降。
- 当日 03:20 的 Langfuse 七天保留任务日志以 `complete` 结束；运行中的 Web 容器仍使用 `100m × 3` 日志轮转。
- Docker 构建缓存约 953.5 MB；已停止的 Langfuse 构建、lint 容器可写层合计约 18 MB。构建产生的大文件实际留在宿主机工作树。
- `tsk` 无免密 sudo，其他用户私有目录和部分系统路径不可读，本轮不是全机逐字节归因；Docker 统计也不包含全部宿主机绑定目录与容器日志。

## 后续回收边界

本轮没有清空共享 `/var/cache/uv`、包管理缓存或系统日志。后续仍应按合入状态、未提交内容、真实数据和进程、容器占用判断工作树能否删除，不能仅按目录日期回收。任务完成后的依赖与构建产物需要及时收尾，否则仍会重新积累；本轮没有新增自动清理任务或持久策略。
