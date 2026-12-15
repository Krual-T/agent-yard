---
type: Rule
title: 通用开发协作原则
description: 在正确的主机和仓库工作，按任务隔离变更，验证后将成果送到约定的交付位置。
tags:
- development
- workflow
- git
- worktree
- deployment
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/development.md
  title: 通用开发协作原则（重写前全文）
---

# 通用开发协作原则

每次接手先读 [LifeKernel 的项目路由](git://lifekernel/207cc6f98/AGENTS.md)对应的当前根目录 `AGENTS.md` 和目标项目自己的 `AGENTS.md`。开头告诉少坤这次在哪台机器、哪个路径、哪个分支上做。项目的个人约定放到 memory/semantic/entities/projects/，团队规则留在项目仓库。

## 找到这次真正要改的副本

工作区里可能有几个仓库。先在目标子目录[核对 Git 根](/semantic/methods/check-git-root.md)，确定最终目标分支 F。新主题通常从最新的 `origin/<F>` 建立 `user/tangshaokun/<英文短名>`。随后通过普通 merge 同步目标分支，保留共享历史。

默认在开发主机的项目主目录切分支。主目录有其他人的未提交改动、有不能中断的服务或训练，或同一仓库有两个以上会话并行时，使用独立 Worktree。统一放在 `<项目根>/worktrees/<任务名>/`。先确保 worktrees/.gitignore 的唯一内容是 `*`。从主目录跑测试、类型检查和 Docker 构建时排除嵌套工作树，或直接指定任务目录。

## 远端编辑和验证

需要本地编辑时，运行 `scripts/devices/mounts.py ensure <项目名>`，在 remotes/ 下对应的 SSHFS 挂载里直接修改。远端源码留在开发机，Git、代码检索、构建和测试均通过 SSH 运行。结束时调用 `scripts/devices/mounts.py umount <项目名>`，挂载仍被占用就留给正在使用的会话，避免强制或延迟卸载。

新树需要单独核对 .env、.venv、node_modules 和构建产物。依项目规则复用包缓存。数据库、Redis、Docker 和端口可能由多棵树共用，测试使用获准的隔离命名空间和可丢弃的数据。

训练集、模型权重、批量原料和业务对象存储原件留在原属位置，记下路径、提交或版本。一次性截图、演示和诊断产物放工作区 tmp/，用完清理。持久附件遵循[数据放置和 Git 策略](/semantic/methods/decisions/lifekernel-data-placement.md)。

## 怎样交付

从能触发问题的例子出发，做与影响相称的修改，再用原例验证。阶段成果可验证或即将切换主题时，检查差异，只提交自己的变更。其他任务的修改保持原状。归属有疑问或验证失败就保留现场，向少坤说清楚。

本地维护项目验证后集成到本地最终分支。对需要远端交付的开发工作，核对最新 origin/<F> 和完整差异，推送主题分支并向 F 提独立 PR。研究、草稿和约定只在本地提交的任务按各自约定收尾。合并 PR、组合验收和更新共享服务都需要少坤明确提出。

获准重启前，先检查同项目任务、进程、服务锁和共享目录里尚未交付的改动。可能打断其他任务或占用情况不明时，暂缓并说明。重启后核对进程、端口和核心行为。

交付已进入远端 PR 分支或本地最终分支时，确认没有遗漏文件、进程或容器占用。从工作树外运行 `git worktree remove`，保留分支。仍有使用者时留下路径和原因。

## 新项目怎样接入

先查仓库分支、包管理文件、运行入口、持续集成配置、子目录规则和自带技能。根目录 AGENTS.md 写清以下六项。已有文档缺哪项补哪项。仓库查不到的关键选择集中问少坤两到四个，确认后完成建档。

1. 开发主机、绝对路径、交付分支。多仓项目逐仓说明范围和排除目录。
2. 依赖准备、常用命令、必跑校验，以及耗时或高风险命令的启用条件。
3. 服务、共享数据库、Redis、端口、重启和健康检查。没有相关资源时标明不适用。
4. 模块导航只列有特殊规则的子目录 AGENTS.md 相对路径。
5. 自带技能按触发场景、相对仓库根路径、用途列成表，没有就写明无。
6. 项目硬性要求，如 PR 格式、数据库迁移限制和数据范围。

团队仓库只写团队共享的约定。私人主机、绝对路径和挂载映射保存在 LifeKernel 的项目登记里，团队入口指向相应登记。

[《通用开发协作原则》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/development.md)
