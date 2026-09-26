---
type: Continuity Handoff
title: DARPA 开发机前后端联调环境
description: 恢复 Fayu 开发机上的 DARPA 仓库、70xx 端口、运行状态与管理员登录未决项
tags: [continuity, work, darpa, development, deployment]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-16T15:47:38+08:00
sources:
  - id: darpa-yunxiao-repositories
    resource: command://yx/repositories/2026-09-16
    author: system:yunxiao
  - id: darpa-fayu-dev-setup
    resource: command://ssh/fayu-dev-tsk/2026-09-16-darpa-dev-setup
    author: system:remote
  - id: darpa-backend-env
    resource: attachment://400f9e3c-ed86-450c-a9b2-bb59c3b2a5e2/.env
    author: human:tang-shaokun
---

# DARPA 开发机前后端联调环境

## 后续合入状态（2026-09-26 核对）

通过云效 `yx pr view` 实读元数据，确认汤少坤的[后端 PR #27「【Feat】完善知识库检索、解析与管理流程」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/27)与[前端 PR #3「【Feat】完善 Agent 对话体验与知识库管理」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/3)均已合入 `main`，最后更新时间分别为 2026-09-24 10:58:42、10:59:30（北京时间）。合并提交分别为 `104a2aa74d739956c6891adfeb0fbeea08e2c7d7`、`8f87428dce6cc4f0f4a88a493b47d9d602f39703`。

PR 描述覆盖知识库配置、文档与 FAQ 检索、重排、解析与后台任务，以及新会话选择知识库和已有会话固定范围。此次没有查询开发机当前运行版本、登录状态或端到端效果；以下 9 月 16 日环境快照须按其日期使用。

## 当前状态

- 2026-09-16，通过本机已登录的云效 CLI `yx` 确认两个私有仓库：后端 `DARPA/darpa_backend`（仓库 ID `6040224`）和包含前端的 `DARPA/darpa_fullstack`（仓库 ID `6073068`），默认分支均为 `main`。
- 两个仓库已拉到 Fayu 开发机 `fayu-dev-tsk`。fullstack 位于 `/home/tsk/projects/darpa_fullstack`；后端作为独立嵌套 Git 仓库位于 `/home/tsk/projects/darpa_fullstack/darpa_backend`，该目录已被 fullstack 的 `.gitignore` 忽略。
- 用户提供的后端 `.env` 已放在 `/home/tsk/projects/darpa_fullstack/darpa_backend/.env`，权限为 `0600`，且被后端 Git 忽略。不得把其内容写入 Wiki、日志或 Git。
- 运行依赖已经安装：后端使用项目 `.venv` 与 CPython 3.12，前端使用 `pnpm 10.34.5`。未执行数据库初始化、建表或重置。
- 用户明确要求本次服务端口均使用 `70xx`。当前正式前端运行于 `0.0.0.0:7000`，后端运行于 `0.0.0.0:7006`；此前误用的 `6016` 已停止。项目原有的 `6006` 被同机其他用户的 DATGS 后端占用，禁止接管。
- fullstack 保持 `main`，当前提交为 `17ad132`。后端为本地分支 `codex/dev-70xx-cors`，提交 `9b3d162` 仅增加 localhost/127.0.0.1 的 `7000`、`7001` CORS 来源，尚未推送云效。

## 已验证结果

- `http://127.0.0.1:7000/login` 返回 `200`。
- `http://127.0.0.1:7006/docs` 返回 `200`。
- `GET /api/project-inverse/public/v1/records` 返回 `200` 并能读取云端数据，说明后端、配置和数据库读取链路已接通。
- 从 `http://127.0.0.1:7000` 到后端的 CORS 预检返回 `200`，并返回对应的 `access-control-allow-origin`。
- fullstack 与后端工作区均干净；运行日志未发现 traceback、exception 或 error。

## 未决事项与继续方式

- 使用 `.env` 中的 `DEFAULT_ADMIN_USERNAME` 和 `DEFAULT_ADMIN_PASSWORD` 请求 `/api/auth/login` 返回 `401`。这说明附件里的默认凭据不能登录当前云端数据库；不得据此初始化数据库或擅自重置账号。需要登录验收时，应由汤少坤提供当前有效账号，或明确授权检查账号数据与重置方案。
- 当前只启动正式前端 `7000`；模拟器前端未启动。若后续需要模拟器，也应使用 `70xx` 端口，例如 `7001`，并先处理其 Next.js 代理仍默认指向 `6006` 的配置，不能让请求误入同机 DATGS 服务。
- 状态检查：`cd /home/tsk/projects/darpa_fullstack && BACKEND_PORT=7006 FRONTEND_PORT=7000 ./dev.sh status`。
- 重启：`cd /home/tsk/projects/darpa_fullstack && BACKEND_PORT=7006 FRONTEND_PORT=7000 ./dev.sh restart prod`。停止全部 DARPA 服务时也应显式带同样端口环境变量。
