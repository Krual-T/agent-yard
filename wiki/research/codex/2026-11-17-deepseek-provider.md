---
type: Research Note
title: Codex Yard 统一模型网关与 DeepSeek 接入调研
description: 单一 Gate 汇聚 config 中的供应商，设置控制启停，模型菜单按供应商分两级并支持各自推理档位
tags: [codex, codex-yard, deepseek, model-provider]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-17T23:36:25+08:00
sources:
  - id: owner-request
    resource: conversation://codex/01a1ea13-2dd2-7960-9dd6-9a985d1abc1b
    author: human:tang-shaokun
    title: 要求统一 Gate 汇聚 config 与 DeepSeek 目录，在设置中控制供应商启停，并按供应商分两级选择模型和档位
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
---

# Codex Yard 统一模型网关与 DeepSeek 接入调研

2026-11-17，本人要求调研模型菜单接入 DeepSeek，Key 从开发机 DATGS 取得。随后明确：Codex 通过一个 Gate 汇聚原有配置与 DeepSeek 的模型目录，日常选择模型和档位直接在模型菜单完成；Settings 读取 config 定义的 provider 并控制启用、禁用；模型菜单按 provider 分成两级，避免模型目录冲突。本轮完成官方资料、Yard 源码、实际 CLI 协议和 Key 可用性核验。接入代码及线上配置尚待实施。

## 结论

目标架构为 `Codex → 统一 Gate → config 中启用的上游 provider`。Gate 汇聚各上游模型目录，保留模型能力与推理档位，并根据用户选中的供应商和模型转发 Responses 请求。Codex 始终使用同一个 Gate provider；用户通过模型菜单完成跨供应商选模。

用户明确的界面要求：

- Settings 读取 config 中定义的 provider，提供各供应商的启用、禁用控制。
- 模型选择菜单第一级显示启用的 provider，第二级显示该 provider 的模型。
- 所选模型决定可用推理档位，切换模型后按其能力更新档位选项。

实现上应以 `provider + model` 作为模型选项的唯一身份。相同模型 ID 可以同时存在于不同供应商下；Gate 根据完整身份还原上游模型 ID 和鉴权配置。目录聚合时应识别 Gate 自身，避免将其作为上游。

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

最新 [OpenAI App Server 文档](https://learn.chatgpt.com/docs/app-server)已描述 `model/list.modelProvider`；实施时应以本机版本的实际协议为准。按当前需求，Codex 固定连接 Gate，由 Gate 发布聚合后的目录并按供应商与模型的唯一身份路由请求。这样跨供应商选模对应同一个 Codex provider 内的模型选择。现有模型设置只保存模型与档位，接入时需让它保留完整的模型选项身份，并读取聚合目录中的各模型档位。

## 配置与密钥

config 中保留现有上游 provider 定义，并新增 DeepSeek 上游。以下片段描述 DeepSeek 的连接方式，供 Gate 读取：

```toml
[model_providers.deepseek]
name = "DeepSeek"
base_url = "https://api.deepseek.com/"
wire_api = "responses"
env_key = "DEEPSEEK_API_KEY"
```

Codex 的活动 provider 指向 Gate。Settings 由后端读取配置中的供应商定义，并控制哪些供应商进入可选目录；浏览器接收供应商、模型和启用状态等展示信息。DeepSeek Key 通过 Gate 的受保护环境变量提供。后端已经运行时，还需确认环境变量的加载入口与生效方式。启停状态的保存位置以及禁用对进行中请求的行为留待实施设计确定。

Key 位于 `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend/.env` 的 `DEEPSEEK_API_KEY`。本轮在开发机内读取并完成鉴权请求，输出仅包含状态和模型 ID。Python 请求遇到证书验证错误；开发机系统 `curl` 直连成功，无需降低 TLS 校验。

[OpenAI 的模型目录说明](https://learn.chatgpt.com/docs/enterprise/roll-out-a-gateway)指出，`model_catalog_json` 会替换内置目录。Gate 输出需要包含现有模型与 DeepSeek 模型的完整 Codex 元数据；具体目录发现方式按 CLI `0.164.0` 验证。DeepSeek 官方 `/models` 提供模型 ID，推理档位、输入能力及工具设置需结合其官方 Codex 目录补齐。原供应商目录应优先复用其已有元数据。

## 接入后的验证与回滚

先在隔离后端验证 Settings 正确读取供应商及保存启停状态，模型菜单按供应商分两级显示，禁用的供应商退出可选目录。使用两个供应商提供同名模型的样例确认目录身份与路由，再核对各模型推理档位。用固定测试输入验证同一 Gate 下 GPT 与 DeepSeek 的选择和往返切换、SSE 正常结束、一次工具调用及结果回传、多轮恢复。按 Yard 的独立运行约定，在 Codex App 不可用的环境完成界面验收。当前 Key 的 `/models` 鉴权已通过，实际 Codex 对话与工具循环留待接入验收。

[DeepSeek Responses 文档](https://api-docs.deepseek.com/guides/responses_api/)说明 API 无服务端会话状态；多轮请求需回放历史，模型目录应使用官方的 HTTP 传输设置。验收需覆盖该行为。

实施前备份用户配置和模型目录。回滚时恢复配置、目录与对应 Yard 版本，并按原服务入口处理环境变量；共享后端的重启遵循开发协作规则中的占用检查和部署授权。
