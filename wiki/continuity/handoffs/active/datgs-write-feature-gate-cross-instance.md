---
type: Continuity Handoff
title: DATGS 智能撰写跨实例门禁取消故障
description: 恢复 2026-08-28 本地智能撰写被旧后端实例以 write_disabled 取消的排查证据与后续处置
tags: [continuity, work, datgs, writing-agent, incident, feature-gate]
status: draft
generated:
  by: lifekernel-continuity/1
  at: 2026-08-28T13:53:17+08:00
sources:
  - id: affected-write-workflow
    resource: http://localhost:2024/chat/write?id=e8297b87-3dde-4d6b-bf4b-782cdfab92d9
    author: system:datgs-local-runtime
  - id: current-backend-removal-commit
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=79ff2d5e3e2d61b25c6842558960dc0233cdaa58
    author: project:datgs-backend
  - id: current-runtime-inspection
    resource: command://ssh/fayu-dev-tsk/datgs-write-feature-gate-2026-08-28
    author: process:jarvis
---

# DATGS 智能撰写跨实例门禁取消故障

## 当前状态

2026-08-28，汤少坤在 Fayu 开发机启动 DATGS 前端 `develop-08-28` 和本人后端 `5006` 后，新建智能撰写任务 `e8297b87-3dde-4d6b-bf4b-782cdfab92d9`。意图智能体能够生成澄清说明和 `ask_user_question` 参数，但运行随后被取消；前端显示 `run cancellation requested by feature gate`，澄清卡没有进入可回答状态。

任务事件确认两次意图运行分别在 2026-08-28 13:35:54 和 13:36:27 被写成 `cancelled`，错误码均为 `write_disabled`。第二次运行的 Agent Session 已生成 assistant message，但 `ask_user_question` tool cell 为 `failed` 且 output 为空，因此前端只能展示失败卡，而不是选择项。

本人 `5006` 后端运行于 `/home/tsk/projects/datgs-backend`，进程在 13:34 启动，HEAD 为 `951404a845ce074c4584df3df752415f71282b30`，包含提交 `79ff2d5e` 对写作发布门禁的删除。当前 `5006/openapi.json` 的 `WriteHealthResponse` 已没有 `feature_state`；当前产品代码也不再生成 `run cancellation requested by feature gate`，只在历史重试兼容集合中保留 `write_disabled`、`write_read_only` 两个旧错误码。

同一开发机另有潘孝权账号的后端实例监听 `6006`。其 OpenAPI 的 `WriteHealthResponse` 仍强制包含 `feature_state: enabled | read_only | disabled`，证明它运行的是门禁尚未删除的旧接口合同。汤少坤无权读取 `/home/pxq/project/datgs-backend` 的源码和环境，因此尚不能直接核对该实例的精确提交与数据库配置。

当前证据可以确定：取消不是前端产生，也不是本人当前 `5006` 代码主动产生，而是某个仍运行旧门禁实现、并连接同一写作数据库的后端实例写入。开发机上的 `6006` 是现场唯一已发现且接口合同匹配的高概率来源，但在取得其代码或运行配置前，不把具体责任实例写成完全确认。

## 机制判断

旧门禁实现的 `_quiesce_for_feature_gate` 会在非 enabled 状态扫描活跃写作 run，将其状态改为 `cancelling`，写入 `write_<feature_state>` 和 `run cancellation requested by feature gate`，再取消对应 Agent Session turn。历史提交说明记录过：多台部署共享数据库时，一台未配置、默认 disabled 的实例会越权取消另一台实例正在执行的 run。

这解释了本次表现：本人后端正常启动意图运行，模型也正常生成澄清问题；旧实例在后台恢复循环中把数据库 run 标成 `write_disabled` 并请求取消，导致 `ask_user_question` 来不及进入 `waiting_for_input`，前端随后依据任务快照和失败 tool cell 展示失败。

## 下一步

1. 不要继续点击当前任务的“重试”；旧实例仍在线时只会重复消耗模型调用并再次被取消。
2. 先请潘孝权确认 `6006` 的后端提交、`WRITE_FEATURE_STATE` 和数据库连接；若它连接共享开发库，应升级到包含 `79ff2d5e` 的版本并重启，或停止旧写作协调器。
3. 若 `6006` 已包含门禁删除提交，再枚举所有连接同一开发数据库的后端实例，查找仍暴露旧 `feature_state` 合同的进程。
4. 隔离或升级旧实例后，新建或重试一个意图任务，验收 `ask_user_question` cell 进入 `waiting_for_input`，任务事件不再出现 `write_disabled`。
5. 长期应避免多人开发实例共享同一写作协调数据库，或至少用部署身份隔离协调器可见范围；单靠前端处理无法修复跨实例取消。

## 关键资料

- 当前后端门禁删除提交：`79ff2d5e3e2d61b25c6842558960dc0233cdaa58`
- 旧门禁引入提交：`43f9feea`
- 受影响 run：`24b06970-77da-4024-a062-fde62bdf31d5`、`13504f92-c50d-44d5-80ec-b3aed30ea379`
- Agent Session thread：`76697b27-e4ae-4c9f-b221-21e11c4d7a55`
- 当前前端：`/home/tsk/projects/datgs-frontend`，`develop-08-28@c21c2a57840d`
- 当前本人后端：`/home/tsk/projects/datgs-backend`，监听 `5006`
- 待确认旧实例：`/home/pxq/project/datgs-backend`，监听 `6006`
