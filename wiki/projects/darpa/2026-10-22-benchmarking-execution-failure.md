---
type: Incident Diagnosis
title: DARPA 对标会话执行失败：步数预算与检查点快照类型
description: "2026-10-22 会话 91c1373f 在图执行第 500 步终止；大图片触发检查点快照类型丢失，主助手与绘图助手状态读取均失败；三份交付文件保留"
status: stable
generated:
  by: agent:jarvis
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
---

# DARPA 对标会话执行失败

2026-10-22 对本人提供的对标会话进行只读排查。目标是测试主机 `darpa-test`，后端运行目录为 `/root/.darpa-deploy/releases/darpa-backend/005bb5546e02-20261021T1533Z`，运行提交为 `005bb5546e02`。服务 active/running，主 PID 为 3263280，`NRestarts=0`。发布背景见[测试环境部署](test-deployment-preflight.md)。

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

`app/modules/agent/harness/middleware/step_budget.py:63` 每次模型调用加一，首次提醒阈值为 25%，对应第 125 次调用。LangGraph 的上限统计图执行步骤，模型、中间件和工具节点都会消耗步骤。该任务在账单累计 62 次模型调用时已到第 500 步，首次预算提醒尚未达到。

数据库中最新主检查点的 `metadata.step` 确认为 500，checkpoint ID 为 `1f1cd6c3-2bd7-6a2a-81f4-7802075ee486`。日志、检查点与配置三者一致。任务在报告和图形修订阶段被执行上限终止。

修正方向是明确模型调用预算和图执行上限各自的含义，确保提醒及最终回答在图执行上限之前有实际可用的步骤。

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

修正方向是保持 `_DeltaSnapshot` 的类型，并对这两条已受影响的检查点进行有范围的数据修复。现有状态读取仍失败，因此当前直接继续执行的恢复路径受到影响。

## 产物与排查边界

服务器目录 `/root/.darpa-deploy/shared/runtime/sandboxes/91c1373f-4cae-4bd4-b257-9d6fde0e57df/outputs/` 中保留：

| 文件 | 大小 |
| --- | ---: |
| `电池供电野外视觉监测终端_DARPA项目对标分析.md` | 86,114 字节 |
| `图/DARPA项目系统分层.png` | 800,069 字节 |
| `图/DARPA项目系统分层.drawio` | 17,052 字节 |

本次确认文件存在、工具写入记录及执行状态，未重新审阅报告内容质量或图形布局。浏览器连接不可用，证据来自 systemd 日志、生产源码、公开回合与 Cell 的数据库记录、只读检查点恢复及服务器文件元数据。

日志还存在 Langfuse 媒体上传的 DNS 错误；当前已核实的两个终止原因如上，媒体上传问题未展开独立诊断。

本次仅完成排查，未修改 DARPA 代码、业务数据或运行配置，未重启服务或恢复该任务。后续代码修复按开发约定在 `fayu-dev-tsk` 的任务工作树进行。
