---
type: Note
title: "DARPA 开发机前后端联调环境"
description: "开发主机、工作树、构建入口与各技术主题的当前导航"
status: stable
generated:
  by: process:codex
sources:
  - id: owner-branch-prefix-20261022
    resource: conversation://codex/01a16204-3d21-7ab2-a7ca-897a35459f3e
    author: human:tang-shaokun
  - id: owner-parallel-pr-policy-20261022
    resource: conversation://lifekernel/2026-10-22-worktree-practices
    author: human:tang-shaokun
  - id: owner-worktree-lifecycle-20261019
    resource: conversation://codex/01a1535e-1f30-7f60-9073-f6c1c544f204
    author: human:tang-shaokun
  - id: unified-startup-20261016
    resource: ../research/darpa/2026-10-16-unified-startup.md
    author: system:jarvis
  - id: owner-unified-startup-20261016
    resource: conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603
    author: human:tang-shaokun
  - id: frontend-shutdown-fix-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-frontend-shutdown-fix
    author: system:jarvis
  - id: owner-development-service-restart-20261015
    resource: conversation://codex/01a13ec8-6b21-7bd2-bfdf-f22c84935ce1
    author: human:tang-shaokun
  - id: development-service-restart-policy-deployment-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-development-service-restart-policy
    author: system:jarvis
  - id: owner-worktree-integration-policy-20261015
    resource: conversation://lifekernel/2026-10-15-worktree-integration-policy
    author: human:tang-shaokun
  - id: worktree-integration-policy-deployment-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-worktree-integration-policy
    author: system:jarvis
  - id: owner-development-location-policy-20261015
    resource: conversation://codex/01a13e13-0701-7523-84d9-051033eea512
    author: human:tang-shaokun
  - id: development-location-policy-deployment-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-development-location-policy
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA 开发机前后端联调环境

## 开发位置与工作树约定（2026-10-22）

汤少坤反馈 DARPA 开发经常误写本地副本，随后授权修改。DARPA 在 `fayu-dev-tsk`（用户 `tsk`）编辑、创建工作树、验证、提交和合入开发分支；主工作区为 `/home/tsk/projects/darpa_fullstack`，后端是其下 `darpa_backend` 的独立 Git 仓库。本地副本仅供查阅，开发机不可达时报告阻塞；本人当前明确指定其他环境时按其指令执行。

10 月 22 日本人明确：当前并发开发，每个主题通过 `user/tangshaokun/*` 分支直接向最终目标分支 F 提 PR；A 先合入 F 后，B 的冲突由 B 同步最新 F 并解决。F 是讨论中的目标通称，DARPA 现有 PR 的实际目标为 `main`。新主题从最新远端 F 创建，本地 develop 或与远端同名的 F 用于验收；本地与远端须按实际提交核对，PR 来源保持个人主题分支。本地组合冲突的修复须进入实际来源后重新验证。完整方法与本轮实施记录见[开发流程方案](../research/git-worktree/2026-10-22/开发流程改造方案.md)，公开资料依据见[调研](../research/git-worktree/2026-10-22/调研报告.md)。

本轮已更新 LifeKernel 开发规则、Fayu 部署副本、DARPA 两份项目规则和现有 `generate-pr` Skill。主题提交 fullstack `ef047b82`、backend `d1ca3969` 分别通过文档提交集成到 develop 的 `4f644fef`、`6a3bd7e1`；检查通过且规则内容与主题来源一致。依赖镜像和容器入口待实施，当前依赖准备与运行服务保持原有方式。

自行创建的工作树使用 `/home/tsk/projects/worktrees/darpa/<任务名>/darpa_fullstack`，后端工作树放在其中的 `darpa_backend`，分别由各自仓库创建。前后端需要共用 Skill、构建或测试入口时保留嵌套结构，当前任务已有工作树时复用。

开发协作规则统一维护在 LifeKernel 的 [`.agents/development.md`](../../.agents/development.md)。本机 `/home/Shaokun.Tang/.codex/AGENTS.md` 读取主工作区中的该文件；开发机 `/home/tsk/.codex/AGENTS.md` 读取 `/home/tsk/.codex/lifekernel/development.md` 部署副本。开发机副本随规则修改同步，不单独维护。10 月 22 日本人明确将新任务分支前缀改为 `user/tangshaokun/*`；LifeKernel 正文、开发机部署副本及 DARPA 前后端的项目 `AGENTS.md` 均已更新，正文与部署副本内容一致。项目规则继续保留各自开发入口。

2026 年 10 月 19 日本人明确：开发任务统一使用工作树，完成后主动合入 `develop` 并清理工作树，并指定规则放在 LifeKernel。必要的开发服务更新与工作树回收均纳入完成条件，回收时保留 Git 分支与提交；未交付内容和运行占用按规则处理。[本人要求](conversation://codex/01a1535e-1f30-7f60-9073-f6c1c544f204)

10 月 19 日实读现有启动入口：后端 `app.sh` 使用所在目录的 `.venv/bin/python`；前端使用所在目录的 `node_modules`；端口配置分别读取后端 `.env` 和前端 `.env.local`。新工作树不会自动继承这些未跟踪目录与文件。现有依赖准备入口为后端 `uv sync --locked`、前端 `pnpm install --frozen-lockfile`，同一用户的包管理器缓存可以复用。服务脚本沿用配置中的数据库、Redis 等依赖，不自动创建隔离实例；开发验证使用项目允许的可丢弃资源。本轮未修改依赖环境、业务数据或运行服务。

10 月 15 日首次开发位置与命名提交分别为 `53108b6` 和 `75e0416`；随后 fullstack `51f13edc`、后端 `8204ba16` 补全主动合入要求并进入各自主仓库 `develop`。当时两份用户级规则一致，文档差异检查及后端文档提交门禁通过，主仓库原有 `.vscode/settings.json` 修改保留。[历史实施核对](command://ssh/fayu-dev-tsk/2026-10-15-worktree-integration-policy)

量化追踪流程已退役，旧改进项已按本人要求删除，见[退役记录](lifekernel-evolution-effectiveness.md)；开发位置、分支命名与任务收尾规则继续有效。[首次授权](conversation://codex/01a13e13-0701-7523-84d9-051033eea512) [首次实施核对](command://ssh/fayu-dev-tsk/2026-10-15-development-location-policy)

## 构建与启动固定入口

2026-10-15，本人要求合入后主动重启，并先判断是否有其他任务。两台用户级规则与 DARPA 项目规则已要求：对影响运行的改动，检查同项目活跃任务、目标实例业务任务、测试、构建或发布进程、现有锁及共享主工作区的未交付运行代码；可能打断其他工作或状态不明时暂缓并主动复查，无关或独立实例的任务不阻塞。检查在会停止服务的构建前完成；重启后核对进程、健康入口、必要业务行为及实际运行版本。纯说明文档无需重启。[本人要求](conversation://codex/01a13ec8-6b21-7bd2-bfdf-f22c84935ce1)

在开发机 fullstack 主工作区按 `service/README.md` 执行：仅后端受影响用 `./service/backend-start.sh`；仅前端受影响用 `./service/frontend-build.sh && ./service/frontend-start.sh`；两端均受影响用 `./service/frontend-build.sh && ./service/run.sh`。前端构建会先停止脚本管理的正式前端，构建失败时后续启动停止执行。缺省前端 7000、后端 7006，同机 DATGS 的 6006 不属于 DARPA。日志、PID 与锁在受忽略的 `service/.run/`。

重启规则复用 `dev/worktree-integration-policy` 工作树实施。fullstack `095be28b`、后端 `6934c586` 已分别快进合入开发机主仓库 `develop`；用户级规则一致性、文档差异检查、后端文档提交门禁及合入包含关系检查通过。本次只修改开发规则，未重启业务服务；实际重启前的任务判断及等待行为留待后续运行改动验证。[实施核对](command://ssh/fayu-dev-tsk/2026-10-15-development-service-restart-policy)

截至 2026-10-15 最后记录，数据库迁移为 `20261015_0051`，API 与 Taskiq 已就绪，7000 登录页、7006 文档及 OpenAPI 和本机访问入口 `http://100.92.227.64:15016/login` 返回 200。这是部署检查快照，后续运行状态应实时读取。随后 research 合并未重启服务，不能把源码 HEAD 等同运行内容。

2026-10-15，前端停止流程修复 `4d4031ae` 已通过开发机 `dev/agent-ui-fixes` 工作树提交并快进合入 fullstack `develop`。`service/` 先发送 `SIGTERM` 并等待 45 秒；前端仍未退出时，重新核对 PID 启动时间、工作目录和进程组，再向该进程组发送 `SIGKILL`，最多等待 5 秒确认退出，随后清理 PID 记录并继续构建或启动。后端保持原有停止流程。独立端口上的真实 Next.js 正式服务已验证：持续 SSE 连接导致旧脚本超时失败；修复后旧进程退出并可在同一端口重新启动，正常退出、重复停止及 PID 身份或目录不符时的拒绝行为均通过。回归入口为开发机 fullstack 的 `python3 service/tests/test_frontend_shutdown.py`；测试使用 `service/.run/` 下的独立临时目录，不连接业务后端。该次共享实例未重复重启，原因是其他任务的状态查询没有返回，无法确认重启时机。[实施与验证](command://ssh/fayu-dev-tsk/2026-10-15-frontend-shutdown-fix)

## 后端统一启动与停止（2026-10-16）

汤少坤要求修复沙箱依赖、改用中文启动日志，并通过统一主进程管理 API 和 worker。fullstack `73962e1b`、backend `67ae6f33` 已合入开发机 `develop`，后端已经通过既有 service 入口重启。启动会检查 Docker 与镜像、准备健康的沙箱网络和代理，再启动服务并等待全部就绪。API、两类 worker 和调度器各有自己的 PID，由 `.tmp/app.pid` 中的主进程统一管理；任一服务意外退出会停止整组服务。正常停止使用 `SIGTERM`，默认等待 60 秒后清理剩余进程，`SIGKILL` 无法执行程序清理。

共享 Squid、网络及 Docker 引擎始终保留。`app.sh stop` 按项目路径、用户和组件标签清理本项目沙箱；service 停止入口通过 `--keep-docker` 保留容器。终端提供中文阶段、图标、颜色、PID、耗时和错误原因，框架原文保存在完整日志。实际验证与使用命令见[统一启动实施记录](../research/darpa/2026-10-16-unified-startup.md)。该记录包含真实进程、Docker、API 和 Taskiq 验证，以及 44 项治理、895 项相关测试和 4 项前端停止回归结果。

## 分主题恢复

| 主题 | 权威记忆 |
| --- | --- |
| 资料交付、实体关系与知识库接入 | [业务与检索入口](darpa-benchmark-retrieval-model.md) |
| 对标应用、查询工具与上下文 | [benchmarking](darpa/agent/benchmarking.md) |
| 调研、写作与领域方法 | [调研与写作](darpa/agent/research-and-writing.md) |
| 主子智能体与消息队列 | [异步协作](darpa/agent/async-messaging.md) |
| 容量展示与压缩缺口 | [上下文整理](darpa/agent/context-memory.md) |
| 提问选项与手写回答 | [交互布局](darpa/agent/clarification-ui.md) |
| 思考模型、保存与前端隐藏 | [思考模型](darpa/agent/thinking-model.md) |
| Harness、资源与平行对话 | [Agent 架构](darpa/agent/architecture.md) |
| 模糊需求场景与 S01 评审 | [评测设计](darpa/agent/evaluation.md) |
| Taskiq 全面接管 | [后台队列](darpa/task-queue.md) |
| 选测与提交检查 | [测试治理](darpa/testing-governance.md) |
| Git 身份修复、旧提交映射与初始部署 | [开发历史](darpa/development-history.md) |

Git 历史于 2026-10-15 整理过，早期短提交号与分支名按历史记录理解，恢复旧工作前先查映射。后续操作先读取主仓库和目标工作树的实时状态，保留其他任务的修改。
