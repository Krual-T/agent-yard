---
type: Research Note
title: Codex Yard 多供应商二级选模与 DeepSeek 接入调研
description: 优先复用 Codex 0.164 原生供应商切换；设置控制启停，二级菜单选模，保留订阅协调与升级约束
tags: [codex, codex-yard, deepseek, model-provider]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-17T23:43:52+08:00
sources:
  - id: owner-request
    resource: conversation://codex/01a1ea13-2dd2-7960-9dd6-9a985d1abc1b
    author: human:tang-shaokun
    title: 要求设置读取 config 供应商并控制启停、模型菜单分两级选模调档，随后询问能否省去网关
  - id: deepseek-codex
    resource: https://api-docs.deepseek.com/quick_start/agent_integrations/codex/
    author: project:deepseek
  - id: deepseek-responses
    resource: https://api-docs.deepseek.com/guides/responses_api/
    author: project:deepseek
  - id: openai-provider
    resource: https://learn.chatgpt.com/docs/config-file/config-advanced
    author: project:openai
  - id: openai-catalog
    resource: https://learn.chatgpt.com/docs/enterprise/roll-out-a-gateway
    author: project:openai
  - id: openai-app-server
    resource: https://learn.chatgpt.com/docs/app-server
    author: project:openai
  - id: local-protocol
    resource: command://local/2026-11-17-codex-0.164.0-generate-ts-provider-fields
    author: agent:jarvis
  - id: datgs-models-check
    resource: command://ssh/fayu-dev-tsk/2026-11-17-deepseek-models-authenticated-get
    author: agent:jarvis
  - id: provider-switch-single-client
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/provider-switch-20261117/result.json
    author: agent:jarvis
    title: 实际 CLI 0.164 与两个本地模拟供应商的同对话切换验证
  - id: provider-switch-multiple-clients
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/provider-switch-20261117/multiclient.json
    author: agent:jarvis
    title: 两客户端订阅释放、原对话跨供应商切换及切回的真实 CLI 验证
  - id: openai-sdk-provider-boundary
    resource: https://learn.chatgpt.com/docs/codex-sdk
    author: project:openai
---

# Codex Yard 多供应商二级选模与 DeepSeek 接入调研

2026-11-17，本人要求调研模型菜单接入 DeepSeek，Key 从开发机 DATGS 取得。界面要求为：Settings 读取 config 定义的 provider 并控制启用、禁用；模型菜单按 provider 分成两级，日常在菜单中选模型和档位，无需手动切换左下角供应商。讨论中曾考虑统一 Gate，本人随后询问二级菜单是否可以省去网关。Jarvis 在实际 CLI `0.164.0` 上完成隔离验证后，建议优先采用原生供应商切换。接入代码及线上配置尚待实施。

## 结论

建议采用 `Yard 编排选择 → Codex → 所选 provider`。Yard 读取供应商与模型目录，选择模型时自动带上供应商、模型和档位，由 Codex 使用相应上游连接配置。当前验证支持优先省去独立推理网关。

用户明确的界面要求：

- Settings 读取 config 中定义的 provider，提供各供应商的启用、禁用控制。
- 模型选择菜单第一级显示启用的 provider，第二级显示该 provider 的模型。
- 所选模型决定可用推理档位，切换模型后按其能力更新档位选项。

实现上应以 `provider + model` 作为模型选项的唯一身份。相同模型 ID 可以同时存在于不同供应商下；Yard 将选择映射到原始模型 ID 和对应 Codex provider。模型目录分组、供应商切换及各模型元数据加载均需接入现有宿主流程。

DeepSeek 上游使用官方原生 Responses API。[官方 Codex 接入指南](https://api-docs.deepseek.com/quick_start/agent_integrations/codex/)给出的基础地址为 `https://api.deepseek.com/`，协议为 `responses`，可复用现有 Codex 工具执行能力。

截至本次实查，DATGS 的 Key 通过 DeepSeek 官方 `GET /models` 鉴权，HTTP 状态为 200，可见模型如下：

| 模型 ID | 菜单显示名建议 | 官方目录中的定位与输入能力 |
| --- | --- | --- |
| `deepseek-v4-pro` | DeepSeek V4 Pro | 编码任务主选；官方目录输入为文本 |
| `deepseek-flash` | DeepSeek Flash | 较快的备选；支持文本和图片 |

两个 DeepSeek 模型可归入同一个 DeepSeek 二级菜单。两者官方 Codex 目录均声明最低 CLI 版本为 `0.164.0`，推理档位为 `low`、`high`、`max`。完整 Agent 任务效果需要接入后的实际任务验收。

## 当前环境与具体缺口

开发来源为本机 `Shaokun.Tang-ThinkPad` 的 LifeKernel `main`，Yard 模块在 `projects/codex-yard/`。运行所需 Codex CLI 实查为 `0.164.0`；页面使用固定资源 `26.1013.40934`。项目入口见 [Yard 记录](../../projects/agent-task-workbench.md)。

现有菜单通过 `model/list` 读取模型；Yard 在 [server.ts](../../../projects/codex-yard/src/native/server.ts) 转发该请求。既有[模型设置验收脚本](../../../projects/codex-yard/scripts/verify-model-settings.ts)显示，选择模型时保存 `model` 和 `model_reasoning_effort`。当前用户配置选中供应商 `OpenAI`，尚无 `deepseek` 定义。

从实际安装的 CLI 生成 TypeScript 协议后，确认：

- `ModelListParams` 包含 `cursor`、`limit`、`includeHidden`。
- `thread/start`、`thread/resume`、`thread/fork` 接受 `modelProvider`。
- `turn/start`、`thread/settings/update`、`turn/settings/update` 的生成定义均无 `modelProvider`。

最新 [OpenAI App Server 文档](https://learn.chatgpt.com/docs/app-server)已描述 `model/list.modelProvider`；实施时应以本机版本的实际协议为准。现有模型设置只保存模型与档位，接入时需保存完整模型身份，并按供应商读取目录及模型能力。

## 原生切换的隔离验证

使用实际 CLI `0.164.0` 和两个仅监听回环地址的模拟 Responses 供应商，验证对话 ID、历史回放及实际请求路由；实验使用临时配置和测试对话，结果见[单客户端](../../../projects/codex-yard/.local/provider-switch-20261117/result.json)与[多客户端](../../../projects/codex-yard/.local/provider-switch-20261117/multiclient.json)。

- 已加载的对话调用 `thread/resume` 并传入另一 `modelProvider`，返回并继续使用原供应商。
- 单客户端先调用 `thread/unsubscribe`，再以另一 `modelProvider` 和模型恢复，原对话 ID 保留，请求到达新供应商并包含之前的用户历史；档位参数也到达上游。
- 两个客户端同时订阅时，仅释放一个客户端仍沿用原供应商。全部客户端释放订阅后，可以在原对话切到另一供应商，再切回，四次请求均保留初始历史。

因此当前版本的实现需在对话空闲时协调订阅释放与恢复。多客户端、共享后端和运行中任务的切换处理是实际实现边界。以上验证覆盖模拟供应商的协议与路由；真实 DeepSeek 工具循环及界面行为仍需接入验收。

[OpenAI SDK 文档](https://learn.chatgpt.com/docs/codex-sdk)明确指出，CLI `0.166.0` 及以后应使用对话保存的 provider 恢复，跨 provider 需要 `thread_fork` 延续历史。这是升级时需要重新设计或验收的边界，当前 `0.164.0` 的同 ID 切换结果按版本限定。

## 配置与密钥

config 中保留现有 provider 定义，并新增 DeepSeek。以下片段描述 Codex 使用的 DeepSeek 连接方式：

```toml
[model_providers.deepseek]
name = "DeepSeek"
base_url = "https://api.deepseek.com/"
wire_api = "responses"
env_key = "DEEPSEEK_API_KEY"
```

Settings 由后端读取配置中的供应商定义，并控制哪些供应商进入可选目录；浏览器接收供应商、模型和启用状态等展示信息。选模操作自动选择相应 Codex provider，左下角供应商入口无需手动操作。DeepSeek Key 通过 Codex 后端的受保护环境变量提供。后端已经运行时，还需确认环境变量的加载入口与生效方式。启停状态的保存位置以及禁用对进行中请求的行为留待实施设计确定。

Key 位于 `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend/.env` 的 `DEEPSEEK_API_KEY`。本轮在开发机内读取并完成鉴权请求，输出仅包含状态和模型 ID。Python 请求遇到证书验证错误；开发机系统 `curl` 直连成功，无需降低 TLS 校验。

[OpenAI 的模型目录说明](https://learn.chatgpt.com/docs/enterprise/roll-out-a-gateway)指出，`model_catalog_json` 会替换内置目录。目录接入需保留各供应商的完整 Codex 元数据，并核对当前 CLI 的读取方式。DeepSeek 官方 `/models` 提供模型 ID，推理档位、输入能力及工具设置需结合其官方 Codex 目录补齐。原供应商目录应优先复用其已有元数据。

## 接入后的验证与回滚

先在隔离后端验证 Settings 正确读取供应商及保存启停状态，模型菜单按供应商分两级显示，禁用的供应商退出可选目录。使用两个供应商提供同名模型的样例确认目录身份与路由，再核对各模型推理档位。用固定测试输入验证 GPT 与 DeepSeek 的选择和往返切换、多个客户端的订阅协调、SSE 正常结束、一次工具调用及结果回传、多轮恢复。按 Yard 的独立运行约定，在 Codex App 不可用的环境完成界面验收。当前 Key 的 `/models` 鉴权及模拟供应商原生切换已通过，实际 DeepSeek 对话与工具循环留待接入验收。

[DeepSeek Responses 文档](https://api-docs.deepseek.com/guides/responses_api/)说明 API 无服务端会话状态；多轮请求需回放历史，模型目录应使用官方的 HTTP 传输设置。验收需覆盖该行为。

实施前备份用户配置和模型目录。回滚时恢复配置、目录与对应 Yard 版本，并按原服务入口处理环境变量；共享后端的重启遵循开发协作规则中的占用检查和部署授权。
