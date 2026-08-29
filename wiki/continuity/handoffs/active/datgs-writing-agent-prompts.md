---
type: Continuity Handoff
title: DATGS 写作 Assistant 统一 Agent Runtime 重构
description: 恢复写作 Assistant 统一会话架构、阶段中间件、中文 Workspace、正文 checkpoint 与当前验证状态
tags: [continuity, work, datgs, writing-agent, agent-runtime]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-25T20:59:25+08:00
sources:
  - id: datgs-write-unified-runtime
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=feat/write-v6-20260818
    author: project:datgs-backend
  - id: writing-agent-unified-runtime-conversation
    resource: conversation://lifekernel/2026-08-28-writing-agent-unified-runtime
    author: human:tang-shaokun
---

# DATGS 写作 Assistant 统一 Agent Runtime 重构

## 已确认目标

- `/chat/write` 的后端会话逻辑与普通 Assistant 一致，统一经过 `AgentSessionService → AgentSessionRunCoordinator → AgentRuntimeOrchestrator → Public Cell/SSE`。
- 写作差异只由 `WriteWorkflowMiddleware → WriteStagePolicyResolver → WriteStagePolicy` 装配；通用 Runtime 不判断写作阶段。
- 一条用户消息对应一个 Agent Turn。自动阶段在同一 Turn 连续推进；等待确认时任意输入都恢复当前中断，只有显式取消后才能创建新 Turn。
- 主智能体持有 `write_complete_stage`，服务端决定下一阶段；子智能体只写约定 Workspace 文件并自然返回。
- `AssistantDefinition` 只表达静态能力上限，不增加 `runtime_extension_ids`；编排点直接按顶层 `assistant_id == "write"` 装配写作中间件，当前阶段由中间件每次从数据库权威状态重新解析，再从既有 Bundle 投影 Prompt、工具和子智能体视图。
- 写作主智能体和子智能体的工具上限按语义组组成稳定有序元组；阶段策略必须同时受 Definition ceiling、角色 ceiling 和当前阶段 grant 约束。
- Prompt、固定 Workspace 文件名和正式产物只维护中文版本；写作主智能体与子智能体均不装配 Bash。
- 本次只改后端，不改前端。

## 当前架构

阶段链为：

```text
写作意图整理
→ 等待用户确认该次写作意图提交
→ 宏观调研
→ 研究方案编制
→ 等待用户确认该次研究方案提交
→ 深度调研
→ 证据评估
→ 写作蓝图
→ 正文写作
→ 正文审验
→ 完成
```

确认不再是可运行的独立阶段，也没有独立确认工具。`write_complete_stage` 在写作意图和研究方案阶段提交产物后，根据来源阶段条件中断；`current_stage` 和 generation 在确认前保持来源值，`workflow_state=waiting_for_input`，`stage_state.pending_confirmation` 保存与产物 hash 绑定的 receipt。普通阶段仍由同一工具直接推进。

通用 `InterruptAdapterRegistry` 统一负责中断值、公开投影、恢复校验、取消消息和恢复前副作用。确认副作用在恢复 ToolNode 前以 receipt/hash/CAS 应用；随后 LangGraph 重放原 `write_complete_stage` 时，Runtime 只对 checkpoint 已验证的原 `tool_name/tool_call_id` 精确放行，并按 `source_stage/source_generation` 标记旧 ToolMessage，不能误算成下一阶段的提交结果。同答案重试幂等，不同答案、过期 generation 或产物 hash 变化均冲突。

写作中间件位于 `server/agent_runtime/middleware/write_workflow.py`。阶段策略在每次模型和工具调用前重新读取 `write_task.current_stage/generation`，用 Jinja2 `StrictUndefined` 渲染动态阶段 Prompt，并从一次解析出的 Bundle 投影当前阶段可见的工具和子智能体；工具执行前再按最新状态硬校验工具、子智能体、Workspace 路径、并发和阶段提交。深度调研由主智能体派发协调智能体，协调智能体再并发派发资料智能体；资料智能体分别写独立分片和校验结果，协调智能体写完成清单后返回主智能体。

## Workspace 与正文

公开文件：

```text
workspace/
├── 写作意图.json
├── 方向预研报告.md
├── 研究方案.md
├── 证据综合报告.md
├── 写作蓝图.md
├── 审读记录.md
└── 报告正文.md
```

永久隐藏：

```text
workspace/内部/
├── 调研分片/
├── 校验/
├── 暂存/
└── 清单/
```

公开 Workspace Tree 只返回逻辑 ID、中文标题和内容类型，不返回真实路径、宿主机路径或内部目录。Agent 只能写隐藏正文候选；公开 `报告正文.md` 始终由数据库当前 Head checkpoint 投影。

正文领域收敛为三张表：

- `write_task`：任务、Thread 绑定、阶段、CAS generation、确认哈希和当前 Head；
- `write_article_checkpoint`：正文身份、血缘、来源、幂等键，以及当前 checkpoint 的批注和批注改稿状态；
- `write_article_blob`：按 SHA-256 内容寻址的 Markdown Blob。

只有正式正文产生 checkpoint。Agent 初稿、Agent 修订、用户整体编辑、批注合成和历史恢复共用正文提交语义；相同正文为 no-op，过期 generation 或 Head 返回冲突，恢复旧版复用 Blob。

## 已实施状态

- 开发机仓库：`fayu-dev-tsk:/home/tsk/projects/datgs-backend`。
- 后续 DATGS 实施和验证直接在该远程开发机工作，不再通过本地 `/tmp` 镜像中转；LifeKernel 本地只维护 continuity 记录。
- 分支：`feat/write-v6-20260818`；实施前远端尖端为 `ac8ad724a705287b75f4ff1bfa8d1087ec921a3c`。
- 2026-08-29 为便于共同审阅 diff，已将本地 5 个未推送提交以 mixed reset 撤回到 `ac8ad724a705287b75f4ff1bfa8d1087ec921a3c`；分支 HEAD 现与远端一致，实施代码和测试完整保留为未暂存工作区改动。
- 被撤回的提交依次为 `39d3c48d`、`e7762a59`、`2d3c9c2b`、`c53396c2`、`448e94f2`，仍可通过 reflog 恢复。
- 开发机原有未提交删除 `server/agent_runtime/backends/__init__.py` 原样保留，并与本轮展开后的 diff 共存；审阅时不要误归入本次重构。
- 2026-08-29 已完成 Definition/Runtime 解耦与确认链收口：删除 `runtime_extension_ids`、`runtime_extensions.py`、`AssistantRuntimeStrategy`、`runtime_adapter.py`、Turn Admission 和 Write Service Registry 等过渡封装；旧确认工具/确认阶段也已删除。写作 Main/Subagent 只在各自编排点按顶层 `assistant_id == "write"` 装配 `server/agent_runtime/middleware/write_workflow.py`。
- 阶段策略不再接受 `runtime_policy.write_stage_policy_provider` 或静态 `write_stage_policy` 覆盖；生产路径在每次模型调用和工具调用时直接读取三表中的任务阶段。单元测试通过直接注入 fake resolver 隔离数据库，不再伪造运行时合同。
- `write_complete_stage` 自身负责阶段提交、按阶段决定是否中断，以及确认恢复前的 receipt/hash/CAS 副作用；批注改稿工具也直接调用写作领域函数，不经过应用级 Service Registry。
- 原 `domain_models.py`、`domain_contracts.py`、`domain_service.py` 已分别收敛为 `server/db/models/write_model.py`、`server/write/schemas.py`、`server/write/article_service.py`；三张写作表已进入主 `Base.metadata`，由主 Alembic 和统一测试清理链直接管理。
- 阶段能力采用具名语义元组和有序并集；主智能体、协调智能体、资料智能体及其他写作子智能体各自有静态 ceiling，当前策略再按阶段收窄。主模型与协调子智能体只看到当前阶段可派发的子智能体视图，不再看到完整目录。
- `write_complete_stage` 统一提交阶段并在写作意图、研究方案提交后条件中断。Cancel 后保留 pending receipt；下一 Turn 只能读取待确认产物并重新呈现同一 receipt，不能改写文件或派发子智能体。
- 已修复真实恢复缺口：确认副作用推进数据库后，旧 `write_complete_stage` 的 ToolNode 重放会绕过新阶段预校验，先按原 tool call 查回 completion receipt；相同确认重试也不再依赖确认后可能变化的 Workspace 文件。

验证结果：

- 2026-08-29 当前收敛后的核心组合回归：`70 passed`，覆盖 Main/Subagent 编排装配、阶段中间件、阶段工具、批注改稿、Turn 状态、三表领域、迁移 drift 和数据库清理；
- 写作统一领域真实 PostgreSQL 回归单独运行：`20 passed`；
- Definition、阶段策略、中间件与能力上限相关单元组合：`36 passed`；
- 主 Alembic 迁移、schema drift 和 downgrade 回归：`9 passed`；
- 所有本轮核心 Python 文件通过 `compileall`、Ruff `E9/F/I` 和 `git diff --check`；全仓过渡抽象搜索只剩测试对 `bundle` 不含 `runtime_strategy` 的反向断言。
- 更大范围单元回归为 `608 passed, 9 failed`；失败来自既有缺失内参脚本 4 项、DeepSeek 价格基线 3 项、`publish_artifact` 测试缺 `runtime_language` 1 项，以及 Starlette 版本没有 `HTTP_422_UNPROCESSABLE_CONTENT` 1 项，本轮未修改这些无关基线。

## 迁移边界与下一步

当前只完成 Expand/Cutover：旧 `write_task` 改名保留为 `legacy_write_task`，新任务只写三表，不回填旧任务。旧 27 张写作业务表和遗留协调器仍保留，防止在尚未完成部署期验证前进行不可逆 Contract。

远程开发数据库当前的 `alembic_version` 仍是已撤回且当前代码不存在的 `20260826_0004`，库内也没有新三表或 `legacy_write_task`。Fresh PostgreSQL 的迁移、drift 和 downgrade 测试均通过，但该开发库不能直接 `upgrade` 或盲目 `stamp`；需要另行决定重建，或先在包含旧 revision 的代码上安全迁移。

后续 Contract 需要在新链路上线稳定后单独实施：

1. 确认真实 `/chat/write` 长任务、确认恢复、取消、深调并发、正文修订和批注改稿运行稳定；
2. 确认现有导出和正文投影没有遗留消费者；
3. 新增 Contract Alembic，删除旧 27 张业务表和 `legacy_write_task`；
4. 删除旧写作专用协调器、后台任务装配、遗留工具注册与旧生命周期接口；
5. 保持前端改造作为独立任务，不混入本次后端提交。
