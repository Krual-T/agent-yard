---
type: Continuity Handoff
title: DATGS 生产问答残句被标为完成
description: 恢复 2026-09-28 生产问答异常短答的现场证据、远端 Codex 结论及尚未证实的上游原因
tags: [continuity, work, datgs, production, agent-runtime]
status: draft
generated:
  by: lifekernel-continuity/1
  at: 2026-09-28T15:33:19+08:00
sources:
  - id: prod-readonly-investigation
    resource: command://ssh/datgs-backend-prod/2026-09-28-short-answer-stop
    author: system:jarvis
  - id: remote-codex-investigation
    resource: codex://threads/01a0e6e3-d625-70f2-893b-99e518ba6d9c
    author: system:codex
---

# DATGS 生产问答残句被标为完成

## 当前状态

汤少坤要求排查生产 thread `28dddc43-7a39-4b8a-b35e-4d8dd0a943de` 用户问答后中断，并查看已在生产服务器执行的 Codex 排查进度。远端 Codex 于 2026-09-28 15:31（北京时间）完成第二轮只读调查。当前客户端的线程工具无法读取该生产宿主，改经 SSH 读取指定会话的 rollout；没有向该会话发送指令。本次亦独立查询生产数据库、Langfuse trace 和收尾代码，未修改生产代码、数据或服务。

远端第一轮把历史两次 `cancelled` 当成目标问题；用户补充截图后已纠正。历史取消不解释此次残句问题。

## 已核对证据

以下时间均为 2026-09-28 北京时间，来自 Langfuse trace 的最终 AIMessage 与数据库 `llm_usage_log`，三条均为 `deepseek/deepseek-flash`、`finish_reason=stop`、无工具调用、`error_class` 为空。

| 最后调用时间 | run_id | 输入 / 输出 token | 最终内容 | Langfuse trace |
| --- | --- | --- | --- | --- |
| 14:24:04 | `a49509b9-5999-45ec-86a9-329430571a91` | 355240 / 16 | `明确了：**建设必要性以"重要性紧迫性 + 现有缺口"为` | `3637c5b8032fdcce5c15d75b78e787b8` |
| 14:24:28 | `f811bea4-7e19-4d81-aa1c-bc603c58068e` | 357238 / 14 | `建设必要性已按"重要性紧迫性 + 现有缺口"主` | `547f512dd1810bb3343405dc44653c74` |
| 14:55:56 | `62d43cac-4fdf-4c71-a765-d0fe8497ebb9` | 398008 / 1 | `补` | `d6d9a0ad36f7d9d1393bdd2f8dad8e76` |

远端 Codex 查明：14:24:14 开始的那轮文件修改与复核已成功，最终交付说明残缺；14:55:29 开始的那轮仅完成搜索，未生成调研结论。两轮均落为 `completed`。Langfuse 保存的最终内容与残句一致，不支持前端单独丢字的解释。

独立代码核对：`/root/datgs-backend/server/agent_runtime/middleware/output_length_continuation.py` 只处理 `finish_reason=length`，`orchestrator.py` 仅为 `REVIEW_ASSISTANT_IDS` 装配此中间件。`server/agent_sessions/agent_session_run_coordinator.py` 在事件流正常结束后检查工具和业务阶段收尾，默认问答没有回答语义完整性判断，会按 `completed` 结束。因此可以确认异常短答没有被识别或恢复；不能将 `completed` 理解为用户需求已经完成。

## 判断边界与下一步

- 2026-09-28 后续按用户疑问核对供应商与安全参数：三次异常的现场日志均记录 `billing_model_key=deepseek/deepseek-flash`，默认 Assistant 也选择该键；生产 `configs/llm_providers.yaml` 将它映射到 `https://api.deepseek.com`，只配置 `extra_body.thinking.type=disabled`（关闭思考），未配置关闭内容安全。另一条 `dashscope/deepseek-v4.1-flash` 才指向百炼并声明 `disable_content_safety: true`。`server/llms/llm.py` 按键直接装配，仅在 provider 为 `dashscope` 时把该开关转为 `X-DashScope-DataInspection` 的 input/output disable 请求头。不能把百炼配置套用到本次官方接口调用，也不能仅凭请求头断言供应商所有安全机制实际关闭。
- [DeepSeek 官方接口文档](https://api-docs.deepseek.com/api/create-chat-completion/) 将内容过滤的结束原因定义为 `content_filter`；本次实际记录为 `stop`，缺少明确安全拦截证据。但接口层标志不能完全排除模型内部安全行为或上游异常，安全过滤仅保留为待验证假设。

- 已确认现象是模型接口结果异常提前结束并携带正常 `stop`，后端按正常终态收尾。没有证据证明是输出 token 上限、取消、服务崩溃或前端 SSE 丢字。
- 远端 Codex 推测长上下文提高异常概率，但本次尚未做受控复现。独立查询发现相邻轮次在 358966、393799、404848、416499 token 输入下均正常输出数百 token；更早 726095 token 输入也曾正常输出。当前配置声明上下文 1048576、输出上限 384000，仅凭上下文长度不能认定硬上限或因果关系。
- 下一步应保留上述请求与响应关联标识，在隔离环境比较相同输入、压缩上下文和替代模型，进一步定位供应商生成或适配层问题。若设计恢复，应区分合法短答与明显残句，限制恢复次数并避免重放已有写操作；这些只是候选方向，尚未实施、部署或验收。
- 直接获取第一条截图对应 trace 全部 observations 时，Langfuse API 报 81.60 MB 超过 80 MB 限制。可用时间窗口 trace list 读取最终输出，不应误把观测查询限制当作当时回答中断原因。

现场入口：SSH `datgs-backend-prod`；日志 `/root/datgs-backend/logs/2026-09-28/datgs_2026-09-28.log` 的 148901、154841 行；远端排查会话见来源链接。后续生产修改须另获明确授权。
