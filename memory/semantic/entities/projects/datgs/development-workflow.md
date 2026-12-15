---
type: Decision Record
title: DATGS 开发分支与交付约定
description: DATGS 前后端日常开发都向小写 develop 交付，Prompt 修改留在项目原目录方便少坤查看。本机默认只启动 API，维护任务工作树部署时还要分别核实源码、构建产物和实际进程。
tags:
- datgs
- development
- branches
- workflow
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/development-workflow.md
  title: DATGS 开发分支与交付约定（重写前全文）
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-rebase-20261125/rebase-state.json"
  title: "解析PR重放后的源码位置、验证、运行未变及云效核验"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/deployment-result.json"
  title: "DARPA解析任务工作树的运行版本、迁移、消息库隔离、HTTP及PR检查"
- resource: "conversation://codex/01a20c6d-60e8-7473-95df-2745b14b5f72"
  title: "本人要求在开发机启动最新前后端，并提PR准备合并develop"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/services-stopped-20261119.json"
  title: "按本人要求关闭开发机前后端，确认5000与5006端口释放且服务进程退出"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/develop-redeploy-20261118-115032/deployment-result.json"
  title: "开发机工作树盘点、develop重部署、运行版本与HTTP验证"
- resource: "conversation://codex/01a1c625-7d3b-7eb1-a050-3367741ec789"
  title: "所有 DATGS 开发默认合并到 Develop"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/AGENTS.md"
  title: "DATGS 工作区开发规则"
- resource: "conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed"
  title: "重新部署本地并排查、关闭Celery"
- resource: "conversation://codex/01a1c8ce-2c6d-7690-8eed-beb79507d937"
  title: "Prompt修改在项目原目录进行以便VSCode查看，本轮直接修改develop并清理无用工作树"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/scripts/dev.sh"
  title: "本机统一入口默认传入api-only，帮助和同目录AGENTS同步更新"
- resource: "https://help.aliyun.com/zh/yunxiao/developer-reference/updatechangerequest-update-merge-request-basic-information"
  title: "云效 UpdateChangeRequest 支持更新标题和描述"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1045"
  title: "四个专报体裁后端 develop PR"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1411"
  title: "四个专报体裁前端 develop PR"
- resource: "http://182.92.185.42:5000/ai4ss"
  title: "5000公网入口"
---

# DATGS 开发分支与交付约定

## 开发与交付

少坤指定 DATGS 前后端统一向 `develop` 交付。普通任务从最新 `origin/develop` 创建主题工作树，提 PR 时显式指定 `develop`，合并按已有授权执行。只有少坤另行指定才选 `main`。两个仓库在云效的默认分支曾都是 `main`，我此前据此选错过交付目标。

创建 PR 后要核对服务端实际目标。实测 `yx pr edit --base develop` 返回成功后，原 PR 仍指向 `main`，当时更新接口支持修改标题和描述。遇到这种情况，先检查来源分支相对最新 `develop` 的完整差异，用原分支新建 PR，确认目标后关闭旧单。

`fayu-dev-tsk:/home/tsk/projects/datgs/` 下的 `datgs-frontend` 和 `datgs-backend` 各自独立。少坤用 VS Code 查看 Prompt 改动，这类任务在项目原目录做。通用写作 Schema 与体裁 Skill 那一轮另获授权直接改后端 `develop`，范围包括关联验证。

## 本机联调与版本识别

主目录常用 `./scripts/dev.sh restart all --build`，默认前端 `5000`、API `5006`。入口默认传 `--api-only`，需要 Celery Worker、Beat 或 Flower 时另用后端入口。构建或重启前先检查在途任务、运行租约和共享服务占用。

DARPA 解析联调曾从两棵 `darpa-parsing-parity` 工作树启动，统一脚本仍管理主目录。前端构建来自 `490d336`，Build ID 为 `1A4qz8Xkq3Yt3J4j4RjPN`，API 启动于 `ace93640`。为避开 Redis 31 上另一主机的旧 Worker，API、解析及 default Worker、Beat 共用 broker 181、结果库 182，缓存仍用 33。解析队列 `ai4ss_parsing` 并发 2。

PR rebase 后，后端新源码放在 `darpa-parsing-rebase-20261125`，原运行树停在 detached `6fb249d2`，前端源码更新但没有重建。五个进程的 PID、启动令牌和 HTTP 检查均确认服务沿用旧版本。追查该次部署可从 `.dev/darpa-parsing-20261124/services.json` 找启动位置。

该次开发库还遇到 Alembic 短版本号误匹配。逐表核对并备份结构与版本登记后，从实际具备的 `20261116_0001`、`20261114_0001` 两条分支补齐 10 张表，迁至 `20261124_0002`，主要业务数据计数未变。

[对话《Prompt修改在项目原目录进行以便VSCode查看，本轮直接修改develop并清理无用工作树》](conversation://codex/01a1c8ce-2c6d-7690-8eed-beb79507d937) · [现场记录《本机统一入口默认传入api-only，帮助和同目录AGENTS同步更新》](ssh://fayu-dev-tsk/home/tsk/projects/datgs/scripts/dev.sh)

延伸阅读　[DARPA 解析流程迁入 DATGS 的技术设计](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md) · [通用开发协作原则](/semantic/entities/projects/development.md) · [专报系列撰写智能体 Team](/semantic/entities/projects/zhuanbao-writing-agent-team.md)

[《DATGS 开发分支与交付约定》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/development-workflow.md)
