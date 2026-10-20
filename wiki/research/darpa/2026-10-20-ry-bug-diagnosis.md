---
type: Investigation
title: DARPA 文件搜索失败与 Skill 状态文案重复
description: 2026-10-20 修复独立会话边界 Prompt 与 Skill 重复动作文案，分别推进 PR；首次搜索目录初始化仍待修复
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
---

# DARPA 文件搜索失败与 Skill 状态文案重复

2026 年 10 月 20 日，汤少坤要求定位揭熔阳在「ARPA & TW & US」群反馈的两个问题，并指出 Agent 缺少对独立会话文件与历史隔离的认识。根据真实轨迹、源码与测试环境目录完成定位后，修复了 Skill 阅读文案，并在独立工作树修改会话边界 Prompt。两项均已合入开发机 `develop`；Skill 文案已更新开发服务，Prompt 正等待服务更新。首次搜索目录初始化仍未修改，测试机尚未发布这次修复。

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

提交与推送门禁分别通过 88 项相关测试和 48 项治理检查。五次真实模型调用使用正式 Prompt、Skill 清单及工具定义：原始模糊请求识别到没有项目名称；已有 FRANC、OPTIMA 时按名称检索；提到其他会话时明确工作区不互通。进一步要求先选择项目时，无项目信息的输入得到“提供名称或技术方向”的澄清，已有候选的输入准确得到 FRANC、OPTIMA、IP2 三个选项，均未出现没有依据的“沿用此前项目”。

这些采样只观察首次非 Skill 工具调用或澄清选项，没有执行完整检索、用户选择后的恢复或跨会话文件访问，不能保证所有模型输出。证据保存在开发机任务工作树 `.test-impact/session-context-eval/`，项目记录为后端 `docs/experience/benchmarking-application.md`。

独立 [Prompt PR #34](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/34) 以 `main` 为目标，只包含两个 Prompt、Changelog 和实施记录。开发分支合入提交为 `a92ee597`。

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

2026-10-20，汤少坤明确当前无人使用，不需要为本次文案修改保留旧会话格式兼容。后端提交 `44cff99b` 修改 `format_skill_browse_summary()`，只返回 `“技能名称”技能` 或 `技能`，并同步公开字段筛选与相关工具的缺省文案。

前端提交 `060fa9b1` 直接使用后端提供的技能名称，按工具添加动作词。阅读显示为 `已阅读 “科技项目发现与对标分析”技能`；Bash、Glob、Grep 的 Skill 访问由前端添加“浏览”。前端的字符串裁剪和旧格式识别均已移除，Skill 摘要继续归入准备操作。

- 现有前端工具展示与分组测试共 28 项通过，覆盖命名与未命名 Skill，以及阅读、写入、修改、Bash、Glob 和 Grep 的动作与分组；修改文件的 ESLint 检查通过。
- 后端提交门禁通过，711 项业务测试通过、5 项 external 测试未执行，行为追溯及测试治理检查通过。业务回归耗时约 24 分 32 秒，日志保存在开发机后端 `.test-impact/skill-label-backend-44cff99b.log`。
- 前后端均在 `fayu-dev-tsk` 的任务分支 `dev/skill-read-label` 完成提交，并快进合入各自的 `develop`。开发前端完成生产构建和 TypeScript 检查，前后端通过统一入口重新启动；运行源码分别为 `060fa9b1` 与 `44cff99b`。
- 开发机 `http://127.0.0.1:7000/login`、`http://127.0.0.1:7006/docs` 和 `/openapi.json` 均返回 HTTP 200，后端进程状态正常。
- 门禁执行期间，共享 `sandbox-squid-proxy` 的配置挂载指向任务工作树；回收时确认配置内容一致，已通过主工作区 Compose 重新创建代理，挂载恢复为主工作区路径，健康状态为 `healthy`。后续工作树回收仍需检查共享容器的挂载来源。
- 前端分支已推送并创建 [Skill 文案 PR #13](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/13)。后端独立工作树的推送门禁已通过 711 项测试，但推送进程随后以 141 退出，远端分支没有创建；已加 SSH 保活设置重新推送，仍在执行门禁。
- Skill 文案采用前后端配套 PR；会话边界采用独立后端 PR。测试机尚未发布，首次搜索目录初始化仍需单独修复。
