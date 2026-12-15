---
type: Research Report
title: Agent 沙箱工作区的文件版本管理与检查点
description: 根据用户浏览文件树、Agent 通过 Docker shell 改文件的形态，澄清文件历史与检查点，比较 Python 库、Git 对象复用、分块去重及业务元数据结构
tags: [research, sandbox, filesystem, file-history, checkpoint, snapshot]
aliases: [沙箱文件版本控制, Agent Workspace Versioning, 工作区快照]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:56+08:00"
sources:
  - id: owner-scope
    resource: conversation://codex/01a1b1b0-c53c-7e43-9b56-2bf2d079f1bd
    author: human:tang-shaokun
    title: 2026-11-07 澄清用户查看文件树、Agent 通过 Docker shell 操作文件
  - id: replit-file-history
    resource: https://docs.replit.com/features/version-control/file-history
    title: Replit File History
  - id: replit-introduction
    resource: https://docs.replit.com/welcome
    title: Welcome to Replit
  - id: replit-checkpoints
    resource: https://docs.replit.com/features/version-control/checkpoints-and-rollbacks
    title: Replit Checkpoints and Rollbacks
  - id: cursor-checkpoints
    resource: https://cursor.com/docs/agent/overview#checkpoints
    title: Cursor Agent Checkpoints
  - id: claude-checkpointing
    resource: https://code.claude.com/docs/en/checkpointing
    title: Claude Code Checkpointing
  - id: git-snapshots
    resource: https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F
    title: Pro Git - What is Git
  - id: git-objects
    resource: https://git-scm.com/book/en/v2/Git-Internals-Git-Objects
    title: Pro Git - Git Objects
  - id: git-packfiles
    resource: https://git-scm.com/book/en/v2/Git-Internals-Packfiles
    title: Pro Git - Packfiles
  - id: dulwich
    resource: https://www.dulwich.io/
    title: Dulwich - Python implementation of Git
  - id: pygit2
    resource: https://www.pygit2.org/
    title: pygit2 - Python bindings for libgit2
  - id: gitpython
    resource: https://gitpython.readthedocs.io/en/stable/intro.html
    title: GitPython Tutorial
  - id: gitignore
    resource: https://git-scm.com/docs/gitignore
    title: Git gitignore
  - id: btrfs-snapshot
    resource: https://btrfs.readthedocs.io/en/latest/btrfs-subvolume.html
    title: Btrfs subvolume and snapshots
  - id: restic-backup
    resource: https://restic.readthedocs.io/en/stable/040_backup.html
    title: Restic Backing up
  - id: restic-design
    resource: https://restic.readthedocs.io/en/stable/100_references.html
    title: Restic References - Design and Deduplication
  - id: s3-consistency
    resource: https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html#ConsistencyModel
    title: Amazon S3 data consistency model
  - id: inotify
    resource: https://man7.org/linux/man-pages/man7/inotify.7.html
    title: Linux inotify manual
  - id: docker-volumes
    resource: https://docs.docker.com/engine/storage/volumes/
    title: Docker Volumes
  - id: docker-commit
    resource: https://docs.docker.com/reference/cli/docker/container/commit/
    title: Docker container commit
---

# Agent 沙箱工作区的文件版本管理与检查点

调研日期：2026-11-07，Asia/Shanghai。依据为官方产品文档、官方工具文档及 Linux 手册；未检查业务仓库，未进行性能或恢复实验。文中实现建议来自对这些资料的综合判断。

## 问题与命名

汤少坤说明，产品向用户提供一棵用于展示和浏览的文件树，向 Agent 额外提供 shell 工具，可在 Docker 中运行命令；本次关注这些文件的版本控制。[需求来源](conversation://codex/01a1b1b0-c53c-7e43-9b56-2bf2d079f1bd)

最合适的总称是 **工作区文件版本管理（Workspace File Versioning）**。描述具体能力时，用下面三个术语最容易与产品和工程人员对齐：

| 术语 | 管理粒度 | 对应用户行为 |
| --- | --- | --- |
| 文件历史版本，File History / File Version History | 单个文件 | 查看旧版、比较差异、恢复某一版 |
| 工作区快照／检查点，Workspace Snapshot / Workspace Checkpoint | 某个时刻的一整棵受管文件树 | 回到某轮 Agent 工作前后，成组恢复文件 |
| 文件系统快照，Filesystem Snapshot | 存储层的目录树或子卷 | 用快照机制实现上面的保存点、恢复与派生 |

可用于需求文档的一句话：

> 为用户与 Agent 使用的同一工作区提供文件版本管理，支持文件历史、差异查看，以及按工作区检查点恢复。

其中“同一工作区”指双方操作同一份逻辑文件空间，不预设是否存在多用户协同编辑。File History 和 Checkpoint 是产品层名称；filesystem snapshot 是实现机制之一。“Versioned Filesystem／版本化文件系统”也可用作检索词，但讨论具体产品能力时，前两个术语更清楚。

## 直接可参考的产品

Replit 是云端开发平台，用户可在浏览器里编辑文件、运行程序，使用 AI Agent 构建和发布应用。这里参考它面向用户的文件历史和检查点能力。[Replit 官方介绍](https://docs.replit.com/welcome)

| 产品 | 官方称呼与行为 | 对当前产品的意义 |
| --- | --- | --- |
| Replit | File History：浏览单文件历史、比较当前版本、恢复旧版；恢复会新增一个版本并保留已有历史 | 文件树中给每个文件提供历史入口 |
| Replit | Checkpoints and Rollbacks：Agent 在阶段节点生成项目状态保存点，支持回退与向前恢复 | 按一轮任务或一次阶段成果成组保存和恢复 |
| Cursor | Checkpoints：保存 Agent 工作期间的代码快照，支持查看历史状态并恢复；与 Git 分开保存 | Agent 时间线与文件版本建立关联 |
| Claude Code | Checkpointing：按轮次生成恢复点；仅通过 Bash 修改、此前未被其编辑工具跟踪的文件不在恢复范围 | 必须核对实际覆盖范围，shell 写入需要单独处理 |

来源：[Replit File History](https://docs.replit.com/features/version-control/file-history)、[Replit Checkpoints](https://docs.replit.com/features/version-control/checkpoints-and-rollbacks)、[Cursor Checkpoints](https://cursor.com/docs/agent/overview#checkpoints)、[Claude Code Checkpointing](https://code.claude.com/docs/en/checkpointing)。

这些产品对保存范围各有规定。Replit 的项目检查点还关联其他项目状态；当前需求可先限定为受管工作区内的文件。Cursor 与 Claude Code 的会话检查点也有自身的保留及覆盖规则，长期文件历史需明确自己的保留策略。

## 当前形态最关键的约束：shell 直接改文件

需要覆盖的文件操作至少包括：Agent shell 中的脚本输出、下载、覆盖写、删除与重命名；如果产品还支持上传或其他写入入口，这些入口也进入相同的版本范围。

因此建议在受管工作目录上取得文件状态，再生成版本。只在专用“编辑文件”工具里记录修改，会漏掉独立 shell 操作。Claude Code 的官方文档明确列出了只被 Bash 修改的文件不被追踪这一边界。[Claude Code 的 Bash 覆盖范围](https://code.claude.com/docs/en/checkpointing#limitations)

保存周期也需定义清楚：

- **按检查点保存**：保留任务开始、结束或用户主动保存时的文件状态；同一命令内部反复写入的中间内容不属于这些保存点。
- **按文件变化保存**：对写入事件做聚合，生成更细的文件历史；需要定义连续写入、原子替换和长时间打开文件时何时形成版本。

我建议先交付按 Agent 轮次或任务阶段生成的工作区检查点，再按用户需要增加更细的文件历史。检查点可把一次分析产生的报告、图片和数据文件关联到同一版本，恢复时也有明确的时间边界。这是对当前形态的暂定建议；实际文件规模、保存频率和恢复要求尚未给出。

## 检查点的全量与增量

**一个检查点可以表达完整文件树，同时在存储中复用已有内容。** “检查点能恢复什么”和“每次实际新增多少数据”是两个问题。Checkpoint 这个产品术语没有规定必须全量复制，也没有规定必须存储差异补丁。

这是内容寻址存储（Content-Addressable Storage，CAS）与不可变快照的经典应用。Git 的对象模型可以直接参考：

- **Blob** 保存文件内容；内容相同可引用同一个对象。
- **Tree** 保存一层目录的名称、模式和子对象引用；未变化的子目录也可以共享。
- **Commit** 指向根 Tree，并记录父提交和提交元数据。

每个 commit 都能定位该版本的完整文件树；一个文件改变时会产生新的内容对象，并更新对应目录路径上的树对象。[Git Objects](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects)

```text
C1 的目录：a.txt → 内容 A，b.txt → 内容 B
C2 的目录：a.txt → 内容 A2，b.txt → 内容 B
                                     ↑ 两个版本共享同一个 B
```

Git 的松散对象先以独立压缩对象保存。后续 packfile 可以在对象之间做差量压缩；这种压缩与“某次提交只保存相对前次提交的补丁”不同，差量方向也不必按提交时间排列。[Git Packfiles](https://git-scm.com/book/en/v2/Git-Internals-Packfiles)

Restic 同样用快照引用目录树，但进一步将文件切成内容定义的块，按内容去重。大文件局部改变时，已有块可以复用；实际收益取决于文件格式及变化方式。它的公开仓库格式定义了 snapshot、tree、blob、pack 和索引之间的关系。[Restic 存储设计与去重](https://restic.readthedocs.io/en/stable/100_references.html)

因此可分别比较文件级内容复用、块级去重、对象间差量压缩和文件系统写时复制。它们可以组合，存储增量也不代表保存时无需扫描目录或读取变化文件。

## 常见实现路径与适用条件

### 1. Git 管理工作区快照

服务在选定边界把受管文件记录为 Git commit，并将其关联到任务。单文件历史、文本 diff、分支及恢复可复用 Git。Git 的数据模型以快照组织文件状态。[Pro Git 的快照模型](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F)

适用于文本、代码、Markdown 和配置占主导的工作区。用户无需看到分支或 commit 等实现术语。

需要确认纳入范围：上传文件、生成结果、未跟踪文件和忽略文件是否进入历史。Git 的忽略规则有独立语义，业务可见文件的保存策略需要显式制定。[Git gitignore](https://git-scm.com/docs/gitignore)

若用户还会在 shell 内运行自己的 Git，平台版本仓库应与用户仓库分别管理，避免平台自动提交或恢复改变用户自己的暂存区、分支和历史。Git 能保存二进制文件，二进制内容的展示、长期容量和大文件传输需要另行评估。

### 2. 文件内容存储加目录快照

每次保存记录完整的受管文件树：路径、文件类型、必要元数据以及确定的内容对象引用。内容对象可复用已有对象存储；一份不可变目录 manifest 表达同一检查点包含哪些版本。

适用于混合工作区，例如报告、图片、CSV、Excel、PDF 与代码共同存在。文本可生成 diff，其他文件可展示历史预览或下载。单文件历史可以从目录快照投影，也可在相同内容存储上增加更细的文件修订记录。

S3 原生版本管理处理单个对象；多个 key 的更新不构成一个原子事务。因此上传所有快照内容后，再发布完整目录 manifest 或就绪记录，才能表达一次完成的工作区保存点。[Amazon S3 一致性模型](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html#ConsistencyModel)

普通规模可先复用现成目录备份能力。Restic 提供有独立 ID 的目录快照和去重，可作为候选实现。是否满足交互式历史浏览、文件数量及恢复延迟目标，需要用实际工作负载验证。[Restic 目录快照](https://restic.readthedocs.io/en/stable/040_backup.html)

### 3. 存储层的写时复制快照

已有 Btrfs 等快照能力时，可以按工作区组织子卷并创建只读快照，另用可写派生工作区承接后续变化。Btrfs 快照通过写时复制共享数据块，修改派生快照不会修改原子卷；嵌套子卷的覆盖范围需按其规则确认。[Btrfs 子卷与快照](https://btrfs.readthedocs.io/en/latest/btrfs-subvolume.html)

这一路径适合需要频繁保存或快速派生工作区、且能够控制底层存储的服务。它增加宿主存储约束；跨节点保存、持久备份和文件历史界面仍由服务组合实现。

以上是可选实现路径。行业产品的 Checkpoint 命名本身并不指定底层一定使用 Git、对象存储或写时复制文件系统。

## Python 库与存储结构

可以从 Python 复用成熟存储引擎。下面这些工具提供的接口层次不同：

| 工具 | 接入形态 | 适用判断 |
| --- | --- | --- |
| [Dulwich](https://www.dulwich.io/) | Python 实现 Git 格式和协议，不要求安装 Git 命令；有高层操作和底层对象 API | 希望在 Python 服务内管理 Git 对象和提交时优先评估 |
| [pygit2](https://www.pygit2.org/) | libgit2 的 Python 绑定，部分安装包已附带所需原生库 | 接受原生依赖、需要直接操作 Git 底层对象时评估 |
| [GitPython](https://gitpython.readthedocs.io/en/stable/intro.html) | Python 接口封装 Git 仓库操作，依赖 Git 可执行程序 | 已有 Git 环境、希望快速接入常见仓库操作时方便 |
| [Restic](https://restic.readthedocs.io/en/stable/040_backup.html) | 独立命令行工具，Python 可通过 subprocess 调用 | 需要目录快照与分块去重、工作区包含较大混合文件时评估 |

这些工具承接文件版本或快照存储。Agent 任务关联、检查点触发、用户历史界面、写入协调与恢复流程仍由服务实现。Git 后端还需确认它保存的文件属性是否满足恢复要求。

**没有一个通用的、所有这类产品都采用的 SQL 表结构。** 可直接复用的成熟格式包括 Git 对象格式和 Restic 仓库格式。若选择其中一种引擎，业务数据库只需保存工作区与快照的关联，不必把它的整个对象库再实现一遍。

最小业务模型示例（设计建议，非行业标准）：

```text
workspaces(
  id, head_checkpoint_id
)

checkpoints(
  id, workspace_id, parent_id,
  snapshot_ref, task_id, created_at
)
```

`snapshot_ref` 指向 Git commit ID 或 Restic snapshot ID。`parent_id` 记录产品时间线中的前驱；恢复后可形成新检查点。数据库发布检查点前，底层快照必须已完整保存。具体外键、索引、并发控制和状态字段在实施时结合现有数据库补齐。

如果选择自建内容存储，可以参考同样的结构共享模型：不可变内容对象保存文件或数据块，目录对象保存名称、类型、必要元数据和子对象引用，检查点保存根目录引用。对象可用内容哈希寻址，数据库保存业务索引。清理时要从所有保留的检查点计算可达对象，避免误删被其他版本共享的内容；这部分会增加自研成本。

## 建议的最小流程

受管根目录在 Docker 中挂载为工作目录，用户文件浏览接口读取同一份逻辑目录。Docker volume 的生命周期独立于容器，可用于容器重建后的数据续接。[Docker Volumes](https://docs.docker.com/engine/storage/volumes/)

一个按任务生成检查点的例子：

```text
检查点 C0：现有工作区
    ↓ Agent 执行 shell，修改数据并生成报告、图片
检查点 C1：本次任务后的完整文件树
    ↓ 用户查看差异，选择恢复 report.md 的 C0 版本
检查点 C2：报告恢复为旧内容，其他文件维持当前内容
```

C2 保留恢复动作，C1 中的报告仍可查到。整工作区恢复同样保留后续历史，允许用户再次取回先前成果。Replit 的单文件恢复就采用“恢复后新增版本”的交互。[Replit 文件恢复](https://docs.replit.com/features/version-control/file-history#restoring-a-previous-version-of-a-file)

每个检查点至少需要关联工作区、版本标识、创建时间、文件树引用及任务来源。对用户展示“这一轮 Agent 修改了哪些文件”，文本提供差异查看，其他格式按已有预览能力展示。

保存时先获得约定的一致读取视图。第一版可协调所有写入者，在任务边界停写并完成捕获；已有存储快照能力时可先固定视图，再异步归档。仅凭某条 shell 命令返回不足以确认目录停止写入，后台进程和其他写入入口也要纳入调度。

文件监听器可以辅助刷新页面和定位变化。若采用 inotify，需要处理其竞态与事件丢失，并通过重新扫描校正状态。[Linux inotify 手册](https://man7.org/linux/man-pages/man7/inotify.7.html)

恢复动作建议先生成新修订或新工作目录，再按已有入口切换或应用。已有命令、后台进程仍持有旧文件时，服务需先协调写入，避免恢复结果立即被覆盖。具体原子切换方式依赖现有目录挂载与文件服务实现。

## Docker 在这里的职责

Docker 承载 shell 的执行环境。文件历史可独立于容器镜像维护；挂载工作区的版本放在其文件存储或快照层。

Docker 官方明确说明 `docker commit` 不包含 mounted volumes 的数据。用户文件放在 volume 时，需要在该目录上保存版本。[Docker commit](https://docs.docker.com/reference/cli/docker/container/commit/)

## 当前建议与验证边界

可以先把能力命名为 **“文件历史与工作区检查点”**，按任务阶段生成检查点，提供查看变更、恢复单文件和恢复整个工作区的入口。

以文本、代码和普通大小文档为主时，优先评估 Python 加 Dulwich 等 Git 库；已有 Git 环境时也可用 GitPython。存在频繁变化的大文件时，将 Restic 的分块快照与已有文件存储加目录快照一起评估。需要频繁快照或快速分支，并且可控制底层存储时，再比较写时复制方案。以上是候选选择，尚需根据实际文件样本验证容量、捕获耗时、浏览和恢复延迟。

实施前值得验证的场景：纯 shell 新建和覆盖文件、删除与重命名、后台写入、二进制文件、保存中断、恢复后继续生成成果，以及容器重建后的历史访问。保存频率、单文件大小、文件总量和保留周期将直接影响后端选择及性能。
