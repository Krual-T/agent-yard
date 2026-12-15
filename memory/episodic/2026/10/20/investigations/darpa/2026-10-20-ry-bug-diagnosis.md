---
type: Investigation
title: DARPA 文件搜索失败与 Skill 状态文案重复
description: "2026-10-20 会话边界 Prompt 与 Skill 文案修复已合入远端 main；首次搜索目录初始化已修复并在开发环境生效，后端 PR #36 待审阅"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:15+08:00"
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
  - id: backend-skill-label-fix
    resource: command://ssh/fayu-dev-tsk/git/darpa_backend/44cff99b
    author: process:codex
  - id: frontend-skill-label-fix
    resource: command://ssh/fayu-dev-tsk/git/darpa_fullstack/060fa9b1
    author: process:codex
  - id: session-context-prompt-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/34
    author: process:codex
  - id: frontend-skill-label-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/13
    author: process:codex
  - id: backend-skill-label-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/35
    author: process:codex
  - id: feishu-pr-delivery
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=49
    author: process:codex
  - id: owner-pr-merge-request
    resource: conversation://codex/01a15822-2efe-7820-9e11-e56bccff6c67
    author: human:tang-shaokun
  - id: workspace-search-init-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/36
    author: process:codex
  - id: workspace-search-init-integration
    resource: command://ssh/fayu-dev-tsk/git/darpa_backend/2a5611f9
    author: process:codex
  - id: workspace-search-init-delivery
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=50
    author: process:codex
---

# DARPA 文件搜索失败与 Skill 状态文案重复

2026 年 10 月 20 日，汤少坤要求定位揭熔阳在「ARPA & TW & US」群反馈的两个问题，并指出 Agent 缺少对独立会话文件与历史隔离的认识。根据真实轨迹、源码与测试环境目录完成定位后，修复了 Skill 阅读文案，并在独立工作树修改会话边界 Prompt。两项均已合入开发机 `develop`，开发服务已更新并通过健康检查；三个 PR 的链接与说明已私发本人飞书，随后按本人要求合入各自远端 `main`。首次搜索目录初始化也已修复并在开发环境生效，独立后端 PR #36 待审阅，链接与说明已私发本人飞书。本轮未发布测试机。

## 会话与版本

- 应用：`benchmarking/default`；环境：`test`。
- Thread：`425c948f-79b6-4aa7-9815-fbcf99819cdd`；首次请求为北京时间 2026-10-20 00:48:45。
- 用户首条消息：“比较几个项目的研究目标、技术路线和验证方式”。
- 初次定位时，测试环境后端运行 `/root/.darpa-deploy/releases/darpa-backend/d37c5e1503e3-20261019T0850Z`，发布源码为 `d37c5e1503e3f8619b336d84cfc9aabe7a605765`；前端发布源码为 `1249476d4076ea40b72f648699383b4f480b3f5b`，版本入口见[测试部署记录](/semantic/entities/projects/darpa/test-deployment-preflight.md)。
- 初次定位时的开发机查阅位置为 `/home/tsk/projects/darpa_fullstack`，fullstack `develop@f9066402`，backend `develop@ba936aaf`。比较发布提交与当时的开发分支，本文涉及的 `glob.py`、`sandbox_runtime.py`、`sandbox_paths.py`、`read.py`、`skill_access.py` 和前端 `tool-presenter.ts` 均无差异。

## 问题一：环境边界与搜索失败

### 模型生成了没有上下文依据的历史项目选项

实际模型请求包含当前用户问题、时间、工作目录及系统规则，当前 Thread 此前没有候选项目。第一轮 `ask_user_question` 仍提供“就上一轮讨论的项目”，说明为“如您在之前的对话中已提过候选项目，请确认沿用”。用户随后选择该项及“调研答复”，工具 observation `3b378514daf8f4c6` 保存了回答。

实际 Prompt 只在“所处环境”中说明“你与用户不共享内部工作区”；环境消息仅给出时间与 `/任务资料/工作区`。其中没有明确说明顶层会话之间的文件隔离、其他会话历史不可读取，也没有提供检索其他会话历史的工具。角色 Prompt 的“结合用户消息、历史上下文和已有材料理解需求”没有限定历史范围。

本人随后提供仍显示“沿用此前讨论的项目”的截图，并询问是否由 Skill 导致。补查当前源码：“科技项目发现与对标分析”和“调研分析”Skill 只要求按信息缺口澄清，没有此选项模板；`ask_user_question` 接收模型生成的选项，只要求每题 2–4 项，没有要求提供第三项“沿用”。源码支持将主要缺口定位在环境边界与“历史上下文”的范围说明；追加截图尚未取得对应 Trace，不能据此断言该次生成实际读取了哪些 Skill。

源码中，`AgentSessionThread.resolve_sandbox_id()` 默认返回当前 Thread ID；会话文件按该标识定位。模型可以使用当前会话已注入的消息。这里缺少的是对其他独立会话文件和历史的访问能力，不能扩大为完全没有当前会话历史。

对应入口均在开发机后端 `/home/tsk/projects/darpa_fullstack/darpa_backend/`：

- `app/modules/agent/harness/prompts/shared/zh/working_with_user.md:3`：环境说明。
- `app/modules/agent/harness/runtime_context/context_factory.py:206`：环境消息只渲染时间与工作目录。
- `app/modules/agent/applications/benchmarking/assistants/main/prompts/zh.md:25`：理解需求与澄清。
- `app/modules/agent/sessions/repositories/agent_session_thread_repository.py:37`：顶层会话的 Sandbox 标识。

### 会话边界 Prompt 修复与验证

汤少坤确认修改方案，并要求使用独立工作树，与 Skill 文案 PR 同时推进。后端提交 `c595d99e` 在上述两个 Prompt 的原有语义位置修改：

- 共享环境说明以独立会话为边界，工作区互相隔离，可以使用当前会话提供的消息、文件和工具结果，无法直接访问其他独立会话的历史和工作区。
- 对标助手从当前实际可见的材料理解需求，需要选择已有项目时列出实际出现的项目名称，缺少信息时询问项目名称或技术方向。

共享规则由 general、benchmarking 和内置研究、写作、数据分析角色使用；边界针对其他独立的用户会话，同一任务内已经提供的历史和共享工作区继续可用。Skill 正文没有重复增加这条规则。

提交与推送门禁分别通过 88 项相关测试和 48 项治理检查。五次真实模型调用使用正式 Prompt、Skill 清单及工具定义：面对原始模糊请求时识别到没有项目名称；已有 FRANC、OPTIMA 时按名称检索；提到其他会话时明确工作区不互通。进一步要求先选择项目时，无项目信息的输入得到“提供名称或技术方向”的澄清，已有候选的输入准确得到 FRANC、OPTIMA、IP2 三个选项，均未出现没有依据的“沿用此前项目”。

这些采样只观察首次非 Skill 工具调用或澄清选项，没有执行完整检索、用户选择后的恢复或跨会话文件访问，不能保证所有模型输出。证据已保存至开发机主后端 `/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/session-context-delivery/`，包含探针、五个案例及模型和门禁日志；项目记录为后端 `docs/experience/benchmarking-application.md`。

独立 [Prompt PR #34](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/34) 以 `main` 为目标，只包含两个 Prompt、Changelog 和实施记录。开发分支合入提交为 `a92ee597`。

### 三次搜索均因工作区目录尚不存在而失败

Trace `f145b9328add69c79cb7805fd8c375d1` 中三次 `glob` 均使用合法的 `pattern="**/*"`，返回 `success=false`：

| 北京时间 | path 参数 | 返回错误 | observation |
| --- | --- | --- | --- |
| 00:49:25.628 | 省略，使用默认工作目录 | `Directory not found: .` | `59f0fb71b91000be` |
| 00:49:27.140 | `/任务资料/工作区` | `Directory not found: /任务资料/工作区` | `e7ede7495b372784` |
| 00:49:28.457 | `/任务资料` | `Directory not found: /任务资料` | `0673f2832f3b1b60` |

三个参数通过现有路径解析都会指向该 Sandbox 的 `workspace` 目录。`glob.py:132` 构造路径，`glob.py:144` 直接调用 `host_base.is_dir()`；目录不存在就立即返回失败。修复前，`build_runtime_sandbox_paths()` 与 `SandboxPaths.__init__()` 只构造路径对象，没有创建目录。

工作区采用按需创建：`sandbox_pool.py` 在创建或恢复容器时调用 `ensure_layout()`，`write.py:120` 在写入文件时创建父目录。新 Thread 创建流程没有统一初始化标准目录，无附件时直接跳过附件绑定。本次开始阶段只有澄清与文件搜索，未触发这些目录创建入口，因此首次 `glob` 已经遇到缺失目录。排查时，测试环境 `/root/.darpa-deploy/shared/runtime/sandboxes/425c948f-79b6-4aa7-9815-fbcf99819cdd` 仍不存在。

搜索失败发生在宿主机目录检查阶段，没有进入文件遍历。空目录的成功搜索应返回 `success=true, matches=[], total=0`；本次返回的是目录缺失错误。模型随后把失败解释成“工作区也没有相关文件”，这一说法也超过了工具结果能够证明的范围。

### 首次搜索初始化修复与验证

汤少坤确认开始修改后，在开发机独立工作树完成后端提交 `b869dfe6`。生产代码只修改 `app/modules/agent/harness/sandbox_runtime.py`：`build_runtime_sandbox_paths()` 构造路径对象后调用已有 `ensure_layout()`，创建当前会话的 `uploads`、`workspace` 和 `outputs` 标准目录，再返回路径对象。新会话直接调用 Glob/Grep 时，可以成功搜索空目录；重复初始化保留已有文件，用户指定的缺失子目录和真实权限错误继续返回失败。

新增 17 项真实文件系统回归，覆盖两种工具、默认路径及标准目录别名、重复初始化保留文件、缺失子目录和目录权限。修改生产代码前，新增测试复现首次 Glob 失败；修复后全部通过。提交与推送门禁分别通过 717 项业务测试和 48 项治理检查，5 项 external 测试按项目规则排除。

2026-10-20 16:18 创建[后端 PR #36](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/36)，目标为 `main`，来源分支为 `user/tangshaokun/20261020_fix_workspace_search_init`，状态为 `UNDER_REVIEW`。PR 只包含生产入口、回归测试和行为登记三个文件。

开发分支在此期间新增 SSE 性能测试工具提交 `738bf369`，在任务工作树保留该提交后完成集成，最终版本的 17 项搜索回归再次通过。开发机主后端 `develop` 已快进至 `2a5611f9`，包含本次修复和该性能测试提交。缺陷复现、定向回归、提交门禁、推送门禁与集成回归日志保存在 `/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/workspace-search-init-delivery/`。

## 问题二：“已阅读 浏览”由前后端重复添加动作

真实 `read` 记录显示已成功读取 Skill 文件，例如 observation `b1423b1e1ae126f4` 读取“调研分析”的 `SKILL.md`，`101d6c044cde6b76` 读取“科技项目发现与对标分析”的 `reference/project-discovery.md`，两者均为 `success=true`。

修复前的公开展示生成路径如下：

1. 后端 `app/modules/agent/harness/presentation/skill_access.py:46` 的 `format_skill_browse_summary()` 返回完整短语 `浏览“科技项目发现与对标分析”技能`。
2. 后端 `app/modules/agent/harness/tools/read.py:37` 的 `_read_input_to_public()` 将该短语放入公开 `file_path` 字段，替代内部 Skill 路径。
3. 前端 `/home/tsk/projects/darpa_fullstack/frontend/components/agent-chat/tool-presenter.ts:85` 的 `fileParts()` 识别 Skill 摘要后，原样返回完整短语。
4. 同文件 `FilePresenter.getSummary()`（139 行）仍调用通用动作包装；`ReadPresenter`（149 行）指定动词“阅读”，`action()`（122 行）在成功状态加上“已”，最终拼成 `已阅读 浏览“科技项目发现与对标分析”技能`。

问题位于 Skill 完整动作摘要与文件对象展示之间的衔接：同一行被后端和前端分别添加了动作词。

### 修复与验证

2026-10-20，汤少坤明确当前无人使用，不需要为本次文案修改保留旧会话格式兼容。后端提交 `44cff99b` 修改 `format_skill_browse_summary()`，只返回 `“技能名称”技能` 或 `技能`，并同步公开字段筛选与相关工具的缺省文案。

前端提交 `060fa9b1` 直接使用后端提供的技能名称，按工具添加动作词。阅读显示为 `已阅读 “科技项目发现与对标分析”技能`；Bash、Glob、Grep 的 Skill 访问由前端添加“浏览”。前端的字符串裁剪和旧格式识别均已移除，Skill 摘要继续归入准备操作。

- 现有前端工具展示与分组测试共 28 项通过，覆盖命名与未命名 Skill，以及阅读、写入、修改、Bash、Glob 和 Grep 的动作与分组；修改文件的 ESLint 检查通过。
- 后端提交与最终推送门禁均通过，711 项业务测试通过、5 项 external 测试按规则排除，行为追溯及测试治理检查通过。最终推送成功，日志保存在开发机主后端 `.test-impact/skill-label-pr-push-keepalive.log`。
- 前端完成 TypeScript 检查与 Next.js 生产构建。前后端修复提交均已合入各自的 `develop`。
- [前端 PR #13](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/13) 与[后端 PR #35](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/35) 已合入各自远端 `main` 并互相引用，来源分支均为 `user/tangshaokun/20261020_fix_skill_action_label`，需要配套发布。会话边界采用独立后端 PR #34。

## 交付与开发环境

2026-10-20 14:28，开发机前端为 `develop@1c07a884`，后端为 `develop@a92ee597`，包含上述三项修复提交。后端通过 `./service/backend-start.sh` 更新，API、业务 worker、维护 worker 和调度器均已就绪；`app.sh status` 显示就绪，子进程 10 个。前端 `/login`（7000）、后端 `/docs` 和 `/openapi.json`（7006）均返回 HTTP 200。

共享 `sandbox-squid-proxy` 为 `healthy`，配置挂载使用主目录 `/home/tsk/projects/darpa_fullstack/darpa_backend/docker/sandbox/squid.conf`。业务测试在独立工作树运行，避免占用主服务目录的 `.tmp/app.pid`；工作树回收检查包括共享容器的挂载来源。

任务目录 `/home/tsk/projects/worktrees/darpa/pr-skill-action-label/` 与 `/home/tsk/projects/worktrees/darpa/session-context-boundary/` 的嵌套工作树均已回收。回收前确认提交已进入开发分支、没有未交付内容或进程和容器占用；任务分支、提交及必要验证日志均保留。回收后两个仓库的工作树列表均只剩开发机主工作区。

2026-10-20 15:10–15:11，按汤少坤要求，将三个 PR 合入各自远端 `main`。合并前 Codeup 冲突与合并条件检查均通过；后端 #34 使用快进合并，#35 和前端 #13 保留合并提交。合并结果如下：

| PR | 合并提交 |
| --- | --- |
| 前端 #13 | `ab435d12833a16524a8546c98361499cf8eb5308` |
| 后端 #35 | `8e4ea59e16e7e171a43d6ad775d050fb952a5ca9` |
| 后端 #34 | `c595d99eb8e3a3418da793972f07a99be3058592` |

三个 PR 均返回 `MERGED`。该次合并没有部署测试机；开发机当时已运行这些修复，因此未重复构建或重启。首次搜索目录初始化随后通过独立后端 PR #36 修复，实施与验证见上文。

2026-10-20 14:34，通过 `work-report` 的 Jarvis bot 私发汤少坤本人，发送三个 PR 链接、改动说明、验证范围和未完成事项，并读取消息确认内容。消息 ID 为 `om_x100b6244f90370a0b093a5dcb273cfc`，见[飞书交付消息](https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=49)。

2026-10-20 16:25，首次搜索初始化修复合入开发分支后，等待另一项任务的前端构建结束，并确认没有运行中的 Agent、评测、待处理操作和 Taskiq 队列积压，通过 `./service/backend-start.sh` 更新开发后端。后端运行版本为 `develop@2a5611f9`，主 PID 为 `1308452`，API、业务 worker、维护 worker 和调度器全部就绪；前端 `/login`、后端 `/docs` 和 `/openapi.json` 均返回 HTTP 200。此时前端为其他任务更新后的 `develop@a47915ac`。共享 Squid 为 `healthy`，配置挂载仍指向主后端目录。

2026-10-20 16:27，通过同一 Jarvis bot 向本人发送 PR #36 链接、修复范围、测试结果和开发环境状态，并读取消息确认内容。消息 ID 为 `om_x100b624613500ca4b0e9f6b0f5a2138`，见[首次搜索修复交付消息](https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=50)。PR #36 尚未合入远端 `main`，本轮未推送 `develop`、未发布测试机。

本轮 `workspace-search-init` 的后端及外层工作树已按内外顺序回收，任务目录也已移除。回收前确认没有未交付源码、运行进程或容器挂载占用；任务分支、提交和主目录中的验证日志均保留。
