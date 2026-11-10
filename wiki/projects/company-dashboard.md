---
type: Project
title: 公司工作台（名称待定）
description: 开发机上的公司项目、服务、主机与部署看板；SQLite、FastAPI、React和Taskiq，产品名及云效仓库名待定
tags:
- fayu
- dashboard
- service-catalog
status: stable
sources:
- id: user-request-20261110
  resource: conversation://codex/01a1c374-94fd-7fe0-811c-4c499b19150c
  author: human:tang-shaokun
  title: 公司看板、技术栈、三层依赖注入、配置管理、依赖拓扑与运行状态要求
generated:
  by: agent:jarvis
  at: '2026-11-10T14:54:38+08:00'
---

# 公司工作台

## 目标与已定约束

2026-11-10，汤少坤要求在开发机开发全栈公司看板，管理公司事务，当前明确例子是“有哪些服务、都部署在哪里”。产品名称尚未确定，并要求查看 `yx` 能否创建仓库。

指定 SQLite，允许 SQLAlchemy + FastAPI + React；后端采用三层架构和依赖注入，Service 依赖抽象数据库/仓储接口，由 FastAPI 注入具体实现；队列任务使用 Taskiq，代码用 Git 管理。以上约束属于本项目。

Jarvis 建议产品名 **Fayu Hub**、仓库名 `fayu-hub`，另外给出 Ops Atlas、Company Deck 两个候选，尚待本人选择。[提问前判断](lifekernel-pre-question-judgments.md#2026-11-10--公司看板的名称与首版边界)保留事前意见与后续回应。

## 新增需求与设计方向（2026-11-10）

本人进一步要求：在资源界面管理各服务的 env 等配置；以网络图清楚查看服务依赖；通过各服务 API 读取运行状态，例如 DATGS 负载。本人强调服务较少，抽象应保持适度，并提出比较共用结构与逐服务建表。随后询问 CMS、IT Management Graph、Service Catalog 哪个行业定位更贴切，尚未选定产品名。

Jarvis 当前建议以 **Software/Service Catalog（软件服务目录）** 为产品入口，集成部署配置、服务拓扑与运行状态；配置和状态归具体部署实例，公共结构共用，服务专属指标使用类型化适配器和详情组件。CMS 属于配置管理系统用语；IT Management Graph 强调 IT 资产、服务与业务之间的关联数据。以上为助手方案，尚非本人确认的命名或实施结果。[Backstage 服务目录](https://backstage.io/docs/features/software-catalog/)、[Forrester 2025年10月的术语演进说明](https://www.forrester.com/blogs/cmdb-is-dead-long-live-the-it-management-graph/)保留定义依据。

下一版设计文档位于开发机仓库 `docs/service-management-design.md`，当前功能扩展尚未实现。方案复用原四类资产，增加部署配置文件、部署依赖两表，配置正文加密保管，实时结果通过只读 HTTP 采集。DATGS 接入前需校正现有 Celery 队列 key 和任务过滤口径；其 Agent 主运行与 Celery 执行分属不同机制，统计分别展示。上述 DATGS 结论来自 `5ba26d8156d42d963fbcb97fa2c1df86c1fc2635` 源码与已安装依赖的只读核查，本轮未调用其业务 API、数据库或 Redis。

设计首稿经独立审阅为需修改；明确同事务导出白名单、采集凭据绑定目标 origin、DATGS 部分结果与 Worker 覆盖范围后，132行修订稿复审通过。设计来源提交 `47acd1c` 已合入开发机主仓库 `main@cb39d81`，本轮只更新设计文档和 README；新功能未实现，未变更或重启共享服务。可读交付副本见[服务管理设计](/home/Shaokun.Tang/.codex/visualizations/2026/11/10/01a1c374-94fd-7fe0-811c-4c499b19150c/service-management-design.md)。

## 首版与开发位置

本轮实现项目、服务、主机与部署记录的增删改查；总览按项目、环境、主机与关键字查询部署位置、版本和访问入口。运行状态由人工登记，展示更新时间。Taskiq 首个实际任务是导出完整 JSON 清单，任务状态和固定结果保存在 SQLite，独立 Redis Streams 仅传消息。

开发主机为 `fayu-dev-tsk`，中性目录名暂用 `company-dashboard`：

- 主仓库：`/home/tsk/projects/company-dashboard`，最终分支 `main`。
- 首版来源分支 `user/tangshaokun/initial-dashboard`，初始化基线 `eb948ca`，实现提交 `100ffbb`，已普通合入本地 `main@820737f`。任务工作树 `/home/tsk/projects/worktrees/company-dashboard/initial-dashboard` 已核对无进程占用后回收，分支和提交保留。
- 设计与启动说明位于目标仓库 `docs/architecture.md`、`README.md`；运行验证结果进入 `docs/validation.md`。
- API 默认回环 `8129`，本项目独立 Redis 回环 `16389`，前端开发端口 `5189`。运行数据库、口令和会话签名密钥均留在 Git 外。

资产仓储和导出任务仓储分别定义抽象接口，业务层不导入 FastAPI 或 SQLAlchemy；FastAPI Depends 与 TaskiqDepends 在各自入口注入具体仓储。四表导出使用真实 SQLite 读事务；Worker 查到持久化终态后才确认消息。

## 当前验证与待办

11月10日本轮已完成17项后端验证、前端正式构建与独立设计复审。独立Redis/Worker进程验证确认：先入队后首次启动可完成；Worker被中止后未确认消息保留；重新导出可完成。无头浏览器完成四类资产表单、项目编辑、关联删除冲突、筛选、真实导出下载与登出；390×844布局和导航通过，无整体横向溢出或JavaScript异常。

12:06已从主仓库启动开发预览：API、Worker均以后台进程运行，本项目Redis由Compose运行；健康、登录、静态资源和Worker监听均核对通过。运行目录为 `/home/tsk/projects/company-dashboard/var`，配置和访问口令位于主仓库 `.env`，没有进入Git。当前正式开发数据库为空白四类资产，联调示例未带入。此为开发预览，API/Worker尚未配置为开机自启服务。

本轮LifeKernel宿主建立了回环18129到开发机8129的SSH转发；其他客户端按目标仓库README自行转发。截图使用隔离联调数据：[桌面界面](/home/Shaokun.Tang/.codex/visualizations/2026/11/10/01a1c374-94fd-7fe0-811c-4c499b19150c/company-dashboard-desktop.png)、[移动界面](/home/Shaokun.Tang/.codex/visualizations/2026/11/10/01a1c374-94fd-7fe0-811c-4c499b19150c/company-dashboard-mobile.png)。

Taskiq固定 `0.13.0`、taskiq-redis固定 `1.2.4`。该版在空闲读取时不会触发pending回收，自动恢复没有完成时限保证；任务超过1分钟停止自动轮询，用户可手动刷新或新建导出。实测发送新任务后旧任务也可能恢复，旧任务记录继续保留。该限制与[上游PR #142](https://github.com/taskiq-python/taskiq-redis/pull/142)一致。

本机 `yx` 已配置公司身份；`repo create` 支持私有仓库及 `--dry-run`，本轮已成功读取公司代码库并核对私有建仓请求。尚未执行实际云效建仓，创建权限需由实际响应确认；名称选择仍待本人回应。
