---
type: Research Report
title: Agent 沙箱工作区的文件版本管理与检查点
description: 少坤设想的沙箱由用户浏览文件树，Agent 通过 Docker shell 修改同一工作区。我建议先按任务阶段保存可完整恢复的工作区检查点，再根据需要细化单文件历史，存储方案由文件类型、变更频率和恢复要求决定。
aliases:
- 沙箱文件版本控制
- Agent Workspace Versioning
- 工作区快照
tags:
- research
- sandbox
- filesystem
- file-history
- checkpoint
- snapshot
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/sandbox-versioning.md
  title: Agent 沙箱工作区的文件版本管理与检查点（重写前全文）
- resource: "conversation://codex/01a1b1b0-c53c-7e43-9b56-2bf2d079f1bd"
  title: "2026-11-07 澄清用户查看文件树、Agent 通过 Docker shell 操作文件"
- resource: "https://docs.replit.com/features/version-control/file-history"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Replit File History"
- resource: "https://docs.replit.com/welcome"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Welcome to Replit"
- resource: "https://docs.replit.com/features/version-control/checkpoints-and-rollbacks"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Replit Checkpoints and Rollbacks"
- resource: "https://cursor.com/docs/agent/overview#checkpoints"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Cursor Agent Checkpoints"
- resource: "https://code.claude.com/docs/en/checkpointing"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Claude Code Checkpointing"
- resource: "https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Pro Git - What is Git"
- resource: "https://git-scm.com/book/en/v2/Git-Internals-Git-Objects"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Pro Git - Git Objects"
- resource: "https://git-scm.com/book/en/v2/Git-Internals-Packfiles"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Pro Git - Packfiles"
- resource: "https://www.dulwich.io/"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Dulwich - Python implementation of Git"
- resource: "https://www.pygit2.org/"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · pygit2 - Python bindings for libgit2"
- resource: "https://gitpython.readthedocs.io/en/stable/intro.html"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · GitPython Tutorial"
- resource: "https://git-scm.com/docs/gitignore"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Git gitignore"
- resource: "https://btrfs.readthedocs.io/en/latest/btrfs-subvolume.html"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Btrfs subvolume and snapshots"
- resource: "https://restic.readthedocs.io/en/stable/040_backup.html"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Restic Backing up"
- resource: "https://restic.readthedocs.io/en/stable/100_references.html"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Restic References - Design and Deduplication"
- resource: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html#ConsistencyModel"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Amazon S3 data consistency model"
- resource: "https://man7.org/linux/man-pages/man7/inotify.7.html"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Linux inotify manual"
- resource: "https://docs.docker.com/engine/storage/volumes/"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Docker Volumes"
- resource: "https://docs.docker.com/reference/cli/docker/container/commit/"
  title: "Agent 沙箱工作区的文件版本管理与检查点 · Docker container commit"
- resource: "https://code.claude.com/docs/en/checkpointing#limitations"
  title: "Claude Code 的 Bash 覆盖范围"
- resource: "https://docs.replit.com/features/version-control/file-history#restoring-a-previous-version-of-a-file"
  title: "Replit 文件恢复"
---

# Agent 沙箱工作区的文件版本管理与检查点

### 文件历史和工作区检查点

文件历史（File History）供用户查看、比较和恢复某个文件。工作区检查点（Workspace Checkpoint）保存某个时刻整棵受管文件树，适合一起恢复一轮分析生成的报告、图片和数据。文件系统快照是实现检查点的一种手段。

少坤描述的产品里，Agent 能直接在 Docker shell 中运行脚本、下载、覆盖、删除和重命名文件。版本管理要从受管目录捕获状态，覆盖所有写入入口。只跟踪编辑工具会漏掉纯 shell 修改。`docker commit` 也不会保存挂载卷里的数据。

我建议先在任务开始、结束或主动保存时建立检查点。命令内部多次改写的中间内容不在这些保存点里。若需要更细的历史，再定义连续写入、原子替换和长时间打开文件时的保存规则。

### 完整恢复与增量存储可以兼得

- 文本、代码和普通文档为主时，优先评估 Dulwich。Git 的 commit 指向完整目录树，未变化的 blob 和子树可以共享，packfile 还能做差量压缩。平台仓库应独立于用户自己的 Git，另行规定忽略文件、上传和生成物的纳入范围。已有 Git 环境可用 GitPython，接受 libgit2 依赖可评估 pygit2。
- 混合文件可用不可变目录清单引用内容对象。S3 多个 key 的更新缺少原子事务，应先存完内容再发布清单。大文件频繁局部变化时，可实测 Restic 的内容定义分块去重收益。
- 能控制底层存储且需要频繁保存或快速派生工作区时，可评估 Btrfs 写时复制快照，注意嵌套子卷的覆盖范围。

业务库保存工作区当前检查点，以及各检查点的前驱、任务、时间和 `snapshot_ref` 即可复用已有存储引擎。恢复旧报告时创建新检查点，其他文件维持现状，恢复前的报告仍可取回。

保存和恢复都要协调后台进程及其他写入者，取得一致视图。shell 返回后仍可能有人写文件，inotify 丢事件时需重新扫描。此次未检查业务仓库或做性能、恢复实验。选型还缺文件规模、保存频率和保留周期，尤其要实测保存中断、后台写入、恢复后继续工作及容器重建后的历史访问。

[对话《2026-11-07 澄清用户查看文件树、Agent 通过 Docker shell 操作文件》](conversation://codex/01a1b1b0-c53c-7e43-9b56-2bf2d079f1bd) · [pygit2 - Python bindings for libgit2](https://www.pygit2.org/)

[《Agent 沙箱工作区的文件版本管理与检查点》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/sandbox-versioning.md)
