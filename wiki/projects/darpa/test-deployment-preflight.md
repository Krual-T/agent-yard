---
type: Deployment Assessment
title: DARPA 测试环境部署
description: "2026-10-24 test 双前端已部署 ddc38db5，仅开放局长对话并补齐八人头像；后端保持 2c2317f8"
status: stable
generated:
  by: agent:jarvis
  at: 2026-10-24T02:49:15+08:00
sources:
  - id: director-only-frontend-release-20261024
    resource: conversation://codex/01a16964-319c-7402-b51c-0e637ef45208
    author: human:tang-shaokun
  - id: director-only-frontend-acceptance-20261024
    resource: command://ssh/darpa-test/root/.darpa-deploy/audit/release-20261023T1820Z/acceptance-persona-frontends.json
    author: process:codex
  - id: latest-main-test-deploy-authorization-20261024
    resource: conversation://codex/01a16978-7a86-7231-b9ec-e3f84f5ba32a
    author: human:tang-shaokun
  - id: release-20261024-acceptance
    resource: command://ssh/darpa-test/2026-10-24-release-20261023T1600Z
    author: process:codex
  - id: merge-and-test-deploy-authorization-20261021
    resource: conversation://codex/01a15dda-2260-7db3-8071-8524d1e34007
    author: human:tang-shaokun
  - id: backend-pr46
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/46
    author: system:codeup
  - id: frontend-pr23
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/23
    author: system:codeup
  - id: release-20261021-acceptance
    resource: command://ssh/darpa-test/2026-10-21-release-20261021T1533Z
    author: system:remote
  - id: frontend-port-agent-comparison-20261021
    resource: conversation://codex/01a15c5c-a491-77c3-8c3a-51b83c5fdb22
    author: agent:jarvis
  - id: tool-error-pr-39
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/39
    author: system:codeup
  - id: tool-error-feedback-policy-20261020
    resource: conversation://codex/01a159aa-5843-7a00-8009-df655b234e10
    author: human:tang-shaokun
  - id: aiq-document-read-diagnosis-20261020
    resource: conversation://codex/01a159aa-5843-7a00-8009-df655b234e10
    author: system:jarvis
  - id: aiq-failed-trace-20261020
    resource: http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7/traces/7e71267174a7878ea674eb88853e91e8
    author: system:langfuse
  - id: sandbox-command-diagnosis
    resource: command://ssh/darpa-test/2026-10-19-session-169e115d-bash-diagnosis
    author: system:remote
  - id: deployment-worktree-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-19-test-deploy-worktree-cleanup
    author: system:remote
  - id: release-0850-acceptance
    resource: command://ssh/darpa-test/2026-10-19-release-20261019T0850Z
    author: system:remote
  - id: merge-and-resume-authorization
    resource: conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115
    author: human:tang-shaokun
  - id: merged-pr-record
    resource: ../../research/darpa/pr-20261019/README.md
    author: process:codex
  - id: sandbox-capacity-update
    resource: command://ssh/darpa-test/2026-10-19-sandbox-limits-1558
    author: system:remote
  - id: sandbox-capacity-authorization
    resource: conversation://codex/01a1530a-e55d-7c30-851d-4392e34547d9
    author: human:tang-shaokun
  - id: deployment-cutover-and-pause
    resource: command://ssh/darpa-test/2026-10-19-release-20261019T0710Z
    author: system:remote
  - id: release-branch-comparison
    resource: command://ssh/fayu-dev-tsk/2026-10-19-release-branch-comparison
    author: system:remote
  - id: shared-service-configuration-authorization
    resource: conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115
    author: human:tang-shaokun
  - id: shared-service-configuration
    resource: command://ssh/darpa-test/2026-10-19-shared-service-configuration
    author: system:remote
  - id: redis-number-inspection
    resource: command://ssh/darpa-test/2026-10-19-redis-number-inspection
    author: system:remote
  - id: existing-service-reachability
    resource: command://ssh/darpa-test/2026-10-19-existing-service-reachability
    author: system:remote
  - id: shared-database-confirmation
    resource: conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115
    author: human:tang-shaokun
  - id: configuration-comparison
    resource: command://ssh/darpa-test/2026-10-19-configuration-comparison
    author: system:remote
  - id: tair-database-limit
    resource: https://help.aliyun.com/en/redis/support/what-is-the-size-of-each-database-on-an-apsaradb-for-redis-instance-and-how-can-i-choose-databases
    author: organization:alibaba-cloud
  - id: request
    resource: conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115
    author: human:tang-shaokun
  - id: test-inspection
    resource: command://ssh/darpa-test/2026-10-19-deployment-preflight
    author: system:remote
  - id: source-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-19-deployment-preflight
    author: system:remote
---

# DARPA 测试环境部署

## 当前发布状态：2026-10-24，局长入口与人物头像已部署 test

按汤少坤要求，前端 PR [#37](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/37) 与 [#38](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/38) 已通过普通 merge 合入 main，两套前端均更新为 `ddc38db5adb785e8b4d42171e45855124cad599c`。发布批次为 `release-20261023T1820Z`，目标为 `darpa-test`（`root@123.56.234.128`）。本次只更新两套前端，后端继续运行上一批版本。

| 服务 | 实际 main 版本 | 运行位置与构建标识 | 入口 |
| --- | --- | --- | --- |
| 后端 | `2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6` | `/root/.darpa-deploy/releases/darpa-backend/2c2317f8de51-20261023T1600Z`；`darpa-backend.service` | [OpenAPI](http://123.56.234.128:6006/openapi.json) |
| 常规前端 | `ddc38db5adb785e8b4d42171e45855124cad599c` | `/root/darpa_frontend`；PM2 `darpa-frontend`；BUILD_ID `oU0LCOJcrzh_n9qu_k0aW` | [平行对话](http://123.56.234.128:5000/simulator/parallel/dialogue) |
| 演示前端 | `ddc38db5adb785e8b4d42171e45855124cad599c` | `/root/darpa_frontend_demo`；PM2 `darpa-frontend-demo`；BUILD_ID `7Ra4Xv-Z4jxIDuWg1kCgY` | [平行对话](http://123.56.234.128:51888/simulator/parallel/dialogue) |

### 本批发布与验收

两种生产构建均在 Fayu 独立任务工作树完成，test 接收构建制品与各自的运行依赖。发布使用既有服务锁、指定文件切换和失败恢复脚本；执行前确认没有其他同实例发布占用，active turns、pending jobs、处理中附件和文档、Agent owners 均为零，九个 Taskiq 队列的 pending／lag 均为零。

- 两套组织图页面均为 200，各 15 个 JS／CSS 资源通过；八张原始头像及八张 Next 优化头像分别通过。
- 七位非局长的直达地址均返回限制内容，局长地址返回聊天页面；两套认证 health、applications、threads API 正常。
- 使用真实浏览器确认两套均显示八人、七个原生 disabled 按钮和两个局长链接，八张头像均已加载。搜索 BTO 命中一人，演示版组织图内容未超出画布。常规版局长页面可进入，消息输入框、新建对话按钮和发送按钮均已显示。
- 后端保持 PID `3438131`、active、`NRestarts=0`；其他 PM2 服务保持原状态。本轮没有发起模型咨询。具体前端范围和工程验证见[平行对话记录](agent/persona.md#当前前端范围2026-10-24)。

### 恢复材料与发布通知

最终审计目录为 `/root/.darpa-deploy/audit/release-20261023T1820Z/`，含 `acceptance-persona-frontends.json` 及发布前后运行快照。两套前端备份分别为 `/root/.darpa-deploy/backups/darpa-frontend/release-20261023T1820Z/`、`/root/.darpa-deploy/backups/darpa-frontend-demo/release-20261023T1820Z/`。上一业务稳定批次为 `release-20261023T1600Z`；中间批次 `release-20261023T1800Z` 的制品和备份继续保留。

开发机制品、脚本和构建日志位于 `/home/tsk/projects/darpa_fullstack/deploy/artifacts/release-20261023T1820Z/`，test 接收目录为 `/root/.darpa-deploy/incoming/frontends/release-20261023T1820Z/`。

Fayu 本次任务工作树已通过普通 `git worktree remove` 回收，来源分支 `user/tangshaokun/persona-director-ui` 与提交保留。两处 `.test-impact` 验证材料已迁至 `/home/tsk/projects/darpa_fullstack/.test-impact/persona-director-ui-20261024/` 下的 `fullstack/`、`frontend/`；回收前确认没有未交付内容、进程打开文件或容器挂载。

2026-10-24 02:48，已按本人授权，以用户身份在 ARPA & TW & US 群依次发送 PR #37 标题超链接与两条摘要，以及单独一条“已部署”；没有追加其他群消息。消息 ID 分别为 `om_x100b628e8e9ad8a0cd0399e93ae0e01`、`om_x100b628e8fd39ca0cf0e20f87e6a10b`。

## 发布历史：2026-10-24 00:18，前后端 main 部署 test

汤少坤于 10 月 23 日晚要求同步 DARPA test 最新 main 并重新部署，发布与验收于北京时间 10 月 24 日凌晨完成。发布批次为 `release-20261023T1600Z`，目标为 `darpa-test`（`root@123.56.234.128`）。两仓在 `fayu-dev-tsk` 抓取并固定远端 main，构建结束后再次抓取确认版本未变化。

| 服务 | 实际 main 版本 | 运行位置与构建标识 | 入口 |
| --- | --- | --- | --- |
| 后端 | `2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6` | `/root/.darpa-deploy/releases/darpa-backend/2c2317f8de51-20261023T1600Z`；`darpa-backend.service` | [OpenAPI](http://123.56.234.128:6006/openapi.json) |
| 常规前端 | `f7f211ef8a2db8fb0342e98b4724b9a7d1286e23` | `/root/darpa_frontend`；PM2 `darpa-frontend`；BUILD_ID `8sxVlNemAnOV8-WmCBQq1` | [登录入口](http://123.56.234.128:5000/login) |
| 演示前端 | `f7f211ef8a2db8fb0342e98b4724b9a7d1286e23` | `/root/darpa_frontend_demo`；PM2 `darpa-frontend-demo`；BUILD_ID `kcvAK32O2-Rka1hwMUtsT` | [演示入口](http://123.56.234.128:51888/simulator) |

### 本批构建与切换

前后端使用 `/home/tsk/projects/worktrees/darpa/test-deploy-20261024/darpa_fullstack` 下的两仓工作树，分支均为 `user/tangshaokun/test-deploy-20261024`。前端按锁文件独立安装依赖，两种模式分别完成正式构建；PDF.js 补丁、下载文件名处理依赖、对应配置与运行依赖随各自制品一起切换。后端锁文件一致性检查通过，在独立 release 中安装生产依赖。

切换顺序为后端、演示前端、常规前端。操作使用发布锁，切换前再次确认运行中的 Agent、待办后台任务、附件和文档解析均为空，Agent owner 为零，九个 Taskiq 队列 pending／lag 均为零。

后端复制上一 release 的 `.env`、`production.env` 与 RSA `key`，私有配置保持 0600。知识文件、下载和沙箱继续使用 `/root/.darpa-deploy/shared/` 下的持久目录，Redis 和 Langfuse 配置沿用现有值。数据库已是 main 要求的 `20261022_0060`，本次没有执行迁移或清空 Redis。

### 本批实际验收

- 后端主 PID 为 `3438131`，八个子进程就绪，systemd active/running，`NRestarts=0`；认证健康为 `healthy`、数据库 `connected`，readiness 的 database、redis、broker、storage、dispatcher 全部 ready。
- 应用目录、会话列表、公开项目反演和新闻接口返回 200。主知识库三个原文件下载长度与记录一致；关键词搜索命中三条，`degradations=[]`。
- 运行目录的 benchmarking 定义为 `skill_allowlist=()`，子角色仅 `benchmarking/researcher`；八位人物的 `soul.yaml` 和 `soul.md` 均已进入本次 release。
- 常规前端 14 个、演示前端 15 个页面 JS／CSS 资源返回 200；两套前端的认证 health、applications、threads API 及 PDF.js CMap 资源通过。
- 演示版 83 条公开项目反演记录及详情九问通过；平行对话、对标、进展预测、技术溯源、预算页面和指定图片通过。常规前端匿名技术溯源 API 保持 401。
- 三个公网入口均返回 200。常规前端 PID 为 `3438923`，演示前端为 `3438701`，两者均 online；其他 PM2 服务的 PID、重启数和状态，以及其他端口的监听 PID 与发布前一致。

本次未调用模型、执行全量代码回归或浏览器视觉验收。人物咨询质量的既有验收边界见[人物记录](agent/persona.md)。

### 恢复位置与构建材料

test 审计目录为 `/root/.darpa-deploy/audit/release-20261023T1600Z/`，保存原／新 systemd unit、发布前后运行快照和后端／前端验收结果；操作脚本和后端源码包位于 `/root/.darpa-deploy/incoming/release-20261023T1600Z/`，前端制品及清单位于 `/root/.darpa-deploy/incoming/frontends/release-20261023T1600Z/`。

上一后端 `/root/.darpa-deploy/releases/darpa-backend/005bb5546e02-20261021T1533Z` 保留。两套前端的上一版本及运行依赖分别保存于 `/root/.darpa-deploy/backups/darpa-frontend/release-20261023T1600Z/`、`/root/.darpa-deploy/backups/darpa-frontend-demo/release-20261023T1600Z/`。本轮没有删除旧 release、备份或业务数据。

开发机制品、清单、构建日志和操作脚本保存在 `/home/tsk/projects/darpa_fullstack/deploy/artifacts/release-20261023T1600Z/`。核对没有未交付修改、进程打开文件或容器挂载后，已通过普通 `git worktree remove` 先回收后端、再回收 fullstack，并移除本次空外层目录；分支和来源提交保留。主工作区原有编辑器配置修改保持原样。

以下为历次发布与排查记录，当前运行版本以上方 `release-20261023T1820Z` 记录为准。

## 发布历史：2026-10-21，前后端 main 部署 test

本人授权合并前后端 PR 并部署 test。本轮先合并后端 #46、再合并前端 #23，均使用保留父历史的普通 merge，来源分支保留。合并后重新读取远端 main，分别与已验收 develop 做两端点文件比较，全部受跟踪文件一致。合并提交及对应开发版本见[工具审查与 PR 记录](../../research/darpa/2026-10-21-tool-return-completeness-audit.md#本批-develop-到-main-的-pr)。

发布批次为 `release-20261021T1533Z`，目标为 `darpa-test`（`root@123.56.234.128`）。北京时间约 23:53 完成最后验收，三个公网入口均返回 200。

| 服务 | 实际 main 版本 | 运行位置与构建标识 | 入口 |
| --- | --- | --- | --- |
| 后端 | `005bb5546e0283a114b3c0aef0737ea67c2ddd23` | `/root/.darpa-deploy/releases/darpa-backend/005bb5546e02-20261021T1533Z`；`darpa-backend.service` | [OpenAPI](http://123.56.234.128:6006/openapi.json) |
| 常规前端 | `84042136233790969f98e7fe3f708cae111a7ea0` | `/root/darpa_frontend`；PM2 `darpa-frontend`；BUILD_ID `HoDYkszkdtyFHRhA6JBV2` | [登录入口](http://123.56.234.128:5000/login) |
| 演示前端 | `84042136233790969f98e7fe3f708cae111a7ea0` | `/root/darpa_frontend_demo`；PM2 `darpa-frontend-demo`；BUILD_ID `PzQFGaqwA1KT9F9e4JyHc` | [演示入口](http://123.56.234.128:51888/simulator) |

### 构建、配置与切换

- 两套前端在开发机独立目录构建并打包，test 接收制品和运行依赖。切换顺序为后端、演示前端、常规前端；各服务分别更新。
- 后端创建独立 release 和虚拟环境，按已检查一致的 `uv.lock` 安装 190 个生产包。复制原 `.env`、`production.env` 和 RSA `key`，私有配置保持 0600；沿用 Redis 70／71／72、原沙箱容量及并发配置。dev 与 test 共用数据库，schema 已为 `20261020_0059`，本轮未运行迁移。
- 评测配置位于 `/root/.darpa-deploy/shared/evaluation.env`，权限 0600。Langfuse 服务地址为 test 可达的 `http://172.31.254.224:2222`，UI 地址为 `http://182.92.185.42:2222`，复用现有 DARPA 项目。Wiki 不保存凭据。
- 安装 `libreoffice-writer`、`libreoffice-impress` 及其依赖，共新增 118 个包，无升级或移除；LibreOffice 版本为 7.1.8.1。systemd 保留原启动参数及 Docker／Pandoc PATH，TMPDIR 指向本 release 的 `.tmp`。
- 切换前确认 active turns、pending jobs、处理中附件和文档均为空，Agent owner 为 0，九个 Taskiq 队列 pending／lag 均为 0。完成后后端管理 PID 为 3263280，8 个子进程就绪，systemd active/running，`NRestarts=0`。

### 本批实际验收

- 后端认证健康为 `healthy`，数据库连接正常；readiness 的 database、redis、broker、storage、dispatcher 全部 ready。应用目录、会话列表、公开反演和新闻接口返回 200。
- 主知识库抽查三个文件，下载长度与记录一致；关键词搜索命中三条，`degradations=[]`。
- demo 的 83 条公开反演记录及详情九问通过；平行对话、对标、预测、技术溯源、预算页面和指定图片通过。常规前端匿名技术溯源 API 保持 401。
- 常规前端 14 个、demo 15 个页面 JS／CSS 资源全部返回 200。两套前端的认证 health、applications、threads、benchmark-evaluation/platform、benchmark-evaluation/datasets 接口，以及 PDF.js CMap 资源均返回 200。
- 实际生成 DOCX，使用生产 `LibreOfficePdfConverter` 转为一页 PDF，正文提取正确。
- 发布前后快照显示，其他 PM2 服务的 PID、重启数、状态及其他端口监听进程均未变化。最终可用内存约 2.5 GiB，根分区余量约 26 GiB。

本批未新建模型对话，未执行全量回归、浏览器视觉验收或负载压测。开发阶段的必要测试结果及中止测试的边界保留在工具审查记录中。

### 恢复位置与保留工作树

test 审计目录为 `/root/.darpa-deploy/audit/release-20261021T1533Z/`，包含原／新 systemd unit、`runtime-before.json`、`runtime-after.json`、`preflight.json`、Office 安装日志、验收与切换脚本，以及实际转换的 DOCX／PDF。后端准备脚本和源码包位于 `/root/.darpa-deploy/incoming/release-20261021T1533Z/`。

旧后端 `/root/.darpa-deploy/releases/darpa-backend/d37c5e1503e3-20261019T0850Z` 保留。两套前端备份分别位于 `/root/.darpa-deploy/backups/darpa-frontend/release-20261021T1533Z/`、`/root/.darpa-deploy/backups/darpa-frontend-demo/release-20261021T1533Z/`。本轮没有删除旧 release、备份、业务数据或 Redis 数据。

开发机制品、清单、构建日志和部署脚本保存在 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/agent-ui-polish/darpa_fullstack/deploy/artifacts/release-20261021T1533Z/`。原前端及嵌套后端 `dev/agent-ui-polish` 工作树继续保留，后续反馈仍在该工作树修复、合入 develop 并更新服务。开发主工作区原有 `.vscode/settings.json` 修改保持原样。

以下保留此前发布与排查记录。

## 核查历史：2026-10-21 10:54，5000 与 51888 的 Agent 入口

北京时间 10:54，只读核查 test 的 PM2、构建标识、发布清单、代理配置和后端进程。5000 的常规前端与 51888 的 demo 前端仍对应下文 10 月 19 日发布的同一 fullstack 提交 `1249476d4076ea40b72f648699383b4f480b3f5b`，各自 BUILD_ID 与发布清单一致；两端 Agent API 均代理至 `http://127.0.0.1:6006/api`，后端仍运行 `d37c5e1503e3-20261019T0850Z`。[核查会话](conversation://codex/01a15c5c-a491-77c3-8c3a-51b83c5fdb22)

同一发布提交中的平行对话均使用 `PERSONA_CHAT`、`persona/default` 和具体 `persona_id`；对标镜鉴均使用 `BENCHMARKING_CHAT`、`benchmarking/default`。两个入口共用对话组件、API 和后端助手，未发现按 demo 模式替换 Agent、模型、Prompt 或工具的分支。平行对话默认联网开启，对标默认关闭，这项应用差异在两个端口相同。

端口之间的区别由 `NEXT_PUBLIC_APP_MODE=demo` 控制：51888 允许匿名进入 `/simulator` 展示页面，将业务区之外的页面导航引回 `/simulator`，并固定浅色主题；5000 进入业务页面需要登录，主题默认跟随系统。实测匿名访问平行对话、对标页面，5000 返回 307 到登录页，51888 返回 200；两端 `/api/agent/applications` 均返回 401。Agent 客户端统一携带登录 Cookie 中的 token，接口返回 401 时转到登录页，因此 demo 的页面免登录不包含实际 Agent 对话。

本次未新建模型对话，也未验收回答质量。10 月 20—21 日开发分支新增功能不能视为已经进入这两个测试入口；是否发布以对应运行版本为准。

## 2026-10-20：AIQ 文档读取失败

本人要求排查会话 `b208176b-dc94-49bc-9c2c-92cf123863a1`。通过测试实例的会话历史、systemd 日志、Langfuse 轨迹及运行源码核对，失败发生在北京时间 **19:07:42**，回合 `0cbe14f1-a432-44bd-bbe9-a6de3dd95588`、业务 Run `b2869347-c8d0-4d41-b067-2c1fb412cadb`。

模型调用 `read_darpa_knowledge_document` 时，两次传入 `63801af8-1aa0-47c2-6e9a-97c4a34d4240`。AIQ Amendment 04 的正确文档 ID 为 `63801af8-1aa0-47c2-ae74-0d1ebd609ddc`，前一轮已经使用它读取成功。错误 ID 格式符合 UUID，但知识库查询返回 `document.not_found`，报错原文为 `Document not found or not accessible.`。

运行版本 `d37c5e1503e3` 中，`applications/benchmarking/tools/read_darpa_knowledge_document.py:30` 直接调用文档服务；`knowledge/access/agent_scope_repository.py:93` 抛出的 `KnowledgeDomainError` 继续向上传播。工具节点默认只将 `ToolInvocationError` 转为模型可见的错误结果，因此这次异常终止了整轮执行。两次错误读取分别对应 observation `e01cb85728b88d26`、`cef7f5705114f10a`；第三次使用正常 Amendment 01 文档 ID 的并行读取被取消，节点为 `140541b885516626`，取消标记与同刻数据库连接收尾日志中的 `CancelledError` 一致。

本人于 **19:13:28** 发送“继续”后，Agent 使用正确 ID 读取成功，第三份读取也成功，**19:14:07** 完成回答；恢复 trace 为 `5cba5f70d8e0e746e99ace7780aaa30d`。排查时最新会话状态为 `completed`，测试后端服务为 active、`NRestarts=0`。

本人随后要求修复，并逐项检查全部工具：普通工具失败应反馈给模型，让 Agent 继续运行；已知错误主动捕获并给简短原因，未知错误记录 warning，模型只收到异常类型。错误反馈不应携带完整 traceback、长参数或重复输入。此要求同时适用于主助手、子助手和并行工具调用。[本人要求](conversation://codex/01a159aa-5843-7a00-8009-df655b234e10)

2026-10-21，修复提交 `5ccefae2` 已在开发机 `fayu-dev-tsk` 完成。整合开发分支新增的停止后继续、取消清理和评测环境传递后，形成 `da59660a`，并快进合入后端主工作区 `/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop`。主、子助手共用 LangChain 原生 `ToolErrorMiddleware`，普通异常返回带原调用 ID 的失败消息；保留授权校验、提问中断和主动取消，不自动重试写入操作。原有 `handle_tool_error=True` 只处理明确的 `ToolException`，共享中间件补齐 `KnowledgeDomainError` 等普通异常。LangChain 最低版本调整为 1.3.14，锁定的包版本没有变化。

全部 37 个注册工具已逐项审计，表格保存在后端 `docs/experience/agent-tool-errors.md`。已知业务说明最多 160 字符，参数校验最多三项且不回显输入；未知异常只返回 Python 类型名，warning 保存完整诊断。失败 Bash 命令的输出正文最多 2000 字节、20 行；网页单页失败保留其他成功页，引用错误最多三处，来源账本失败不重复返回全部请求编号，非法 JSON 不再将参数和解析错误全文重复加入历史。

修复提交通过完整提交门禁：48 项治理检查通过；业务回归 1875 项通过、36 项按既有条件跳过、38 项 external 未执行。另有两项使用真实模型、正式知识工具和隔离 PostgreSQL 的验证通过，主、子助手均在一次运行中先读缺失文档，再读取可用文档并完成回答。整合开发分支后的最终版本另通过 141 项回归，覆盖工具失败恢复、Bash 取消、会话继续、提问中断及评测环境传递。

一次门禁在开发机高负载期间发生既有 Taskiq 测试等待数据库锁 45 秒超时；当时主机为 8 核、系统负载约 48，另有两个 DARPA 工作树运行测试。该项在代码和断言不变的情况下单独复验通过，随后完整门禁也通过；本次没有放宽时限或跳过失败项。

2026-10-21，本人要求重启开发服务、创建 PR，并通过飞书接收 PR。任务状态工具恢复可用后，核对同项目活跃工作、开发主工作区、运行进程、业务状态和队列：没有运行中的 Agent 回合、评测或文档解析任务，九个 Taskiq 队列的 pending、lag 均为零。通过主工作区 `./service/backend-start.sh` 完成重启；新后端管理进程 PID 为 `2672955`，启动于 **00:46:48**，运行后端版本 `da59660a`，fullstack 版本 `ef6647fe`。10 个子进程就绪，后端 `/docs`、`/openapi.json` 和前端 `/login` 均返回 200。

PR 以远端 `main` 的 `0a01dadf` 为基线，源分支为 `dev/agent-tool-errors-pr`。产品修复提交为 `d0b7939a`，`git range-diff` 确认其补丁与开发分支上的 `5ccefae2` 一致；另以 `61c5ff2b` 为恢复测试显式配置独立运行环境，并使用主、子助手均已授权的网页阅读工具验证业务错误返回。最终分支共 35 个文件，通过 48 项治理检查、1885 项业务回归，1 项按既有条件跳过，40 项 external 测试按门禁规则排除。两项真实模型验证在前述开发修复版本完成。

**01:51:17** 创建 [后端 PR #39：工具失败反馈模型并保持 Agent 继续执行](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/39)，目标为 `main`，本轮未合并。**01:54:32** 已通过 `work-report` 应用机器人发送到汤少坤本人的工作飞书，返回 `ok=true`，消息 ID 为 `om_x100b624ee34574bccf56b2c33830db8`。

测试配置修正以 `e9e3d90a` 同步到开发任务分支，通过 48 项治理检查和 11 项恢复测试。整合最新 develop 中的回合继续执行改动 `6295c954` 后，最终版本 `132701f8` 再次通过 11 项恢复测试，2 项 external 按规则排除，并已快进合入主工作区 develop。本次同步只增加测试修改，无需再次重启业务服务；PR 分支仍为 `61c5ff2b`。

PR 回执、门禁日志和诊断证据保存在开发机 `/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/agent-tool-errors-delivery-20261021/`，目录权限为 `0700`。回收前确认工作树无未交付修改、没有进程或容器挂载占用；两层任务工作树及 `/home/tsk/projects/worktrees/darpa/agent-tool-errors/` 已移除，分支和提交保留。Git 清理遇到测试只读目录后，剩余文件整体移入证据目录下的 `backend-remnants/`，可继续取回；主工作区已有 `.vscode/settings.json` 修改保持原样。

该次工具容错修复未发布或重启 test，当时运行版本为 `d37c5e1503e3-20261019T0850Z`；10 月 21 日晚已随最新 main 发布，见本页当前发布状态。

## 发布历史：2026-10-19，前后端发布与验收完成

按本人要求合并前端 #12、后端 #33，复用开发机已有工作树发布合并后的 main。本轮没有新建工作树。两个 PR 的合并版本与上一轮已验证源码完全一致，正式版与 demo 均重新构建；[PR 版本及验证记录](../../research/darpa/pr-20261019/README.md)保存合并详情。

| 服务 | 源码与运行位置 | 访问入口 |
| --- | --- | --- |
| 正式前端 | fullstack `1249476d4076ea40b72f648699383b4f480b3f5b`；PM2 `darpa-frontend`，`/root/darpa_frontend`；BUILD_ID `ntUugNWIPaH7tjooSPDb4` | `http://123.56.234.128:5000/login` |
| demo | 同一 fullstack 版本；独立 demo 构建，PM2 `darpa-frontend-demo`，`/root/darpa_frontend_demo`；BUILD_ID `4kLzvGPqSTJHcdfH0g_g-` | `http://123.56.234.128:51888/simulator` |
| 后端 | backend `d37c5e1503e3f8619b336d84cfc9aabe7a605765`；`/root/.darpa-deploy/releases/darpa-backend/d37c5e1503e3-20261019T0850Z` | `http://123.56.234.128:6006` |

后端由 `darpa-backend.service` 调用 `app.sh run` 统一管理，16:55:09 启动，主 PID `3030781`、8 个子进程就绪，收尾核查 `NRestarts=0`。旧 Celery worker、beat 保持停止和禁用。数据库迁移版本继续为 `20261018_0058`，本轮没有执行迁移或再次清空 Redis。

保留 15:59 已确认的配置：Redis broker / backend / cache 分别为 **70 / 71 / 72**，连接端口 **6379**；`API_WORKERS=2`、`TASKIQ_WORKER_CONCURRENCY=2`、`TASKIQ_MAINTENANCE_CONCURRENCY=1`；沙箱创建并发 **5**、全局会话额度 **10**、运行容器上限 **25**、预警阈值 **20**。新 release 复制当前运行版 `.env`、`production.env` 与 RSA key，配置文件仍为 `root:root`、`0600`。知识文件继续使用 `/root/.darpa-deploy/shared/knowledge/objects`，运行数据继续使用 `/root/.darpa-deploy/shared/runtime/`。

实际验收结果：

- 既有账号登录成功；匿名 `/api/health` 为 401，认证后为 200、`database=connected`。readiness 中数据库、Redis、broker、storage、dispatcher 全部 ready。会话、公开反演、新闻接口均返回 200；应用目录中的 `general/default`、`benchmarking/default` 均显示“专业版”。
- 从主知识库抽查三个已有文件，下载长度分别为 47,431、64,991、79,688 字节，均与资源记录一致；关键词检索返回 3 条结果，`degradations=[]`。列表中的「【Test】DARPA项目与公告知识库」当前为空，实际数据来自共用主知识库 `3b310c70-d348-4d11-ad19-830b988f7004`。
- demo 的 83 条公开反演记录及详情九问通过；平行对话、对标、进展预测、技术溯源、预算页面及指定图片检查通过。正式版匿名技术溯源接口仍为 401。正式版 14 个、demo 15 个页面引用的 JS/CSS 资源全部返回 200，两套前端的认证健康代理均为 200；公网入口也均为 200。
- 通过正式前端创建真实 Agent 回合，成功调用一次 `bash` 沙箱工具计算并返回 `DARPA_TEST_DEPLOY_5`；SSE 收到增量、状态及 `stream_end=completed`。验收会话 `e59f0fa2-fac9-49ec-8f08-f0ff452d7b86` 已经由业务 API 删除，17:11 按该会话的精确归属释放了容器和 Redis 状态。
- 向既有 Taskiq worker 投递 `sandbox.cleanup_expired_sessions`，任务 `e9f9deb5bdd04fe194dd4973a89c7ac0` 成功消费完成。验收后九个 Stream 无积压、pending、lag。17:11 收尾时新出现一条活跃 Agent 租约，因此没有继续执行停机或全局清理。
- 开发机 Langfuse 收到上述验收会话的观察记录，环境为 `test`。当前实例采用 v4 `events_only` 模式，查询入口为 `/api/public/v2/observations`；旧 `/api/public/traces` 在此模式下返回 404，不能据此判定采集失败。
- 后端及两次前端切换均核对非目标 PM2 服务和非目标监听进程，保持不变。Squid 持续 healthy。收尾资源快照：可用内存约 2.6 GiB、根分区剩余约 29 GiB；未执行十会话并发压测，也未扩展到批量文件上传、OCR 或模型回答质量评测。

本次证据和操作脚本位于 test 的 `/root/.darpa-deploy/audit/release-20261019T0850Z/`，包括后端检查、端到端检查、Langfuse 查询、沙箱清理与服务前后快照。前端切换日志分别位于 `/root/.darpa-deploy/incoming/darpa-frontend/release-20261019T0850Z/` 和对应 `darpa-frontend-demo` 目录。

开发机的构建制品、测试日志、操作脚本、所需配置与源码状态已归档至 `/home/tsk/projects/darpa_fullstack/deploy/artifacts/preserved-test-deploy-20261019/`，其中保留两次 release 的目录和 `worktree-state.tar.gz`；归档根目录权限为 `0700`，所在路径被 Git 忽略。后端测试生成的只读目录残留整体移入该归档的 `backend-remnants/`，可继续取回；依赖与构建缓存可重新生成。

17:28 已完成两层临时工作树回收，核对前后端 `git worktree list` 均仅剩开发主目录，`/home/tsk/projects/worktrees/darpa/test-deploy-20261019/` 已移除。回收前确认提交已包含于 main、工作树无未交付修改、没有进程或容器挂载占用。两边 `dev/test-deploy-20261019` 分支与提交继续保留；开发主目录仍为原 develop，前端已有 `.vscode/settings.json` 修改保持原样。

上一后端 release `836867196a66-20261019T0710Z` 继续保留；切换前 systemd unit 保存在本次 audit 的 `darpa-backend.service.before`。两套前端旧文件及运行依赖分别保存在 `/root/.darpa-deploy/backups/darpa-frontend/release-20261019T0850Z/`、`/root/.darpa-deploy/backups/darpa-frontend-demo/release-20261019T0850Z/`。需要恢复时按既有部署流程切换整套文件和 unit；业务数据库与持久数据独立保留。预检发现的 Nginx 可疑规则与 HTTPS 入口仍为独立运维事项，本次沿用既有端口。

## 部署后排查：单次 bash 命令失败

2026-10-19 17:32–17:41，本人反馈会话 `169e115d-6cc0-4b72-b6b8-aa80a45d83fc` 疑似 Docker 异常。读取会话、子智能体历史、后端及 Docker 日志，并通过 PostgreSQL 只读连接恢复原始工具消息后，确认失败来自子智能体 `c6493ce3-0304-495d-b144-3834fc74d4ba` 的第一条 bash 命令。

该命令成功列出了工作区与附件目录，随后执行 `ls -la /任务资料/工作区/调研/ 2>/dev/null`。当时工作区仅有 `artifacts` 和 `网页资料`，`调研` 尚未创建，因此最后一条 `ls` 返回退出码 `2`；错误文本被重定向隐藏，界面仅显示“执行失败”。子智能体之后两条 bash 命令均返回 `0`，包括创建 `调研` 目录；读取和写入工具也成功，主会话和子任务最终均为 `completed`。交付文件 `outputs/2026年10月19日今日要闻.md` 实际存在，大小为 5,975 字节。

排查时 Docker 与后端服务均为 active、`NRestarts=0`，当前沙箱容器为 running、`OOMKilled=false`、无运行时错误。17:22 日志中的容器重建由应用报告的挂载配置变化触发；会话文件保留在宿主机持久目录。此次完成原因定位，未修改业务代码、运行配置或重启服务。会话摘要与诊断脚本保存在本次 release 的 audit 目录，原始 bash 输入和返回值可由该目录的 `inspect-checkpoint.py` 按子会话 ID 只读查询。

## 升级准备历史：15:35 暂停，15:59 更新沙箱容量

本人明确确认 test 暂无用户，授权备份并清空 Redis 70 / 71 / 72、拉取最新代码并重新部署前后端。本次按远程 `main` 准备发布。本人再次询问新增工作树的用途后，后续部署操作暂停，以下为暂停时的实际状态；沙箱容量已按之后的本人要求更新。[发布会话](conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115) [沙箱配置要求](conversation://codex/01a1530a-e55d-7c30-851d-4392e34547d9)

- **新版后端已启动，完整业务验收尚未完成。** 运行目录 `/root/.darpa-deploy/releases/darpa-backend/836867196a66-20261019T0710Z`，源码 `836867196a667810776ae2fa61fa1730d1a6a594`。systemd 为 active、`NRestarts=0`，`app.sh status` 报全部就绪、8 个子进程，6006 的 `/openapi.json` 返回 200；认证健康、真实业务、Taskiq 消费与最终资源核验仍待执行。旧 Celery worker、beat 已停止并禁用，新 unit 通过 `app.sh run` 统一管理 API 与 Taskiq；原 unit 保留在本轮 audit 的 `units-before/`。
- **Redis 已改用 broker 70、backend 71、cache 72，连接端口仍为 6379。** 暂停旧 API 和 beat 后，旧 DB73 的队列、active、reserved、scheduled、unacked 均为 0，cutover 工具返回 `drained=true`。随后备份并清空 DB70 的 14 个键、DB71 的 0 个键、DB72 的 17 个键；备份为 `/root/.darpa-deploy/audit/release-20261019T0710Z/redis-70-72-before.json`，权限受限，可用于恢复原数据。没有清理 73 / 74 / 75。
- **两套前端仍运行旧版。** 新版源码为 `f85000b7b49c439bb0bf4ad49f32ddafceea0b07`，开发机已完成两套构建、运行依赖打包和传输。demo 已 prepare，BUILD_ID 为 `woKdTGNTgTKK_XklF9sku`；正式版制品 BUILD_ID 为 `vbhDcPtmRLfzhIAlwK9n6`，尚未 prepare。下一步原计划为验收后端、activate demo，再 prepare 和 activate 正式版；暂停期间未执行这些操作。
- **ES 白名单已生效。** test 带凭据查询 `darpa_knowledge_chunks/_count` 返回 200、计数 634981。此前三组 Elasticsearch、PaddleOCR、Langfuse 设置已复制至新 release；Langfuse 继续复用开发机内网实例并采用环境 `test`。
- **知识文件已迁入持久目录。** `/root/.darpa-deploy/shared/knowledge/objects` 与旧目录均为 56397 个文件、8948512516 字节；旧目录保留。新配置设置 `KNOWLEDGE_ROOT_PATH=/root/.darpa-deploy/shared/knowledge`、`KNOWLEDGE_LOCAL_STORAGE_SUBDIR=objects`，其他运行目录位于 `/root/.darpa-deploy/shared/runtime/`。数据库迁移号仍为 `20261018_0058`，与源码一致，本轮没有执行迁移。
- **当前并发配置：** `API_WORKERS=2`、`TASKIQ_WORKER_CONCURRENCY=2`、`TASKIQ_MAINTENANCE_CONCURRENCY=1`、`SANDBOX_POOL_SIZE=5`、`SANDBOX_GLOBAL_POOL_SIZE=10`、`SANDBOX_DOCKER_CONTAINER_HARD_LIMIT=25`、`SANDBOX_DOCKER_CONTAINER_WARN_THRESHOLD=20`。其中 pool_size 控制单进程同时创建 Docker 容器的数量，全局参数控制共享 Redis 中的沙箱会话额度；空闲但未释放的会话仍占额度。容器预警阈值必须低于运行上限，因此配套将默认预警值 30 调整为 20。

15:58:58 按本人要求更新上述 release 的 `.env`，通过 `systemctl restart darpa-backend.service` 生效。重启前确认 Agent 运行租约、沙箱会话租约均为 0，九个 Taskiq Stream 的条目数、pending、lag 均为 0；另一条任务在开发机整理 PR，test 发布仍暂停。原 `.env` 与 `production.env` 保存在 `/root/.darpa-deploy/audit/sandbox-limits-20261019-1uWyW9/`，配置保持 `root:root`、`0600`。程序配置加载验证通过，重启后主 PID 为 3027130、8 个子进程就绪、`NRestarts=0`；后端 6006 `/openapi.json`、前端 5000 `/login` 与 demo 51888 `/simulator` 均返回 200。本轮仅调整运行配置，后端源码仍为 `83686719`，未进行十会话负载压测。[操作核查](command://ssh/darpa-test/2026-10-19-sandbox-limits-1558)

发布工作树在开发机 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/test-deploy-20261019/darpa_fullstack`，独立后端位于其下 `darpa_backend`，两个分支均为 `dev/test-deploy-20261019`。它用于固定远程 main 和独立构建，未修改受 Git 跟踪的源码，开发主工作区继续使用 develop。本轮操作脚本、构建日志及制品保存在忽略目录 `deploy/artifacts/release-20261019T0710Z/`；test 操作证据位于 `/root/.darpa-deploy/audit/release-20261019T0710Z/`。

暂停时直接查询远程，前后端 main 仍分别为 `f85000b7`、`83686719`，均于 10 月 18 日 14:35 合并。开发主目录 develop 分别为 `f9066402`、`ba936aaf`。两组分支的文件内容分别有 15 个、5 个文件不同；提交历史存在分叉，不能把历史独有提交数直接当作尚未发布的功能数量，也不能仅凭合并时间认定两个分支内容相同。前端主目录已有 `.vscode/settings.json` 无关修改，保持原样。

## 发布前检查历史（以下为 13:35–14:58 快照）

2026-10-19 13:35–13:44，北京时间。汤少坤准备部署 DARPA test，要求登录检查条件和提前准备事项。本次完成 SSH、运行服务、资源、数据库、Redis、文件和配置的只读核查；未发布代码、安装依赖、修改数据库或配置、暂停任务、重启服务。数据库检查使用 `default_transaction_read_only=on`。以下是当时快照，发布前应重新查询变化项。[会话](conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115)

同日后续，汤少坤确认开发机与 test 共用 PostgreSQL 是正常设计，并提出将 Redis 编号调整为 5000 / 5001 / 5002；实例限制核查后，编号仍待讨论。随后本人确认复用开发机 Langfuse、环境标识采用 `test`，并授权将 Elasticsearch、PaddleOCR、Langfuse 三组配置同步到 test。本轮已完成配置文件写入和读取验证，未部署新版或重启服务；Redis 配置保持原状。

Jarvis 判断：机器已有运行基础，三组服务配置已准备；Elasticsearch 仍受云端 IP 白名单限制。切换新版前需要确定 Redis 编号、衔接知识文件目录和后台进程管理，并核清可疑 Nginx 规则。PostgreSQL 按已确认设计继续共用。

## 已核实的运行基础

| 对象 | 核查结果 |
| --- | --- |
| 主机 | `darpa-test`，`123.56.234.128`，主机名 `iZ2ze38ip49hhur2qkh9cgZ`；SSH 公钥登录成功 |
| 系统与资源 | Alibaba Cloud Linux 3，x86_64，4 vCPU；内存总量 7.3 GiB、可用约 3.1 GiB；根分区剩余 41 GiB；Swap 已使用约 0.3 GiB；同机有多项其他业务 |
| 后端 | 6006，systemd 管理；运行目录 `/root/.darpa-deploy/releases/darpa-backend/319b7f70f2a8-20261013T011829Z`；实际 Python 3.13.0 |
| 后台进程 | `darpa-worker.service` 启动 Celery；`darpa-beat.service` 启动 Celery beat；API、worker、beat 均已设置开机启动 |
| 前端 | PM2 的 `darpa-frontend`：`/root/darpa_frontend`，5000；`darpa-frontend-demo`：`/root/darpa_frontend_demo`，51888 |
| 独立图谱应用 | `darpa-demo`：`/root/darpa_demo`，8077；与上述模拟器分别管理 |
| HTTP | 本机与 LifeKernel 主机通过公网访问正式版 `/login`、demo `/simulator`、后端 `/openapi.json` 均为 200；匿名 `/api/health` 为 401，不构成鉴权业务验收 |
| Node 与工具 | Node 24.12.0、pnpm 11.5.0、uv 0.9.18；后端专用 Pandoc 3.8.2；zip/unzip 可用；系统 Python 3.11 不代表后端解释器版本 |
| Docker | `darpa-docker.service` 运行专用 Docker 28.5.2；Compose 2.40.3；已有 `agent-harness/sandbox:latest`，约 2.43 GB；Squid healthy，网络 `172.28.0.0/16`、代理 `172.28.0.2` |
| 安装网络 | test 直连阿里 PyPI 镜像与 npm registry 均返回 200；未安装或拉取依赖、镜像 |
| 时间与系统服务 | Asia/Shanghai，NTP 同步；无 systemd failed unit |

Docker CLI 位于 `/root/.darpa-deploy/tools/docker-28.5.2/`，Compose 位于 `/root/.darpa-deploy/tools/compose-2.40.3/docker-compose`。后端 systemd 的 PATH 已包含 Docker 和专用 Pandoc；普通 SSH PATH 未包含 Docker。新进程管理配置应保留这些路径，并补齐 `docker compose` 的发现方式，以支持共享代理缺失时的重建。

继续沿用 5000 / 51888 / 6006 的部署端口关系。test 的 7006 已由 `/root/demo2` 的另一应用占用，不能照搬开发机的缺省端口。

## 共用数据库与 Redis 编号

2026-10-19，汤少坤明确确认开发机与 test 共用数据库是正常设计。部署继续沿用同一 PostgreSQL 数据库，不将共库本身列为部署阻塞。[本人确认](conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115)

test 和开发机 `.env` 指向同一个 RDS PostgreSQL 实例、同一个 `DARPA` 数据库。只读查询得到 PostgreSQL 16.10、数据库约 15 GB、迁移版本 `20261018_0058`。当时数据库同时存在来自 test 公网地址及开发机公网地址的连接。新版所需迁移号已经存在；没有待执行迁移号的证据，不能把旧 release 内较早的 Alembic 文件列表当成数据库当前版本。

两端使用同一个 Redis 实例，配置如下：

| 用途 | test | 开发机 |
| --- | --- | --- |
| broker | 73 | 75 |
| result backend | 74 | 76 |
| cache | 75 | 77 |

test 的运行进程环境明确覆盖为 73 / 74 / 75；开发机运行进程没有覆盖所查 Redis 字段，`.env` 早于本次运行进程启动。75 的用途重叠，后续按本人要求调整 test 编号。不同 key 前缀仍可能区分具体数据；本次没有证明已发生键覆盖。

Redis 7.0.0 可连接、支持 `XAUTOCLAIM`，AOF 已开启、最近写入和 RDB 状态为 `ok`。test broker 73 的只读扫描没有发现 List 积压或 Taskiq Stream，`unacked=0`、`unacked_index=0`。没有暂停生产者或向 Celery 广播检查命令，因此这些结果不等于已满足正式排空条件。

实例实测 `CONFIG GET databases` 返回 `256`，尝试选择 5000、5001、5002 均返回 `DB index is out of range`。阿里云文档说明此产品固定支持 DB0–DB255，数量不能调整。因此本人提出的三个四位编号无法用于当前实例，配置尚未更改，需要在 0–255 内另选编号。选择逻辑库只改变探测连接的状态，本次没有向目标库写入数据。[官方说明](https://help.aliyun.com/en/redis/support/what-is-the-size-of-each-database-on-an-apsaradb-for-redis-instance-and-how-can-i-choose-databases)

Redis 编号生效时需要同时处理 `.env` 与 systemd 引用的 `production.env`；后者目前覆盖前三项编号。切换仍需确认旧任务排空，并让同一部署的 API、worker、scheduler 使用相同配置。

后续只读查询确认连接端口为 `6379`。`INFO keyspace`、`CLIENT LIST` 和候选库 `DBSIZE` 显示：50、52 已有数据，80、81、82 均为空且当时无客户端连接；开发机已知配置为 75 / 76 / 77。Jarvis 建议 test 使用 broker 80、result backend 81、cache 82，连接端口继续使用 6379。此为待讨论的编号建议，未更改 Redis 配置；本次快照不构成团队已预留这些编号的证明。

14:58，本人询问 70 / 71 / 72 是否可用。追加只读查询：DB70 有 14 个不设过期时间的 `_kombu.binding.` Set；DB71 为空；DB72 有 16 个 `sandbox:` Hash 和 1 个 `sandbox:` Sorted Set，均不设过期时间。三个库当时都没有其他客户端连接。70 和 72 已有 Celery 绑定及沙箱状态，数据归属尚未确认，不能直接视为空闲库；本轮未修改配置或清理数据。

## 知识文件与服务配置

当前 release 的 `data_base/knowledge_objects` 保存约 8.7 GiB 文件。数据库中有 56,381 条未标记删除的资源记录；按创建时间抽查最新 50 条，在该目录下均存在且文件大小与数据库一致。该抽查不代表完整校验全部文件。

test 当前运行的旧版使用 `DATA_ROOT_PATH/knowledge_objects`，10 月 18 日的复制已将开发机文件放到该版本实际读取的位置，并完成文件引用和下载验证。目录的代码变更时间、前次复制依据及保留的压缩包见[知识文件复制与目录沿革](knowledge/configuration-and-ui.md#文件与延后事项)。

待部署新版的 `app/core/settings.py` 默认知识目录为 `<release>/data/knowledge`，本地对象子目录为 `objects`，由 `app/core/resources.py` 传给存储实现。test 的 `.env`、`production.env` 和运行进程没有覆盖知识目录；按新版默认值检查，当前 release 下对应的 `data/knowledge/objects` 目录不存在。此项属于升级时的目录衔接要求：发布时明确设置 `KNOWLEDGE_ROOT_PATH` 与 `KNOWLEDGE_LOCAL_STORAGE_SUBDIR`，或将文件迁至与新版一致的持久目录，并复核数据库资源能被读取。当前旧版仍从已有文件目录读取。

这些文件仍然保存在 test，数据库的 `physical_path` 为对象相对路径。读取时，程序将配置的存储根目录与对象相对路径组合；只要根目录指向已有对象，就可以继续读取，不需要重新解析或重新导入材料。针对当前文件位置，可明确配置以下两个值；这是配置说明，本次未写入远端：

```dotenv
KNOWLEDGE_ROOT_PATH=/root/.darpa-deploy/releases/darpa-backend/319b7f70f2a8-20261013T011829Z/data_base
KNOWLEDGE_LOCAL_STORAGE_SUBDIR=knowledge_objects
```

上面的根目录仍依赖旧 release，保留这份数据是后续版本清理的前提。若发布时改用独立持久目录，配置与文件位置应同批调整。

Elasticsearch 地址、用户名、密码和允许访问的来源已按开发机配置写入 test。携带相同凭据请求根入口和配置索引的 `_count` 均返回 HTTP 403，错误为 `ip_not_in_whitelist`、原因 `ip restricted`。ECS 元数据确认 test 的公网 EIP 为 `123.56.234.128`，云端白名单需要允许该地址。此项尚未处理，不能宣称 test 已能查询 Elasticsearch。开发机和 test 的阿里云 CLI 尚未配置管理身份；本会话浏览器发现结果为空，没有可用的云控制台登录入口，因此未修改白名单。后续应在该实例现有白名单中追加 test IP、保留原条目，再从 test 重验带凭据查询。

既有模型、搜索、OSS 等配置保持原状。本轮只同步本人授权的三组服务设置；凭据经 SSH 传递，不进入工具输出、Wiki 或 Git。未执行模型付费请求、OCR 解析、业务上传、Agent 对话、轨迹写入或索引写入，真实业务验收仍待部署流程完成。

### 三组配置写入与验证

预检发现开发机有 13 个非空配置项在 test 缺少；本人授权后，前三组共 12 项已经写入当前 release 的 `.env`，模型备用密钥未增加。逐项读回确认与开发机一致，仅将 Langfuse 地址改为内网地址、环境名改为 `test`，并使用新旧后端均接受的 PaddleOCR 密钥字段名。

| 用途 | 配置项 | 部署意义 |
| --- | --- | --- |
| Elasticsearch | `KNOWLEDGE_ELASTICSEARCH_ENDPOINT`、`KNOWLEDGE_ELASTICSEARCH_USERNAME`、`KNOWLEDGE_ELASTICSEARCH_PASSWORD`、`KNOWLEDGE_TRUSTED_VECTOR_STORE_ORIGINS` | 已写入；请求被云端 IP 白名单拦截 |
| PaddleOCR | `KNOWLEDGE_PADDLEOCR_VL_ENDPOINT`、`KNOWLEDGE_PADDLEOCR_API_KEY` | 已写入；密钥来自开发机的 `KNOWLEDGE_PADDLE_OCR_API_KEY`。旧版拒绝该新名称，使用兼容名称后应用加载通过。服务健康接口 HTTP 200，未触发解析 |
| Langfuse | `LANGFUSE_ENABLED`、`LANGFUSE_BASE_URL`、`LANGFUSE_PUBLIC_KEY`、`LANGFUSE_SECRET_KEY`、`LANGFUSE_ENVIRONMENT`、`LANGFUSE_SAMPLE_RATE` | 已设置启用、内网地址 `http://172.31.254.224:2222`、环境 `test`；项目双 Key 和采样率沿用开发机。带凭据查询项目返回 HTTP 200，项目为 DARPA |
| 知识模型备用密钥 | `KNOWLEDGE_MODEL_API_KEY` | 在对应模型专用密钥为空时作为备用；当前默认模型从 `DASHSCOPE_API_KEY` 取得密钥，test 已有后者，缺少此备用项不能单独判为模型不可用 |

当前配置路径为 `/root/.darpa-deploy/releases/darpa-backend/319b7f70f2a8-20261013T011829Z/.env`，保持 `root:root`、权限 `0600`。原文件备份为 `/root/.darpa-deploy/shared-services-20261019-ueHaYn/.env.before`，目录权限 `0700`、备份权限 `0600`。原有字段读回一致；systemd 引用的 `production.env` 未修改，其中没有这三组配置的覆盖值。加载该文件的环境变量后，再由旧版 `load_settings` 读取 `.env`，验证通过。

本人已确认复用开发机现有 Langfuse，采用 `test` 环境。内网健康入口返回 HTTP 200、`status=OK`、`version=4.59.0`，配置后的项目认证也已通过。本轮处于发布准备阶段，未重启 API、worker 或 beat；上述设置在后续部署启动时生效，当前运行进程不能视为已经启用采集。

开发机 Langfuse 主目录 `/home/tsk/projects/langfuse` 为 `main@e249156f9`，Web 当前运行自建镜像 `langfuse/local-web:4.59.0-reasoning-1`，Worker 运行官方 `4.59.0`。Thinking 展示修复、构建说明和七天保留策略集中见[Langfuse 部署记录](../../infrastructure/fayu-langfuse-performance.md)。复用现有实例可沿用这些改动；独立部署需要配齐 Web、Worker、PostgreSQL、ClickHouse、Redis 和对象存储，并带上自建 Web 镜像、保留策略脚本及配置。

开发机的 `APP_PORT=7006` 来自运行进程，test 当前由 systemd 命令行指定 6006，这是服务端口差异。`TASKIQ_WORKER_CONCURRENCY` 和 `TASKIQ_MAINTENANCE_CONCURRENCY` 在两端都未显式配置，新版默认分别为 5、2。知识文件目录的两个配置也不是“开发机已配置而 test 漏配”的项目，而是 test 现有文件布局需要显式指定的设置。

数据库业务状态快照为：文档 13,926 条 completed、1 条 failed；附件 3 条 available。由于两台机器共用数据库，这些状态不能单独归因于 test。

## 版本与进程切换准备

代码审查入口为 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack` 与嵌套独立后端仓库，当前分支均为 `develop`。远程 `git ls-remote` 确认 main：前端 `f85000b7b49c439bb0bf4ad49f32ddafceea0b07`，后端 `836867196a667810776ae2fa61fa1730d1a6a594`；PR 合入状态见[开发历史](development-history.md#2026-10-17-前后端-pr)。开发分支仍有额外差异，发布前需要固定两个仓库各自的版本。

新后端统一管理 API、业务 Taskiq worker、维护 Taskiq worker 和 scheduler。当前 test 的 systemd 分别直接运行 Uvicorn、旧 Celery worker、Celery beat；仅替换后端目录不足以切换后台执行器。维护步骤应包含：暂停相关生产者、按仓库 `docs/taskiq-production.md` 确认旧任务排空、停止旧执行器、使用统一后端入口、保留 systemd 开机启动和进程恢复能力，随后核对全部新进程就绪。禁止两个执行器同时领取同一业务待办。

前端按仓库 `deploy/` 既有流程在开发机独立构建目录编译，test 接收制品。正式版与 demo 分别构建；代理地址应使用 test 后端 6006。新版后端使用新 release 与独立虚拟环境安装锁定依赖，保留旧 release、systemd 配置和前端制品。当前约 3.1 GiB 可用内存只支持“具备继续准备条件”的判断；并发上限与完整负载能力尚未验证，需配置 Taskiq / Sandbox 并发并进行业务验收。

发布前还需确认数据库可恢复备份和文件备份。test 的 PATH 未发现 `pg_dump`，可由兼容客户端或 RDS 备份能力完成；本次未查询云控制台备份状态。数据库已经升级到 0058，代码恢复到旧目录不能逆转数据库变化。

## Nginx 可疑配置与访问入口

当前加载的 `/www/server/panel/vhost/nginx/phpfpm_status.conf` 包含 `location ~* /.*oxxm.*`，将匹配请求代理至 `xin126.wollsuakd.top`。文件修改时间为 2026-04-21；这条规则与 DARPA 已知部署入口无对应关系，需要维护者核清来源。仅凭该配置不能确定入侵原因或范围。本次未访问该外部域名，也未修改规则。

Nginx 配置语法检查通过；443 没有本机监听，现有 DARPA 通过公网 HTTP 端口访问。若测试环境承载登录和真实业务数据，应准备受限访问或 HTTPS 入口；在核清当前 Nginx 配置前，不直接沿用其 80 端口配置承载新服务。

## 准备顺序

1. 保持已确认的 PostgreSQL 共用方式，处理 Elasticsearch 对 test 公网 IP 的白名单，在 Redis 支持范围内确定三个编号；核清可疑 Nginx 配置。
2. 固定前后端版本，确认数据库及文件可恢复备份，在开发机完成制品与依赖准备。
3. 准备新 release 的知识文件目录、Elasticsearch、模型与搜索配置、并发设置，以及 systemd / Docker 命令路径。
4. 安排共享资源的维护窗口，暂停投递并确认 Celery 排空，切换统一 Taskiq 后端，再依次更新两个前端。
5. 验证登录、知识库检索、附件解析、Agent 对话与沙箱、后台任务完成及失败恢复；同时核对同机其他业务未受影响。

以上预检章节保留当时的检查依据；当前运行版本与完成状态以本文开头的发布记录为准。
