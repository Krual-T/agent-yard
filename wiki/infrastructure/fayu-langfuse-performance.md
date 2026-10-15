---
type: Note
title: Fayu Langfuse 部署与 DARPA 轨迹观察
description: 开发机 Langfuse 卡顿现场、4.59.0 升级、DARPA 项目采集及团队观察 Skill 的入口与验证记录
tags: [infrastructure, fayu, langfuse, performance]
status: draft
generated:
  by: system:jarvis
  at: 2026-10-14T21:48:00+08:00
sources:
  - id: owner-report
    resource: conversation://lifekernel/2026-10-14-langfuse-performance
    author: human:tang-shaokun
  - id: live-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-14-langfuse-performance
    author: system:jarvis
  - id: upgrade-request
    resource: conversation://lifekernel/2026-10-14-langfuse-upgrade-and-darpa-skill
    author: human:tang-shaokun
  - id: deployment-verification
    resource: command://ssh/fayu-dev-tsk/2026-10-14-langfuse-v4-darpa-verification
    author: system:jarvis
  - id: retention-audit
    resource: command://ssh/fayu-dev-tsk/2026-10-15-langfuse-retention-audit
    author: system:jarvis
---

# Fayu Langfuse 部署与 DARPA 轨迹观察

2026-10-14，汤少坤反馈自己或团队部署的 Langfuse 整个网站缓慢，明确部署在开发机，要求 Jarvis 查看。以下是当日北京时间约 21:38—21:46 的现场快照；版本、负载和数据量均须在后续操作前重新核对。

## 部署入口

- SSH 身份为 `fayu-dev-tsk`，设备关系见[设备与访问](devices-and-access.md)。
- Compose 工作目录为 `/home/tsk/projects/langfuse`。
- Web 容器 `langfuse-langfuse-web-1`，宿主机 `2222` 映射容器 `3000`。Web 和 Worker 的镜像标签为 `:3`，实际版本均为 `3.166.0`。
- ClickHouse 容器 `langfuse-clickhouse-1`，实际版本 `26.3.4.11`；宿主机仅在 `127.0.0.1:8123` 暴露 HTTP。Web 配置指向同一 Compose 网络内的 ClickHouse 和 PostgreSQL。
- Web、Worker、ClickHouse 的 Docker 记录均为 `RestartCount=0`、`OOMKilled=false`；这些记录不能代替整个宿主机的历史资源审计。

## 实测现象

| 对象 | 现场结果 |
| --- | --- |
| 主机 | 8 个逻辑 CPU、约 30 GiB 内存，初始可用内存约 13 GiB |
| 根磁盘 | 295 GiB，已用 245 GiB，使用率 87% |
| I/O 等待 | 多次 `vmstat`、`iostat` 短采样约 57%—78% |
| 磁盘忙碌度 | `vda` 短采样约 91.8%—95.5%，写请求平均等待约 39—52 ms |
| swap | 已用约 0.6—0.7 GiB，采样期间持续发生换入与换出；同时主机仍有较多可用内存，具体回收原因未确定 |
| Langfuse 健康接口 | 开发机本机 HTTP 200，四轮请求分别约 2.202、0.288、0.332、1.390 秒 |
| 登录页 | 开发机本机 HTTP 200，四轮请求分别约 0.761、0.125、0.094、0.143 秒 |
| 未登录会话接口 | HTTP 200，三轮约 0.088、0.106、0.658 秒 |
| ClickHouse 简单查询 | `SELECT version(), uptime()` 三轮约 0.510、0.691、3.300 秒，最后一次服务端查询执行约 1.972 秒 |

容器 cgroup 三次短采样中，ClickHouse 读取约 7.9—16.1 MiB/s，Web 读取约 2.7—4.3 MiB/s；其中两次测试 PostgreSQL 容器写入约 3.2 MiB/s。同期存在 DARPA `benchmarking-context` 工作区的 Python 进程和刚创建的测试数据库容器。以上证明多个工作负载同时占用磁盘，尚不能据此认定测试任务是全部瓶颈的来源。最后一次样本中测试数据库写入降为零，ClickHouse 简单查询仍有延迟。

## 轨迹数据

`system.tables` 元数据和直接 `count()` 均确认：本次连接的 `default.traces`、`default.observations` 为 0 行。ClickHouse 系统日志表仍有数据，其中 `system.trace_log` 约 0.89 GB；它是数据库自身的诊断日志，不是 Agent 业务轨迹。

当前数据库不支持“积累了大量 Agent 轨迹导致查询缓慢”的解释。空表的原因、此前是否有数据以及业务采集链路是否正常，均未调查完成。若用户页面显示历史轨迹，应核对浏览器完整地址和实际访问实例。

## 判断与边界

已经确认开发机存在持续的磁盘等待，且 Langfuse 和 ClickHouse 的本机响应出现秒级波动。磁盘 I/O 是当前有证据的性能瓶颈；尚未定位所有读写与内存回收的根因，也未完成用户浏览器页面的网络及渲染分析。

LifeKernel 主机直连开发机公网 `2222` 超时，代理重试返回 502，因此本次 HTTP 测量经 SSH 在开发机本机发起，不能代表用户访问链路。未登录业务界面，未重启、升级、停止测试、调整配置或修改业务数据。

后续性能诊断应把慢页面请求与同期磁盘、进程 I/O 及内存回收指标对应。以上只读排查没有完整解释用户浏览器中的卡顿；后续经本人授权的升级与采集实施见下文。

## 2026-10-14 升级与接入

汤少坤要求在 DARPA 新增团队 Skill，保存 Langfuse 登录凭据到私有 `.env`，以 benchmarking 为例说明观察方法并提供应用路由；随后明确要求创建 DARPA 项目并升级 Langfuse。

- 升级路径为 `3.166.0 → 3.225.11 → 4.59.0`。Web 与 Worker 由 `/home/tsk/projects/langfuse/docker-compose.override.yml` 固定到 `4.59.0`，部署提交为 `9805f7c81`。既有 Compose 自定义配置与 ClickHouse 配置保留。
- PostgreSQL、ClickHouse、Redis、MinIO 的数据卷及配置在升级前备份到 `/home/tsk/backups/langfuse-20261014-before-upgrade`；最新 v3 迁移完成后另存 `/home/tsk/backups/langfuse-20261014-before-v4`，后一份约 821 MiB。备份包括 PostgreSQL custom dump、四个卷的归档和配置，已通过 `pg_restore --list`、归档目录读取检查；未做恢复演练。v4 数据库迁移后恢复旧版本需要配套备份，不能只改镜像版本。
- v3 历史后台迁移完成后才进入 v4；预置的 v4 回填任务由环境开关在 v4 启动时激活，步骤 1—4 完成。步骤 5 是可选的中间表清理，保持默认关闭；没有迁移失败。
- 在已有 DATGS 组织中新增 `DARPA` 项目，ID 为 `cmv87gdy80006o907l68nt5j7`，原 `datgs-backend` 项目保留。项目入口为 `http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7`；开发机本机查询用 `http://127.0.0.1:2222`。
- DARPA 后端 `.env` 已设置专属项目双 Key、`LANGFUSE_ENABLED=true`、本机地址、`LANGFUSE_SAMPLE_RATE=1.0` 和 `LANGFUSE_ENVIRONMENT=development`。通过 `service/backend-start.sh` 重启后端，前端与后端 HTTP 入口均返回 200。

### 团队 Skill

开发机目录为 `/home/tsk/projects/darpa_fullstack/.agents/skills/fayu-team/observe-darpa-agents`。Skill 源码归 fullstack 仓库管理，开发机提交 `ad98727`，本地独立分支 `codex/observe-darpa-agents` 的对应提交为 `0112cab`。本次没有向中心远端推送。

- `.env` 保存已有 UI 登录凭据与新项目双 Key，权限 `600`，Git 忽略；秘密值不进入 Wiki、Skill 正文或模板。
- `SKILL.md` 说明新版 Observations 页面、按应用及 Thread 路由、问题定位步骤；`references/benchmarking.md` 说明目标与成果混淆的追查方法。
- `scripts/observe.py` 使用后端已有 `httpx`、`python-dotenv`，通过 v4 Observations API v2 只读查询。提供 `status`、`traces`、`steps`、`step`，支持游标分页、带时区的时间范围、摘要字段和按需读取单步 I/O。
- 应用共用 DARPA 项目，以根 observation 的 `assistant:benchmarking/default`、`assistant:persona/default`、`assistant:test/default` 标签路由。Thread 对应 `sessionId`，步骤通过 `traceId` 查询；子步骤不保证重复携带根节点的应用标签。
- API Key 的项目名必须与配置匹配；未配置 Key 时不会继承终端中其他项目的 Key。项目检查、错误项目拒绝、空查询、缺 Key、时区、时间顺序和分页范围检查均已验证。Skill 校验与 Python 编译通过。

### 真实验收

22:52 创建了 benchmarking 会话“Langfuse 接入验收：功耗目标与成果”，要求检索一个功耗相关项目、读取一份原文并区分目标和已验证成果。

- Thread：`029659c9-b916-4077-9121-ebaece25a994`。
- Turn：`37f72df1-8ac9-4e2e-8eea-16cc1fc8c9d2`，状态 `completed`。
- Langfuse trace：`19e91c94181780983f82198764992285`，根节点 `1ac785503eefbc33`，记录耗时约 21.1 秒。
- Skill 按 benchmarking 标签和 Thread 查到正确 trace，分页合计 31 个 observations，包括 3 次 `deepseek-v4-pro` 模型调用、`search_knowledge` 和 `read_document`。单步详情确认模型 system 输入、模型工具调用输出、文档 ID 与原文返回均可读取；本轮没有委派子任务，未验证子任务观测。
- Langfuse Web 与 Worker 健康检查通过，两个容器没有重启或 OOM 记录；账号登录验证成功。升级后一次开发机本机 HTTP 测量：健康接口约 0.013 秒、登录页约 0.140 秒、项目入口约 0.022 秒。这些是服务器 HTTP 测量，不代表用户浏览器的网络、资源加载与渲染耗时。

开启采集前的旧会话没有 Langfuse 轨迹，不能自动补回。此前磁盘 I/O 等待的根因未完整解决，不能仅凭升级和上述短采样认定整站卡顿已经消失。

## 2026-10-15 自动清理兼容性检查

汤少坤要求检查开发机上的自动清理定时脚本是否适配升级后的 Langfuse，并明确指服务器脚本。检查对象为 `fayu-dev-tsk:/home/tsk/projects/langfuse`，分支 `main`；Web 和 Worker 仍运行 `4.59.0`。本轮没有执行清理、修改部署配置或重启服务。

- ClickHouse 实际表定义确认：`default.traces` 和 `default.scores` 按 `timestamp` 保留 7 天，`default.observations` 按 `start_time` 保留 7 天。
- v4 的 `default.events_full`、`default.events_core` 均没有 TTL。检查时两表已存在业务数据，因此旧表的 7 天清理规则没有覆盖新版轨迹存储。
- PostgreSQL 中 `DARPA`、`datgs-backend` 两个项目的 `retention_days` 均为空，没有项目级保留策略。
- `/home/tsk/projects/langfuse/clickhouse/config.d/logging.xml` 仍以只读方式挂载进 ClickHouse；`system.text_log`、`trace_log`、`metric_log`、`asynchronous_metric_log`、`part_log` 的实际表定义均保留 7 天 TTL。这部分数据库内部日志清理仍生效；它不负责 Agent 业务轨迹。
- 已查 `tsk`、root、fhl 的 cron、系统 cron 目录、系统与 tsk 的 systemd timer，以及 Langfuse 部署目录和常见脚本位置，未定位到独立 Langfuse 清理脚本或对应定时入口。`tsk` 没有 crontab；root、fhl 现有条目为其他业务任务。此结果不能证明脚本不存在，脚本本身是否兼容仍需其准确路径或任务名。

当前可确认的缺口是：数据库已有的 7 天轨迹 TTL 未覆盖 v4 新表。不能把这个发现描述成已经审阅了用户所指的独立脚本，也不能据此宣称所有存储已配置自动清理。[官方 v4 数据模型变化](https://langfuse.com/self-hosting/upgrade/upgrade-guides/upgrade-v3-to-v4)
