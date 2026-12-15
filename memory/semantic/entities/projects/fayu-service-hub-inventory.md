---
type: Infrastructure Profile
title: 法雨设备与服务盘点
description: 工作台清空前的历史盘点：8 台设备、49 项服务与资源；保留 DATGS 前后端绑定、共享资源及待核实项
tags: [fayu, infrastructure, service-catalog, datgs]
status: stable
sources:
- id: user-confirmation-20261111
  resource: conversation://codex/01a1c374-94fd-7fe0-811c-4c499b19150c
  author: human:tang-shaokun
  title: 确认环境工作台原型并要求盘点现有设备、服务
- id: directory-and-inventory-20261111
  resource: https://182.92.185.42:7006/
  title: 法雨工作台；盘点证据包括已授权主机的进程、监听、代理及受控配置摘录
- id: catalog-reset-20261111
  resource: conversation://codex/01a1c861-f30a-7cc2-9708-c15354271628
  author: human:tang-shaokun
  title: 要求明确每项信息来源、不要自行补录，并授权清空工作台数据库
generated:
  by: agent:jarvis
  at: "2026-12-15T19:36:46+08:00"
---

# 法雨设备与服务盘点

本文保留 2026-11-11 **清空前的历史盘点**：8 台设备、49 项服务与资源、71 条部署、106 条依赖。本人随后要求明确来源并授权清空；11:06 工作台目录和配置已备份清理，当前为空，详见[清理记录与来源要求](/semantic/entities/projects/company-dashboard.md#2026-11-11-数据来源要求与目录清空)。本页保留当时证据，设备和业务服务未被删除，其当前运行状态需重新采集。设备连接记录见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。

49 项目录条目按当时口径分为 **31 个运行组件、18 项依赖资源**；业务系统单独统计。API、Worker、Beat 等分别登记的运行角色在应用内分组展示。

当时部署所属环境按服务及后端绑定登记，设备名称只说明物理位置。端口监听、HTTP 入口响应和运行时探针采样分别记录。数据库、Redis 和其他云资源没有确定宿主时，登记为托管资源；目录状态仅表示核对时的结果。

| 设备 | 本轮确认的主要部署 |
| --- | --- |
| 法雨开发机 | DATGS dev：Web 5000、API 5006、Celery Worker / Beat / Flower。Fayu Service Hub：Web / HTTPS 网关、API、Taskiq Worker、SQLite、Redis。Langfuse dev：Web 2222、Worker、PostgreSQL、Redis、ClickHouse、MinIO。 |
| DATGS 生产机 | DATGS prod：API 6006、Celery Worker / Beat / Flower。Langfuse prod：Web 2649、Worker、PostgreSQL、Redis、ClickHouse、MinIO。 |
| DATGS 测试机 | DATGS test：API 6007、Celery Worker / Beat / Flower；另运行独立的 RAG test API 6006。 |
| DARPA 测试机 | DARPA test：API 6006、前端 5000、演示前端 51888、预览前端 8077（后端绑定待核）。同一主机还运行数智皮书研创、ZYSZPS、ISRP 三个 DATGS 前端，其代理实际指向 DATGS 生产 API。 |
| 南网研究写作测试机 | 南网 DATGS test：Web 4536、API 16065、Celery Worker、RAG 16066、RAG Worker 及进度任务、PostgreSQL、Redis、Elasticsearch、MinIO。 |
| 南网 C86 测试机 | 保留已知设备。盘点时 SSH 连接超时，历史 Web 4520 与 API 16042 的运行状态待复核。 |
| 法雨 PaddleOCR AutoDL | PaddleOCR 网关、HPS、模型服务；本轮确认网关健康响应及运行进程。 |
| 法雨 RAG Server | RAG dev 入口与 API；本轮核对既有入口响应，知识库和审验 Worker 宿主仍待核实。 |

DATGS 生产登记 4 个前端入口。数智皮书研创、ZYSZPS、ISRP 的代理确认连到同一套生产后端；主站登录页及同源 API 有响应，部署主机与确切上游绑定仍待核实。测试后端正在运行，暂未核实对应的 Web 入口。源码中的客户配置仅作为继续核查的线索。

DATGS 生产进程实际使用托管 PostgreSQL 的 `datgs_dev` 库；开发、测试使用同一实例上的 `datgs_test` 库。三套后端的配置指向同一个托管 Redis 实例，工作台只登记一份共享实例；生产的逻辑库和队列隔离待核实。DARPA 使用同一托管 PostgreSQL 实例中的独立 `DARPA` 库。DATGS 生产和测试的 RAG 消费者配置实际指向 RAG dev 网关，保留跨环境依赖。

本轮从现有目录新增 4 台设备、22 项服务与资源、36 条部署和 37 条有证据的依赖。旧目录中的配置摘录及既有采集保留。临时工作树、预览沙箱、仅在磁盘上的客户配置，以及未确认归属的监听进程不计为新增部署。
