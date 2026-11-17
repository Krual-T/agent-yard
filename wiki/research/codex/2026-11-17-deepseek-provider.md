---
type: Research Note
title: Codex Yard 多供应商二级选模与 DeepSeek 接入调研
description: 已实现 config 供应商启停与二级选模，CLI 0.164 无需升级；DATGS Key 配置及真实 DeepSeek 工具调用已通过，服务待更新
tags: [codex, codex-yard, deepseek, model-provider]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-18T01:03:00+08:00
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
  - id: full-ui-validation
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/model-providers-20261118/loopback/result.json
    author: agent:jarvis
    title: CLI 0.164 实际切换、权限与 Plan 保留、固定 UI 及手机菜单验证
  - id: live-deepseek-tool-loop
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/model-providers-20261118/live/result.json
    author: agent:jarvis
    title: DATGS Key 经 CLI 0.164 完成 DeepSeek V4 Pro 命令工具循环
---

# Codex Yard 多供应商二级选模与 DeepSeek 接入调研

2026-11-17，本人要求调研模型菜单接入 DeepSeek，Key 从开发机 DATGS 取得。界面要求为：Settings 读取 config 定义的 provider 并控制启用、禁用；模型菜单按 provider 分成两级，日常在菜单中选模型和档位，无需手动切换左下角供应商。讨论中曾考虑统一 Gate，本人随后询问二级菜单是否可以省去网关，并授权开始修改。2026-11-18 已完成原生切换实现、固定界面与真实 DeepSeek 工具调用验收，并加入本机 DeepSeek 配置；共享 Yard 服务尚未更新。

## 结论

已采用 `Yard 编排选择 → Codex → 所选 provider`。Yard 读取供应商与模型目录，选择模型时自动带上供应商、模型和档位，由 Codex 直连相应上游。当前 CLI `0.164.0` 无需升级，无需新增推理网关。

用户明确的界面要求：

- Settings 读取 config 中定义的 provider，提供各供应商的启用、禁用控制。
- 模型选择菜单第一级显示启用的 provider，第二级显示该 provider 的模型。
- 所选模型决定可用推理档位，切换模型后按其能力更新档位选项。

实现以 `provider + model` 作为模型选项的唯一身份。浏览器使用带供应商的选项 ID；发送至 Codex 前还原为原始模型名和对应 provider，同名模型独立路由。新对话选模同时保存模型、供应商和档位；已有对话的选择应用到该对话。

DeepSeek 上游使用官方原生 Responses API。[官方 Codex 接入指南](https://api-docs.deepseek.com/quick_start/agent_integrations/codex/)给出的基础地址为 `https://api.deepseek.com/`，协议为 `responses`，可复用现有 Codex 工具执行能力。

截至本次实查，DATGS 的 Key 通过 DeepSeek 官方 `GET /models` 鉴权，HTTP 状态为 200，可见模型如下：

| 模型 ID | 菜单显示名建议 | 官方目录中的定位与输入能力 |
| --- | --- | --- |
| `deepseek-v4-pro` | DeepSeek V4 Pro | 编码任务主选；官方目录输入为文本 |
| `deepseek-flash` | DeepSeek Flash | 较快的备选；支持文本和图片 |

两个 DeepSeek 模型归入同一个 DeepSeek 二级菜单。两者官方 Codex 目录均声明最低 CLI 版本为 `0.164.0`，推理档位为 `low`、`high`、`max`。V4 Pro 已完成真实命令工具调用与结果回传；Flash 的图片能力来自官方目录，本轮未执行图片任务。

## 实现与运行环境

开发来源为本机 `Shaokun.Tang-ThinkPad` 的 LifeKernel `main`，Yard 模块在 `projects/codex-yard/`。运行所需 Codex CLI 实查为 `0.164.0`；页面使用固定资源 `26.1013.40934`。项目入口见 [Yard 记录](../../projects/agent-task-workbench.md)。

接入代码提交为 `52497e8f`。供应商与目录由 [model-providers.ts](../../../projects/codex-yard/src/native/model-providers.ts) 读取，切换由 [provider-routing.ts](../../../projects/codex-yard/src/native/provider-routing.ts) 协调，二级菜单和 Settings 复用现有 React 与原生控件。配置与兼容说明见 [model-providers.md](../../../projects/codex-yard/docs/model-providers.md)。本机已新增 `DeepSeek` 定义，原 `OpenAI` 默认供应商及 `gpt-6.1-sol` 模型保留。

从实际安装的 CLI 生成 TypeScript 协议后，确认：

- `ModelListParams` 包含 `cursor`、`limit`、`includeHidden`。
- `thread/start`、`thread/resume`、`thread/fork` 接受 `modelProvider`。
- `turn/start`、`thread/settings/update`、`turn/settings/update` 的生成定义均无 `modelProvider`。

最新 [OpenAI App Server 文档](https://learn.chatgpt.com/docs/app-server)已描述 `model/list.modelProvider`；本次实现按本机实际协议读取、合并各目录并保存完整选择。

## 原生切换的隔离验证

使用实际 CLI `0.164.0` 和两个仅监听回环地址的模拟 Responses 供应商，验证对话 ID、历史回放及实际请求路由；实验使用临时配置和测试对话，结果见[单客户端](../../../projects/codex-yard/.local/provider-switch-20261117/result.json)与[多客户端](../../../projects/codex-yard/.local/provider-switch-20261117/multiclient.json)。

- 已加载的对话调用 `thread/resume` 并传入另一 `modelProvider`，返回并继续使用原供应商。
- 单客户端先调用 `thread/unsubscribe`，再以另一 `modelProvider` 和模型恢复，原对话 ID 保留，请求到达新供应商并包含之前的用户历史；档位参数也到达上游。
- 两个客户端同时订阅时，仅释放一个客户端仍沿用原供应商。全部客户端释放订阅后，可以在原对话切到另一供应商，再切回，四次请求均保留初始历史。

实现按对话串行协调选模与发送，在对话空闲时释放全部 Yard 所有的订阅，原生恢复后核验返回的 provider，再恢复其他订阅。保留历史、沙箱网络权限、工作目录、审批策略与 Plan 模式。运行中任务、未落盘的新对话、外部沙箱以及其他客户端仍持有的会话会得到明确提示；失败时不发送模型请求。固定 UI、两个订阅者、同名模型、往返历史及真实工具循环均已通过后续验收。

[OpenAI SDK 文档](https://learn.chatgpt.com/docs/codex-sdk)明确指出，CLI `0.166.0` 及以后应使用对话保存的 provider 恢复，跨 provider 需要 `thread_fork` 延续历史。这是升级时需要重新设计或验收的边界，当前 `0.164.0` 的同 ID 切换结果按版本限定。

## 配置与密钥

config 中保留现有 provider 定义，并新增 DeepSeek。以下片段描述 Codex 使用的 DeepSeek 连接方式：

```toml
[model_providers.DeepSeek]
name = "DeepSeek"
base_url = "https://api.deepseek.com/"
wire_api = "responses"
env_key = "DEEPSEEK_API_KEY"
requires_openai_auth = false
```

Settings 由后端读取配置中的供应商定义，并控制哪些供应商进入可选目录；浏览器仅接收供应商名称、模型元数据和启用状态等展示信息。选模操作自动选择相应 Codex provider，左下角供应商入口无需手动操作。启停状态按执行主机写入现有 Yard `native-state.json`；禁用隐藏目录并拦截后续选用，进行中任务继续。重新启用会立即刷新菜单。

上述 `env_key` 是部署配置示例。本机于 2026-11-18 使用 Codex 支持的私有 `experimental_bearer_token` 加入 DATGS Key，以适配已运行的后端；Key 通过进程内存与标准输入传递，未进入仓库、命令参数或浏览器。`~/.codex/config.toml` 权限设为 0600，原文件备份于 `~/.codex/backup-yard-providers/`，备份权限为 0600。配置写入前后核验默认供应商和模型相同。

Key 位于 `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend/.env` 的 `DEEPSEEK_API_KEY`。本轮在开发机内读取并完成鉴权请求，输出仅包含状态和模型 ID。Python 请求遇到证书验证错误；开发机系统 `curl` 直连成功，无需降低 TLS 校验。

[OpenAI 的模型目录说明](https://learn.chatgpt.com/docs/enterprise/roll-out-a-gateway)指出，`model_catalog_json` 会替换内置目录。本次保留全局目录和原供应商元数据，DeepSeek 目录仅注入 DeepSeek 会话。其他供应商可通过现有 profile 指定独立目录；本地供应商也可读取其鉴权 `/models`。远程主机使用其 profile 目录或 DeepSeek 内置元数据，避免误用本地凭据。目录归属按主机持久化，改变默认供应商后原 GPT 目录仍归属原供应商。

## 验证与回滚

2026-11-18 在独立工作树通过 `npm ci --offline --ignore-scripts`、类型检查及全部 253 项测试；同步最新 main 的侧栏与会话恢复改动后，全部 255 项测试再次通过。既有模型设置界面验证也通过。新增[可复现界面脚本](../../../projects/codex-yard/scripts/verify-model-providers.ts)使用临时 Codex 配置、真实 CLI `0.164.0`、两个回环 Responses 供应商和固定 UI `26.1013.40934`；通过 bwrap 隐藏 `/usr/lib/chatgpt`，验证不依赖 App 安装。

验收覆盖 Settings 读取与启停持久化、启用后即时刷新、同名模型独立路由、原对话往返历史、多客户端订阅、权限与 Plan 保留、DeepSeek Max 保存及手机菜单宽度。DATGS Key 经真实 DeepSeek V4 Pro 完成一次 `printf YARD_DEEPSEEK_TOOL_OK` 命令工具调用，并回传最终答案。仅使用合成输入和临时目录，没有操作私人会话。通过报告与截图保存在[本地验收目录](../../../projects/codex-yard/.local/model-providers-20261118/)。共享 Yard 服务未在本轮更新或重启，新菜单须待服务更新后生效。

[DeepSeek Responses 文档](https://api-docs.deepseek.com/guides/responses_api/)说明 API 无服务端会话状态；多轮请求需回放历史，模型目录应使用官方的 HTTP 传输设置。验收需覆盖该行为。

回滚可在 Settings 禁用 DeepSeek，或移除本次新增的 provider 配置并恢复对应 Yard 版本。原默认模型和全局目录未改。若需恢复整个用户配置，先核对备份之后其他任务的变更；共享后端的重启遵循开发协作规则中的占用检查和部署授权。
