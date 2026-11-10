---
type: Project
title: Fayu Service Hub
description: 公司内部服务目录；已在开发机部署，支持配置归档、依赖拓扑、具名权限及DATGS和数据库运行采集
tags: [fayu, dashboard, service-catalog]
status: stable
sources:
- id: user-request-20261110
  resource: conversation://codex/01a1c374-94fd-7fe0-811c-4c499b19150c
  author: human:tang-shaokun
  title: 公司看板、命名与开发授权；合并部署及DATGS目标develop确认
- id: private-repository
  resource: https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub
  author: project:fayu-service-hub
  title: Fayu Service Hub私有代码库
generated:
  by: agent:jarvis
  at: '2026-11-10T17:24:49+08:00'
---

# Fayu Service Hub

## 目标与约束

2026-11-10，汤少坤要求在开发机开发公司全栈看板，管理服务、部署位置、env等配置、服务依赖，以及通过API读取运行状态，例如DATGS负载。服务较少，抽象保持适度。指定SQLite，允许SQLAlchemy、FastAPI和React；后端采用API → Service → Repository三层，Service依赖抽象仓储，由FastAPI注入具体实现；队列使用Taskiq，代码使用Git。

本人确认产品名 **Fayu Service Hub**、仓库名 **fayu-service-hub**，授权通过yx创建仓库和开发，接入数据库、Redis等资源，并询问网页访问与保密权限。随后明确要求合并并部署，确认DATGS应合入 **develop**。名称讨论及原Fayu Hub候选见[提问前判断](lifekernel-pre-question-judgments.md#2026-11-10--公司看板的名称与首版边界)。

Jarvis建议以Software/Service Catalog为入口，集成配置管理、关联图和运行采集。配置和状态归部署实例，公共结构共用，专属指标使用明确DTO与适配器，不按每个服务单独建表。[Backstage服务目录](https://backstage.io/docs/features/software-catalog/)和[Forrester术语说明](https://www.forrester.com/blogs/cmdb-is-dead-long-live-the-it-management-graph/)保留行业定位依据。

## 仓库与部署

公司私有[代码库](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub)，repo ID **7678850**，组织ID `650e8d2192108620057189c1`。工作台[PR #1](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/1)、[入口PR #2](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/2)、[代理来源修复PR #3](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/3)均已快进合入main并部署，运行源码 **c872ec3**。

- 开发与运行主机：`fayu-dev-tsk`；固定仓库 `/home/tsk/projects/company-dashboard`，最终分支main。
- SSH远端：`git@codeup.aliyun.com:650e8d2192108620057189c1/fayu-service-hub.git`。
- API绑定开发机Docker网桥 `172.17.0.1:8129`；systemd用户服务 `fayu-service-hub-api`、`fayu-service-hub-worker` 已启用，tsk用户已有linger。
- SQLite固定为仓库Git外 `var/dashboard.db`；`.env`保存引导密码、会话密钥、Fernet主密钥及探测连接。运行目录0700、环境文件及主数据库0600。
- 项目Redis容器仅发布开发机回环16389端口，队列使用DB1；容器已有持久数据与unless-stopped策略。
- 预览数据已迁入固定目录；数据库与原运行目录备份在开发机 `var/backups/20261110-165733/`，对应环境与密钥备份独立位于 `~/.local/share/fayu-service-hub/key-backups/`。两处均在Git外。

已登记实际Hub API、Worker、SQLite、Redis和DATGS开发API；运行采集和真实Taskiq导出均已验证。工作台与DATGS本轮主题工作树在确认来源已推送、无运行进程或容器挂载、预览数据和独立环境备份保留后回收，主题分支与提交保留。

## 当前访问入口

浏览器访问 **[Fayu Service Hub](https://shaokun.taildeb999.ts.net:8443/)**。设备需连接本人已有Tailscale网络，再使用工作台具名账号登录。已从本人Windows设备验证HTTPS 200及证书校验通过；真实浏览器登录、Secure/HttpOnly/SameSite=Strict Cookie均通过。

HTTPS由LifeKernel主机的Tailscale Serve终止，经该主机systemd用户服务 `fayu-service-hub-tunnel` 的常驻SSH隧道连接开发机。该用户已启用linger。当前入口依赖LifeKernel主机、SSH链路与开发机；API仅信任实际SSH转发来源 `172.31.254.224` 和既有Tailscale容器 `172.17.0.2` 的代理头。开发机原Tailscale relay连接异常，本轮未重启或修改其网络配置；试验Serve入口已撤下。沿用既有tailnet访问规则，未开放Funnel或宿主公网API端口，也未配置公司SSO。

首次管理员用户名 `admin`，引导密码在开发机固定仓库 `.env` 的 `DASHBOARD_ADMIN_PASSWORD` 中。引导只在用户表为空时执行，已有账号密码以数据库为准；管理员从账号页添加成员，系统无公开注册。密码、token和加密密钥不写入Wiki或Git。

原 `127.0.0.1:18130` 链接依赖临时隧道，用户反馈不可访问后，已改为上述固定HTTPS入口。开发机的源代码部署方式、服务unit及恢复命令见仓库 `docs/deployment.md`；不把远程服务端口等同于用户电脑的回环地址。

## 实现与权限

四类资产为项目、服务、主机与部署；托管部署允许不登记主机。部署配置正文整份Fernet加密，保留原文，revision条件更新处理并发冲突。保存属于归档，不自动下发、应用或重启服务。手工维护部署依赖，允许循环与跨环境关系，图中标明方向和环境。

RuntimeProbe通过依赖注入提供HTTP、DATGS、Redis、PostgreSQL、SQLite只读采集；采集错误与来源报告的健康分开，指标缺失保留null。最多32目标、4并发、单项3秒、整批6秒，页面可见时每15秒轮询。Redis只取汇总INFO，PostgreSQL只读事务，SQLite独立mode=ro，不自动创建文件。Taskiq生成固定JSON清单，格式2显式排除配置正文、密文、采集地址和凭据引用。

访问控制为Jarvis本轮实施方案：viewer读取目录、配置元数据、依赖和状态；operator另可维护资产/依赖及导出清单；admin另可读取配置正文、修改探测设置、管理账号及查看审计。每次请求验证当前账号及会话版本，改密码、改角色或禁用后撤销旧会话。开发机管理员与应用运行用户属于受信任边界。这是内部敏感运维资料的基础访问控制；公司、客户或行业的具体保密制度尚未提供，不宣称已取得行业认证或法定等级。

## DATGS接入

原[PR #1033](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1033)被Jarvis误设为main，尚未合并时发现并关闭；Codeup公开更新API未能切换目标，故建立替代[PR #1034](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1034)，目标 **develop**。普通merge同步最新develop `7f4b1b83`，完整差异仍为观察接口的16个文件；经过既有规则允许的当前身份评审，已快进合入develop **fab5db84**。

开发机共享后端 `/home/tsk/projects/datgs/datgs-backend` 已更新到该develop提交，完整启动5006 API、10类Celery Worker及Beat、Flower。重启前核对相关活跃任务仅使用独立工作树，主运行目录clean，部署门禁HTTP200/true；遵循 `.dev/ai4ss-integration.lock` 串行优雅停止、切版本及启动。部署门禁按既有可恢复任务政策判断，不能据此推断环境内没有任何持久运行记录。

专用 `OPS_OBSERVER_TOKEN` 启用 `/internal/ops/status`，工作台通过Git外 `datgs-dev` 凭据别名采集，匿名访问401、响应no-store。接口分开统计Agent持久生命周期、Celery队列与实际响应Worker，范围为 `datgs_environment`，reported_health保持unknown；超时和未响应分量保留null。数据库pending/running包含测试账号、子任务及可恢复批次，不直接代表当前进程执行数。真实环境首次采样出现scheduled inspect超时，其余成功来源仍正常展示。

源端授权及实际响应已验证，工作台正式HTTPS页面已成功采集DATGS并通过DTO与浏览器验收，零JavaScript异常。

## 验证与历史

核心后端46项pytest通过，默认全套另有2项需显式资源的用例跳过；运行采集独立15项测试包含真实临时Redis、PostgreSQL、SQLite，全部通过。Ruff、前端构建及格式检查通过。独立审阅发现并修复session公开投影带出密码哈希、operator并发覆盖管理员探测设置，两处有回归并通过复审。真实浏览器11项联调通过，包含配置原文与409草稿、依赖图、运行采集、账号、公有字段白名单、敏感读取审计、390px布局与登出。

DATGS此前13项首次验证、5项最后修复回归及同步main后6项配置/装配回归通过；改为develop目标后，本轮12项配置、权限与装配测试，以及同步最新develop后的3项端点/装配消费者测试通过。独立定点复审通过。已有一项Agent路由清单测试遗漏现存retry端点，曾在基线归档复现，记录于PR，未纳入本次修复。

最终部署另外验证了真实HTTPS登录、安全Cookie、API/SQLite/Redis采集、迁移后配置加密读写与清理、持久Taskiq导出及DATGS正式页面采集。桌面截图保存在本会话可视化目录，测试正文和临时凭据未进入Git。

首版CRUD/Taskiq导出 `100ffbb` 曾合入本地main `820737f`；资源设计 `47acd1c` 合入main `cb39d81`。旧8129及独立8130预览均已停止，由固定目录systemd服务接替。

Taskiq固定0.13.0、taskiq-redis固定1.2.4。该版空闲读取不会触发pending回收，自动恢复没有完成时限保证；超过1分钟的任务停止页面自动轮询，可手动刷新或新建导出，旧任务继续保留。[上游PR #142](https://github.com/taskiq-python/taskiq-redis/pull/142)。
