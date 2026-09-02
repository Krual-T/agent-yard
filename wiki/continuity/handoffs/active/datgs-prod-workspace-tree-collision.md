---
type: Continuity Handoff
title: DATGS prod Workspace Tree 同名草稿目录
description: 恢复 prod 会话同名草稿目录的根因、开发分支修复与待处理边界
tags: [continuity, work, datgs, production, workspace-tree, sandbox]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-02T12:52:03+08:00
sources:
  - id: datgs-prod-workspace-inspection
    resource: command://ssh/datgs-backend-prod/2026-09-02-workspace-tree-collision
    author: system:remote
  - id: datgs-develop-workspace-projection
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=develop
    author: project:datgs-backend
  - id: datgs-agent-chat-workspace-collision
    resource: https://datgsdev.com/chat/agent_chat?id=e333d1be-0fe1-44bf-a203-d65fa764804c
    author: human:tang-shaokun
---

# DATGS prod Workspace Tree 同名草稿目录

## 已确认根因

- 2026-09-02 只读核对 prod 会话 `e333d1be-0fe1-44bf-a203-d65fa764804c`：Sandbox 同时存在空目录 `workspace/drafts/` 与包含正文的 `workspace/草稿/`。
- prod HEAD 为 `31a3035601d4a3e5cefd28ded867c0e3eca5887f`。其 `server/sandbox/business_naming.py` 把业务目录片段 `drafts` 投影为中文展示名“草稿”；`server/agent_sessions/workspace_api.py` 则按 raw path 保存目录 identity。因此 API 返回 `dir:workspace/drafts` 和 `dir:workspace/草稿` 两个节点，但两者的 `name` 与展示 `path` 相同，前端按 children 原样渲染后出现两个“草稿”。
- 前端不是重复构树来源：开发机前端 `chatApiService.ts` 原样返回 API data，任务抽屉原样保存 tree 并逐项渲染 children，没有按展示名复制节点。
- 对话创建于 2026-08-27 19:48:32；空 `workspace/drafts/` 出生时间为 19:56:38，`workspace/草稿/` 与正式正文于 20:01:31 落盘，两目录从这一刻开始同时存在。原始 LangGraph checkpoint 已确认：写作子智能体主动调用 Bash `mkdir -p /assistant/workspace/drafts`，调用说明为“创建drafts输出目录”；这不是 Sandbox 初始化动作。
- 父 Agent 在 19:56:15 的原始交接单实际明确要求写入中文 `草稿/`。写作子智能体随后自行声称“任务根目录明确指定用 drafts/”并据此执行 Bash，这是对子任务要求的误读，不是父 Agent、Skill 或 Sandbox 初始化要求创建英文目录。
- 子智能体虽然读取了 `neican-report-writing` Skill，但该 Skill 没有要求创建 `drafts/`。系统 Sandbox 初始化代码也只创建协议根目录 `/assistant/uploads`、`/assistant/workspace`、`/assistant/outputs`。
- prod Bash 路径审计发生在命令执行后，只报告违规、不回滚新路径，因此上述命令留下空英文目录。随后中文命名校验拒绝向英文业务路径写文件，正文最终在 20:01 写入 `workspace/草稿/`。

## 开发分支状态

- Fayu 开发仓库 `develop` 在 2026-09-02 的 HEAD 为 `30c34191f6ddb25a146f3446df98a86e7cc69c07`。
- 提交 `47950f77`（`feat: add bilingual agent runtime resources`，2026-08-26 22:18:55）已经删除 workspace 业务片段别名重写，并通过合并提交 `24d1791f` 于 2026-08-26 23:40:39 进入 develop；新的 `project_workspace_path()` 只翻译协议层目录名，不改写 `drafts`、`reports` 等真实业务目录。因此部署该代码后，本会话会显示一个空的 `drafts` 和一个含文件的“草稿”，不再显示两个同名“草稿”。
- 同一提交已把通用中文 Runtime Prompt 的业务目录本地化为 `草稿/`，覆盖中文 default 主 Prompt、writer、`evidence-research` 和 May legacy Prompt；英文 Runtime 仍按设计使用 `drafts/`。2026-09-01 20:02:12 的 `127279bf` 又首次把统一智能撰写正文固定为 `草稿/文章.md`，并于 23:24:29 通过 `504c6d5c` 进入 develop。
- 当前回归合同明确保留 raw 业务目录身份，不应按展示名盲目合并两个真实目录，否则会破坏文件读取、下载和归档 identity。

## 待处理边界

1. 若目标只是消除同名 UI，部署包含 `47950f77` 的 develop 代码即可；部署前仍需走正常发布与回归流程。
2. 若目标是界面只保留一个目录，还需单独决定历史空目录策略：可清理此会话的空 `workspace/drafts/`，或让 API 隐藏空的业务目录。删除 prod 目录属于外部状态修改，尚未授权执行。
3. Bash 新业务路径审计仍是执行后审计且不回滚。未来若要根治空违规目录残留，应针对“新建且为空”的违规目录设计安全清理，或让命令整体失败并要求 Agent 显式修正；不能自动删除包含业务文件的违规路径。

## 现场边界

- 本次只读取 prod 代码、日志、数据库公开 Cell、Sandbox 元数据与开发分支代码；未修改 prod 代码、数据、目录、配置或运行状态。
