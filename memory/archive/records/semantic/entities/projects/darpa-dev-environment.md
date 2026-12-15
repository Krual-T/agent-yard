---
type: Note
title: "DARPA 开发机前后端联调环境"
description: "DARPA 从最新远端 main 建主题工作树，独立开发、测试与提 PR；开发主机、分支前缀和服务入口"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: owner-independent-development-20261023
    resource: conversation://codex/01a16830-bb8d-7dd0-82a6-88aaae63f351
    author: human:tang-shaokun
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
    resource: /archive/records/semantic/entities/projects/darpa/2026-10-16-unified-startup.md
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

## 开发位置与工作树约定（2026-10-23）

DARPA 在 `fayu-dev-tsk`（用户 `tsk`）编辑、创建工作树、验证、提交和准备 PR；主工作区为 `/home/tsk/projects/darpa_fullstack`，后端是其下 `darpa_backend` 的独立 Git 仓库。本地副本仅供查阅，开发机不可达时报告阻塞；本人当前明确指定其他环境时按其指令执行。

10 月 23 日本人要求：先抓取最新远端最终目标分支 F，再从更新后的远端跟踪引用建立个人主题分支及 worktree，开发、环境准备、测试、提交、PR 和后续修订都在同一来源完成。DARPA 的 F 为 `main`，创建基线为 `origin/main`，分支前缀为 `user/tangshaokun/`。各主题直接向 F 提 PR，默认交付到 PR；develop 集成、组合验收及共享服务更新仅按明确要求执行。主题只通过普通 merge 同步新 F，冲突与兼容修改进入实际来源，并验证受影响部分。PR 合并与部署分别遵循已有明确授权。

测试按任务来源准备环境，直接测试与 Git Hooks 使用该来源对应的配置和依赖。10 月 23 日核查发现，main 与 develop 的 Hook 入口不同，PDF 任务集成后进入容器，暴露 Pandoc 缺失和挂载问题；提交、cherry-pick、推送还会各自触发门禁。证据与具体影响见[并发开发核查](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-concurrent-development-audit.md)。本次流程调整不修改测试代码、镜像或 Hook 的重复执行机制。

本次规则修改在 `user/tangshaokun/independent-development` 独立来源交付：[fullstack PR #35](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/35)，提交 `c45906b4`，基线 `2c5ccb10`；[backend PR #58](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/58)，提交 `392af0e4`，基线 `2b8507a9`。文档差异、Skill 结构与界面配置检查通过，后端提交和推送门禁按纯文档范围通过。10 月 23 日 22:01 按本人明确授权通过普通 merge 合入远端 main，合并提交分别为 `be5aee7b`、`49e8b632`，平台状态均为 `MERGED`；这两个 PR 只包含规则和 Skill 文档。项目内的新规则已进入 main，后续工作树从最新 main 获取。

10 月 23 日晚本人进一步说明：希望在各任务提交 PR 后，在本地模拟合并多个 PR 并一起测试，将本地作为组合验收环境。这里的本地按既有 DARPA 开发位置使用开发机工作区，尚未要求改在个人电脑开发。组合可以包含尚未进入 main 的主题；具体 test 分支的发布与容器安排尚未实施。本人本轮先要求合并上述两个规则 PR，并从最新 main 重启前后端。讨论中的判断调整见[提问前判断记录](/archive/records/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W43.md#2026-10-23--2137--darpa-分支清理与开发测试容器)。

10 月 23 日 22:10 完成 main 运行验收：两仓共享主工作区均切换到 `main`，fullstack 为 `be5aee7b`，backend 为 `49e8b632`，与抓取后的 `origin/main` 一致。先通过 `service/run.sh stop` 正常停止，再切换版本，执行 `service/frontend-build.sh` 和 `service/run.sh`。前端正式构建、TypeScript 检查与 63 个静态页面生成通过；API、业务 worker、维护 worker 和 scheduler 全部就绪。后端主 PID 为 `1119077`，前端 PID 为 `1120339`；开发机内 `7000/login`、`7006/docs`、`7006/openapi.json` 均返回 HTTP 200。重启前后只读检查均无运行中的 Agent Turn、附件解析与知识库待办，各 Taskiq Stream 的 lag/pending 均为 0；数据库 revision 保持 `20261022_0060`。本次验证覆盖构建、启动与上述运行入口，未运行完整业务回归。

develop 已退出常驻运行，其中的旧 Docker 测试改造未带入当前 main。10 月 23 日 22:40 按本人后续授权清理本地历史分支，develop 等未合入分支及已有恢复快照已转换为本地归档标签；恢复入口见[分支清理记录](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md#本地历史分支清理2026-10-23-2240)。原 `.vscode/settings.json` 本地修改保留，后端工作区干净。依赖锁文件、服务脚本与数据库迁移相对原运行工作区没有变化，继续使用原有宿主依赖、配置与数据。历史访问入口 `http://100.92.227.64:15016/login` 本轮连接失败，当前 DT-Home 上未发现该端口的转发监听；公网 `182.92.185.42:7000` 直连也超时。用户侧可沿用其 VS Code / SSH 的 7000 端口转发，本次未新建或修改访问转发。

自行创建的工作树使用 `/home/tsk/projects/worktrees/darpa/<任务名>/darpa_fullstack`，后端工作树放在其中的 `darpa_backend`，分别由各自仓库创建。前后端需要共用 Skill、构建或测试入口时保留嵌套结构，当前任务已有工作树时复用。

本机从 LifeKernel 根 [`AGENTS.md`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/AGENTS.md) 进入 [通用开发协作原则](/semantic/entities/projects/development.md)。开发机 `/home/tsk/.codex/AGENTS.md` 仍指向 `/home/tsk/.codex/lifekernel/development.md` 的部署副本。Codex 分支前缀由本机 `/home/Shaokun.Tang/.codex/config.toml` 和开发机 `/home/tsk/.codex/config.toml` 的 `[desktop].git-branch-prefix` 配置，10 月 23 日均由 `dev/` 改为 `user/tangshaokun/`，创建时仍核对实际名称。

10 月 22 日的规则修改曾仅集成到 develop：fullstack 来源 `ef047b82`、集成 `4f644fef`；backend 来源 `d1ca3969`、集成 `6a3bd7e1`。10 月 23 日核查时，远端 main 的项目入口仍包含旧约定。此前 10 月 19 日要求的默认主动合入 develop、更新服务收尾已由本节的新流程替代；已交付且不再使用的工作树仍主动回收，保留分支与提交。历史方案见[开发流程方案](/semantic/entities/projects/lifekernel/development/development-workflow-design.md)，资料依据见[调研](/semantic/concepts/engineering/git-worktrees.md)。

10 月 19 日实读现有启动入口：后端 `app.sh` 使用所在目录的 `.venv/bin/python`；前端使用所在目录的 `node_modules`；端口配置分别读取后端 `.env` 和前端 `.env.local`。新工作树不会自动继承这些未跟踪目录与文件。现有依赖准备入口为后端 `uv sync --locked`、前端 `pnpm install --frozen-lockfile`，同一用户的包管理器缓存可以复用。服务脚本沿用配置中的数据库、Redis 等依赖，不自动创建隔离实例；开发验证使用项目允许的可丢弃资源。本轮未修改依赖环境、业务数据或运行服务。

10 月 15 日首次开发位置与命名提交分别为 `53108b6` 和 `75e0416`；随后 fullstack `51f13edc`、后端 `8204ba16` 补全主动合入要求并进入各自主仓库 `develop`。当时两份用户级规则一致，文档差异检查及后端文档提交门禁通过，主仓库原有 `.vscode/settings.json` 修改保留。[历史实施核对](command://ssh/fayu-dev-tsk/2026-10-15-worktree-integration-policy)

量化追踪流程已退役，旧改进项已按本人要求删除，见[退役记录](/semantic/entities/projects/lifekernel/evolution-effectiveness.md)；开发位置、分支命名与任务收尾规则继续有效。[首次授权](conversation://codex/01a13e13-0701-7523-84d9-051033eea512) [首次实施核对](command://ssh/fayu-dev-tsk/2026-10-15-development-location-policy)

## 构建与启动固定入口

当前只有明确要求组合验收、部署或更新服务时才使用下述共享实例入口。执行前确认两仓版本、集成范围和目标实例，并检查同项目活跃任务、业务任务、测试、构建或发布进程、现有锁及共享主工作区的未交付运行代码；可能打断其他工作或状态不明时暂缓并主动复查。检查在会停止服务的构建前完成；重启后核对进程、健康入口、必要业务行为及实际运行版本。纯说明文档无需重启。占用检查来自[10 月 15 日本人要求](conversation://codex/01a13ec8-6b21-7bd2-bfdf-f22c84935ce1)，执行条件见[通用开发协作原则](/semantic/entities/projects/development.md)。

在开发机 fullstack 主工作区按 `service/README.md` 执行：仅后端受影响用 `./service/backend-start.sh`；仅前端受影响用 `./service/frontend-build.sh && ./service/frontend-start.sh`；两端均受影响用 `./service/frontend-build.sh && ./service/run.sh`。前端构建会先停止脚本管理的正式前端，构建失败时不再执行后续启动步骤。缺省前端 7000、后端 7006，同机 DATGS 的 6006 不属于 DARPA。日志、PID 与锁在受忽略的 `service/.run/`。

重启规则复用 `dev/worktree-integration-policy` 工作树实施。fullstack `095be28b`、后端 `6934c586` 已分别快进合入开发机主仓库 `develop`；用户级规则一致性、文档差异检查、后端文档提交门禁及合入包含关系检查通过。本次只修改开发规则，未重启业务服务；实际重启前的任务判断及等待行为留待后续运行改动验证。[实施核对](command://ssh/fayu-dev-tsk/2026-10-15-development-service-restart-policy)

截至 2026-10-15 最后记录，数据库迁移为 `20261015_0051`，API 与 Taskiq 已就绪，7000 登录页、7006 文档及 OpenAPI 和本机访问入口 `http://100.92.227.64:15016/login` 返回 200。这是部署检查快照，后续运行状态应实时读取。随后 research 合并未重启服务，不能把源码 HEAD 等同运行内容。

2026-10-15，前端停止流程修复 `4d4031ae` 已通过开发机 `dev/agent-ui-fixes` 工作树提交并快进合入 fullstack `develop`。`service/` 先发送 `SIGTERM` 并等待 45 秒；前端仍未退出时，重新核对 PID 启动时间、工作目录和进程组，再向该进程组发送 `SIGKILL`，最多等待 5 秒确认退出，随后清理 PID 记录并继续构建或启动。后端保持原有停止流程。独立端口上的真实 Next.js 正式服务已验证：持续 SSE 连接导致旧脚本超时失败；修复后旧进程退出并可在同一端口重新启动，正常退出、重复停止及 PID 身份或目录不符时的拒绝行为均通过。回归入口为开发机 fullstack 的 `python3 service/tests/test_frontend_shutdown.py`；测试使用 `service/.run/` 下的独立临时目录，不连接业务后端。该次共享实例未重复重启，原因是其他任务的状态查询没有返回，无法确认重启时机。[实施与验证](command://ssh/fayu-dev-tsk/2026-10-15-frontend-shutdown-fix)

## 后端统一启动与停止（2026-10-16）

汤少坤要求修复沙箱依赖、改用中文启动日志，并通过统一主进程管理 API 和 worker。fullstack `73962e1b`、backend `67ae6f33` 已合入开发机 `develop`，后端已经通过既有 service 入口重启。启动会检查 Docker 与镜像、准备健康的沙箱网络和代理，再启动服务并等待全部就绪。API、两类 worker 和调度器各有自己的 PID，由 `.tmp/app.pid` 中的主进程统一管理；任一服务意外退出会停止整组服务。正常停止使用 `SIGTERM`，默认等待 60 秒后清理剩余进程，`SIGKILL` 无法执行程序清理。

共享 Squid、网络及 Docker 引擎始终保留。`app.sh stop` 按项目路径、用户和组件标签清理本项目沙箱；service 停止入口通过 `--keep-docker` 保留容器。终端提供中文阶段、图标、颜色、PID、耗时和错误原因，框架原文保存在完整日志。实际验证与使用命令见[统一启动实施记录](/archive/records/semantic/entities/projects/darpa/2026-10-16-unified-startup.md)。该记录包含真实进程、Docker、API 和 Taskiq 验证，以及 44 项治理、895 项相关测试和 4 项前端停止回归结果。

## 分主题恢复

| 主题 | 权威记忆 |
| --- | --- |
| 资料交付、实体关系与知识库接入 | [业务与检索入口](/semantic/entities/projects/darpa-benchmark-retrieval-model.md) |
| 对标应用、查询工具与上下文 | [benchmarking](/semantic/entities/projects/darpa/agent/benchmarking.md) |
| 调研、写作与领域方法 | [调研与写作](/semantic/entities/projects/darpa/agent/research-and-writing.md) |
| 主子智能体与消息队列 | [异步协作](/semantic/entities/projects/darpa/agent/async-messaging.md) |
| 容量展示与压缩缺口 | [上下文整理](/semantic/entities/projects/darpa/agent/context-memory.md) |
| 提问选项与手写回答 | [交互布局](/semantic/entities/projects/darpa/agent/clarification-ui.md) |
| 思考模型、保存与前端隐藏 | [思考模型](/semantic/entities/projects/darpa/agent/thinking-model.md) |
| Harness、资源与平行对话 | [Agent 架构](/semantic/entities/projects/darpa/agent/architecture.md) |
| 模糊需求场景与 S01 评审 | [评测设计](/semantic/entities/projects/darpa/agent/evaluation.md) |
| Taskiq 全面接管 | [后台队列](/semantic/entities/projects/darpa/task-queue.md) |
| 选测与提交检查 | [测试治理](/semantic/entities/projects/darpa/testing-governance.md) |
| Git 身份修复、旧提交映射与初始部署 | [开发历史](/semantic/entities/projects/darpa/development-history.md) |

Git 历史于 2026-10-15 整理过，早期短提交号与分支名按历史记录理解，恢复旧工作前先查映射。后续操作先读取主仓库和目标工作树的实时状态，保留其他任务的修改。
