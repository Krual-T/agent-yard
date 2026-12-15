---
type: Research Record
title: "上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA"
description: "研究记录：上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/context-compaction-harness-research-20261015.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:15+08:00"
---

# 上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA

2026-10-23 的输出额度、最新源码及 DARPA 80% 选择见[Agent Harness 的输出上限与压缩预算](/semantic/concepts/agents/token-budgets.md)。下文保留 2026-10-15 的调研范围与当时需求。

调研日期：2026-10-15。用途：决定 DARPA 的整理预算、触发阈值和面向普通用户的提示。用户明确“GLM”指智谱 Z Code。本文保留五家的研究依据，并同步用户确定的 DARPA 容量显示规则；运行版本与验证结果见开发环境记录。

DARPA 核查位置为 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack` 及其独立后端仓库 `darpa_backend`，均为 `develop`。研究记录保存在本机 LifeKernel 的 `main`。Pi 源码固定到 `b06c1f2cf1dea6af8748ddeee18c23587d2cb7c6`，DSH 固定到 `571902028a75c64c1d767f4ae5fd099485f0ddf0`；Claude Code、Z Code、Codex 的产品行为以当日打开的官方文档为依据。不同发布版本和模型可以使用不同策略。

## 用户确定的行为

支持将 DARPA 的**对话使用预算设为 256,000 token、常规整理点设为 230,400 token，即 90%**。这是一项应用预算选择：它限制每次继续携带多少对话内容，不能据此改变模型服务的真实容量声明。

黑色浮层只展示“已用 XX%”与“内容较多时会自动整理”。后端按实际输入量除以 230,400 计算百分比，最高显示 99%，前端不展示 token 数字和分母。整理过程使用已有开始、完成、失败、取消状态。整理完成后的容量需要等待正常请求返回实际用量，摘要请求的用量不作为新的对话用量。

现有摘要输入只保留末尾约 4K 的问题仍待单独处理。触发阈值、摘要覆盖范围、近期原文保留预算是三个独立参数；改变阈值与显示百分比不会改善摘要对早期信息的覆盖。

## 五家的触发与保留策略

| 工具 | 自动整理触发 | 整理后的内容 | 对用户的呈现 |
| --- | --- | --- | --- |
| Pi | `已用 > 窗口 − 16,384`，预留量可配置；另有超限恢复和手动 `/compact` | 旧摘要与新增旧消息合并为结构化摘要，默认保留最近约 20,000 token 原文；调整工具调用边界 | 页脚显示百分比、容量与自动整理标记；有整理生命周期事件 |
| DSH | 默认 `floor(min(窗口 × 80%, 窗口 − 输出预算 − 65,536))`；另有超限恢复和 `/compact` | 可先裁剪过大工具结果，再总结旧段；默认保留“窗口减输出预算”的最近 16% 原文 | 小圆环、百分比、展开分项；整理写入开始和结束事件 |
| Claude Code | 按模型和会话配置；当前原生 1M 模型默认约 967K，支持单独设置整理窗口 | 先清理旧工具输出，必要时生成摘要；重新注入项目规则、记忆及工作材料 | `/context` 分项；状态栏提供实际输入用量百分比；整理窗口与显示窗口可以不同 |
| 智谱 Z Code | 官方说明预留输出和缓冲合计约 34K；128K 约在 94K，1M 约在 966K 整理 | 官方说明保留关键信息；具体摘要模板、原文保留预算和多轮摘要算法未公开核实 | 有容量及估算分项；支持 `/compact`，当前没有面向用户的自动整理开关或阈值设置 |
| Codex | 独立的 `model_auto_compact_token_limit`，未设置时采用模型默认；另有手动 `/compact` | 根据 provider 能力使用本地整理或远程整理；OpenAI 远程方案使用加密的压缩状态及保留内容 | 状态与用量事件分开；`contextCompaction` 有 started/completed 生命周期 |

Pi、DSH 的公式来自固定版本源码；其余来自官方文档。上述数字描述实现默认值，不代表在 DARPA 业务上的最优参数。

### Pi：固定预留空间，连续更新摘要

Pi 默认预留 16,384 token 供模型继续输出。在 256,000 窗口下，这相当于超过 239,616 token、约 93.6% 时整理；百分比随窗口大小变化。它在工具执行完、即将继续模型调用时检查，也在提交新提示前检查；确认超限后可以整理并重试一次。[官方整理文档](https://pi.dev/docs/latest/compaction)

摘要保留目标、约束与偏好、进度、关键决策、后续步骤、重要资料及文件操作。下一次整理显式读取 `previousSummary`，把新增历史合入其中。切点进入一个长回合时，还会单独总结该回合较早部分，与历史摘要一起供后续继续。近期原文默认预算为 20,000 token，并保护工具调用与结果的关系。这里没有 DARPA 当前“只把待整理区间末尾 4K 交给摘要模型”的固定裁剪。[固定版本 compaction.ts](https://github.com/earendil-works/pi/blob/b06c1f2cf1dea6af8748ddeee18c23587d2cb7c6/packages/coding-agent/src/core/compaction/compaction.ts)

Pi 的用量优先采用供应商 `totalTokens`，否则合计输入、输出与缓存，并估算新增内容。整理后尚无新响应时，容量读数返回未知，页脚显示 `?`；页脚的 70%/90% 变色点属于显示规则，不能当作默认整理阈值。[agent-session.ts](https://github.com/earendil-works/pi/blob/b06c1f2cf1dea6af8748ddeee18c23587d2cb7c6/packages/coding-agent/src/core/agent-session.ts) · [footer.ts](https://github.com/earendil-works/pi/blob/b06c1f2cf1dea6af8748ddeee18c23587d2cb7c6/packages/coding-agent/src/modes/interactive/components/footer.ts)

### DSH：百分比与绝对余量共同约束

DSH 的 `compaction-basic` 同时考虑窗口 `W`、本次请求的输出预算 `O` 和额外余量 `B`。默认 `B=65,536`，触发点是 `floor(min(0.8W, W−O−B))`。所以“DSH 默认 80%”只是公式中的一个条件；输出预算较大时会更早整理。近期原文默认是 `0.16×(W−O)`，可改为固定 token 数，并支持每个 provider/model 单独覆盖。[配置源码](https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/compaction/compaction-basic/src/config.ts)

满足触发条件后，可选插件先裁剪过大工具输出；如果已经降到阈值以下，就不必调用摘要模型。需要摘要时，系统说明、工具定义与选中的旧消息进入摘要请求，近期消息原文保留。摘要明确要求合并仍然有效的旧摘要信息、吸收新事实，并去除过时内容。它还检查摘要是否真正缩小了旧段；输出达到上限而未完成时不采用该摘要。[官方包说明](https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/compaction/compaction-basic/README.md) · [summarizer.ts](https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/compaction/compaction-basic/src/summarizer.ts)

整理记录为 `compaction/start`、摘要与替换记录、`compaction/end`。模型看到的历史通过这些记录重新组织，原始事件仍可追踪。摘要失败时保留最近已持久保存的状态；若此前已经裁剪工具结果，该裁剪仍然有效。[region.ts](https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/compaction/compaction-basic/src/region.ts)

界面以供应商用量为基准，再叠加消息增减的估算，因此整理后能够立即反映容量下降，数值带 `~`。点击圆环展开系统说明、工具、对话分项；所查组件没有展示整理阈值。这个估算策略与 DARPA 已确认“等待实际用量再展示”的需求不同。[ContextMeter.tsx](https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/client/ui-conversation/src/client/skeleton/ContextMeter.tsx) · [usage-projection.ts](https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/llm/token-meter/src/usage-projection.ts)

### Claude Code：整理窗口可以独立配置，工作材料会重新加载

当前英文文档按模型描述默认阈值：原生 1M 模型约在 967K 整理，其他会话存在模型容量边界和云端策略差异。用户可通过 `/autocompact`、设置或环境变量指定整理窗口。`CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` 在适用会话中只允许提前触发，不能提高默认阈值。本次不采用“所有 Claude Code 固定 95%”这一概括。[模型与整理窗口](https://code.claude.com/docs/en/model-config#default-auto-compact-thresholds) · [环境变量](https://code.claude.com/docs/en/env-vars)

它先清理较旧工具输出，再按需总结。用户请求和关键代码进入摘要，但较早指令的细节可能损失；可在项目规则中指定摘要重点。反复整理仍被单个巨大内容填满时会停止并提示错误。[工作机制](https://code.claude.com/docs/en/how-claude-code-works#when-context-fills-up)

整理后，系统说明继续适用，根目录规则、自动记忆及计划从文件重新注入；按路径生效的规则按需加载。近期文件会按上限重新读取，已调用 Skill 也有单项和总量限制。这说明持续有效的工作材料可以从权威文件恢复，不能全部依赖对话摘要。[整理后保留与重载内容](https://code.claude.com/docs/en/context-window#what-survives-compaction)

状态栏百分比只计算输入侧，包括缓存输入，不包含当次输出。首次请求前以及 `/compact` 后到下一次请求之间，`current_usage` 为 `null`。设置较小整理窗口后，状态栏分母仍是模型完整窗口，官方明确提示这个百分比将不能直接表示整理点。[状态栏字段](https://code.claude.com/docs/en/statusline#context-window-fields) · [整理窗口环境变量](https://code.claude.com/docs/en/env-vars)

### 智谱 Z Code：按输出与缓冲预留，内部摘要细节尚未公开核实

Z Code 官方说明，输出与安全缓冲通常共预留约 34K，增加最大输出会让整理更早发生。因此同样一套机制，在 128K 窗口中约 73.4% 就整理，在 1M 中约 96.6% 整理。按其示例口径推算，256K 时约为 222K、86.7%；这是基于文档示例的计算，不是对 Z Code 256K 会话的运行测量。[模型设置](https://zcode.z.ai/en/docs/configuration#per-model-advanced-settings)

它提供 `/compact`，官方表述为保留关键信息后继续长对话。没有核实到当前版本的摘要 Prompt、固定近期保留量、旧摘要合并算法或完整失败处理，不能从使用 GLM 模型推断这些实现。[命令说明](https://zcode.z.ai/en/docs/commands)

界面有容量总量和本地估算分项，两者统计口径不同，各分项之和不保证与总量一致。自动整理目前没有用户可调开关或阈值；自定义供应商的窗口可编辑，套餐内建模型则由服务端决定。[模型设置](https://zcode.z.ai/en/docs/configuration#per-model-advanced-settings)

### Codex：阈值独立于窗口，远程压缩可以携带机器状态

Codex 配置将 `model_context_window` 与 `model_auto_compact_token_limit` 分开。阈值未设置时使用模型默认；计数范围默认是整个当前上下文，也可配置为携带的压缩前缀之后新增的部分。provider 的 `remote_compaction` 能力决定使用本地整理或通过 Responses 触发远程整理，模型与回合设置还能进一步限制能力。[配置参考](https://learn.chatgpt.com/docs/config-file/config-reference)

OpenAI Responses 的远程整理产物包含不透明的加密压缩状态，可能同时保留部分原消息。服务端可在达到阈值时边运行边整理；独立 `/responses/compact` 则返回下一次应完整携带的窗口。这份加密状态旨在继续任务，无法作为普通摘要文本展示给用户。API 支持的方式不能直接视为每个 Codex provider 都采用的方式。[Compaction 官方说明](https://developers.openai.com/api/docs/guides/compaction)

Codex 提供 `/compact` 和 `/status`。App Server 单独发送 `thread/tokenUsage/updated`；整理通过 `contextCompaction` 的 `item/started` 与 `item/completed` 表达。这个接口结构支持“整理状态先变化、实际容量稍后更新”。官方配置未给出全产品统一百分比，本轮不将个别旧版源码中的比例推广为当前默认。[命令说明](https://learn.chatgpt.com/docs/developer-commands) · [App Server](https://learn.chatgpt.com/docs/app-server)

## DARPA 当前代码意味着什么

调研时的开发机基线如下，代码路径相对后端仓库；下方另列用户确定的显示与整理策略：

| 事实 | 位置或依据 |
| --- | --- |
| 对标主助手使用 `deepseek/deepseek-v4-pro-thinking` | `app/modules/agent/applications/benchmarking/assistants/main/definition.py:13` |
| 该配置 `token_limit=1048576`、`max_tokens=384000` | `app/core/model_configs/agent_models.yaml:197` |
| `token_limit` 被写入模型 `profile.max_input_tokens` | `app/modules/agent/harness/model_factory/llm.py:137` |
| 主助手 70% 触发，近期原文预算 10% | `app/modules/agent/harness/orchestrator.py:538` |
| 子助手使用相同比例 | `app/modules/agent/harness/tools/spawn_agent.py:680` |
| LangChain 1.4.0 默认摘要输入裁剪上限为 4,000 | 开发机安装的 `langchain/agents/middleware/summarization.py:99`、`:260`、`:892` |
| 触发同时参考估算消息量及匹配供应商的最近回复 `total_tokens` | 同文件 `:595`、`:617` |

按现有配置，70% 对应约 734,003 token。拟议的 256,000×90%=230,400，意味着更早整理，通常也会更频繁。不能把“百分比从 70 提升到 90”理解为允许保留更多原文。这里的 1M 是开发机配置事实，本轮未重新测量供应商极限。

当前 `keep=("fraction", 0.10)` 以模型 profile 的容量计算。若仅将触发改成绝对 230,400、继续保留原来的 fraction，近期保留预算仍约 104,858。若目标是 256K 策略下的最近 10%，则应明确为 25,600 token。整理后总量还包括摘要、系统说明和工具定义，不能直接显示“降至 10%”。

现有摘要缺口是：旧消息先被裁剪为末尾约 4K，再用摘要替换整个旧段。更早的约束、原始目标与上一份摘要可能因此未参与总结。实装库支持 `trim_tokens_to_summarize=None`，可让整个选中旧段进入总结。采用时仍需保证摘要请求连同说明和输出预算适合摘要模型，并明确摘要输出上限。本文没有声称某个实际业务会话已经丢失具体事实，也没有运行新的模型验收。

## 256K + 90% 的实现边界

建议保留供应商模型容量元数据，另设应用对话预算。当前对标模型配置有 1M 容量，因此 256K 可以作为输入历史的主动整理预算；它剩余的 25.6K 是该预算内的增长余量，不能解释为模型全部输出空间。若未来使用真实总窗口只有 256K 的模型，应像 DSH 一样让最终整理点受“真实窗口减输出预算及必要余量”约束。

用户确定使用 230,400 作为百分比的分母，界面只显示百分比，最高 99%。后端整理触发与公开百分比共用这个阈值，近期原文保留预算为 25,600。沿用 `Thread.context_usage` 及 status/SSE：数据库继续保存实际 `input_tokens` 和模型容量 `context_limit_tokens`，读取和生成公开事件时计算 `used_percentage`。派生百分比不写入线程快照，已有会话读取时也会按当前阈值计算。模型容量元数据保持原义。

触发用量和 UI 用量仍有区别：触发可以采用估算及上一条匹配供应商的 `total_tokens`，UI 仅采用实际输入量。本轮修改阈值与显示，不重写计数机制。用户输入或工具返回一次跨过阈值时，界面可能直接进入整理，无须先显示 99%。后续若统一口径，应以“下次请求将携带的输入内容”为依据，用真实 usage 校准新增内容的估算。

验证需要回答三个实际问题：早期约束和上一份摘要能否跨两次整理保留；长工具返回后是否仍能发出有效请求；整理事件、取消与下一次实际用量是否按顺序更新。当前研究不提供这三个问题的业务运行结果。

## 面向不了解 Agent 的用户

容量表示助手当前随回答一起参考的内容，包括对话、资料和工作说明。历史聊天可以保存得更长，但每次回答只携带其中的摘要与近期内容。整理会把较早内容浓缩成摘要，细节可能减少；聊天记录和原始文件仍保留。界面应说明自动整理的作用，不能承诺所有信息都完整记住。

用户确定的黑色浮层文案如下；示例实际输入 158,700，按 230,400 计算约为 69%：

> **本次对话记忆**
>
> 已用 69%
>
> 内容较多时会自动整理

常态保留小圆环，填充和 hover 使用同一个百分比，最高显示 99%。分母及 token 数值由后端处理，前端不展示，也不再提示“接近 90%”。

实际用量为 0 或空时隐藏容量。整理过程继续使用已有运行、完成、失败与取消记录。本轮只调整容量算法和浮层；“整理后至新请求返回期间隐藏旧容量读数”仍是产品建议，未纳入本轮实现。

实施、验证与部署状态见 [DARPA 上下文整理记录](/semantic/entities/projects/darpa/agent/context-memory.md)。摘要输入只覆盖末尾约 4K 的问题仍需单独处理。
