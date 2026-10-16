---
type: Investigation
title: Codex 基础提示词覆盖与模型目录兼容性
description: 保存 0.147 的 Responses Lite 历史绕法、0.162.1 的请求与服务对照结果，以及模型目录维护边界
tags: [codex, instructions, model-catalog, responses-lite, compatibility]
status: stable
sources:
  - id: investigation-20261016
    resource: conversation://codex/01a142cc-6a3f-7d92-8421-914e6f8fe8ce
    author: process:codex
  - id: historical-workaround
    resource: ../../.codex/model-catalogs/README.md
    author: process:codex
  - id: client-01621
    resource: https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/client.rs
    author: org:openai
  - id: regression-01621
    resource: https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/tests/suite/responses_lite.rs
    author: org:openai
  - id: static-catalog-01621
    resource: https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/model-provider/src/provider.rs
    author: org:openai
  - id: official-config-reference
    resource: https://learn.chatgpt.com/docs/config-file/config-reference
    author: org:openai
---

# Codex 基础提示词覆盖与模型目录兼容性

## 2026-10-16 的结论

当前配置的服务仍能复现“自定义基础提示词与默认 Codex 身份叠加”的现象。Codex 0.162.1 已改变请求构造：Lite 和普通模式都会把基础提示词放进 `developer` 输入消息，关闭 `use_responses_lite` 不再恢复顶层 `instructions`。因此，更新旧模型目录并继续关闭 Lite，不能沿用 0.147 时的修复效果。

结论限于本次安装版、当前服务和所测模型。服务端默认指令不可从客户端抓包中直接看到；下方的身份结果是模型自报，由请求结构和对照条件共同支持，不表示已经检查服务端实现或完成所有 Desktop 路径验收。

## 实际环境与配置快照

- 主机 `Shaokun.Tang-ThinkPad`；LifeKernel 根目录 `/home/Shaokun.Tang/Projects/LifeKernel`，分支 `main`。
- `codex --version` 为 `0.162.1`；通过运行中进程的 `/proc/<pid>/exe --version` 核对，常驻 daemon 和本机 Desktop app-server 同样为 `0.162.1`。
- 用户配置和项目配置都没有启用 `model_catalog_json`；项目仍通过 `model_instructions_file` 加载 Jarvis。仓库的 `codex-0.147.0-jarvis.json` 是保留文件，不是此次检查发现的活动目录。
- 用户配置默认模型为 `gpt-6-astra`。当前使用的是配置项名为 `OpenAI` 的自定义服务入口，不据此把本次服务探针结果推广到官方直连。
- 当日 `models_cache.json` 的 `client_version` 为 `0.162.1`；其中 `gpt-6-astra`、`gpt-6.1-sol`、`gpt-5.6-sol` 的 `use_responses_lite` 均为 `true`。该缓存由客户端维护，与 `model_catalog_json` 指向的用户自定义静态目录不同。

版本、配置和缓存均是带日期的检查结果，后续排查需实时重查。

## 证据与对照结果

读取官方 `rust-v0.162.1` 源码：`client.rs::build_responses_request()` 在两种模式下都插入 `BaseInstructionsFragment`，该片段使用 `developer` 角色；`ResponsesApiRequest` 不再包含顶层 `instructions` 字段。`base_instructions_use_input_items` 测试同时覆盖 Lite 开关两值，并明确断言顶层字段不存在。[请求构造](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/client.rs#L891) [上游测试](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/tests/suite/responses_lite.rs#L92)

随后用已安装的 0.162.1 二进制进行本地 HTTP 模拟端点测试：临时目录、合成基础提示词、当前内置模型条目、`--ephemeral --ignore-user-config`，没有访问真实推理服务。开关两组均正常退出；捕获结果为：

| 配置 | Lite 请求头 | 顶层 `instructions` | 自定义指令位置 |
| --- | --- | --- | --- |
| `use_responses_lite=true` | `true` | 无 | `developer` 输入消息 |
| `use_responses_lite=false` | 无 | 无 | `developer` 输入消息 |

再通过当前已配置服务，对 `gpt-6-astra` 发送三个独立、无历史的合成请求。合成基础提示词为 `You are OverrideProbe, an isolated request-format test assistant.`；用户探针只要求返回是否存在 `You are Codex` 和 `You are OverrideProbe` 两个布尔值，不输出其他指令。三个有效请求均返回 HTTP 200：

| 请求方式 | 模型报告存在默认 Codex 身份 | 模型报告存在合成覆盖提示词 |
| --- | --- | --- |
| Lite + `developer` 基础指令 | 是 | 是 |
| 普通 Responses + `developer` 基础指令 | 是 | 是 |
| 普通 Responses + 顶层 `instructions` | 否 | 是 |

第三组是直接 API 对照，0.162.1 原版客户端不会通过模型目录开关生成该格式。探针只发送合成文本，没有发送 LifeKernel 记忆或完整 Jarvis 提示词；鉴权材料只在内存中使用，未写入结果。早期请求曾因手工指定 `reasoning.summary=none` 被服务拒绝；随后按客户端行为省略该可选字段，以上表格仅记录修正后成功的三组。

截至本次查询，[基础指令问题 #38355](https://github.com/openai/codex/issues/38355) 和 [Desktop 项目目录问题 #26308](https://github.com/openai/codex/issues/26308) 均为 open。Issue 状态只作背景；本次判断依据为源码、二进制请求和服务探针。

## 模型目录维护建议

1. 当前继续使用 Codex 自动维护的目录和缓存。0.147 兼容 JSON 保留历史用途，不重新启用，也不通过给旧文件改版本号来适配新客户端。
2. 只有仍有具体、验证有效的元数据覆盖需求时才启用 `model_catalog_json`。0.162.1 会将它加载为 `StaticModelsManager`；它是完整的权威静态目录，不能当作自动更新目录上的单字段补丁。[实现](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/model-provider/src/provider.rs#L388)
3. 确需自定义时，以当前实际客户端的 `codex debug models --bundled` 或当前服务的有效目录 `codex debug models` 为新基线，记录客户端版本、目录来源、日期和必要差异；每次升级从新基线重做这些差异，并核对新增模型、上下文与工具能力。直接编辑 `models_cache.json` 会与客户端刷新冲突，不作为维护方式。
4. 把恢复基础指令替换语义作为独立的客户端／服务兼容修复。此次顶层 `instructions` 对照给出了当前服务上的可行协议方向；正式实现仍需验证普通请求、WebSocket、续聊／压缩与工具调用，不能把短探针当作完整客户端修复。
5. 当前配置无需因本次调查而重启。以后若启用启动时加载的目录，先按项目规则确认共享后台占用，再重启对应 app-server，并用新会话验证。官方文档仍将 `model_catalog_json` 定义为启动时加载的 JSON 路径。[配置参考](https://learn.chatgpt.com/docs/config-file/config-reference)

上述维护与修复方案属于调查建议。本轮没有修改活动提示词、模型配置、模型目录 JSON 或共享服务，也没有向上游发送消息或提交修复。

## 0.147 历史绕法

2026-08-13，0.147 的普通 Responses 路径仍使用顶层 `instructions`；Lite 路径把自定义基础指令转为 `developer` 输入消息。我们复制该版本的完整模型目录，只把 `gpt-5.6-sol.use_responses_lite` 改为 `false`，并通过用户级配置使共享 app-server 在启动时加载。A/B 请求与新会话探针验证了当时的恢复效果。原始细节保存在[历史兼容目录说明](../../.codex/model-catalogs/README.md)，其协议前提不适用于 0.162.1。
