---
type: Project
title: Fayu Service Hub
description: 公司内部服务目录；具名权限、部署配置归档、依赖拓扑与只读运行采集，开发机上的私有全栈项目
tags:
- fayu
- dashboard
- service-catalog
status: stable
sources:
- id: user-request-20261110
  resource: conversation://codex/01a1c374-94fd-7fe0-811c-4c499b19150c
  author: human:tang-shaokun
  title: 公司看板、命名确认、开发授权、数据库与Redis接入及访问权限讨论
- id: private-repository
  resource: https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub
  author: project:fayu-service-hub
  title: Fayu Service Hub私有代码库
generated:
  by: agent:jarvis
  at: '2026-11-10T16:34:00+08:00'
---

# Fayu Service Hub

## 目标与约束

2026-11-10，汤少坤要求在开发机开发公司全栈看板，管理服务、部署位置、env等配置、服务依赖，以及通过API读取运行状态，例如DATGS负载。服务较少，抽象保持适度。指定SQLite，允许SQLAlchemy、FastAPI和React；后端采用API → Service → Repository三层，Service依赖抽象仓储，由FastAPI注入具体实现；队列使用Taskiq，代码使用Git。

本人随后确认产品名 **Fayu Service Hub**、仓库名 **fayu-service-hub**，授权通过yx创建仓库并开始开发，接入数据库、Redis等资源，并询问网页访问与保密权限。名称讨论及原Fayu Hub候选见[提问前判断](lifekernel-pre-question-judgments.md#2026-11-10--公司看板的名称与首版边界)。

Jarvis建议以Software/Service Catalog为入口，集成配置管理、关联图和运行采集。配置和状态归部署实例，公共结构共用，专属指标使用明确DTO与适配器，不按每个服务单独建表。[Backstage服务目录](https://backstage.io/docs/features/software-catalog/)和[Forrester术语说明](https://www.forrester.com/blogs/cmdb-is-dead-long-live-the-it-management-graph/)保留行业定位依据。

## 仓库与开发位置

yx已于2026-11-10创建公司私有[代码库](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub)，repo ID **7678850**，组织ID `650e8d2192108620057189c1`；初始main已推送。工作台本轮来源 `37ea2dc` 已推送并创建[PR #1](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/1)，尚未合入main。

- 主机：`fayu-dev-tsk`；主仓库物理路径仍为 `/home/tsk/projects/company-dashboard`，最终分支main。
- 本轮工作树：`/home/tsk/projects/worktrees/company-dashboard/service-management`；分支 `user/tangshaokun/service-management`，基线 `origin/main@cb39d81`。
- SSH远端：`git@codeup.aliyun.com:650e8d2192108620057189c1/fayu-service-hub.git`。
- 默认交付独立PR到main，合并和共享服务更新按明确授权。

## 实现与访问方案

四类资产为项目、服务、主机与部署；托管部署允许不登记主机。新增部署配置、部署依赖、用户与审计记录。配置正文整份Fernet加密，保留原文，revision条件更新处理并发冲突。保存属于归档，不自动下发、应用或重启服务。依赖允许循环与跨环境关系，部署图标明方向和环境。

RuntimeProbe通过依赖注入提供HTTP、DATGS、Redis、PostgreSQL、SQLite只读采集；采集错误与来源报告的健康分开，指标缺失保留null。最多32目标、4并发、单项3秒、整批6秒，页面可见时每15秒轮询。Redis只取汇总INFO，PostgreSQL只读事务，SQLite独立mode=ro，不自动创建文件。Taskiq负责固定JSON清单，格式2显式排除配置正文、密文、采集地址和凭据引用。

访问控制为Jarvis本轮实施方案：viewer读取目录、配置元数据、依赖和状态；operator另可维护资产/依赖及导出清单；admin另可读取配置正文、修改探测设置、管理账号及查看审计。每次请求验证当前账号及会话版本，改密码、改角色或禁用后撤销旧会话。首个admin由Git外环境引导，已有账号不会被旧引导密码覆盖。

网页保持回环监听，开发机本地用户或SSH隧道可到达登录页，再按具名账号授权；未设置公网入口或公司SSO。此为内部敏感运维资料的基础访问控制，公司、客户或行业的具体保密制度尚未提供，不宣称已取得行业认证或法定等级。

## 本轮预览与验证

独立预览监听开发机 `127.0.0.1:8130`，LifeKernel宿主有 `127.0.0.1:18130` 的SSH转发。账号引导密码、数据库、加密密钥和日志位于本轮工作树Git外 `.env`、`var/`。Redis复用本项目回环16389实例的DB1，与旧预览DB0隔离。已登记实际Hub API、Worker、SQLite、Redis；API/SQLite/Redis实时采集及真实Taskiq导出、格式2下载均成功。

核心后端46项pytest通过，默认全套另有2项需显式资源的用例跳过；运行采集独立15项目标测试包含真实临时Redis、PostgreSQL、SQLite，全部通过。Ruff、前端构建及格式检查通过。独立审阅发现并修复session公开投影带出密码哈希、operator并发覆盖管理员探测设置，两处有针对性回归并通过定点复审。真实浏览器11项联调通过，包括配置原文与409草稿、依赖图、运行采集、账号、公有字段白名单、敏感读取审计、390px布局、登出及零JavaScript异常；临时配置已清理。

源端隔离ASGI的实际200部分结果已通过工作台DatgsDetails验证，未连接业务数据或登记测试负载。DATGS源端已创建[PR #1033](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1033)，来源 `user/tangshaokun/hub-observer@c057960d`，从 `c09d1861`开始并普通merge同步main `0bfbadee`；尚未合入或发布。专用观察Token保护 `/internal/ops/status`，分开统计Agent持久生命周期、Celery队列与实际响应Worker，池耗尽时保留其他来源的部分结果。13项首次测试、5项最后修复回归及同步main后6项配置/装配回归通过；独立定点复审通过。另有一项原有Agent路由清单失败，已在基线归档复现并记入PR。共享5006实例未更新，接口发布前Hub中的DATGS资产保持未配置。

## 历史与运行边界

首版四资产CRUD及Taskiq导出完成17项后端验证和桌面/390px浏览器验收，`100ffbb`合入本地main `820737f`，首版工作树已回收。资源设计经独立复审，`47acd1c`合入main `cb39d81`。原预览仍在主仓库回环8129运行，其共享口令方式属于旧版本；本轮未重启它。

Taskiq固定0.13.0、taskiq-redis固定1.2.4。该版空闲读取不会触发pending回收，自动恢复没有完成时限保证；超过1分钟的任务停止页面自动轮询，可手动刷新或新建导出，旧任务继续保留。[上游PR #142](https://github.com/taskiq-python/taskiq-redis/pull/142)。API/Worker为后台开发预览，未设置开机自启。
