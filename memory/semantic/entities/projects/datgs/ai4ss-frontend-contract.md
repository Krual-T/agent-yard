---
type: Technical Design
title: AI4SS 前端接口复用与 mock 开发约定
description: AI4SS 前后端并行开发时复用了 DARPA 会话客户端，在 HTTP/SSE 层模拟真实协议。输入是否已被 Checkpoint 采用、编辑前缀能否还原，以及最后成功处理的事件游标，分别决定继续、重发和断流恢复的处理方式。
tags:
- work
- datgs
- ai4ss
- darpa
- frontend
- api
- mock
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/ai4ss-frontend-contract.md
  title: AI4SS 前端接口复用与 mock 开发约定（重写前全文）
---

# AI4SS 前端接口复用与 mock 开发约定

## 用真实客户端跑模拟场景

少坤要求先约定接口，让前后端并行开发。FE4 复用当时迁入的 DARPA 请求、解析器和控制器，在 HTTP/SSE 层拦截请求，操作后同步切换 `status`、`agents` 和历史响应。首轮设计覆盖 10 个连续场景，47 份通用样例通过 DARPA 的 Pydantic 模型校验。前端 PR1309、后端 PR950 随后临时集成到 5000/5006。

DATGS 会话前缀为 `/agent-sessions`。首页先建“未命名”项目，项目内直接复用当前项目。创建研究任务显式传顶层 `presentation_version: "v2"`，返回的 `data.id` 就是线程 ID。首消息获接收后才进项目。创建结果未知时刷新列表，避免重复创建。发送结果未知时保留草稿和原 `msg_id`。

## 继续和重发需要不同的证据

每个 Agent 的持久 Inbox 有两种投递时机。`immediate` 在下一次模型调用前采用，可越过等待下一轮的 `after_current`。引导只改投递方式，保留消息 ID。HTTP 202 表示已接收，`delivered` 才表示 Checkpoint 已持久采用。

暂停收尾后可无新消息、同轮同 revision 继续。已投递输入即使被压缩也从原 Checkpoint 恢复。`queued` 输入若原 ID 缺失且已有摘要，返回 409 `continue_context_unavailable`。定点重发用 `edited_from_message_id` 定位最新轮当前 revision 的用户 Cell，保留前序输入，换新消息 ID 并升 revision。压缩后无法确定真实前缀时，在停跑或改写前返回 409 `edit_context_unavailable`。失败用 `retry`，等待回答用 `resume`。

## 断流后从哪里接续

先用 `session_snapshot` 替换状态，完整处理一帧后才保存游标。`stream_end` 结束该轮，会话流继续。503 按 `Retry-After` 可取消地重试，缺省从 2 秒指数退避至 30 秒。心跳每 15 秒一次，45 秒无字节则带游标重连。410 清游标重取快照。切换会话或身份时取消旧流和计时器，丢弃迟到结果。

[仓库记录《本次只读 DARPA API、Pydantic 模型、公开事件与 Redis 快照测试》](git://darpa_backend/2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6) · [仓库记录《开发机暂停前的 AI4SS 前端，核对共享客户端、类型、控制器、Research 创建与已有 HTTP/SSE 测试》](git://datgs-frontend/a1ace36e5c60a8603dfe821bbae3a194bbfbba56)

延伸阅读　[AI4SS 10月前端部署与验收历史](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md) · [AI4SS 10月31日集成与续验记录](/semantic/entities/projects/datgs/ai4ss/acceptance-2026-10-31.md) · [AI4SS 开发进展与历史入口](/semantic/entities/projects/datgs/ai4ss-development-plan.md)

[《AI4SS 前端接口复用与 mock 开发约定》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/ai4ss-frontend-contract.md)
