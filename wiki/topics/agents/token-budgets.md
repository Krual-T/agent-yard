---
type: Research Record
title: Agent Harness 的输出上限与压缩预算
description: 核对七种 Agent Harness 的请求输出预算，记录 DARPA 的二进制 token 单位、80% 压缩配置、动态输出额度及实现验证
status: stable
generated:
  by: agent:jarvis
sources:
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/56
  - resource: https://github.com/deepseek-ai/deepseek-harness/tree/687f282e8625c6b8d11ff58211a90524be2e4317
  - resource: https://github.com/zai-org/ZCode/tree/3c5b227649371507ddc4eb46ac5133afe6db1cab
  - resource: https://github.com/earendil-works/pi/tree/936e5f40aede9327b9142b63506ed2b68bc6b4ac
  - resource: https://github.com/openai/codex/tree/30587d78850abf2bfc484ffb0ab0f71497cc9c05
  - resource: https://github.com/anomalyco/opencode/tree/4d30794bcf4dccdcadbcb1f62bb35b4943a96426
  - resource: https://github.com/MoonshotAI/kimi-code/tree/0325b755db46f865f2dc0bca0d6c3d95ad817fcb
  - resource: https://code.claude.com/docs/en/env-vars
---

# Agent Harness 的输出上限与压缩预算

核查日期：2026-10-23。研究问题：设置固定输出上限并提前压缩，是否足以代替逐次缩减输出额度；各家 Harness 当前怎样处理。源码核查覆盖普通模型请求、压缩阈值与输入计量，未发送收费模型请求，也未进行运行性能比较。

固定输出上限可以成立，条件是每次发送前完整输入都符合窗口预算。动态检查输入和动态修改输出额度是两项独立操作。pi、Z Code、OpenCode 和 Kimi Code 的主要请求路径采用动态输出额度；DSH 的原生 DeepSeek 路径保持配置额度，通过提前压缩预留空间；Codex 普通请求省略客户端输出上限。

本轮讨论中，汤少坤选择 DARPA 按 **80% 触发自动压缩，并采用 pi、Z Code 的动态输出额度计算方式**。这项选择记录于本会话；具体运行状态应以开发机的集成和验证结果为准。

## 公式怎样成立

| 符号 | 含义 |
| --- | --- |
| `W` | 模型真实的输入、输出共享窗口 |
| `I` | 本次完整请求的输入 token；估算值写作 `Î` |
| `O` | 配置希望保留的单次输出上限 |
| `S` | 输入计数误差、协议开销及检查后新增内容的预留量 |
| `T`、`p` | 压缩触发量及其占预算的比例；`p` 表示触发比例 |
| `B` | 应用选择的对话预算，可以小于 `W` |

输入包括系统说明、工具定义、历史对话、新用户消息、历史模型输出以及工具返回。本次模型生成的文本、工具调用参数及供应商计入输出额度的推理 token 使用输出预算。工具执行完返回的内容会成为下一次请求的输入。

固定输出上限的发送条件为：

```text
Î + O + S <= W
T <= W - O - S
```

若压缩使用应用预算 `B`，可以选择 `T = floor(min(p × B, W − O − S))`。每次组装完整请求后检查；超预算时先压缩，压缩后重新计量。单次工具结果可以跨过触发点，因此仅设置一个比例不足以代替发送前检查。压缩失败或单个内容无法缩小时，需要明确停止、截短内容或使用更大窗口。供应商另外声明输入上限时，还要满足该输入上限。

动态输出额度的共同结构为：

```text
O_request = min(O, W - Î - S)
```

这让较长输入使用一部分原本可供输出的空间。输入较短时仍可使用完整 `O`；接近窗口时 `O_request` 减少。各家对非正剩余量、最低输出量和超窗恢复的处理不同，公式使用估算值也需要额外余量。

以固定 `O=65,536`、示例 `S=8,192` 计算：

| 窗口口径 | 最大输入预算 | 最大触发比例 | 90% 触发时可预留的输出上限 |
| --- | ---: | ---: | ---: |
| `W=256,000` | 182,272 | 71.2% | 17,408 |
| `W=262,144` | 188,416 | 71.875% | 18,022，按输入向上取整保守计算 |

这里的 `S` 用于说明算术关系，尚未通过 DARPA 的实际请求校准。动态方案允许使用更高触发比例，并在窗口紧张时减少输出额度。

## 各家普通请求和压缩策略

| Harness | 普通请求的输出额度 | 默认压缩触发条件 | 核查依据 |
| --- | --- | --- | --- |
| DSH 原生 DeepSeek | 直接使用请求、模型或连接的配置额度 | `floor(min(0.8W, W−O−65,536))` | 固定源码，2026-10-17，0.2.1-rc.2 |
| DSH 的 pi-ai adapter | 调用 pi 的 `streamSimple`，沿用动态缩减 | DSH 压缩插件负责触发 | 当前依赖锁定 pi-ai 1.1.0 |
| Z Code | 剩余量为正时 `min(O, floor(W−Î−1,000))` | `max(0, W−min(O,21,000)−13,000)` | 固定源码，2026-10-20；官方说明相符 |
| pi | `min(O, max(1, W−Î−4,096))` | `C > W−16,384` | 固定源码，2026-10-22，1.4.0 |
| OpenCode | `min(O, max(1,024, W−M−ceil(1.15E)))`，`M` 为已测量量、`E` 为新增估算量 | 输入窗口减去 `max(15%×输入窗口,16,000)`；小窗口另有条件 | 固定官方 dev 源码 |
| Kimi Code | 配置正数 `O` 时 `max(1,min(O,W−Î))`；部分通道省略参数 | 通常为 `min(0.85×输入窗口, 输入窗口−50,000)` | 当前官方 kimi-code 源码 |
| Codex | HTTP、WebSocket 普通请求省略 `max_output_tokens` | 基础阈值为 `floor(0.9W)`，另有可配置计数范围和缓冲规则 | 固定官方 main 源码，2026-10-23 |
| Claude Code | 官方提供最大输出配置；未据文档推断全部请求的逐次计算过程 | 随模型和会话配置；原生 1M 模型通常约 967K | 当前官方文档 |

表中公式描述默认主要路径。自定义 Hook、模型切换、登录通道及摘要请求可能采用不同参数。OpenCode、Kimi 的独立输入窗口可以小于总窗口，比较时需要分别读取模型元数据。

### DSH：固定输出额度，提前预留完整额度

DSH 的原生请求直接序列化 `request.maxTokens ?? model.maxTokens ?? connection.maxTokens`。压缩插件从最新请求记录或 adapter 默认值取得 `O`，计算 `T=floor(min(0.8W,W−O−65,536))`；近期原文默认保留 `floor(0.16×(W−O))`。当前原生默认为 `W=1,000,000`、`O=256,000`，因此 `T=678,464`。65,536 另用于压缩余量和默认摘要输出上限。[请求序列化](https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/llm/llm-deepseek/src/serialize.ts#L147)、[压缩公式](https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/compaction/compaction-basic/src/config.ts#L172)、[模型默认值](https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/llm/llm-deepseek/src/defaults.ts#L5)

其压力检查发生在 `agent/pre-step`，本轮新用户输入、部分提示词和路由参数随后进入请求。压力压缩失败会记录 warning 并继续；供应商确认超窗后，插件可以强制压缩并重试。因此固定额度的效果还依赖余量覆盖检查后的新增内容。[执行顺序](https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/core/agent-loop/src/agent.ts#L267)、[失败与超窗恢复](https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/compaction/compaction-basic/src/index.ts#L158)

`llm-pi-ai` adapter 则调用 `Models.streamSimple`，当前锁定的 pi-ai 1.1.0 已有动态输出计算。[adapter 调用](https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/llm/llm-pi-ai/src/adapter.ts#L416)、[对应 pi 算法](https://github.com/earendil-works/pi/blob/abe508e1b89912adde45528136c3221eb69acdd7/packages/ai/src/api/simple-options.ts#L15)

### Z Code：较晚压缩，同时逐次减少输出额度

Z Code 已公开 CLI 与运行时源码。普通请求使用模型配置的输出额度，未声明时默认 32,000；每个模型步骤重新计算 `floor(W−Î−1,000)`，正数时与配置额度取较小值。剩余量非正或窗口未知时保留原额度，交由既有错误恢复路径处理。该计算包括工具调用后的模型续轮。[额度计算](https://github.com/zai-org/ZCode/blob/3c5b227649371507ddc4eb46ac5133afe6db1cab/apps/zcode-cli/packages/core/src/runtime/methods/model-token-limits.ts#L5)、[普通请求调用处](https://github.com/zai-org/ZCode/blob/3c5b227649371507ddc4eb46ac5133afe6db1cab/apps/zcode-cli/packages/core/src/runtime/methods/turn-model-step.ts#L243)

自动压缩最多按 21,000 预留输出，再减去默认 13,000 缓冲。`O=65,536` 时，256K 二进制窗口的触发量为 228,144。输出大于 21K 的模型仍可配置更高额度，临近窗口时由逐次计算减少实际请求额度。计量使用最近成功模型用量加后续消息估算，估算也纳入 assistant 工具调用参数和保留的 reasoning。[触发公式](https://github.com/zai-org/ZCode/blob/3c5b227649371507ddc4eb46ac5133afe6db1cab/apps/zcode-cli/packages/core/src/compact/policy.ts#L67)、[用量锚点与输入估算](https://github.com/zai-org/ZCode/blob/3c5b227649371507ddc4eb46ac5133afe6db1cab/apps/zcode-cli/packages/core/src/runtime/methods/compact.ts#L317)、[官方问答](https://zcode.z.ai/en/docs/qa)

### pi：压缩预留与输出预留分别配置

pi 的 `streamSimple` 将配置额度与 `W−Î−4,096` 比较，最低保留 1 token。自动压缩另按 `W−16,384` 触发，二者使用不同的预留量与估算器；因此靠近触发量时，实际输出额度可能已经显著低于配置值。部分 ChatGPT 登录通道和 `openai-codex-responses` 请求省略输出参数，应按具体 provider 判断。[动态输出](https://github.com/earendil-works/pi/blob/936e5f40aede9327b9142b63506ed2b68bc6b4ac/packages/ai/src/api/simple-options.ts#L15)、[压缩判断](https://github.com/earendil-works/pi/blob/936e5f40aede9327b9142b63506ed2b68bc6b4ac/packages/coding-agent/src/core/compaction/compaction.ts#L247)、[Codex 通道序列化](https://github.com/earendil-works/pi/blob/936e5f40aede9327b9142b63506ed2b68bc6b4ac/packages/ai/src/api/openai-codex-responses.ts#L542)

### OpenCode 与 Kimi Code：同样按剩余量计算

OpenCode 默认输出额度取模型上限，缺省 32,000，最高 256,000；对新增估算输入额外预留 15%。压缩使用 `limit.input || limit.context`；默认预留其 15%，窗口至少 32,000 时预留量至少 16,000。每个步骤发送前检查，工具返回计入下一次请求。请求 Hook 可以修改默认输出参数。[动态公式与默认值](https://github.com/anomalyco/opencode/blob/4d30794bcf4dccdcadbcb1f62bb35b4943a96426/packages/core/src/session/model-request.ts#L47)、[压缩计量与阈值](https://github.com/anomalyco/opencode/blob/4d30794bcf4dccdcadbcb1f62bb35b4943a96426/packages/core/src/session/compaction.ts#L1072)、[执行时机](https://github.com/anomalyco/opencode/blob/4d30794bcf4dccdcadbcb1f62bb35b4943a96426/packages/core/src/session/runner/llm.ts#L210)

Kimi Code 的输出配置优先采用手动 `maxCompletionTokens`，其次模型 `maxOutputSize`。正数时按剩余总窗口计算；原生 Kimi 通道未设置额度时，也可以直接采用剩余总窗口。明确配置零或负数会省略输出参数。压缩使用 `max_input_tokens ?? max_context_tokens`，默认 85% 和 50,000 预留量共同约束，在下一步骤开始前等待压缩。旧 `kimi-cli` 已归档，本次核查对象为官方新仓库 `kimi-code`。[配置来源](https://github.com/MoonshotAI/kimi-code/blob/0325b755db46f865f2dc0bca0d6c3d95ad817fcb/packages/agent-core-v2/src/llm-adapter/model/completion-budget.ts#L7)、[动态公式](https://github.com/MoonshotAI/kimi-code/blob/0325b755db46f865f2dc0bca0d6c3d95ad817fcb/packages/agent-core-v2/src/human/llm/protocol/format.ts#L13)、[默认压缩策略](https://github.com/MoonshotAI/kimi-code/blob/0325b755db46f865f2dc0bca0d6c3d95ad817fcb/packages/agent-core-v2/src/agent/fullCompaction/strategy.ts#L18)、[官方迁移说明](https://moonshotai.github.io/kimi-code/en/guides/migration)

这些算法中的最低输出额度和估算方法仍可能使请求超过真实容量；供应商超窗错误与压缩恢复继续发挥作用。

### Codex 与 Claude Code：分别说明证据范围

Codex 当前默认模型压缩阈值为 `floor(0.9W)`，显式 total 阈值可进一步降低。有效窗口还独立按 95% 计算，支持 `body_after_prefix` 等计量范围及可选缓冲。普通 HTTP、WebSocket 请求结构省略 `max_output_tokens`，客户端没有用剩余窗口逐次配置该参数。[模型阈值](https://github.com/openai/codex/blob/30587d78850abf2bfc484ffb0ab0f71497cc9c05/codex-rs/protocol/src/openai_models.rs#L522)、[上下文窗口处理](https://github.com/openai/codex/blob/30587d78850abf2bfc484ffb0ab0f71497cc9c05/codex-rs/core/src/session/context_window.rs#L53)、[请求结构](https://github.com/openai/codex/blob/30587d78850abf2bfc484ffb0ab0f71497cc9c05/codex-rs/codex-api/src/common.rs#L279)

Claude Code 官方提供 `CLAUDE_CODE_MAX_OUTPUT_TOKENS`，默认值及上限随模型变化，增加输出额度会减少压缩前可用输入空间。原生 1M 模型通常约在 967K 压缩，也支持会话和模型级压缩窗口。此次依据官方说明，未核查所有内部请求的逐次输出公式。[输出环境变量](https://code.claude.com/docs/en/env-vars)、[模型及压缩设置](https://code.claude.com/docs/en/model-config)

## DARPA 的配置与动态额度

2026-10-23，汤少坤确认 token 单位 `k` 按 **1024** 解释，并要求将共享对话预算、压缩百分比与安全余量写入模型 YAML，使用含义明确的字段名称。

任务分支中的配置为：

```yaml
context_policy:
  context_budget_tokens: 256k
  compaction_trigger: 80%
  safety_margin_tokens: 4k
  retained_user_tokens: 20000

codex/codex:
  context_window: 256k
  max_output_tokens: 64k
```

`context_policy` 是共享策略，其余根层键继续作为模型 ID。`context_window` 表示模型输入与输出共享的总窗口；`max_output_tokens` 表示配置希望使用的单次输出上限，模型工厂将其转换为 SDK 参数。旧模型字段 `token_limit`、`max_tokens` 会明确报错。

`256k = 262144`，`64k = 65536`，`4k = 4096`。带有小数的单位需要换算为完整 token，例如 `1.5k = 1536`；供应商原有的十进制容量继续填写整数，例如 `384000`。价格档位的 token 数量同样支持单位，`unit_tokens: 1000000` 保持每百万 token 的计价含义。

当前公式为：

```text
压缩触发量 T = floor(B × p) = floor(262144 × 80%) = 209715
本次输出上限 O_request = min(O, W - I - S)
发送条件：O_request > 0，且 I + O_request + S <= W
```

同一预算的 `90%` 触发量为 `floor(262144 × 90%) = 235929`。

压缩比例使用应用对话预算 `B`；输出额度使用本次实际模型的总窗口 `W`。以 `W=262144`、`O=65536`、`S=4096` 为例，输入 `180000` 时允许输出 `65536`；输入 `200000` 时允许输出 `58048`。达到 `209715` 时常规调用会先触发压缩。压缩后根据新输入再次计算，输出额度可以恢复。

`4096` 来自 pi 明确命名的 `CONTEXT_SAFETY_TOKENS`。本次读完固定版本源文件，文件没有解释选取该具体值的推导。DARPA 将其作为可配置的实现选择，尚未通过真实模型请求校准。该余量用于输入估算误差与请求开销。

实现位于 `fayu-dev-tsk` 的后端仓库 `/home/tsk/projects/darpa_fullstack/darpa_backend`，主要入口如下：

| 入口 | 行为 |
| --- | --- |
| `app/modules/agent/harness/model_factory/catalog.py` | 解析整数、二进制 k 单位与压缩百分比，校验模型窗口、输出上限和共享策略。 |
| `app/modules/agent/harness/model_factory/llm.py` | 创建真实 SDK 客户端，将输出配置用于请求，登记总窗口与计费元数据。SDK 模型的 `metadata.context_window` 保存总窗口，`profile.max_output_tokens` 保存输出配置上限。 |
| `app/modules/agent/harness/runtime_limits.py` | 从 YAML 取得共享预算、触发量、安全余量和用户原文保留预算；公开容量百分比使用同一触发量。 |
| `app/modules/agent/harness/middleware/model_token_budget.py` | 根据最终请求的系统说明、消息与工具定义估算完整输入，返回本次请求额度，不修改缓存模型。 |
| `app/modules/agent/harness/orchestrator.py` | 主助手与子助手共用预算处理；预算中间件位于模型切换及重试处理内部，备用尝试重新计算。 |
| `app/modules/agent/harness/middleware/context_compact.py`、`middleware/token_usage.py` | 摘要使用自己的模型窗口、输出上限和完整序列化输入，扣除相同余量；备用摘要模型按原始额度重新计算，并记录实际输出限额用于检查摘要是否耗尽额度。 |
| `app/core/model_configs/AGENTS.md` | 维护模型 YAML 旁的配置说明、输入输出定义、公式和数值示例。 |

工具返回进入下一次请求计量。输入与余量已经占满窗口时明确失败，原有会话历史继续保留。修改 YAML 后重启后端生效；模型服务实际支持的容量仍需与配置一致。

### 实现与验证状态

任务分支为 `user/tangshaokun/model-token-config`，由 `origin/main@5b0bd6d6` 创建。实现使用的独立工作树为 `/home/tsk/projects/worktrees/darpa/model-token-config/darpa_fullstack/darpa_backend`，已于 2026-10-23 回收。

运行代码提交为 `e571719b`，模型说明的 90% 计算示例另见 `0e3f23b1`。提交门禁在独立工作树的 Python 3.12.12 环境中执行，包含项目可选解析与存储依赖，结果为 **1702 passed、36 skipped、49 deselected**；排除的 49 项是外部服务测试。验证覆盖真实 loader、SDK 对象、确定性计算及共享消费者，没有发送收费模型请求。说明文档提交通过纯文档门禁。

汤少坤随后要求停止测试，直接从独立工作树向 `main` 提 PR。本任务当时已无测试进程，推送通过单次命令跳过 pre-push 测试，保留此前已通过的提交门禁结果。

已合并[后端 PR #56：明确模型 token 配置并动态计算输出上限](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/56)。创建时目标为 `main@5b0bd6d653b894c9b089f869e7998d149fac635a`，来源为 `user/tangshaokun/model-token-config@0e3f23b10d00289e9dfe3ae5ae05102083f55097`，包含上述两个主题提交。

2026-10-23 本人告知已经合并并要求检查、清理工作树。平台读回状态为 `MERGED`；实际采用普通 merge，合并提交为 `c6ed7735662584fb7ff42d79ff7305922abf3e98`，父提交分别为 `e2ff9904c0735b16964cfc14b852df7ffc4c87dd` 和来源 `0e3f23b10d00289e9dfe3ae5ae05102083f55097`。抓取后的 `origin/main@2b8507a9c936d9e351fb9eaa99b03949d87c4cb0` 包含原始主题提交；模型 YAML、目录解析、动态额度及压缩相关代码与来源版本一致。

回收前确认工作树没有未提交代码、进程工作目录或容器挂载，忽略内容均为本任务的虚拟环境、测试资料和日志。恢复测试生成目录的写入权限后，按后端、配套 fullstack 的顺序执行 `git worktree remove`，并移除空任务目录；两仓库工作树登记及目录均已移除。任务分支与提交保留，可重新创建工作树。开发机主后端仍为 `develop@ab766f46`。
