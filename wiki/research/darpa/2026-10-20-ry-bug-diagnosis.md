---
type: Investigation
title: DARPA 文件搜索失败与 Skill 状态文案重复
description: 2026-10-20 定位会话边界说明缺失和首次搜索缺少工作区初始化；Skill 阅读文案重复已修复并更新开发环境，测试机尚未发布
status: stable
generated:
  by: process:codex
sources:
  - id: owner-diagnosis-request
    resource: conversation://codex/01a15718-aced-79b0-81d9-c80adb134e2d
    author: human:tang-shaokun
  - id: file-search-screenshot
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_fbf23f9b996b51de8b8b4b2e40ae9267&position=2856
    author: human:jie-rongyang
  - id: skill-label-screenshot
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_fbf23f9b996b51de8b8b4b2e40ae9267&position=2857
    author: human:jie-rongyang
  - id: langfuse-glob-trace
    resource: command://ssh/fayu-dev-tsk/langfuse/DARPA/f145b9328add69c79cb7805fd8c375d1
    author: system:langfuse
  - id: langfuse-read-trace
    resource: command://ssh/fayu-dev-tsk/langfuse/DARPA/7dd5ad7f8c081ec55da30a316eca6bee
    author: system:langfuse
  - id: source-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-20-ry-bug-source-inspection
    author: process:codex
  - id: skill-read-label-fix
    resource: command://ssh/fayu-dev-tsk/git/darpa_fullstack/e8a3b8d7
    author: process:codex
---

# DARPA 文件搜索失败与 Skill 状态文案重复

2026 年 10 月 20 日，汤少坤要求定位揭熔阳在「ARPA & TW & US」群反馈的两个问题，并指出 Agent 缺少对独立会话文件与历史隔离的认识。根据真实轨迹、源码与测试环境目录完成定位后，按汤少坤要求修复了 Skill 阅读文案，已合入开发机 `develop` 并更新开发前端。会话边界 Prompt 与首次搜索目录初始化尚未修改；测试机尚未发布这次修复。

## 会话与版本

- 应用：`benchmarking/default`；环境：`test`。
- Thread：`425c948f-79b6-4aa7-9815-fbcf99819cdd`；首次请求为北京时间 2026-10-20 00:48:45。
- 用户首条消息：“比较几个项目的研究目标、技术路线和验证方式”。
- 测试环境后端仍运行 `/root/.darpa-deploy/releases/darpa-backend/d37c5e1503e3-20261019T0850Z`，发布源码为 `d37c5e1503e3f8619b336d84cfc9aabe7a605765`；前端发布源码为 `1249476d4076ea40b72f648699383b4f480b3f5b`，版本入口见[测试部署记录](../../projects/darpa/test-deployment-preflight.md)。
- 初次定位时的开发机查阅位置为 `/home/tsk/projects/darpa_fullstack`，fullstack `develop@f9066402`，backend `develop@ba936aaf`。比较发布提交与当时的开发分支，本文涉及的 `glob.py`、`sandbox_runtime.py`、`sandbox_paths.py`、`read.py`、`skill_access.py` 和前端 `tool-presenter.ts` 均无差异。

## 问题一：环境边界与搜索失败

### 模型生成了没有上下文依据的历史项目选项

实际模型请求包含当前用户问题、时间、工作目录及系统规则，当前 Thread 此前没有候选项目。第一轮 `ask_user_question` 仍提供“就上一轮讨论的项目”，说明为“如您在之前的对话中已提过候选项目，请确认沿用”。用户随后选择该项及“调研答复”，工具 observation `3b378514daf8f4c6` 保存了回答。

实际 Prompt 只在“所处环境”中说明“你与用户不共享内部工作区”；环境消息仅给出时间与 `/任务资料/工作区`。其中没有明确说明顶层会话之间的文件隔离、其他会话历史不可读取，也没有提供检索其他会话历史的工具。角色 Prompt 的“结合用户消息、历史上下文和已有材料理解需求”没有限定历史范围。

源码中，`AgentSessionThread.resolve_sandbox_id()` 默认返回当前 Thread ID；会话文件按该标识定位。模型可以使用当前会话已注入的消息。这里缺少的是对其他独立会话文件和历史的访问能力，不能扩大为完全没有当前会话历史。

对应入口均在开发机后端 `/home/tsk/projects/darpa_fullstack/darpa_backend/`：

- `app/modules/agent/harness/prompts/shared/zh/working_with_user.md:3`：环境说明。
- `app/modules/agent/harness/runtime_context/context_factory.py:206`：环境消息只渲染时间与工作目录。
- `app/modules/agent/applications/benchmarking/assistants/main/prompts/zh.md:25`：理解需求与澄清。
- `app/modules/agent/sessions/repositories/agent_session_thread_repository.py:37`：顶层会话的 Sandbox 标识。

### 三次搜索均因工作区目录尚不存在而失败

Trace `f145b9328add69c79cb7805fd8c375d1` 中三次 `glob` 均使用合法的 `pattern="**/*"`，返回 `success=false`：

| 北京时间 | path 参数 | 返回错误 | observation |
| --- | --- | --- | --- |
| 00:49:25.628 | 省略，使用默认工作目录 | `Directory not found: .` | `59f0fb71b91000be` |
| 00:49:27.140 | `/任务资料/工作区` | `Directory not found: /任务资料/工作区` | `e7ede7495b372784` |
| 00:49:28.457 | `/任务资料` | `Directory not found: /任务资料` | `0673f2832f3b1b60` |

三个参数通过现有路径解析都会指向该 Sandbox 的 `workspace` 目录。`glob.py:132` 构造路径，`glob.py:144` 直接调用 `host_base.is_dir()`；目录不存在就立即返回失败。`build_runtime_sandbox_paths()` 与 `SandboxPaths.__init__()` 只构造路径对象，没有创建目录。

工作区采用按需创建：`sandbox_pool.py` 在创建或恢复容器时调用 `ensure_layout()`，`write.py:120` 在写入文件时创建父目录。新 Thread 创建流程没有统一初始化标准目录，无附件时直接跳过附件绑定。本次开始阶段只有澄清与文件搜索，未触发这些目录创建入口，因此首次 `glob` 已经遇到缺失目录。排查时，测试环境 `/root/.darpa-deploy/shared/runtime/sandboxes/425c948f-79b6-4aa7-9815-fbcf99819cdd` 仍不存在。

搜索失败发生在宿主机目录检查阶段，没有进入文件遍历。空目录的成功搜索应返回 `success=true, matches=[], total=0`；本次返回的是目录缺失错误。模型随后把失败解释成“工作区也没有相关文件”，这一说法也超过了工具结果能够证明的范围。

## 问题二：“已阅读 浏览”由前后端重复添加动作

真实 `read` 记录成功读取了 Skill 文件，例如 observation `b1423b1e1ae126f4` 读取“调研分析”的 `SKILL.md`，`101d6c044cde6b76` 读取“科技项目发现与对标分析”的 `reference/project-discovery.md`，两者均为 `success=true`。

修复前的公开展示生成路径如下：

1. 后端 `app/modules/agent/harness/presentation/skill_access.py:46` 的 `format_skill_browse_summary()` 返回完整短语 `浏览“科技项目发现与对标分析”技能`。
2. 后端 `app/modules/agent/harness/tools/read.py:37` 的 `_read_input_to_public()` 将该短语放入公开 `file_path` 字段，替代内部 Skill 路径。
3. 前端 `/home/tsk/projects/darpa_fullstack/frontend/components/agent-chat/tool-presenter.ts:85` 的 `fileParts()` 识别 Skill 摘要后，原样返回完整短语。
4. 同文件 `FilePresenter.getSummary()`（139 行）仍调用通用动作包装；`ReadPresenter`（149 行）指定动词“阅读”，`action()`（122 行）在成功状态加上“已”，最终拼成 `已阅读 浏览“科技项目发现与对标分析”技能`。

问题位于 Skill 完整动作摘要与文件对象展示之间的衔接：同一行被后端和前端分别添加了动作词。

### 修复与验证

2026-10-20，提交 `e8a3b8d7` 在前端 `fileParts()` 的 Skill 分支去除开头的“浏览”，成功读取显示为 `已阅读 “科技项目发现与对标分析”技能`。改动只有一行；历史记录也通过同一展示逻辑修正，Skill 识别、分组及 Bash/Glob 的独立动作展示保持原有语义。

- 现有工具展示与分组测试共 28 项通过，修改文件的 ESLint 检查通过；真实问题中的公开 Skill 名称经展示器生成，确认输出符合要求。
- 已在 `fayu-dev-tsk` 创建任务分支 `dev/skill-read-label`，提交后快进合入 fullstack `develop`。开发前端已完成生产构建、TypeScript 检查及重新启动，运行源码为 `e8a3b8d7`；后端仍为 `ba936aaf`。
- 开发机 `http://127.0.0.1:7000/login`、`http://127.0.0.1:7006/docs` 和 `/openapi.json` 均返回 HTTP 200，后端进程状态正常。
- 本次未推送中央远程，也未发布测试机。Prompt 修改入口为后端 `app/modules/agent/harness/prompts/shared/zh/working_with_user.md` 的“所处环境”段；搜索目录初始化仍需单独修复。
