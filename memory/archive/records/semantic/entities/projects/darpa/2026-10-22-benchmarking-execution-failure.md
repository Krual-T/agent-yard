---
type: Incident Diagnosis
title: DARPA 对标会话执行失败：步数预算与检查点快照类型
description: "后端 #47 与前端 #27 的检查点和执行恢复修复保留在 main；#48 随 #49 整批合并撤销，后续主题独立重提"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:14+08:00"
sources:
  - id: user-session
    resource: http://123.56.234.128:51888/simulator/blueteam/benchmarking?thread=91c1373f-4cae-4bd4-b257-9d6fde0e57df
  - id: diagnosis-conversation
    resource: conversation://codex/01a161dc-4acf-77f1-b772-913d94f639ba
    author: agent:jarvis
  - id: runtime-evidence
    resource: command://ssh/darpa-test/2026-10-22-benchmarking-91c1373f-readonly-diagnosis
    author: system:remote
  - id: graph-limit
    resource: https://docs.langchain.com/oss/python/langgraph/errors/GRAPH_RECURSION_LIMIT
    author: organization:langchain
  - id: repair-development
    resource: command://ssh/fayu-dev-tsk/darpa/checkpoint-budget-recovery/2026-10-22
    author: agent:jarvis
  - id: pr-scope-recovery
    resource: /archive/records/semantic/entities/projects/darpa/2026-10-22-pr-scope-recovery.md
    author: agent:jarvis
---

# DARPA 对标会话执行失败

2026-10-22 22:20，后端 #51、前端 #29 已撤销后来两次 develop 整批合并；本页的后端 #47、前端 #27 修复完整保留在 main。#48 登记的合并与后端 #49 相同，已经随该次撤销移除。独立重提的范围与固定提交见 [PR 整理记录](/archive/records/semantic/entities/projects/darpa/2026-10-22-pr-scope-recovery.md)；下文对 `9a47873b` 的兼容性检查对应撤销前的代码。

2026-10-22 对本人提供的对标会话进行只读排查。目标是测试主机 `darpa-test`，后端运行目录为 `/root/.darpa-deploy/releases/darpa-backend/005bb5546e02-20261021T1533Z`，运行提交为 `005bb5546e02`。服务 active/running，主 PID 为 3263280，`NRestarts=0`。发布背景见[测试环境部署](/semantic/entities/projects/darpa/test-deployment-preflight.md)。

## 会话及失败过程

主会话 `91c1373f-4cae-4bd4-b257-9d6fde0e57df`，标题为“野外视觉终端低功耗边缘AI技术立项研究”；Turn 为 `ea9c4562-2864-4357-9b6c-cc1c693310a5`，revision 为 1，业务 Run 为 `84b8cd3d-abad-4eb4-83d3-61aef6c87dea`。以下时间均为北京时间。

| 时间 | 已核实的事件 |
| --- | --- |
| 00:02:14 | 创建主会话及回合。 |
| 00:24:08 前 | 报告初稿已经写入；随后继续修改报告和检查分层图。 |
| 00:25:51 | 主助手向绘图助手发送图形修订要求。 |
| 00:26:41 | 主助手达到 LangGraph 第 500 步，抛出 `Recursion limit of 500 reached without hitting a stop condition`；主 Run 账单记录 62 次模型调用。 |
| 00:26:43 | 主助手错误收尾再次报错：`Message as a sequence must be (role string, template)`；主回合持久状态为 failed。 |
| 00:31:22 | 绘图助手已输出修订完成的交付摘要。 |
| 00:31:27 | 绘图助手仍因相同消息格式异常结束为 failed。 |

公开执行记录显示主助手已完成 22 次知识文档读取、6 次知识搜索、18 次通用读取、报告写入与四次修改，以及图形查看。最后一个失败工具单元为 `wait_agent`。三名调研助手的持久状态为 cancelled，绘图助手为 failed。记录不支持将这次任务描述为完全没有产出或已经确认的无限循环。

## 根因一：预算使用不同计数单位

运行版本的 `app/modules/agent/harness/orchestrator.py:758` 将 `max_iterations` 缺省为 `recursion_limit`；同文件 `:871` 和 `:914` 又把 `recursion_limit` 传给 LangGraph。对标主助手没有覆盖 `max_iterations`，默认值为 500。

`app/modules/agent/harness/middleware/step_budget.py:63` 每次模型调用加一，首次提醒阈值为 25%，对应第 125 次调用。LangGraph 的上限统计图执行步骤，模型、中间件和工具节点都会消耗步骤。该任务在账单累计 62 次模型调用时已到第 500 步，尚未达到首次预算提醒阈值。

数据库中最新主检查点的 `metadata.step` 确认为 500，checkpoint ID 为 `1f1cd6c3-2bd7-6a2a-81f4-7802075ee486`。日志、检查点与配置三者一致。任务在报告和图形修订阶段被执行上限终止。

2026-10-22 确定将两种预算独立配置：默认模型调用预算为 500 次，图执行上限为 10,000 步。计数范围见下方修复约定。

## 根因二：大图片处理丢失 DeltaChannel 快照类型

运行版本的 `app/modules/agent/harness/checkpointer.py:212` 将所有 tuple 递归处理；子项发生变化后，`:228` 使用 `tuple(filtered_items)` 重建。LangGraph 的 `_DeltaSnapshot` 是只有 `value` 字段的 NamedTuple，也进入这个分支。

两条会话均包含一份长度为 **1,056,998 字节**的 `content.1.image_url.url`。它超过检查点内联阈值 **1,048,576 字节**，被替换为可恢复的大负载引用，进而触发父级 tuple 重建。`_DeltaSnapshot` 的类型信息随之丢失。保存后再读取，快照基底成为只有一个元素的普通 list，元素本身才是完整消息列表。

使用生产依赖与真实检查点，以数据库只读连接调用 `aget_thread_state`，主助手和绘图助手均稳定复现同一异常。调用路径为 `aget_thread_state → graph.aget_state → achannels_from_checkpoint → DeltaChannel.replay_writes → _messages_delta_reducer → convert_to_messages`。错误发生在恢复既有消息时。

| 对象 | 主助手 | 绘图助手 |
| --- | --- | --- |
| Thread | `91c1373f-4cae-4bd4-b257-9d6fde0e57df` | `26b9f9cd-141b-5fb1-b773-524244a5e8e6` |
| 最新图步骤 | 500 | 272 |
| 异常基底 | `list[list[62 条消息]]` | `list[list[57 条消息]]` |
| 待重放增量 | 4 条 | 20 条 |
| 内存中恢复快照类型并重放 | 成功，66 条消息 | 成功，76 条消息 |

内存验证仅将已读取的异常基底恢复为 `_DeltaSnapshot`，再使用原生 DeltaChannel 重放真实增量；没有修改数据库。它验证了快照类型丢失是本次状态恢复错误的直接原因，尚不等于已完成整轮继续执行验证。

修复在保存时保留 `_DeltaSnapshot` 类型，并在读取已知异常包装时还原快照。读取兼容覆盖当前状态、检查点历史和 PostgreSQL 增量历史入口，直接复用原检查点。

## 产物与排查边界

服务器目录 `/root/.darpa-deploy/shared/runtime/sandboxes/91c1373f-4cae-4bd4-b257-9d6fde0e57df/outputs/` 中保留：

| 文件 | 大小 |
| --- | ---: |
| `电池供电野外视觉监测终端_DARPA项目对标分析.md` | 86,114 字节 |
| `图/DARPA项目系统分层.png` | 800,069 字节 |
| `图/DARPA项目系统分层.drawio` | 17,052 字节 |

本次确认文件存在、工具写入记录及执行状态，未重新审阅报告内容质量或图形布局。浏览器连接不可用，证据来自 systemd 日志、生产源码、公开回合与 Cell 的数据库记录、只读检查点恢复及服务器文件元数据。

日志还存在 Langfuse 媒体上传的 DNS 错误；当前已核实的两个终止原因如上，媒体上传问题未展开独立诊断。

诊断阶段仅做只读查询。随后在 `fayu-dev-tsk` 的任务工作树实现修复；test 尚未发布本次代码，原业务会话尚未点击继续执行。

## 修复实现与计数约定

开发使用 `/home/tsk/projects/worktrees/darpa/checkpoint-budget-recovery/darpa_fullstack`，前后端分别使用 `dev/checkpoint-budget-recovery` 分支。后端修复提交为 `23e3a133`，前端修复提交为 `2931d3eb`，均已合入开发机主工作区的 `develop`。

| 项目 | 确定的行为 |
| --- | --- |
| 模型调用预算 | 每个 Agent 的单次 Run 默认可进入模型节点 500 次；已有角色 `max_iterations` 覆盖继续有效，persona 保持原有 30 次。摘要模型和 SDK 内部重试不计入此计数。 |
| 图执行上限 | 单次图执行默认 10,000 步，继续支持 `AGENT_RECURSION_LIMIT` 覆盖。 |
| 计数生命周期 | 创建 Run 时创建独立中间件；继续执行和回答中断创建新 Run，模型调用重新计数。 |
| 超额处理 | 默认配置下的第 501 次模型调用在发出请求前失败；图上限、模型上限、超时和其他异常均进入明确的 failed 终态。 |
| 失败原因 | `agent_sessions_public_turn.status_message` 持久化公开原因，状态接口、历史与 SSE 同步返回；迁移为 `20261022_0060`。 |
| 前端恢复 | failed 与 cancelled 复用原「继续执行」按钮和 `/continue` 接口；原 Turn、revision、输入与已完成 checkpoint 保留，开始继续后清除上一段失败原因。 |
| 配置位置 | 模型默认预算为代码常量；图上限有 env 覆盖入口。test 环境文件及 systemd 直接环境均未设置相关覆盖值，无需修改 test env。 |

现有期限、版本、权限与并发保护继续生效；继续执行保持现有任务树恢复规则，子任务可按原流程重新分配。

## 开发验证与交付

后端提交门禁通过：2,018 passed、36 skipped、45 external deselected；治理自测 48 项通过，行为关联与测试规则检查通过。覆盖真实 PostgreSQL 的大图片快照、已知异常历史快照、后续增量恢复、失败原因持久化，以及图上限后从原进度继续。门禁日志保存在开发机主后端 `.test-impact/checkpoint-budget-recovery/checkpoint-budget-commit.log`。

前端真实 HTTP 的 14 个会话交互场景通过；整合最新 develop 后，35 项聊天组件测试与 `tsc --noEmit --incremental false` 通过。正式前端构建通过。

2026-10-22 在确认开发实例没有正在运行的 Agent、附件解析、知识库待办与队列消息后，执行开发数据库迁移 `20261022_0060`，通过 `./service/frontend-build.sh && ./service/run.sh` 更新开发服务。后端运行源码为 `23e3a133`，前端构建源码为 `9707470b`；核验时前端 develop 为 `fe928a23`，新增提交仅修改文档，`frontend/` 与 `service/` 没有差异。原有 `.vscode/settings.json` 未提交修改保留。

后端主 PID 为 4092102，前端 PID 为 4094205；`7000/login`、`7006/docs` 与 `7006/openapi.json` 均正常，OpenAPI 包含 `status_message`。开发环境读取到图上限 10,000、模型默认预算 500；这些运行状态仅代表本次验收时点。服务更新日志为主 fullstack 的 `service/.run/checkpoint-budget-service-update.log`。

修复已推送并创建前后端 PR，后端 PR #47、#48 均已合入 main。创建 PR 时尚未发布 test，未修改 test 的业务数据与 env，原失败业务会话尚未恢复执行；本次合并兼容性复查未重新查询部署或原业务会话状态。test 发布需同时包含前后端修复并执行新迁移，相关预算覆盖值无需调整。

## PR 交付与推送门禁

2026-10-22 本人要求提交 PR。前后端发布分支均为 `user/tangshaokun/20261022_fix_checkpoint_budget_recovery`，发布工作树使用开发机 `/home/tsk/projects/worktrees/darpa/checkpoint-budget-recovery-pr/darpa_fullstack`，后端为独立嵌套工作树。已推送并创建[后端 PR #47](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/47) 与[前端 PR #27](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/27)，目标均为 `main`，文案互相链接。发布顺序为后端及迁移 `20261022_0060`、前端。

| 仓库 | 来源提交 | main 起点 | 合并模拟 |
| --- | --- | --- | --- |
| 前端 fullstack | `2931d3eb4f8afe2c388a77b3803fecbd318d47be` | `9257791f5a89cc4351a26cec4d839449a21f1bc3` | 保留原修复提交，差异为 7 个文件；普通 merge 后的 `frontend/`、`service/` 与已验收开发版 `9707470b` 一致。 |
| 后端 | `23e3a133cca24c215b86be153db23a1d4f061e7d` | `005bb5546e0283a114b3c0aef0737ea67c2ddd23` | 普通 merge 后全部受跟踪文件与已验收提交 `23e3a133` 一致。 |

发布阶段未修改源码。新工作树首次由 uv 选择 Python 3.13，与开发验收使用的 Python 3.12 不一致；繁忙开发机上的三个 Taskiq 测试在 worker 完成启动前达到断言期限，该轮门禁已中止。统一到 Python 3.12 并限制数值库测试线程后，同一文件的六项真实进程测试全部通过。

随后正式 pre-push 在知识库集成测试阶段再次中断；现场确认开发机根文件系统没有可用空间，测试环境初始化和日志写入均受到影响。这两轮发布门禁均未计为通过，前述开发阶段的 2,018 项回归结果继续对应同一源提交。

已确认本任务测试进程退出，清理约 549 MiB 可重新生成的临时测试数据；源码、分支、提交与验证日志保留。测试容器退出后可用空间恢复到约 5 GB。共享 uv 缓存正在使用，未强制回收；旧 Docker 构建缓存仅完成只读核对。清理后，FAQ 导入与索引的七项真实 PostgreSQL、Elasticsearch 集成测试通过。发布材料、两轮中断日志和恢复复验日志保存在开发机主后端 `.test-impact/checkpoint-budget-recovery-pr/`。

20:57 本人要求重试时，开发机可用空间为 18 GB，原发布工作树已被清理；重新检出保留的来源分支，使用 Python 3.12 重试正常推送门禁。期间本人明确要求不执行没有必要的测试，授权自行判断跳过门禁，并要求重启开发服务。根据同一来源提交已有的完整后端回归和前端验收，停止重复测试，仅本次后端推送通过命令级 `core.hooksPath=/dev/null` 跳过重复门禁，持久配置仍为 `.githooks`；前端正常推送。

最新复跑中止时为 219 passed、1 failed、45 deselected。失败项 `test_agent_wait_outlives_redis_socket_timeout` 在 Redis 新连接握手时达到该测试设置的 1 秒 socket timeout；调用经过 `agent_control.wait_agent → redis_store.agent_cursors → Redis.on_connect_check_health`，上述路径和测试均未由本 PR 修改。该轮未计为通过，已有 2,018 项完整回归继续对应同一来源提交；失败与复用理由已写入后端 PR，日志保存为主后端 `.test-impact/checkpoint-budget-recovery-pr/push-backend-stopped-20261022.log`。

同一时间，资料加载性能任务通过统一入口完成共享开发实例的前端构建与前后端重启。本任务核实该次运行包含本次修复，未重复重启：前端源码 `21ce9dba124e21f06cc34ea3262ef841c95c94c7`，后端源码 `c3ad4809166db4eabdefd980ad6b7d5e3489b9b7`；后端主 PID 为 1176443，前端 PID 为 1177645。`7000/login`、`7006/docs` 返回 200，OpenAPI 存在 `status_message`。这些状态仅代表本次交付核验时点，服务更新日志为主后端 `.test-impact/data-loading-performance-20261022/service-update.log`。

交付前读回两份 PR 的来源、目标和状态，并重新读取远端 main 与来源分支，提交均与上表一致。确认测试进程及容器没有使用发布工作树后，先后回收后端与 fullstack 发布工作树，保留本地和远端分支、提交、PR 文案及全部验证日志；材料统一保存在主后端 `.test-impact/checkpoint-budget-recovery-pr/`。

2026-10-22 本人询问[后端 PR #48](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/48) 是否与本次修复冲突，并追问隐藏冲突。实时读取确认 #47 已于 21:39 合入 main，合并提交为 `882c9763ff144c9a78653866c5daa1983828073e`。初次检查的 #48 来源 `07b71c5cede364dbbd93a41e6aeb714b98c45a2b` 包含 #47 的 `23e3a133`，与当时 main 普通合并成功。继续审查时，#48 已合入 main，实际合并提交为 `9a47873bc6563dfd93505cbd6b84861daa2dc376`，父提交为 `882c9763` 和累计资料加载性能改动的 `d4fb0e85`。本次只读取 PR、源码和合并结果，未执行合并或部署。

以实际 main `9a47873b` 复核，没有发现 #47 与 #48 的语义冲突：检查点过滤与旧异常快照恢复、500 次默认模型节点调用、10,000 步默认图上限、执行协调器及失败原因模型均保留。`ContextCompactMiddleware` 的摘要调用继续独立计量，不占模型节点预算；只有摘要与容量校验成功才返回消息覆盖，失败和取消继续交由原有执行收尾处理。继续执行仍从检查点恢复并创建新 Run，重新创建预算中间件。新增批量历史查询仍将 `status_message` 返回到主助手和子助手的历史。上述结论来自固定源码、实际合并结果及已有回归和恢复验证记录，本轮未重复执行完整门禁。

#48 文案仍披露自身的验证限制：独立人物测试在强制提前压缩场景中观察到 Flash 摘要输出额度耗尽，人物长对话尚未完成全部验收。该失败会保留原上下文，经会话协调器进入 failed 并提供现有继续执行入口；重新执行会重试相同整理步骤，不能保证仅靠继续执行解决。此限制由人物与上下文整理任务继续处理，当前没有证据表明它由 #47 引起。
