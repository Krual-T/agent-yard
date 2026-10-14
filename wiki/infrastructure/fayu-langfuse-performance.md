---
type: Note
title: Fayu 开发机 Langfuse 卡顿排查
description: 2026-10-14 自部署 Langfuse 整站卡顿的只读排查，记录磁盘等待、接口延迟和轨迹表为空的现场
tags: [infrastructure, fayu, langfuse, performance]
status: draft
generated:
  by: system:jarvis
  at: 2026-10-14T21:48:00+08:00
sources:
  - id: owner-report
    resource: conversation://lifekernel/2026-10-14-langfuse-performance
    author: human:tang-shaokun
  - id: live-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-14-langfuse-performance
    author: system:jarvis
---

# Fayu 开发机 Langfuse 卡顿排查

2026-10-14，汤少坤反馈自己或团队部署的 Langfuse 整个网站缓慢，明确部署在开发机，要求 Jarvis 查看。以下是当日北京时间约 21:38—21:46 的现场快照；版本、负载和数据量均须在后续操作前重新核对。

## 部署入口

- SSH 身份为 `fayu-dev-tsk`，设备关系见[设备与访问](devices-and-access.md)。
- Compose 工作目录为 `/home/tsk/projects/langfuse`。
- Web 容器 `langfuse-langfuse-web-1`，宿主机 `2222` 映射容器 `3000`。Web 和 Worker 的镜像标签为 `:3`，实际版本均为 `3.166.0`。
- ClickHouse 容器 `langfuse-clickhouse-1`，实际版本 `26.3.4.11`；宿主机仅在 `127.0.0.1:8123` 暴露 HTTP。Web 配置指向同一 Compose 网络内的 ClickHouse 和 PostgreSQL。
- Web、Worker、ClickHouse 的 Docker 记录均为 `RestartCount=0`、`OOMKilled=false`；这些记录不能代替整个宿主机的历史资源审计。

## 实测现象

| 对象 | 现场结果 |
| --- | --- |
| 主机 | 8 个逻辑 CPU、约 30 GiB 内存，初始可用内存约 13 GiB |
| 根磁盘 | 295 GiB，已用 245 GiB，使用率 87% |
| I/O 等待 | 多次 `vmstat`、`iostat` 短采样约 57%—78% |
| 磁盘忙碌度 | `vda` 短采样约 91.8%—95.5%，写请求平均等待约 39—52 ms |
| swap | 已用约 0.6—0.7 GiB，采样期间持续发生换入与换出；同时主机仍有较多可用内存，具体回收原因未确定 |
| Langfuse 健康接口 | 开发机本机 HTTP 200，四轮请求分别约 2.202、0.288、0.332、1.390 秒 |
| 登录页 | 开发机本机 HTTP 200，四轮请求分别约 0.761、0.125、0.094、0.143 秒 |
| 未登录会话接口 | HTTP 200，三轮约 0.088、0.106、0.658 秒 |
| ClickHouse 简单查询 | `SELECT version(), uptime()` 三轮约 0.510、0.691、3.300 秒，最后一次服务端查询执行约 1.972 秒 |

容器 cgroup 三次短采样中，ClickHouse 读取约 7.9—16.1 MiB/s，Web 读取约 2.7—4.3 MiB/s；其中两次测试 PostgreSQL 容器写入约 3.2 MiB/s。同期存在 DARPA `benchmarking-context` 工作区的 Python 进程和刚创建的测试数据库容器。以上证明多个工作负载同时占用磁盘，尚不能据此认定测试任务是全部瓶颈的来源。最后一次样本中测试数据库写入降为零，ClickHouse 简单查询仍有延迟。

## 轨迹数据

`system.tables` 元数据和直接 `count()` 均确认：本次连接的 `default.traces`、`default.observations` 为 0 行。ClickHouse 系统日志表仍有数据，其中 `system.trace_log` 约 0.89 GB；它是数据库自身的诊断日志，不是 Agent 业务轨迹。

当前数据库不支持“积累了大量 Agent 轨迹导致查询缓慢”的解释。空表的原因、此前是否有数据以及业务采集链路是否正常，均未调查完成。若用户页面显示历史轨迹，应核对浏览器完整地址和实际访问实例。

## 判断与边界

已经确认开发机存在持续的磁盘等待，且 Langfuse 和 ClickHouse 的本机响应出现秒级波动。磁盘 I/O 是当前有证据的性能瓶颈；尚未定位所有读写与内存回收的根因，也未完成用户浏览器页面的网络及渲染分析。

LifeKernel 主机直连开发机公网 `2222` 超时，代理重试返回 502，因此本次 HTTP 测量经 SSH 在开发机本机发起，不能代表用户访问链路。未登录业务界面，未重启、升级、停止测试、调整配置或修改业务数据。

后续优先把慢页面请求与同期磁盘、进程 I/O 及内存回收指标对应，确定瓶颈来源；同时核实轨迹采集链路。当前证据不足以选择升级、扩容或替换观测平台。
