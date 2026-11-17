---
type: Diagnostic
title: Yard 未读复用与状态归属审计
description: 11月18日未读改用app server；最近50条按未读、进行中和时间重排，完整状态审计已交付，待部署
tags: [codex-yard, app-server, state, sidebar]
status: stable
sources:
  - id: request-20261118
    resource: conversation://codex/01a1ea9c-fb05-75c1-82ed-f54afe62821a
    author: human:tang-shaokun
    title: 本人要求复用app server、考虑最近50条排序，并尽力查全Yard额外维护的状态
  - id: implementation-20261118
    resource: git://lifekernel/1f94eaf2/projects/codex-yard/src/native/browser-thread-read-state.ts
    author: agent:jarvis
    title: 后端receipt接入、排序、旧浏览器标记清理及跨页面同步
  - id: ownership-audit-20261118
    resource: git://lifekernel/1f94eaf2/projects/codex-yard/docs/state-ownership.md
    author: agent:jarvis
    title: 服务端持久化、浏览器存储、固定界面全局键与原生协议的状态归属审计
  - id: standalone-validation-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/read-state-20261118/clean/result.json
    author: agent:jarvis
    title: 干净检出与隐藏App安装后的独立CLI、双浏览器未读和排序验证
generated:
  by: agent:jarvis
  at: '2026-11-18T02:57:01+08:00'
---

# Yard 未读复用与状态归属审计

2026-11-18，本人要求项目会话列表将“已完成且未读”和“进行中”前置、保留最新时间排序；随后明确要求复用 app server，并尽力查全 Yard 额外维护的状态。本人提出只对最近 50 条排序以兼顾实用。Jarvis据此撤回新增全量历史扫描的实现方向。

实现按“非进行中的未读、进行中、其余”分三档，组内按最近活动时间倒序；第一、二档的先后是本轮实现选择。首批仍请求 `limit:50, sortKey:recency_at, useStateDbOnly:true`，完整列表对已加载结果重排，沿用原分页。范围外的旧会话在加载后参与。显式手动顺序和置顶区域保留。

协议基准是独立 CLI / daemon `0.164.0`，固定界面快照为 `26.1013.40934`。`thread/list.sortKey` 支持 `created_at`、`updated_at`、`recency_at`、`section_position`，方向支持 `asc/desc`；位置排序要求非空 `sectionId`，单次请求接受一个排序键。状态优先级在 Yard 已加载结果上组合。

未读以 `thread/list.readStates`、`thread/read.readState` 和 `thread/readState/changed` 为准，自动已读及手动标记通过 `thread/readState/update` 携带 `expectedRevision`。浏览器只保留内存视图，清除旧 `native-atoms` 和 `codex:persisted-atom:` 未读集合；不会把旧集合导入后端。焦点消息补接原界面的阅读确认，宿主转发后端未读和运行状态给已连接页面。

完整调查统一维护在项目的[状态归属审计](../../../projects/codex-yard/docs/state-ownership.md)，覆盖服务端直接持久化入口、浏览器存储、桌面导入及固定界面的86个全局键；该文档逐项列出写入口、后端能力、重叠字段与独立用途。本轮迁移未读；置顶、项目目录与归属、顺序、自定义分组、队列兼容路径、附件记录、运行记录派生字段和远端摘要等作为后续迁移结论交付。SSH配置、调度所有权、Web Push、访问设备身份、草稿和界面偏好等保留各自职责，不能整库删除。

隔离验证使用脚本模型提供方与真实独立 CLI，覆盖首批及完整列表、自动已读、手动未读、刷新、另一浏览器及外部客户端更新后的同步重排、后台完成和旧标记清理。便携测试覆盖revision冲突、旧响应保护、SSH主机缓存及手动顺序；本轮未以真实SSH账户进行读状态端到端验证。代码交付至LifeKernel本地`main`，共享服务尚未部署或重启。
