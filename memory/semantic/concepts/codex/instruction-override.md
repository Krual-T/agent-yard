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
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-catalogs/README.md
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
  - id: instructions-input-pr
    resource: https://github.com/openai/codex/pull/51156
    author: org:openai
  - id: instructions-history-pr
    resource: https://github.com/openai/codex/pull/51188
    author: org:openai
  - id: responses-instructions-guide
    resource: https://developers.openai.com/api/docs/guides/text
    author: org:openai
  - id: community-soul-discussion
    resource: https://www.reddit.com/r/codex/comments/1seqhxd/pro_tip_you_can_replace_codexs_builtin_system/
    author: community:reddit-codex
  - id: cliproxy-v8031-config
    resource: https://github.com/router-for-me/CLIProxyAPI/blob/v8.0.31/config.example.yaml
    author: org:router-for-me
  - id: ccswitch-v3204-normalization
    resource: https://github.com/BigStrongSun/ccswitchmulti/blob/v3.20.4-3/src-tauri/src/proxy/providers/openai_compat.rs
    author: github:BigStrongSun
  - id: model-instructions-refresh-pr
    resource: https://github.com/openai/codex/pull/53872
    author: org:openai
  - id: catalog-instructions-template-01621
    resource: https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/prompts/src/model_instructions.rs
    author: org:openai
  - id: instruction-source-precedence-01621
    resource: https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/session/mod.rs
    author: org:openai
  - id: instruction-file-loading-01621
    resource: https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/config/mod.rs
    author: org:openai
  - id: bundled-model-catalog-01621
    resource: https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/models-manager/src/lib.rs
    author: org:openai
  - id: fallback-model-instructions-01621
    resource: https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/models-manager/src/model_info.rs
    author: org:openai
  - id: instructions-origin-01470
    resource: https://github.com/openai/codex/blob/rust-v0.147.0/codex-rs/core/src/client.rs
    author: org:openai
  - id: runtime-context-01621
    resource: https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/session/world_state.rs
    author: org:openai
generated:
  by: agent:jarvis
  at: "2026-12-15T20:27:20+08:00"
---

# Codex 基础提示词覆盖与模型目录兼容性

## 2026-10-16 的结论

当前配置的服务仍能复现“自定义基础提示词与默认 Codex 身份叠加”的现象。Codex 0.162.1 已改变请求构造：Lite 和普通模式都会把基础提示词放进 `developer` 输入消息，关闭 `use_responses_lite` 不再恢复顶层 `instructions`。因此，更新旧模型目录并继续关闭 Lite，不能重现 0.147 时的修复效果。

结论限于本次安装版、当前服务和所测模型。服务端默认指令不可从客户端抓包中直接看到；下方的身份结果是模型自报，由请求结构和对照条件共同支持，不表示已经检查服务端实现或完成所有 Desktop 路径验收。

## 实际环境与配置快照

- 主机 `Shaokun.Tang-ThinkPad`；LifeKernel 根目录 `/home/Shaokun.Tang/Projects/LifeKernel`，分支 `main`。
- `codex --version` 为 `0.162.1`；通过运行中进程的 `/proc/<pid>/exe --version` 核对，常驻 daemon 和本机 Desktop app-server 同样为 `0.162.1`。
- 用户配置和项目配置都没有启用 `model_catalog_json`；项目仍通过 `model_instructions_file` 加载 Jarvis。初次检查时，仓库的 `codex-0.147.0-jarvis.json` 仅为历史材料；同日按汤少坤要求删除，原文仍可从 Git 历史恢复。
- 用户配置默认模型为 `gpt-6-astra`。当前使用的是配置项名为 `OpenAI` 的自定义服务入口，不据此把本次服务探针结果推广到官方直连。
- 当日 `models_cache.json` 的 `client_version` 为 `0.162.1`；其中 `gpt-6-astra`、`gpt-6.1-sol`、`gpt-5.6-sol` 的 `use_responses_lite` 均为 `true`。该缓存由客户端维护，与 `model_catalog_json` 指向的用户自定义静态目录不同。
- 同日 14:23（Asia/Shanghai）提取当前 `gpt-6-astra` 的 `model_messages.instructions_template`：21,420 个字符、21,428 字节，与 `rust-v0.162.1` 的内置模型目录逐字一致。模板未提供独立提示词版本号，使用客户端版本、模型和目录获取时间标识。已导出供复制的临时 Markdown；权威可重建来源是[该版本模型目录](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/models-manager/models.json)。
- 项目原有 `baseline/gpt-6-astra.instructions.md` 固定于 `rust-v0.153.4`，与本次 0.162.1 模板不同，不能作为当前默认提示词的副本；本次未更新旧基线或活动 Jarvis 文件。

版本、配置和缓存均是带日期的检查结果，后续排查需实时重查。

基础提示词与运行上下文应分开判断：权限／沙箱和环境信息有独立的客户端构造路径，`session/world_state.rs` 分别加入 `PermissionsState` 与 `EnvironmentsState`。因此，看到权限、沙箱、环境段落不等于出现第二份默认 Codex 基础模板，也不能单凭它们推断由推理服务注入。[权限构造](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/session/world_state.rs#L200) [环境构造](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/session/world_state.rs#L260)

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

## 目录模板与文件入口的区别

同日核对另一候选：将 `model_messages.instructions_template` 改成完整 Jarvis 提示词，确实可以替换客户端从模型目录读取的默认基础指令。前提是启用该自定义目录，且没有优先级更高的配置覆盖或已保存会话指令。[模板读取](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/prompts/src/model_instructions.rs#L8)

0.162.1 的会话初始化按“配置基础指令 → 历史基础指令 → 模型目录模板”择一，结果统一为 `base_instructions`。随后同一请求构造函数把该文本放入 `developer` 输入；目录模板不会因此变成顶层 `instructions`。这说明它能改变基础指令的来源，但没有改变本问题所需的发送位置。[来源优先级](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/session/mod.rs#L747) [发送路径](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/client.rs#L891)

当前已使用 `model_instructions_file` 覆盖客户端基础指令，因此仅改目录模板没有提供新的服务默认指令替换通道，还会增加完整静态目录的维护。此判断来自源码与前述请求对照；本轮没有为目录模板另跑服务端 A/B，也没有改活动目录或文件入口。

同日继续追踪文件读取与请求构造，确认以下时机：

| 阶段 | 0.162.1 的行为 | 源码入口 |
| --- | --- | --- |
| 加载配置 | 读取并 trim `model_instructions_file`；文件不可读或内容为空会报错。配置内优先级为调用方直接传入的 `base_instructions` → 文件内容 → TOML `instructions` | `core/src/config/mod.rs:4014`、`:4611` |
| 初始化会话 | 按前述“配置 → 历史 → 模型模板”选择基础指令，保存到会话状态 | `core/src/session/mod.rs:778` |
| 准备模型调用 | 从会话取得当前有效基础指令，再构造 Prompt；这一阶段不是重新从磁盘读取提示词文件 | `core/src/session/turn.rs:1621` |
| 组装 Responses 请求 | 基础指令通过 `BaseInstructionsFragment` 进入 `developer` 输入；普通文本生成的 `ResponsesApiRequest` 没有顶层 `instructions` 字段 | `core/src/client.rs:891`、`core/src/context/base_instructions.rs:36`、`codex-api/src/common.rs:279` |

本次实际配置为 [`.codex/config.toml`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/config.toml) 中的 `model_instructions_file = "model-instructions/latest.instructions.md"`，2026-10-16 核对时软链接解析到 `jarvis-v22.instructions.md`，后续现行文件通过 [Jarvis 稳定入口](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/Jarvis.md)读取。它就是可维护的基础提示词文件，客户端已经采用这个覆盖入口。修改文件后需要使配置重新加载，并用新会话验证；不能假定磁盘修改会直接刷新正在进行的会话。[配置读取实现](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/config/mod.rs#L4014)

没有自定义覆盖时，默认基础文本来自模型目录的 `model_messages.instructions_template`。目录可来自服务发现／缓存、自定义目录或内置目录；内置 `models-manager/models.json` 通过 `include_str!` 编译进二进制，未知模型的兜底文本来自同样编译嵌入的 `models-manager/prompt.md`。修改这两个源码文件需要重新编译才会影响安装版；采用自定义文件或目录可以替换文本，但均不改变其请求字段位置。未在上述生成调用链中找到“自定义基础指令之外另读一份本地 Codex 基础文件”的依据，服务对照中的额外文字仍不能归因到一个已确认可替换的本地文件。[内置目录](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/models-manager/src/lib.rs#L15) [兜底文本及配置覆盖](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/models-manager/src/model_info.rs#L16)

同日另核对 `developer_instructions`：这是独立的配置项，不是默认 Codex 基础提示词的专属名称。`config/mod.rs:689` 分别声明 `base_instructions` 与 `developer_instructions`；普通会话初始化上下文时，`session/mod.rs:4232` 将非空的后者追加到 `developer_sections`，不替换前者。`DeveloperInstructions` 的消息角色也是 `developer`。因此需要区分配置项 `developer_instructions`、消息角色 `developer` 和 API 顶层字段 `instructions`：基础指令与多种附加指令都可使用同一消息角色。将这一配置项置空只会让该分支跳过其自身内容，不会清空其他 developer 消息，也不会恢复顶层字段。[独立配置声明](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/config/mod.rs#L689) [追加逻辑](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/session/mod.rs#L4232) [消息角色](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/context/developer_instructions.rs#L17)

## 2026-10-16 在线调研：回填顶层 `instructions`

确切变更是 2026-10-05 合入的 [PR #51156](https://github.com/openai/codex/pull/51156)，提交 `c9253c4977e485d6a098282ad583a6db9585d7ff`：普通 Responses 改为前置 `developer` 消息，同时从 HTTP 和 WebSocket 请求结构删除 `instructions`。当日查询的上游 `main` 仍沿用这一构造，未发现恢复顶层字段的官方配置开关或已合入修复。

[配置参考](https://learn.chatgpt.com/docs/config-file/config-reference) 将配置项 `instructions` 标为保留用途，但 0.162.1 的代码实际仍将 `cfg.instructions` 作为备用基础文本来源，不能把“保留用途”理解为完全忽略。这个 TOML 配置项不等于 API 顶层同名字段，也不是请求体字段覆盖开关。`model_instructions_file` 决定基础指令内容，`model_catalog_json` 决定模型元数据，都不能恢复已删除的请求字段。普通 Hook、AGENTS.md 或 Skill 同样不能靠追加文字改变请求序列化。

[Responses 官方指南](https://developers.openai.com/api/docs/guides/text) 仍支持顶层 `instructions`，所以协议方向可行；它是否替换模型在当前服务上报告的默认 Codex 身份，依据上面的服务对照，不能从通用 API 文档外推。指南还明确：使用 `previous_response_id` 时，上一轮 `instructions` 不会自动沿用，因此回填必须覆盖每次生成请求。

以下是待实现的两个位置，并非已部署方案：

| 位置 | 做法 | 主要维护代价 |
| --- | --- | --- |
| Codex 客户端 | 对使用自定义基础指令的目标请求采用普通 Responses，恢复 HTTP／WebSocket 的 `instructions` 字段，写入当前有效基础指令，并避免在输入里重复发送同一基础指令 | 每次升级维护和回归这个补丁；实际使用的 Desktop app-server 也需采用补丁构建 |
| 可控转发网关 | 在转发前把明确识别出的自定义基础指令移到顶层；上游请求采用已验证的普通 Responses 格式 | 需要网关修改权限；正确处理项目／会话差异、增量请求、HTTP／WebSocket 和 Lite 工具格式，不能只删 Lite 请求头 |

目前尚未核实当前网关的修改权限。后续社区补查已找到有请求字段覆盖能力的现成代理，见下一节；它们尚未在当前服务上完成端到端验证。客户端能直接识别基础指令来源，但不应将修改客户端当作唯一或默认首选途径。精确搬移时只处理自定义基础指令，不把全部 `developer` 消息合并或删除。

实现还需覆盖续聊与压缩：[PR #51188](https://github.com/openai/codex/pull/51188) 已将基础指令记入增量工具历史，并在本地／远端压缩后保留。因此不能仅给请求结构加一个字段，还要确保每次取得当前有效基础指令、处理历史中的重复副本，并验证工具调用、恢复会话和压缩后的请求。本次调研没有修改或部署客户端／网关。

## 同日社区补查与官方新入口

[社区个人助手讨论](https://www.reddit.com/r/codex/comments/1seqhxd/pro_tip_you_can_replace_codexs_builtin_system/) 中，作者用 `model_instructions_file` 指向 `soul.md`，把 Codex 用作个人助手。评论对是否真正替换服务默认提示词有相反报告，不能把改变人格的体验或旧教程当作 0.162.1 的请求协议验证。[#38355 的评论](https://github.com/openai/codex/issues/38355) 另有社区用户复核 Lite 中替换变追加的问题，截至本次读取未见维护者提供新替换入口。

已实际查阅源码的两个社区实现：

| 项目与核对版本 | 已确认的能力 | 对当前需求的边界 |
| --- | --- | --- |
| CLIProxyAPI `v8.0.31`，2026-10-16 发布 | `requests.payload.override` 支持按模型／协议等条件覆盖任意 JSON 路径；`payload_helpers.go` 实际写入字段，`payload_finalizer.go` 在发送前应用规则 | 可配置写入 `instructions`；属于已有能力的组合方案，尚未验证当前服务。它不会因此自动读取项目的 Jarvis 文件、精准移除重复基础指令或转换 Lite 工具格式 |
| `BigStrongSun/ccswitchmulti` 的 `v3.20.4-3`，2026-10-15 发布 | 普通 Responses 路径把符合条件、无显式缓存断点的 system/developer 控制消息提取并拼入顶层 `instructions`，有对应单测 | Lite 路径明确跳过搬移；搬移范围包含多类控制消息，超出仅搬 Jarvis 基础指令的目标，不能直接照搬其策略 |

来源：[CLIProxyAPI 版本配置](https://github.com/router-for-me/CLIProxyAPI/blob/v8.0.31/config.example.yaml)、[请求字段实现](https://github.com/router-for-me/CLIProxyAPI/blob/v8.0.31/internal/runtime/executor/helps/payload_helpers.go)、[发送前应用](https://github.com/router-for-me/CLIProxyAPI/blob/v8.0.31/internal/runtime/executor/helps/payload_finalizer.go)、[CC Switch 分支实现与测试](https://github.com/BigStrongSun/ccswitchmulti/blob/v3.20.4-3/src-tauri/src/proxy/providers/openai_compat.rs)。本轮只检查源码，没有安装、运行这些代理或向其发送私人提示词。

以下是 CLIProxyAPI v8 的候选配置形状，不是 Codex 的 `config.toml`，也不是已验证可直接部署的完整方案。它会覆盖所有匹配请求，正式接入应限定 Jarvis 用途，并配合普通 Responses：

```yaml
requests:
  payload:
    override:
      - models:
          - name: "gpt-6-astra"
            protocol: "codex"
        params:
          instructions: |
            这里填入完整自定义基础提示词。
```

官方入口的补查结果：

- `model_instructions_file` 仍是文档中的基础指令替换入口；`personality = "none"` 只省略内置 Personality 段，且不改变显式指令覆盖，不解决本次服务默认身份叠加。[配置参考](https://learn.chatgpt.com/docs/config-file/config-reference)
- 2026-10-14 合入的 [PR #53872](https://github.com/openai/codex/pull/53872) 修复模型目录刷新、模型切换和压缩后的指令更新，仍通过 `model_instructions` developer 消息表达替换／移除；不是恢复顶层字段的新开关。
- 最新的[稀疏模型目录提案 #54494](https://github.com/openai/codex/issues/54494) 仍为 open，正文明确排除 Responses Lite 提示词语义修复，不能当作本问题的新解法。

基于这些新证据，当前建议先评估现有网关是否具备同类请求改写能力；可用时优先复用，缺失时再比较本地适配层与客户端补丁。需要验证普通模式、基础指令来源／重复、工具调用、续聊和压缩；关闭 Lite 与回填 `instructions` 仍是两项独立工作。以上为调查建议，未作部署决定。

## 模型目录维护建议

2026-10-16，汤少坤确认当前提示词配置只保留 `model_instructions_file`，不启用自定义模型目录。复查用户级与项目级配置均已无 `model_catalog_json`；项目文件入口仍解析到 `jarvis-v22.instructions.md`，`codex features list` 加载配置成功。同日按汤少坤要求删除旧兼容 JSON，保留 README 中的历史说明；原文件可从 Git 提交 `17ef036` 恢复。本次无需修改配置或重启服务。

1. 当前继续使用 Codex 自动维护的目录和缓存。0.147 兼容 JSON 已删除，历史由 Git 保存；不重新启用，也不通过给旧文件改版本号来适配新客户端。
2. 只有仍有具体、验证有效的元数据覆盖需求时才启用 `model_catalog_json`。0.162.1 会将它加载为 `StaticModelsManager`；它是完整的权威静态目录，不能当作自动更新目录上的单字段补丁。[实现](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/model-provider/src/provider.rs#L388)
3. 确需自定义时，以当前实际客户端的 `codex debug models --bundled` 或当前服务的有效目录 `codex debug models` 为新基线，记录客户端版本、目录来源、日期和必要差异；每次升级从新基线重做这些差异，并核对新增模型、上下文与工具能力。直接编辑 `models_cache.json` 会与客户端刷新冲突，不作为维护方式。
4. 把恢复基础指令替换语义作为独立的客户端／服务兼容修复。此次顶层 `instructions` 对照给出了当前服务上的可行协议方向；正式实现仍需验证普通请求、WebSocket、续聊／压缩与工具调用，不能把短探针当作完整客户端修复。
5. 当前配置无需因本次调查而重启。以后若启用启动时加载的目录，先按项目规则确认共享后台占用，再重启对应 app-server，并用新会话验证。官方文档仍将 `model_catalog_json` 定义为启动时加载的 JSON 路径。[配置参考](https://learn.chatgpt.com/docs/config-file/config-reference)

仅保留文件入口、不启用自定义模型目录，并删除旧兼容 JSON，是用户已确认的当前选择；其余维护与修复方案仍属于调查建议。本轮未修改活动提示词或模型配置，未重启共享服务，也没有向上游发送消息或提交修复。

## 0.147 历史绕法

2026-08-13，0.147 的普通 Responses 路径仍使用顶层 `instructions`；Lite 路径把自定义基础指令转为 `developer` 输入消息。我们复制该版本的完整模型目录，只把 `gpt-5.6-sol.use_responses_lite` 改为 `false`，并通过用户级配置使共享 app-server 在启动时加载。A/B 请求与新会话探针验证了当时的恢复效果。原始细节保存在[历史兼容目录说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-catalogs/README.md)，其协议前提不适用于 0.162.1。

2026-10-16 实读 `rust-v0.147.0`，补齐顶层字段的来源：配置加载读取 `model_instructions_file` → `config.base_instructions` → 会话的 `base_instructions` → `get_base_instructions()` → `build_prompt()` 的 `Prompt.base_instructions`。`client.rs::build_responses_request()` 在普通分支用 `prompt.base_instructions.text.clone()` 赋给局部变量 `instructions`，随后写入 `ResponsesApiRequest { instructions, ... }`；Lite 分支把同一文本放进 developer 输入，令 `instructions` 为空。请求类型对空字符串使用 `skip_serializing_if`，因此 Lite 不发送顶层字段。这里的顶层 `instructions` 就是有效基础指令的发送位置，没有另外读取一份专属提示词文件；文件覆盖生效时，顶层内容就是自定义文件的文本。[配置读取](https://github.com/openai/codex/blob/rust-v0.147.0/codex-rs/core/src/config/mod.rs) [会话来源](https://github.com/openai/codex/blob/rust-v0.147.0/codex-rs/core/src/session/mod.rs) [Prompt 构造](https://github.com/openai/codex/blob/rust-v0.147.0/codex-rs/core/src/session/turn.rs) [字段赋值](https://github.com/openai/codex/blob/rust-v0.147.0/codex-rs/core/src/client.rs) [请求序列化](https://github.com/openai/codex/blob/rust-v0.147.0/codex-rs/codex-api/src/common.rs)

该链路与 [PR #51156 的差异](https://github.com/openai/codex/pull/51156/files) 一致：删除的是顶层字段及普通分支赋值，将基础文本统一转入输入消息。因此“请求顶层字段”和“模型报告额外存在的 Codex 提示词”必须分开表述；后者尚未追到服务端源码，不能称为客户端仍在发送的一份顶层 `instructions`。
