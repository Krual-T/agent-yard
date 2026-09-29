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

## 测试机配置来源与排查目标

2026-09-29，用户提供南网测试服务器 `root@39.107.193.134`，要求配置访问并将其 `.env` 复制到开发机。后续讨论中明确希望开发机连接测试机数据库以便排查，并要求先评估启动脚本配置与 `.env` 是否等价。登录密码不保存到 Wiki 或 Git。

已通过 SSH 只读核对：该机为 Kylin Linux Advanced Server V10，运行多套南网测试容器。`southnet-datgs-v7-package-check` 和 `nanwang-clarification-evaluation` 的后端入口都是 `/root/nanwang-installers/run_datgs_frontend_integration.py`，它导入 `/root/nanwang-installers/test_datgs_app_startup.py` 设置环境，再从独立凭据文件补齐配置。这两个脚本在测试机仓库外，南网 worktree 不包含它们。容器和实例用途不能混为一套正式部署；本次未调整任何现有服务。

- 这两套启动脚本使用 `DATABASE_TYPE=dm`，达梦连接目标为测试机 `127.0.0.1:5236`，用户与 schema 均为 `DATGS_SIM`。脚本也配置 Redis、MinIO、模型、搜索和 RAG，不能把连接数据库等同于完整后端已就绪。
- 脚本最后使用 `load_settings(env_file=None)`，仓库标准启动路径使用 `load_settings()` 读取根目录 `.env`。业务配置最终经过同一 `EnvironmentInput` 与 Settings 组装；配置可以迁入 `.env`，但仅限声明的字段，额外字段会被拒绝。系统环境变量、脚本专用控制参数、服务器绝对路径、登录私钥/RAG 公钥文件、网络目标及监听端口需要分别处理。
- `/root/nanwang-installers/assistant-pr-check/runtime.env` 只有容器/启动参数，并非完整应用配置，不可当作可用 `.env` 直接复制。
- 从开发机做 TCP 探测：测试机 SSH 22 可达，5236、6379、9000、16042 均超时。建议通过 SSH 隧道访问测试机回环地址，无需开放服务公网端口；尚未建立隧道，也未完成数据库认证或查询验证。
- 南网 `server/application/resources.py` 在正常启动时连接数据库与 Redis；达梦 Checkpointer `setup()` 调用 `metadata.create_all`。启动完整应用不等于只读查询。排查时应先做只读连接验证；开发 Celery worker 不应直接消费测试队列，Sandbox 的 Redis 状态也不宜无区别共享。

当前仍未生成开发机 `.env`、建立持久 SSH 别名或启动新服务。下一步按已明确的“开发机连接测试机数据库”目标配置 SSH 隧道与独立 `.env`，适配本机路径和端口，核对 Redis/Celery 隔离以及需要复现的对象存储/RAG范围；不要把现有示例文件当成测试机真实配置。后续同步南网 Python 环境时保留 `--extra dameng`，依赖定义与版本锁以南网分支为准。
