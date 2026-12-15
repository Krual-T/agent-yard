---
type: Project
title: Fayu Service Hub
description: Fayu Service Hub 管理法雨的项目、部署、配置、依赖和运行观测。重写版 9887b64 在 fayu-dev-tsk 通过 HTTPS 7006 提供前端、API 与 MCP，使用独立数据库，旧版目录和采集结果需分开理解。
tags:
- fayu
- dashboard
- service-catalog
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/company-dashboard.md
  title: Fayu Service Hub（重写前全文）
- resource: "/semantic/entities/you.md"
  title: "汤少坤"
- resource: "/semantic/entities/projects/lifekernel-pre-question-judgments.md"
  title: "提问前判断记录"
- resource: "/semantic/entities/projects/fayu-service-hub-inventory.md"
  title: "法雨设备与服务盘点"
---

# Fayu Service Hub

## 接续部署先辨认版本

重写版 PR #11 已合入 `main@9887b64`，部署在 `fayu-dev-tsk` 的 `/home/tsk/projects/fayu-service-hub`。旧 `company-dashboard` 软链接已移除，旧容器仍引用旧路径。单进程 FastAPI 由 `fayu-service-hub-api` 管理，监听回环 8129 并托管 React，独立 Nginx 容器代理 HTTPS 7006，MCP 同源 `/mcp`。少坤选择 7006 是因为 Chrome 会拦截网络可达的 6000。

该版使用 `var/hub.sqlite3`，初始台账有 14 个项目、10 台主机、28 个实例。发布时通过 23 项后端测试、前端构建、证书、浏览器登录与五页、授权台账和 MCP 10 个工具验证。旧 Worker 已停用开机启动，旧 Redis 和 `var/dashboard.db` 未迁移，16389 当时未监听。

## 少坤希望怎样理解资产

左侧只将原系统组拆为前端和后端，保留总览、基础设施、变更记录及管理资产。生产、测试、开发用标签筛选，部署主机、地址、端口与访问入口分列。DATGS 每个环境有多个客户前端，共用一套后端。API、Worker、Beat 共用代码但独立运行，Flower 属运维工具。`ragservice` 与 `paddleocr` 分属两个项目，调用关系跨项目表达。

旧版 `88ef7a2` 按 12 张业务表、83 个字段实现目录。项目拥有仓库和服务，共享资源独立登记，配置和依赖落到实例，区分调用、投递和消费。少坤要求每条插入前展示实际值和字段来源，逐条确认，业务值与来源同事务写入。旧盘点已授权备份清空，随后确认写入两条信源、开发机和 Hub 项目，共八条字段来源。

## 运行数字的口径

旧版接入的 DATGS 观察接口合入 `develop@fab5db84`。当时开发与测试共用 Redis DB31 和同名队列，存在跨环境消费可能。数据库运行记录含子任务和可恢复批次，Celery 活跃量与容量只统计响应节点，超时分量留空。重写版是否沿用这些采集尚缺验证。

[对话《明确 ragservice 与 paddleocr 各自是独立项目，纠正原 RAG与OCR 合并归类》](conversation://codex/01a1c861-f30a-7cc2-9708-c15354271628) · [现场记录《PR10快进合入main并部署88ef7a2；迁移保留账号与审计，12张业务表为空》](ssh://fayu-dev-tsk/home/tsk/projects/company-dashboard/var/backups/20261111-200930-catalog-model/deployment-report.json)

延伸阅读　[Fayu Service Hub 的多环境、客户前端与配置管理调研](/semantic/entities/projects/fayu/service-hub/fayu-service-hub-product-ui/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [DATGS 20 份客户配置的差异与整理建议](/semantic/entities/projects/datgs/2026-10-26-customer-configuration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [应少坤要求，对照 Backstage、NetBox、GitLab 和 iTop 的实际模型及来源规则](/semantic/entities/projects/fayu/service-hub/fayu-service-hub-data-model/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《Fayu Service Hub》的完整记录和引用](/archive/records/semantic/entities/projects/company-dashboard.md)
