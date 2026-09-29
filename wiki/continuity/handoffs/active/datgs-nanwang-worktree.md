---
type: Continuity Handoff
title: DATGS 南网独立开发环境
description: 恢复南网开发后端的 worktree、独立环境、测试机依赖隧道、服务管理及达梦单连接限制
tags: [continuity, work, datgs, nanwang, worktree]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-29T15:01:18+08:00
sources:
  - id: owner-worktree-request
    resource: conversation://lifekernel/2026-09-29-datgs-nanwang-worktree
    author: human:tang-shaokun
  - id: development-checkout
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend-nanwang
    author: project:datgs-backend
---

# DATGS 南网独立开发环境

2026-09-29，汤少坤要求原目录切回 `develop`，为南网建立独立 worktree；随后明确要求开发机连接测试机数据库排查，并授权把后端配置到可用。当前已完成环境配置和真实对话验收。

开发机为 `fayu-dev-tsk`，现场结果如下：

- `/home/tsk/projects/datgs-backend` 已切回本地 `develop`。当时落后远端缓存 `origin/develop` 115 个提交，本次没有 pull 或快进。原有 `.env`、`.venv` 保留；切换后有未跟踪目录 `.agents/skills/fayu-team/fork-writing-task/`，没有删除或接管。
- `/home/tsk/projects/datgs-backend-nanwang` 是新建 Git worktree，检出 `nanwang/develop@b19d58fe`，跟踪 `origin/nanwang/develop`，已跟踪文件干净。通过远程 Git 命令创建；当前聊天的 managed worktree 工具仅面向聊天宿主，不能指定该 SSH 仓库，因此没有应用内托管附件。
- 新目录执行 `uv sync --locked --python 3.11 --extra dameng` 成功，安装 225 个包；解释器为 Python 3.11.14，虚拟环境位于该目录自己的 `.venv`。`uv run --no-sync` 下 `dmPython`、`dmAsync`、`dmSQLAlchemy` 导入成功。
- 根目录 `.env` 已从测试脚本配置整理并适配，私钥/公钥文件位于 `runtime/credentials/`。配置与私钥权限为 600；新增本地 `runtime/.gitignore` 忽略整个运行目录，`.env`、`.venv` 和 `runtime/` 均不进入 Git。代码树干净；诊断期间的临时日志改动已恢复。

## 测试机配置来源与排查目标

南网测试服务器为 `root@39.107.193.134`；LifeKernel 主机和开发机都已配置 SSH 别名 `datgs-nanwang-test`，各自使用独立身份文件，已验证公钥登录。身份资料见[设备与访问](../../../infrastructure/devices-and-access.md)。登录密码和其他凭据不保存到 Wiki 或 Git。

该机运行多套南网测试容器。`southnet-datgs-v7-package-check` 和 `nanwang-clarification-evaluation` 的后端入口都是 `/root/nanwang-installers/run_datgs_frontend_integration.py`，它导入 `/root/nanwang-installers/test_datgs_app_startup.py` 设置环境，再从独立凭据文件补齐配置。这两个脚本在测试机仓库外，南网 worktree 不包含它们。此次根据前者的配置前缀整理环境，没有执行其启动流程，没有改测试后端代码或重启测试应用。

- 这两套启动脚本使用 `DATABASE_TYPE=dm`，达梦连接目标为测试机 `127.0.0.1:5236`，用户与 schema 均为 `DATGS_SIM`。脚本也配置 Redis、MinIO、模型、搜索和 RAG，不能把连接数据库等同于完整后端已就绪。
- 脚本最后使用 `load_settings(env_file=None)`，仓库标准启动路径使用 `load_settings()` 读取根目录 `.env`。业务配置最终经过同一 `EnvironmentInput` 与 Settings 组装；配置可以迁入 `.env`，但仅限声明的字段，额外字段会被拒绝。系统环境变量、脚本专用控制参数、服务器绝对路径、登录私钥/RAG 公钥文件、网络目标及监听端口需要分别处理。
- `/root/nanwang-installers/assistant-pr-check/runtime.env` 只有容器/启动参数，并非完整应用配置，不可当作可用 `.env` 直接复制。
- 从开发机做 TCP 探测：测试机 SSH 22 可达，数据库等业务端口直连超时。测试机原 `AllowTcpForwarding no` 会拒绝转发；用户明确批准受限放开后，在 SSH 配置末尾添加 `Match User root Address 182.92.185.42`、`AllowTcpForwarding local`，`PermitOpen` 只允许 `127.0.0.1` 的 5236/9000/6006/16029 四个端口。已校验指定来源可转发、其他来源仍禁止，并重载 sshd。原文件备份在 `/etc/ssh/sshd_config.before-nanwang-dev-20260929`；回滚应删新增 Match 段后校验重载，避免覆盖他人后续改动。
- 南网 `server/application/resources.py` 在正常启动时连接数据库与 Redis；达梦 Checkpointer `setup()` 调用 `metadata.create_all`。启动完整应用不等于只读查询。排查时应先做只读连接验证；开发 Celery worker 不应直接消费测试队列，Sandbox 的 Redis 状态也不宜无区别共享。

## 运行与访问

API 在开发机监听 16006，文档为开发机 `http://127.0.0.1:16006/docs`；公网 IP 的 16006 实测不可达，没有为它改防火墙。外部电脑可运行 `ssh -N -L 16006:127.0.0.1:16006 fayu-dev-tsk`，然后访问该电脑的 localhost。操作说明保存在开发机 worktree 的 `runtime/RUNNING.md`。

| 开发机入口 | 实际依赖 |
| --- | --- |
| 127.0.0.1:15236 | 测试机达梦 127.0.0.1:5236，DATGS_SIM |
| 127.0.0.1:19000 | 测试机 MinIO 127.0.0.1:9000 |
| 127.0.0.1:19606 | 测试机 RAG 127.0.0.1:6006 |
| 127.0.0.1:19629 | 测试机搜索 127.0.0.1:16029 |
| 127.0.0.1:16379 | 独立 Redis 容器 datgs-nanwang-dev-redis；broker/backend/cache 分别为 0/1/2 |

开发机用户 systemd 服务为 `datgs-nanwang-tunnel.service`、`datgs-nanwang-api.service`，以及 `datgs-nanwang-worker@{default,code-executor,sandbox,agent-uploads-fast,agent-uploads-heavy}.service`。均已启用；tsk 已启用 linger，Redis 容器使用 unless-stopped 自动重启。API 使用项目 `startup.py --services datgs-api`，worker 使用现有 `server.celery.worker_cli`。未启动 Beat/Flower，避免为排查环境增加周期清理。Sandbox 复用本机 x86 镜像 `agent-runtime/sandbox:latest`、既有 sandbox 网络与代理；关闭启动对账清理，运行目录独立。

在开发机上执行 `systemctl --user restart datgs-nanwang-api.service` 重启 API；影响后台任务的变更也需重启对应 worker。日志用 `journalctl --user -u datgs-nanwang-api.service -f`。不要同时用 `start.sh` 再起一套进程。同步依赖使用 `uv sync --locked --python 3.11 --extra dameng`；普通 `uv sync` 会遗漏可选达梦依赖。

## 验收与已知限制

- 已通过达梦只读 SELECT、Redis PING、5 个 worker PING、OpenAPI、带鉴权的用户信息/会话列表/写作健康接口、MinIO bucket 访问、搜索健康与 RAG `/api/v1/health`。
- 实际 Celery 沙箱任务执行成功，临时容器与状态已释放。真实模型对话通过 HTTP 202 创建，SSE 正常结束，最终状态 `completed`；测试会话通过删除接口清理。未关闭持久化绕过错误。
- 初始化密码文件与数据库中现有 `nw_app_test_admin` 的密码不一致，密码登录返回 400；没有重置或创建账号。鉴权接口及对话使用仅驻留内存、5 分钟有效的诊断 JWT 验证，不能宣称原初始化密码已可登录。用户应使用现有测试账号的当前密码。
- 首轮对话模型已响应，但 Checkpointer 新建连接报达梦 `-70019 Network communication failure`。独立最小验证中，连接池 2 执行 4 个并发只读查询出现一次同类失败，池 1 则全通过。已将 `.env` 中 `DB_POOL_SIZE=1`、`DB_MAX_OVERFLOW=0`、`DEEPAGENTS_POOL_MIN_SIZE=1`、`DEEPAGENTS_POOL_MAX_SIZE=1`；随后完整对话通过。该配置适合单人排查，吞吐量受限；更深层驱动原因未定论，若要提高并发应单独定位，不能直接恢复较大的池。
- 数据库、MinIO 与 RAG 共用测试机真实资源，开发接口操作会影响测试数据；仅队列/缓存和本地运行文件隔离。旧测试会话的本地 Sandbox 文件不会因数据库连接自动复制到开发机。
