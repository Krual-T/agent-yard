---
type: Continuity Handoff
title: DATGS 南网独立开发环境
description: 恢复开发机 develop 主目录与 nanwang/develop worktree、独立 Python 环境及待配置的南网连接信息
tags: [continuity, work, datgs, nanwang, worktree]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-29T10:18:06+08:00
sources:
  - id: owner-worktree-request
    resource: conversation://lifekernel/2026-09-29-datgs-nanwang-worktree
    author: human:tang-shaokun
  - id: development-checkout
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend-nanwang
    author: project:datgs-backend
---

# DATGS 南网独立开发环境

2026-09-29，汤少坤因南网分支的环境配置和数据库不同，要求原目录切回 `develop`，并为南网建立独立 worktree；随后明确选择先建独立环境，`.env` 稍后配置。

开发机为 `fayu-dev-tsk`，现场结果如下：

- `/home/tsk/projects/datgs-backend` 已切回本地 `develop`。当时落后远端缓存 `origin/develop` 115 个提交，本次没有 pull 或快进。原有 `.env`、`.venv` 保留；切换后有未跟踪目录 `.agents/skills/fayu-team/fork-writing-task/`，没有删除或接管。
- `/home/tsk/projects/datgs-backend-nanwang` 是新建 Git worktree，检出 `nanwang/develop@b19d58fe`，跟踪 `origin/nanwang/develop`，已跟踪文件干净。通过远程 Git 命令创建；当前聊天的 managed worktree 工具仅面向聊天宿主，不能指定该 SSH 仓库，因此没有应用内托管附件。
- 新目录执行 `uv sync --locked --python 3.11 --extra dameng` 成功，安装 225 个包；解释器为 Python 3.11.14，虚拟环境位于该目录自己的 `.venv`。`uv run --no-sync` 下 `dmPython`、`dmAsync`、`dmSQLAlchemy` 导入成功。
- 没有创建或复制 `.env`，没有启动服务、连接数据库或执行数据库初始化。南网 worktree 的 `.env` 和 `.venv` 均被 Git 忽略。

后续需要用户提供南网配置来源或确定连接参数，再配置该目录的 `.env`。若两套服务同时运行，需要分别确认应用端口、数据库、Redis/Celery 与存储等资源配置；Git worktree 仅隔离目录与索引，不自动隔离外部资源。后续同步南网 Python 环境时保留 `--extra dameng`，依赖定义与版本锁以南网分支为准。
