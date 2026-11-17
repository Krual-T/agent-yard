---
type: Research Note
title: Codex Yard 新增 DeepSeek 模型的接入调研
description: DeepSeek 原生 Responses 接入、DATGS Key 可用性及 Codex 0.164.0 模型菜单和供应商路由约束
tags: [codex, codex-yard, deepseek, model-provider]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-17T23:24:58+08:00
sources:
  - id: owner-request
    resource: conversation://codex/01a1ea13-2dd2-7960-9dd6-9a985d1abc1b
    author: human:tang-shaokun
    title: 要求调研在现有模型菜单新增 DeepSeek，并从开发机 DATGS 取得 Key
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

# Codex Yard 新增 DeepSeek 模型的接入调研

2026-11-17，本人要求调研截图中的模型菜单如何新增 DeepSeek，Key 从开发机 DATGS 取得。本轮完成官方资料、Yard 源码、实际 CLI 协议和 Key 可用性核验。接入代码及线上配置尚待实施。

## 结论

建议使用 DeepSeek 官方 Responses API 直连，并在 Yard 补齐模型与供应商的关联。DeepSeek 已提供[官方 Codex 接入指南](https://api-docs.deepseek.com/quick_start/agent_integrations/codex/)，基础地址为 `https://api.deepseek.com/`，协议为 `responses`。这条路径可以复用现有 Codex 后端及工具执行能力。

截至本次实查，DATGS 的 Key 通过 DeepSeek 官方 `GET /models` 鉴权，HTTP 状态为 200，可见模型如下：

| 模型 ID | 菜单显示名建议 | 官方目录中的定位与输入能力 |
| --- | --- | --- |
| `deepseek-v4-pro` | DeepSeek V4 Pro | 编码任务主选；官方目录输入为文本 |
| `deepseek-flash` | DeepSeek Flash | 较快的备选；支持文本和图片 |

首期可以先增加 DeepSeek V4 Pro；需要截图理解时增加 Flash。两者官方 Codex 目录均声明最低 CLI 版本为 `0.164.0`，推理档位为 `low`、`high`、`max`。完整 Agent 任务效果需要接入后的实际任务验收。

## 当前环境与具体缺口

开发来源为本机 `Shaokun.Tang-ThinkPad` 的 LifeKernel `main`，Yard 模块在 `projects/codex-yard/`。运行所需 Codex CLI 实查为 `0.164.0`；页面使用固定资源 `26.1013.40934`。项目入口见 [Yard 记录](../../projects/agent-task-workbench.md)。

现有菜单通过 `model/list` 读取模型；Yard 在 [server.ts](../../../projects/codex-yard/src/native/server.ts) 转发该请求。既有[模型设置验收脚本](../../../projects/codex-yard/scripts/verify-model-settings.ts)显示，选择模型时保存 `model` 和 `model_reasoning_effort`。当前用户配置选中供应商 `OpenAI`，尚无 `deepseek` 定义。

从实际安装的 CLI 生成 TypeScript 协议后，确认：

- `ModelListParams` 包含 `cursor`、`limit`、`includeHidden`。
- `thread/start`、`thread/resume`、`thread/fork` 接受 `modelProvider`。
- `turn/start`、`thread/settings/update`、`turn/settings/update` 的生成定义均无 `modelProvider`。

最新 [OpenAI App Server 文档](https://learn.chatgpt.com/docs/app-server)已描述 `model/list.modelProvider`；实施时应以本机版本的实际协议为准。当前可采用合并模型目录，并在 Yard 维护模型 ID 到供应商的映射；新建 DeepSeek 对话时同时传 `model` 和 `modelProvider`。恢复对话使用其已保存的供应商。现有对话跨供应商切换的行为需要单独验证。

## 配置与密钥

供应商配置的最小片段如下，放在运行 Codex 后端主机的用户配置中：

```toml
[model_providers.deepseek]
name = "DeepSeek"
base_url = "https://api.deepseek.com/"
wire_api = "responses"
env_key = "DEEPSEEK_API_KEY"
```

这段配置声明连接方式；菜单还需加载相应模型目录并正确传递供应商。Key 通过 Codex 后端的受保护环境变量提供，浏览器只接收模型展示信息。后端已经运行时，还需确认环境变量的加载入口与生效方式。

Key 位于 `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend/.env` 的 `DEEPSEEK_API_KEY`。本轮在开发机内读取并完成鉴权请求，输出仅包含状态和模型 ID。Python 请求遇到证书验证错误；开发机系统 `curl` 直连成功，无需降低 TLS 校验。

[OpenAI 的模型目录说明](https://learn.chatgpt.com/docs/enterprise/roll-out-a-gateway)指出，`model_catalog_json` 会替换内置目录。为了同时保留现有 GPT 选项，应合并现有完整元数据与 DeepSeek 官方条目。DeepSeek 官方一键脚本会修改默认模型、供应商及其他全局设置，实施时应按本次“新增菜单选项”的范围逐项配置。

## 接入后的验证与回滚

先在隔离后端验证目录同时显示现有 GPT 和 DeepSeek，再用固定测试输入确认所选模型与供应商、SSE 正常结束、一次工具调用及结果回传、多轮恢复，以及切回 GPT 后继续工作。按 Yard 的独立运行约定，在 Codex App 不可用的环境完成界面验收。当前 Key 的 `/models` 鉴权已通过，实际 Codex 对话与工具循环留待接入验收。

[DeepSeek Responses 文档](https://api-docs.deepseek.com/guides/responses_api/)说明 API 无服务端会话状态；多轮请求需回放历史，模型目录应使用官方的 HTTP 传输设置。验收需覆盖该行为。

实施前备份用户配置和模型目录。回滚时恢复配置、目录与对应 Yard 版本，并按原服务入口处理环境变量；共享后端的重启遵循开发协作规则中的占用检查和部署授权。
