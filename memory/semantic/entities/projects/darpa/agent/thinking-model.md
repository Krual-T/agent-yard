---
type: Note
title: "DARPA Agent 模型配置与思考展示"
description: "模型调整已补入开发机 develop 并完成后端更新；写作用 Pro max，绘图用 GLM low，其余业务角色用 Flash max"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:20:18+08:00"
sources:
  - id: owner-proposed-model-routing-20261020
    resource: conversation://codex/01a15884-9023-7c52-8b81-81ba768260cd
    author: human:tang-shaokun
  - id: deepseek-thinking-parameters-20261020
    resource: https://api-docs.deepseek.com/zh-cn/guides/thinking_mode/
    author: organization:deepseek
  - id: deepseek-vision-parameters-20261020
    resource: https://api-docs.deepseek.com/zh-cn/guides/vision/
    author: organization:deepseek
  - id: deepseek-multimodal-tool-messages-20261020
    resource: https://api-docs.deepseek.com/api/create-chat-completion/
    author: organization:deepseek
  - id: agent-model-routing-implementation-20261020
    resource: git://darpa_backend/9d01f7ae
    author: project:darpa
  - id: agent-model-routing-pr-37
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/37
    author: project:darpa
  - id: agent-model-develop-audit-20261021
    resource: command://ssh/fayu-dev-tsk/2026-10-21-agent-model-develop-audit
    author: agent:jarvis
  - id: owner-pr-workflow-clarification-20261021
    resource: conversation://codex/01a15d6e-1c0f-73c2-83fc-146806fdaa73
    author: human:tang-shaokun
  - id: agent-model-develop-integration-20261021
    resource: /episodic/2026/10/21/investigations/darpa/2026-10-21-pr-develop-integration.md
    author: process:codex
  - id: glm-flash-reasoning-parameters-20261020
    resource: https://huggingface.co/zai-org/GLM-5.3-Flash/blob/main/README.md
    author: organization:zai
  - id: agent-model-inventory-20261020
    resource: command://ssh/fayu-dev-tsk/2026-10-20-agent-model-inventory
    author: agent:jarvis
  - id: agent-model-catalog-20261020
    resource: git://darpa_backend/2a5611f9/app/core/model_configs/agent_models.yaml
    author: project:darpa
  - id: diagram-model-change-20261013
    resource: git://darpa_backend/291eaa63/app/modules/agent/harness/assistants/builtin/diagram_designer/definition.py
    author: project:darpa
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA Agent 模型配置与思考展示

## 已确认的实施配置（2026-10-20）

汤少坤要求：写作使用 DeepSeek V4 Pro 思考模式，其余业务角色除绘图外使用 DeepSeek Flash 思考模式，强度为 `max`；绘图使用 GLM-5.3-Flash。本人在审阅配置表时进一步要求调研、平行对话、综合分析、审验也使用 `view_image`，绘图强度采用 `low` 或 `medium`，标题生成改用关闭思考的 DeepSeek Flash。随后明确授权开始修改、提交 PR，并将链接发送到本人飞书。[本人要求](conversation://codex/01a15884-9023-7c52-8b81-81ba768260cd)

Jarvis 从本人给出的绘图强度选项中选择 `low`：GLM-5.3-Flash 官方列明的档位为 `low`、`high`、`max`。本人本轮的“绘画标题”按上文讨论的会话标题生成理解。实施配置如下：

| Agent 范围 | 模型 | 思考强度 | 看图工具 |
| --- | --- | --- | --- |
| 通用、对标镜鉴、人物顾问三个主助手 | DeepSeek Flash，开启思考 | `max` | `view_image` |
| 内置调研、综合分析、数据分析、审验四个子助手 | DeepSeek Flash，开启思考 | `max` | `view_image` |
| 通用与对标镜鉴两个应用调研子助手 | DeepSeek Flash，开启思考 | `max` | `view_image` |
| 内置写作及对标镜鉴写作两个子助手 | DeepSeek V4 Pro，开启思考 | `max` | `image_reader` |
| 绘图子助手 | GLM-5.3-Flash，开启思考 | `low` | `view_image` |

`view_image` 由所属 Agent 的模型直接看图。写作角色继续使用 `image_reader`，该工具调用 GLM-5.3-Flash `low`。会话标题生成与网页提取均使用关闭思考的 DeepSeek Flash。上下文整理沿用所属 Agent 的模型及强度，因此绘图为 GLM-5.3-Flash `low`，其余 Agent 为对应 DeepSeek 模型的 `max`。

[DeepSeek 思考文档](https://api-docs.deepseek.com/zh-cn/guides/thinking_mode/)与 [GLM-5.3-Flash 官方模型说明](https://huggingface.co/zai-org/GLM-5.3-Flash/blob/main/README.md)均列明支持 `reasoning_effort=max`。实际请求显式发送思考开关与强度；GLM 配置使用已有的 `ReasoningChatOpenAI` 保留供应商返回的思考。

DeepSeek Flash 支持 `view_image` 工具消息中的图片。[Chat Completions API](https://api-docs.deepseek.com/api/create-chat-completion/)明确列出多模态 tool content。当前锁定的 `langchain-deepseek 1.1.1` 会把工具内容块序列化为普通 JSON 字符串；本次在请求编码时恢复含 `image_url` 的内容块数组，保留调用 ID、文字、图片顺序和原始历史消息。真实 API 已验证直接传递工具图片及 checkpoint 续接。

最初实现使用开发机工作树 `/home/tsk/projects/worktrees/darpa/agent-model-thinking/darpa_fullstack/darpa_backend` 的 `dev/agent-model-thinking`，提交为 `9d01f7ae`，基于中央 `main@8e4ea59e`。[PR #37](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/37) 于 2026-10-20 20:10（北京时间）合入 `main`，合并提交为 `0e957890`；2026-10-21 的[PR 核查](/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-merge-audit.md)确认远程主线包含这一结果。PR 链接与配置说明已发送到本人飞书。

2026-10-21 17:38，模型调整已补齐到开发机 `develop@e4e89838`，并通过既有 service 入口完成后端更新。主 PID 为 `1067282`，API 与全部 worker 就绪，前端登录、后端文档和 OpenAPI 入口均返回 200。最终版本保留图片内容块直接传递、draw.io 预览及 Skill 初始化修复，角色配置与上表一致。当天 15:50 核查时发现的 develop 同步缺口已经处理；其他部署实例未核实。整合范围、验证结果和日志位置见[本次执行记录](/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-develop-integration.md)。

本人确认既有流程：开发完成先合入 `develop`，提 PR 时按 `generate-pr` 使用 `user/tangshaokun/{YYYYMMDD}_{change_kind}_{short_topic}` 命名，再推送并用 `yx` 创建 PR。开发规则和开发机 `.agents/skills/fayu-team/generate-pr/SKILL.md` 支持这一流程；`develop` 作为基础分支保留，提 PR 的功能分支按要求改名或创建。本轮已完成开发分支整合，并按本人授权关闭三条命名不合规的开放 PR、改名推送其来源分支，详情见上述执行记录。[本人核对](conversation://codex/01a15d6e-1c0f-73c2-83fc-146806fdaa73) [开发协作规则](git://lifekernel/be48e26e6e905d2317c4d4f7e5f8f56a3059ab36/.agents/development.md)

提交与推送门禁均通过，每轮包含 48 项治理测试与 669 项业务回归。真实供应商测试另有 7 项通过：Flash / Pro 的流式与非流式两轮工具计算、Flash / GLM 的双图识别与 checkpoint 续接、Flash 非思考结构化标题生成。供应商可以省略某次调用的思考文本，测试比较实际接收到的思考与 checkpoint 保存内容，且检查工具结果、图片内容与用量。

测试失败报告曾将模型配置中的 API Key 输出到本会话工具日志；已调整测试数据输出方式，凭据未进入代码或 PR。已提醒本人轮换相关凭据，尚未确认轮换完成。

## 调整前的模型盘点（2026-10-20）

本次核查开发机 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop@2a5611f9`，覆盖角色定义、继承关系、模型目录和实际调用入口。后端工作区干净；运行管理进程使用该目录，启动日期为 10 月 20 日，本次相关模型配置和角色定义的最近提交为 10 月 18 日的 `ba936aaf`。本次没有发起新的模型请求，也未检查测试服务器部署。[核查来源](command://ssh/fayu-dev-tsk/2026-10-20-agent-model-inventory)

| 角色 | Assistant ID | 模型配置键 | 思考模式 |
| --- | --- | --- | --- |
| 通用主助手，界面名称“专业版” | `general/default` | `deepseek/deepseek-flash` | 关闭 |
| 对标镜鉴主助手，界面名称“专业版” | `benchmarking/default` | `deepseek/deepseek-v4-pro-thinking` | 开启，`high` |
| 平行对话人物顾问 | `persona/default` | `deepseek/deepseek-v4-pro` | 关闭 |
| 内置资料调研专家 | `builtin/researcher` | `deepseek/deepseek-v4-pro` | 关闭 |
| 内置综合分析专家 | `builtin/synthesizer` | `deepseek/deepseek-v4-pro` | 关闭 |
| 内置数据分析专家 | `builtin/data_analyst` | `deepseek/deepseek-v4-pro` | 关闭 |
| 内置写作专家 | `builtin/writer` | `deepseek/deepseek-v4-pro` | 关闭 |
| 内置审验专家 | `builtin/reviewer` | `deepseek/deepseek-v4-pro` | 关闭 |
| 内置绘图专家 | `builtin/diagram_designer` | `deepseek/deepseek-v4-pro` | 关闭 |
| 通用应用调研子助手 | `general/researcher` | 继承内置调研角色的 Pro 配置 | 关闭 |
| 对标镜鉴调研子助手 | `benchmarking/researcher` | 继承内置调研角色的 Pro 配置 | 关闭 |
| 对标镜鉴写作子助手 | `benchmarking/writer` | 继承内置写作角色的 Pro 配置 | 关闭 |

共 3 个主助手和 9 个子助手定义：1 个使用 Flash 普通模式，1 个使用 Pro high 思考模式，10 个使用 Pro 普通模式。应用专属子助手通过 Python 类继承取得内置角色的固定 `model_id`；当前均未设置 `model_id="inherit"`，因此对标主助手开启思考不会使其子助手一起开启。

DeepSeek 的三个配置均直连 `https://api.deepseek.com`。普通 Pro 配置发送 `model=deepseek-v4-pro`、`thinking.type=disabled`；思考配置发送同一模型名，附带 `thinking.type=enabled` 和 `reasoning_effort=high`。`deepseek-v4-pro-thinking` 是项目配置键。Flash 发送的模型名为 `deepseek-flash`，本次没有核查供应商对该名称的具体版本映射。依据为模型目录及 `harness/model_factory/llm.py`、`deepseek.py`。

主助手可委派范围：通用使用应用调研角色及其余五个内置角色；对标镜鉴使用应用调研、应用写作和内置综合分析；人物顾问使用内置调研角色。人物选择沿用同一个 `persona/default` 模型定义。

### 辅助模型调用

| 用途 | 当前模型与模式 | 源码入口 |
| --- | --- | --- |
| 会话标题生成 | `zhipu/glm-5.3-flash`，`reasoning_effort=low` | `sessions/thread_title.py:24` |
| 图片阅读 | `zhipu/glm-5.3-flash`，`reasoning_effort=low`；调用封装接入配置的 `deepseek/deepseek-flash` 备用模型 | `harness/tools/image_reader.py:24` |
| 网页文本按目标提取 | `deepseek/deepseek-flash`，关闭思考 | `harness/tools/web_reader.py:40` |
| 上下文整理 | 复用当前主助手或子助手的模型与模式 | `harness/orchestrator.py:676` |

上述源码路径均相对于后端 `app/modules/agent/`。GLM 的 `low` 是当前发送参数；配置未显式声明其 thinking 开关，本次不据此推断供应商内部行为。标题生成直接调用模型，没有接入图片阅读所使用的备用模型封装。模型目录中还有 GPT、Qwen、其他 GLM 和 DashScope 配置，它们未被当前这 12 个角色的 `model_id` 选用。

### 绘图模型历史与两个看图入口

2026-10-20，汤少坤提到自己记得看图与绘图此前都使用 GLM。重新核对 Git 历史确认：绘图角色原配置为 `llm_provider="zhipu"`、`llm_name="glm-5.3-flash"`；10 月 13 日的 `291eaa63` 在统一角色包和模型 ID 时，将其改为 `model_id="deepseek/deepseek-v4-pro"`。[变更依据](git://darpa_backend/291eaa63/app/modules/agent/harness/assistants/builtin/diagram_designer/definition.py)

当前 `image_reader` 调用独立的 GLM-5.3-Flash，返回图片观察文字；`view_image` 把图片内容放入 `ToolMessage`，交给调用它的 Agent 自身模型。绘图角色配置了 `view_image`，未配置 `image_reader`，因此其图片自检沿用自身的 V4 Pro。绘图通过编写 `.drawio` XML 并调用 draw.io CLI 导出 PNG 完成。本次确认的是配置、工具链及历史变更，没有执行新的绘图或视觉能力验收。

## 思考回传与展示（2026-10-14）

截至 2026-10-14，对标镜鉴 `benchmarking/default` 已切换为 `deepseek/deepseek-v4-pro-thinking` 并部署；前端按本人要求默认不接收和展示思考内容，后端仍保存并向模型回传。

汤少坤报告 DeepSeek 在 LangChain 中出现 400，要求比较 `langchain-deepseek` 与所提供文章的自定义修复，并适配 DARPA Agent 展示层。代码核查发现，原公开投影只读取正文；既有回传只覆盖工具调用消息，没有覆盖带工具请求中的全部历史助手消息。

Jarvis 选择 `langchain-deepseek 1.1.1`，由库处理流式、非流式响应和 DeepSeek 消息格式，补充一个只负责回传全部助手 `reasoning_content` 的客户端子类。隔离实验确认单独使用该版本仍会丢失请求中的思考字段。公开消息增加独立思考字段与增量类型，复用现有 JSON payload、事件流和前端折叠组件；复制、下载使用正文，旧记录缺少字段时按空值读取。没有数据库迁移，也无法补回历史上已经丢失的思考文本。实现说明在后端 `docs/experience/deepseek-thinking.md`。

汤少坤随后明确要求前后端合入 `develop`、将对标镜鉴切换为思考模型并重启。`benchmarking/default` 当前使用 `deepseek/deepseek-v4-pro-thinking`。checkpoint 快照和增量写入完整保留 `additional_kwargs.reasoning_content` 字符串，包括超过默认 1 MiB 外置阈值的思考；普通附加大文本继续使用外置存储。新增真实 PostgreSQL 测试先复现字段变成引用对象，再验证修复后的完整文本恢复。最终增量门禁通过 44 项治理测试、324 项业务测试，排除 4 项 external。另用真实 DeepSeek API 验证旧普通模型答复可继续进入 thinking 工具调用，结果与思考字段均正确。

2026-10-14 21:05 左右，本地 `projects/fayu/benchmarking-work/darpa_fullstack` 和开发机 `/home/tsk/projects/darpa_fullstack` 的前后端 `develop` 已同步：前端 `d18676a`，后端 `1894d47`。开发机执行锁定依赖同步、`service/frontend-build.sh` 生产构建及 `service/run.sh` 重启完成。7000 前端登录页、7006 后端文档与 OpenAPI 均返回 200，运行 API 的消息 Schema 已含 `reasoning_content`；未执行浏览器交互验收。工作区干净，没有推送远程 Git，也没有执行正式业务数据库迁移。后端提交检查日志为隔离后端 `.test-impact/benchmark-thinking-commit.log`，发布日志为默认 fullstack 的 `service/.run/deepseek-frontend-build.log` 和 `service/.run/deepseek-restart.log`。

同日，汤少坤明确要求前端以一个参数控制思考过程显示，暂时固定为不显示，不增加控制按钮，并要求隐藏时丢弃前端的思考内容。`useAgentChat` 的 `showReasoning` 默认设为 `false`，同一个值传入 API 接收层和 `MessageList`。历史消息逐页去除 `reasoning_content` 后再汇总，SSE 完整消息去除该字段，纯思考增量不调用消息回调，不进入 React 状态更新；SSE 游标仍正常推进。正文、工具记录、结束状态与处理中提示继续更新；参数设为 `true` 可恢复思考接收和展示。后端思考保存与模型请求回传继续保留。

前端提交 `5833c13` 已同步到本地和开发机 `develop`，17 项 Agent 测试、TypeScript、改动文件 ESLint 与生产构建通过。开发机通过 `service/frontend-start.sh` 启动前端后，7000 登录页和7006 后端文档均返回200，既有后端进程正常；此次仅重启前端，检查时后端仓库 HEAD 为 `d584d30`。构建日志为 `service/.run/reasoning-filter-build.log`。

真实 DeepSeek 流式、非流式两轮工具调用及 checkpoint 恢复通过，真实 PostgreSQL／Redis 保存与回读通过；前端测试、类型检查、ESLint 与构建通过，未进行浏览器交互验收。实现细节与完整证据位于开发机后端 `docs/experience/deepseek-thinking.md`。历史提交号按[环境页](/semantic/entities/projects/darpa-dev-environment.md)的映射解释。
