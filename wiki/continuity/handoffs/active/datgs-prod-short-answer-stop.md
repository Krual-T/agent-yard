---
type: Continuity Handoff
title: DATGS 生产问答残句被标为完成
description: 恢复生产残句证据及 PR 824 收窄范围：只调整 default 与 quick-insight，保留显式子模型及其他体系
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
  - id: developer-model-switch
    resource: command://ssh/fayu-dev-tsk/2026-09-28-bailian-agent-models
    author: system:jarvis
---

# DATGS 生产问答残句被标为完成

## 当前状态

汤少坤要求排查生产 thread `28dddc43-7a39-4b8a-b35e-4d8dd0a943de` 用户问答后中断，并查看已在生产服务器执行的 Codex 排查进度。远端 Codex 于 2026-09-28 15:31（北京时间）完成第二轮只读调查。当前客户端的线程工具无法读取该生产宿主，改经 SSH 读取指定会话的 rollout；没有向该会话发送指令。本次亦独立查询生产数据库、Langfuse trace 和收尾代码，未修改生产代码、数据或服务。

远端第一轮把历史两次 `cancelled` 当成目标问题；用户补充截图后已纠正。历史取消不解释此次残句问题。

## 开发机模型切换（2026-09-28）

汤少坤最初要求所有主子 Agent 切换百炼，随后明确纠正范围并回答两项澄清：**只改非 VIP 的 `default` 和 `quick-insight` 主入口为百炼 Pro，只在这两个体系内将 `inherit` 子角色改用百炼 Flash；显式模型及其他所有入口保持原配置。** 学术、审验、写作、VIP、AI4SS、政研和调查体系均不在切换范围。两套目标百炼模型保留 `disable_content_safety: true`，未改生产部署。

- 开发机 `fayu-dev-tsk:/home/tsk/projects/datgs-backend` 已 fetch 并从 `16796d0d` 快进 40 个提交到 `origin/develop` 的 `9241e5ff`，工作分支后来按用户要求调用开发机 `generate-pr` Skill，重命名为 `user/tangshaokun/20260928_refactor_bailian_agent_models`。原有 `server/algoragservice/rag_sdk.py` 未提交修改后来按用户明确要求撤销，恢复为 HEAD。
- `default` 和 `quick-insight` 主模型为 `dashscope/deepseek-v4-pro`；default 的研究、综合、写作和评审四个继承型角色使用百炼 Flash，数据分析与绘图继续使用 `zhipu/glm-5.3-flash`。quick-insight 没有静态子角色。目标两入口的动态创建/恢复使用 Flash，其他入口动态子角色仍继承父模型。客户端测试确认两套百炼模型发送 input/output disable 请求头，不声称已验证供应商端审核效果。
- 所有子角色定义及其他领域主定义已恢复到基线 `9241e5ff`。为避免共享 default 角色影响 AI4SS，`AssistantDefinition.inherited_subagent_model` 默认 `None`，仅 default/quick-insight 声明百炼 Flash，两个 VIP 子类显式清除该默认值；`AssistantManager.resolve_inherited_subagent_model` 在实际装配时解析，静态 inherit 和动态创建/恢复共用。最终生产差异只涉及 base、manager、general 和 dynamic 四个文件，连同文档和测试共 11 个文件。
- 收窄后的定向回归 148 passed；源码 Ruff E9/F/I 通过；提交门禁治理测试 67 passed、快速回归 1517 passed。覆盖 15 主入口、静态/嵌套及动态路由、中英文普通/VIP、共享角色交错装配隔离和显式 GLM 保留。没有发送真实模型调用或验证生成质量。
- 用户随后授权修复上游四处测试规范：`tests/unit/agent_sessions/test_workspace_presentation_preview.py` 的三个测试补齐 GWT；移除错误文案精确断言，保留 HTTP 503 并验证失败后临时 PDF 清理。目标测试 3 passed，规范门禁通过。完整回归又暴露 `test_spawn_agent_workflow_item_injection.py` 的动态恢复用例依赖其他测试初始化模型供应商；在公开模型客户端边界补入 fake 后，该文件独立运行 9 passed。
- **范围修正已追加提交并推送：`0adfd722 fix(agent): 将百炼模型切换限定为通用非 VIP 入口`。** 原提交 `39c5db0b` 保留历史，最终相对 `9241e5ff` 的净差异为 11 文件。[PR #824](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/824) 的标题和摘要改为「【Refactor】调整默认助手与快速洞察的百炼模型路由」，目标仍为 `develop`，尚未合并或部署。PR 描述不提无关的 RAG 回退。
- 提交与推送门禁均完整执行。范围修正的推送门禁使用 `quality_gate.py push --base 39c5db0bb11a1618f37b721d2af3b66164d297eb --workers 1`：治理 67、快速回归 1517、API 187、核心集成 41，共 1812 项通过；核心集成按原门禁策略排除 209 项。仅当前 Git 命令使用临时 hook 副本添加 `--workers 1`，未跳过检查或修改仓库 hook；清除临时 hooksPath 的环境传播，避免影响治理测试创建的子仓库。
- 此前四 worker 门禁反复出现测试进程异常退出，并曾导致 SSH 无响应；现场内存约 28/30 GB、load average 43.12。确切进程退出原因未证实。该开发机运行后续回归优先使用已有门禁的 `--workers 1`，不要在资源紧张时重复启动并发全量测试。
- 未重启开发服务、未部署生产，不能声称线上残句故障已修复。DATGS Wiki 的 `wiki/maintenance/merge-cursor.yaml` 仍停在 `3549a41d`（9 月 8 日），已按仓库要求提醒用户运行 `$maintain-datgs-wiki`，没有擅自更新独立 Wiki。

开发机原有 `server/algoragservice/rag_sdk.py` 未提交差异为：`parse_pdf_with_mineru` 的默认 `max_wait_seconds` 从 520 秒改为 104400 秒（29 小时），并增加等待期限、轮询间隔必须大于零的校验。`server/review/pdf_parser.py` 调用时未覆盖等待期限，会直接受影响。用户了解差异后明确要求撤销，已恢复 HEAD 的 520 秒默认值并移除新增校验，确认该文件相对 HEAD 无差异；撤销前备份留在开发机 `/tmp/datgs-serial-hooks.NDFcSO/rag_sdk.before-revert.py`，属于临时恢复材料，不纳入提交。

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
