---
type: Decision Record
title: DATGS 开发分支与交付约定
description: 前后端以develop交付；11月25日解析PR已rebase，源码与在线旧构建分开记录，5000/5006服务保持运行
tags: [datgs, development, branches, workflow]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: parsing-rebase-20261125
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-rebase-20261125/rebase-state.json
    author: agent:jarvis
    title: 解析PR重放后的源码位置、验证、运行未变及云效核验
  - id: parsing-deployment-20261124
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/deployment-result.json
    author: agent:jarvis
    title: DARPA解析任务工作树的运行版本、迁移、消息库隔离、HTTP及PR检查
  - id: owner-startup-and-pr-20261124
    resource: conversation://codex/01a20c6d-60e8-7473-95df-2745b14b5f72
    author: human:tang-shaokun
    title: 本人要求在开发机启动最新前后端，并提PR准备合并develop
  - id: develop-shutdown-20261119
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/services-stopped-20261119.json
    author: agent:jarvis
    title: 按本人要求关闭开发机前后端，确认5000与5006端口释放且服务进程退出
  - id: develop-redeploy-20261118
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/develop-redeploy-20261118-115032/deployment-result.json
    author: agent:jarvis
    title: 开发机工作树盘点、develop重部署、运行版本与HTTP验证
  - id: owner-develop-default-20261110
    resource: conversation://codex/01a1c625-7d3b-7eb1-a050-3367741ec789
    author: human:tang-shaokun
    title: 所有 DATGS 开发默认合并到 Develop
  - id: workspace-rules
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/AGENTS.md
    title: DATGS 工作区开发规则
  - id: owner-local-api-only-20261111
    resource: conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed
    author: human:tang-shaokun
    title: 重新部署本地并排查、关闭Celery
  - id: owner-prompt-in-place-20261111
    resource: conversation://codex/01a1c8ce-2c6d-7690-8eed-beb79507d937
    author: human:tang-shaokun
    title: Prompt修改在项目原目录进行以便VSCode查看，本轮直接修改develop并清理无用工作树
  - id: local-entry-api-only-20261111
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/scripts/dev.sh
    author: process:codex
    title: 本机统一入口默认传入api-only，帮助和同目录AGENTS同步更新
  - id: codeup-repositories-and-prs-20261110
    resource: command://yx/2026-11-10-datgs-branches-and-pr-targets
    author: agent:jarvis
    title: 两仓默认分支、近期 PR 状态及开发机 Git 历史核对
  - resource: https://help.aliyun.com/zh/yunxiao/developer-reference/updatechangerequest-update-merge-request-basic-information
    title: 云效 UpdateChangeRequest 支持更新标题和描述
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1045
    title: 四个专报体裁后端 develop PR
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1411
    title: 四个专报体裁前端 develop PR
---

# DATGS 开发分支与交付约定

2026-11-10，汤少坤明确纠正：**所有 DATGS 开发默认合并到 `develop`**。适用前端与后端；实际分支名为小写 `develop`。普通开发的主题工作树从最新 `origin/develop` 创建，PR 明确指定目标 `develop`；后续合并按已有授权执行。Prompt 任务按下文的原地修改约定执行。使用 `main` 作为本次目标须有用户明确指令。[本人纠正](conversation://codex/01a1c625-7d3b-7eb1-a050-3367741ec789)

执行入口为开发机的 [DATGS 工作区规则](ssh://fayu-dev-tsk/home/tsk/projects/datgs/AGENTS.md)，通用流程见 [通用开发协作原则](/semantic/entities/projects/development.md)。前后端仓库分别位于 `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-frontend` 和 `datgs-backend`。

## Prompt 原地修改

2026-11-11，汤少坤说明会通过 VS Code 直接查看工作，要求修改 Prompt 时使用项目原目录。本轮通用写作 Schema 与体裁 Skill 调整也明确指定直接在后端原仓库的 `develop` 上进行，并清理已无用途的工作树。该例外覆盖本轮直接关联的 Skill、Schema 和验证，其余开发按 DATGS 工作区规则处理。通用入口见 [开发位置](/semantic/entities/projects/development.md#1-开发位置默认原地改按需开-worktree)。[本人要求](conversation://codex/01a1c8ce-2c6d-7690-8eed-beb79507d937)

## 本机联调启动

2026-11-11，汤少坤要求重新部署本机环境并关闭 Celery。开发机统一入口 `/home/tsk/projects/datgs/scripts/dev.sh` 已改为默认向后端传入 `--api-only`，本机联调不自动启动 Celery Worker、Beat 或 Flower；原 `--api-only` 参数继续接受。需要 Celery 时按需使用后端原启动入口。[本人要求](conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed)

常用更新命令为 `./scripts/dev.sh restart all --build`，默认前端 5000、API 5006。入口及运行状态属于开发机本地文件，不提交到子仓库；同目录 `scripts/AGENTS.md` 和帮助已同步。构建、重启前仍按通用规则检查任务与共享服务占用。四体裁此次合并与部署的实际版本、验证和遗留问题见[专报撰写 Team](/semantic/entities/projects/zhuanbao-writing-agent-team.md)。

## 11月25日：rebase后的源码与运行版本

按本人本次要求，前后端主题分支已rebase到各自最新 `develop` 并更新原PR。来源提交、两端基线、兼容修复及验证统一见[解析交付记录](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md#当前-pr-与-rebase2026-11-25)。本次没有合并代码，也没有重启服务。

后端PR的源码工作树改为 `/home/tsk/projects/datgs/worktrees/datgs-backend/darpa-parsing-rebase-20261125`，分支仍为 `user/tangshaokun/darpa-parsing-parity`。原运行工作树 `/home/tsk/projects/datgs/worktrees/datgs-backend/darpa-parsing-parity` 保持在rebase前的 `6fb249d2a32c563d107199c645ab6926897e2115` 并处于detached HEAD；该提交相对API启动时的 `ace93640` 仅增加检索投影说明，运行代码内容保持不变。隔离树新建独立 `.venv`，从已有缓存同步dev及dameng依赖，没有复制运行环境文件或修改业务库。

前端源码仍在原 `darpa-parsing-parity` 工作树，已更新为PR最新提交；5000上的生产进程继续使用下节记录的 `490d336` 构建产物，Build ID仍为 `1A4qz8Xkq3Yt3J4j4RjPN`。源码HEAD与运行构建的来源应分开读取。

核验API、解析/default worker、Beat及前端共5个进程的PID与启动令牌均与原回执匹配；5000页面、5006 OpenAPI和前端API代理均200。新结果在 `/home/tsk/projects/datgs/.dev/darpa-parsing-rebase-20261125/` 的 `runtime-unchanged.json` 与 `live-http-after-rebase.json`。服务维护仍先读原运行目录 `darpa-parsing-20261124/services.json`；新隔离源码及原运行树均保留，不回收。

## 11月24日：DARPA解析开发环境启动

11月24日按本人要求，从两棵 `darpa-parsing-parity` 任务工作树启动已推送的代码。启动时的目录与构建来源如下，原主目录及其环境文件保留；11月25日源码rebase后的运行区别见上节。

| 服务 | 运行源码 | 提交与入口 |
| --- | --- | --- |
| API、解析/default worker及Beat | `/home/tsk/projects/datgs/worktrees/datgs-backend/darpa-parsing-parity` | `ace93640af6bb6010b908d0d4b42b3514f7ff196`，API 5006 |
| AI4SS前端 | `/home/tsk/projects/datgs/worktrees/datgs-frontend/darpa-parsing-parity` | `490d33630ed7dfa2f1abef3cc41c7c4c4bcda074`，[5000公网入口](http://182.92.185.42:5000/ai4ss) |

提交前再次抓取远端，后端 `develop@4da97c4e`、前端 `develop@7adcce71` 均未变化。两棵运行工作树已用Git worktree lock标记，保留在原位；PR及评审状态统一见[解析交付记录](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md#提交与开发机运行)。

前端通过 `yarn run build:customer ai4ss` 完成正式构建；最新侧栏主题修正构建耗时246.59秒。当前产物为 `.next-customers/ai4ss`，Build ID `1A4qz8Xkq3Yt3J4j4RjPN`；使用客户启动入口在5000监听，`/api`代理到5006。此次仅重启前端，API、解析/default worker和Beat的PID及启动令牌保持原值。API通过任务树原 `start.sh --api-only --skip-docker` 启动，另以原生CLI启动解析worker、default worker与Beat。解析worker实际监听 `ai4ss_parsing`，并发2，pool软硬超时均为0；首轮运行核验已有定时任务成功消费记录。

原Redis broker 31上有另一主机的旧worker。本轮先核实181、182为空库，再将任务树API、worker与Beat统一配置为broker 181、result backend 182，cache仍为33。既有资料目录及登录私钥使用原主目录的持久路径，日志保存在任务树；OCR key仅在被Git忽略的0600环境文件中。默认VLM `dashscope/qwen3.8-flash` 与ASR `dashscope/qwen3-asr-flash` 均可从当前模型目录解析，凭据已配置。

开发库原登记 `20261119_0001`，被Alembic按前缀匹配为原文修订 `20261119_0001_ai4ss_p1`，实库却没有原文表。逐表核对发现现有模型所需列齐全，仅缺10张后续表；保存public结构和版本登记后，将起点校正为已具备结构的 `20261116_0001` 与 `20261114_0001` 两条分支，再执行新增迁移至 `20261124_0002`。迁移前后素材60份、Wiki896页、资源124份、研究成果3份及版本5份等核对数量一致。

登录页、AI4SS页、后端OpenAPI及前端API代理返回200，匿名用户接口返回401；代理OpenAPI字节一致，21项静态资源与产物一致，公网标题和Build ID匹配。浏览器交互和DM实库未验收，前端构建的既有 `IconPieChart` 导出告警已记录在PR。

运行回执和结构备份位于 `/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/`；最新前端更新保存为 `frontend-caret-build.json`、`frontend-caret-http.json` 及 `frontend-caret-browser.json`，包含公开部署页面的侧栏测量和只读合成数据验证，截图同目录保存。维护本轮服务先读取该目录 `services.json`，核对源码路径、PID和启动令牌；API自己的PID在任务树 `.tmp/app.pid`，前端沿用 `.dev/frontend.lock` 与 `.dev/frontend.pid`。统一 `dev.sh` 仍管理原主目录版本，后续切换按实际运行位置操作。[部署回执](ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/deployment-result.json)

## 11月19日：开发机前后端停服

北京时间 00:49，按本人要求关闭下节部署的 AI4SS 前端与后端 API。前端通过 `dev.sh` 管理进程退出，后端使用 `shutdown_all.sh` 优雅停止；停服后确认 `5000`、`5006` 均无监听，两个主目录下已无存活的前后端服务进程。后端停止脚本同时关闭了当前实例的 Sandbox Squid 代理与网络。[停服结果](ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/services-stopped-20261119.json)

## 11月18日：开发机 develop 与 AI4SS 重部署

按本人要求盘点开发机闲置工作树，并于北京时间 12:16 完成 `/home/tsk/projects/datgs/` 的前后端重部署。两个主目录均切至 `develop`：后端运行 `87833f06`，API 为 `5006`，继续仅启动 API；前端运行 `a0a634c3`，通过 `build:customer ai4ss` 构建，使用 `.next-customers/ai4ss`、端口 `5000`，代理到 `http://localhost:5006`。构建 ID 为 `Es0rYrv6OmR1iLPWDa4BT`。切换前有效运行租约连续两次为 0；上线后登录页、JS/CSS 静态资源、后端 OpenAPI 和前端 API 代理均返回 200，临时工作树回收后再次确认前后端可用。[部署结果](ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/develop-redeploy-20261118-115032/deployment-result.json)

原本地写作改动继续保留：后端 `7bfbeacd` 保存为 `user/tangshaokun/write-schema-preserved-20261118-115032`；前端 `86436ab7e` 留在 `user/tangshaokun/write-genre-cleanup-20261112`。本次运行版本取自远端 develop，前端原有环境文件保持原样。

数据库仍使用现有 `datgs_test`，版本登记为 `20261117_0001`，高于 develop 中的迁移 head `20261112_0001`；该登记差异尚待单独核对。本次只读核验 64 张模型表所需表列齐全，额外列均未造成缺少默认值的必填写入要求，保留现有数据库结构与 revision，未执行迁移或降级。

现存四棵任务工作树均保留：后端 `agent-input-control` 有 9 个未交付文档提交，`agent-runtime-todos` 有独有 TODO 提交，远端均无对应主题分支；前端 `agent-conversation-page-flow` 有未交付提交及 Vite 4178 进程；后端 `nanwang-direct-writing` 保存配置、运行数据并有沙箱容器挂载。其他项目未发现额外登记的任务工作树。本轮两个临时构建工作树已通过普通 `git worktree remove` 回收；切换日志、配置备份与上一版前端构建保留在上述部署结果同目录。

## 11月10日偏差与原因

实时核对云效，两仓的 `defaultBranch` 都是 `main`。工作区规则和后端根级规则此前没有明确日常开发目标；前端没有根级 `AGENTS.md`。10月23日的通用规则修改又使用了 `origin/main` 示例、将 develop 与本地分支一起列为非默认基线，并将“develop 集成”列为按需执行。执行时把仓库默认分支当作任务目标，造成反复选错；项目已有多次向 develop 交付的历史，任务开始和创建 PR 前应据此落实项目约定。

本次核实到三轮偏差：

| 任务 | main 目标 | 已核实的处理 |
| --- | --- | --- |
| Agent 连接验活、回答收藏 | 后端 PR1030、前端 PR1401 实际合入 main | 已通过合并 PR1031、PR1402 撤回原改动；分别重提 develop PR1032、PR1403 |
| Fayu Service Hub 只读运行接口 | 后端 PR1033 目标 main | 已关闭，替代 PR1034 已合入 develop |
| 四个专报体裁 | 后端 PR1044、前端 PR1408 初始目标 main | 两个旧单已关闭；重提后端 PR1045、前端 PR1411，11月11日经本人授权，两单均已合入 develop |

此后通用规则按项目确认 F，使用 `origin/<F>` 说明基线；DATGS 的开发入口明确前后端以 develop 交付。仓库默认分支与任务交付目标分别读取，PR 目标以服务端最终状态核实。

本次还实测发现：`yx pr edit --base develop` 返回成功后，原 PR 的目标仍为 main。CLI 向更新接口传入了 `targetBranch`；[官方接口](https://help.aliyun.com/zh/yunxiao/developer-reference/updatechangerequest-update-merge-request-basic-information)列出的可更新字段为标题和描述。因此采用原来源分支新建 develop PR、核实目标后关闭旧单。重提时已检查来源相对最新 develop 的完整文件清单：后端34个文件、前端4个文件，均属于专报任务。11月10日纠正分支时尚未合并或部署；11月11日的后续状态以[专报撰写 Team](/semantic/entities/projects/zhuanbao-writing-agent-team.md)记录为准。
