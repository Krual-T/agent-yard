---
type: Infrastructure Profile
title: 法雨设备与服务盘点
description: 法雨工作台清空前盘点了 8 台设备、49 项服务与资源、71 条部署和 106 条依赖。DATGS 存在跨环境前后端绑定与共享数据资源，判断环境要追到实际代理和运行配置。
tags:
- fayu
- infrastructure
- service-catalog
- datgs
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu-service-hub-inventory.md
  title: 法雨设备与服务盘点（重写前全文）
- resource: "conversation://codex/01a1c374-94fd-7fe0-811c-4c499b19150c"
  title: "确认环境工作台原型并要求盘点现有设备、服务"
- resource: "https://182.92.185.42:7006/"
  title: "法雨工作台；盘点证据包括已授权主机的进程、监听、代理及受控配置摘录"
- resource: "conversation://codex/01a1c861-f30a-7cc2-9708-c15354271628"
  title: "要求明确每项信息来源、不要自行补录，并授权清空工作台数据库"
---

# 法雨设备与服务盘点

少坤要求每项信息都有明确来源，随后授权备份并清空工作台目录和配置。清理保留了设备与业务服务。清空前的 49 项包括 31 个运行组件和 18 项依赖资源，业务系统另计。重新建立目录时需要重新采集运行状态，分开核对端口监听、HTTP 响应和运行探针。

## 最容易认错的环境

法雨开发机当时运行 DATGS Web `5000`、API `5006`、Service Hub 和开发版 Langfuse。DATGS 生产机 API 为 `6006`，测试机 API 为 `6007`，测试机另有独立 RAG API `6006`。DARPA 测试机除自身服务外，还部署了数智皮书研创、ZYSZPS、ISRP 三个前端，代理全都指向 DATGS 生产后端。生产主站的宿主和确切上游、测试后端对应的 Web 入口仍待核实。

同一托管 PostgreSQL 实例上，DATGS 生产实际使用 `datgs_dev`，开发与测试共用 `datgs_test`，DARPA 使用 `DARPA`。DATGS 三套后端还指向同一托管 Redis，生产逻辑库与队列隔离情况不明。生产和测试的 RAG 消费者都指向开发网关。

另外四台设备中，南网研究写作测试机运行 Web `4536`、API `16065`、RAG `16066` 及配套数据服务。南网 C86 测试机 SSH 超时，历史端口 `4520`、`16042` 待复核。PaddleOCR AutoDL 的网关与模型进程已核实，法雨 RAG Server 的知识库和审验 Worker 宿主仍不明确。

[对话《要求明确每项信息来源、不要自行补录，并授权清空工作台数据库》](conversation://codex/01a1c861-f30a-7cc2-9708-c15354271628)

延伸阅读　[Fayu Service Hub](/semantic/entities/projects/company-dashboard.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《法雨设备与服务盘点》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu-service-hub-inventory.md)
