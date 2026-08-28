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
- Prompt、固定 Workspace 文件名和正式产物只维护中文版本；写作主智能体与子智能体均不装配 Bash。
- 本次只改后端，不改前端。

## 当前架构

阶段链为：

```text
写作意图整理
→ 写作意图确认
→ 宏观调研
→ 研究方案编制
→ 研究方案确认
→ 深度调研
→ 证据评估
→ 写作蓝图
→ 正文写作
→ 正文审验
→ 完成
```

意图确认复用 `ask_user_question`，研究方案确认使用 `write_request_plan_confirmation`。通用 `InterruptAdapterRegistry` 统一负责中断值、公开投影、恢复校验、取消消息和恢复前副作用。确认恢复前阶段可能已推进，因此 Runtime 只对 checkpoint 已验证的原 `tool_name/tool_call_id` 精确放行重放，不按工具名扩大权限。

阶段策略在每次模型和工具调用前重新读取 `write_task.current_stage/generation`，动态注入 Prompt 并硬校验工具、子智能体、Workspace 路径、并发和阶段提交。深度调研由主智能体派发协调智能体，协调智能体再并发派发资料智能体；资料智能体分别写独立分片和校验结果，协调智能体写完成清单后返回主智能体。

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
- 分支：`feat/write-v6-20260818`；实施前远端尖端为 `ac8ad724a705287b75f4ff1bfa8d1087ec921a3c`。
- 开发机当前本地提交：
  - `39d3c48d refactor(write): unify writing assistant on agent runtime`
  - `e7762a59 test(write): cover unified runtime and article domain`
  - `2d3c9c2b fix(write): close unified runtime integration regressions`
  - `c53396c2 test(write): configure article projection in integration tests`
  - `448e94f2 fix(write): align task thread foreign key metadata`
- 未推送远端。
- 开发机原有未提交删除 `server/agent_runtime/backends/__init__.py` 原样保留，未进入上述提交。

验证结果：

- 关键写作 Runtime、准入、中断与 Workspace 单元测试：`50 passed`；
- 新三表、正文、批注、Turn 准入、中断冲突和 Workspace API 真实 PostgreSQL/Redis 回归：`23 passed`；
- 主 Alembic 迁移、schema drift 和 downgrade 回归：`9 passed`；
- 所有改动 Python 文件通过 `compileall` 与 Ruff `E9/F/I`，新增测试通过 DATGS 测试审计，`git diff --check` 通过；
- 更大范围单元回归只有既有环境或基线失败：缺 Pandoc 1 项，以及 DeepSeek 价格、缺失内参脚本和 `publish_artifact` 测试配置共 8 项；这些在干净基线可复现，与本次改动无关。

## 迁移边界与下一步

当前只完成 Expand/Cutover：旧 `write_task` 改名保留为 `legacy_write_task`，新任务只写三表，不回填旧任务。旧 27 张写作业务表和遗留协调器仍保留，防止在尚未完成部署期验证前进行不可逆 Contract。

后续 Contract 需要在新链路上线稳定后单独实施：

1. 确认真实 `/chat/write` 长任务、确认恢复、取消、深调并发、正文修订和批注改稿运行稳定；
2. 确认现有导出和正文投影没有遗留消费者；
3. 新增 Contract Alembic，删除旧 27 张业务表和 `legacy_write_task`；
4. 删除旧写作专用协调器、后台任务装配、遗留工具注册与旧生命周期接口；
5. 保持前端改造作为独立任务，不混入本次后端提交。
