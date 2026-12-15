---
type: Research Record
title: Agent Harness 的输出上限与压缩预算
description: '少坤为 DARPA 选择了按共享对话预算的 80% 自动压缩，并按每次请求的剩余窗口动态计算输出上限，`k` 统一按 1024 换算。后端实现已通过提交门禁并合入 PR #56，4k 安全余量尚待真实模型请求校准。'
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/token-budgets.md
  title: Agent Harness 的输出上限与压缩预算（重写前全文）
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/56"
  title: "Agent Harness 的输出上限与压缩预算"
- resource: "https://github.com/deepseek-ai/deepseek-harness/tree/687f282e8625c6b8d11ff58211a90524be2e4317"
  title: "Agent Harness 的输出上限与压缩预算"
- resource: "https://github.com/zai-org/ZCode/tree/3c5b227649371507ddc4eb46ac5133afe6db1cab"
  title: "Agent Harness 的输出上限与压缩预算"
- resource: "https://github.com/earendil-works/pi/tree/936e5f40aede9327b9142b63506ed2b68bc6b4ac"
  title: "Agent Harness 的输出上限与压缩预算"
- resource: "https://github.com/openai/codex/tree/30587d78850abf2bfc484ffb0ab0f71497cc9c05"
  title: "Agent Harness 的输出上限与压缩预算"
- resource: "https://github.com/anomalyco/opencode/tree/4d30794bcf4dccdcadbcb1f62bb35b4943a96426"
  title: "Agent Harness 的输出上限与压缩预算"
- resource: "https://github.com/MoonshotAI/kimi-code/tree/0325b755db46f865f2dc0bca0d6c3d95ad817fcb"
  title: "Agent Harness 的输出上限与压缩预算"
- resource: "https://code.claude.com/docs/en/env-vars"
  title: "Agent Harness 的输出上限与压缩预算"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/llm/llm-deepseek/src/serialize.ts#L147"
  title: "请求序列化"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/compaction/compaction-basic/src/config.ts#L172"
  title: "压缩公式"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/llm/llm-deepseek/src/defaults.ts#L5"
  title: "模型默认值"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/core/agent-loop/src/agent.ts#L267"
  title: "执行顺序"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/compaction/compaction-basic/src/index.ts#L158"
  title: "失败与超窗恢复"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/687f282e8625c6b8d11ff58211a90524be2e4317/packages/llm/llm-pi-ai/src/adapter.ts#L416"
  title: "adapter 调用"
- resource: "https://github.com/earendil-works/pi/blob/abe508e1b89912adde45528136c3221eb69acdd7/packages/ai/src/api/simple-options.ts#L15"
  title: "对应 pi 算法"
- resource: "https://github.com/zai-org/ZCode/blob/3c5b227649371507ddc4eb46ac5133afe6db1cab/apps/zcode-cli/packages/core/src/runtime/methods/model-token-limits.ts#L5"
  title: "额度计算"
- resource: "https://github.com/zai-org/ZCode/blob/3c5b227649371507ddc4eb46ac5133afe6db1cab/apps/zcode-cli/packages/core/src/runtime/methods/turn-model-step.ts#L243"
  title: "普通请求调用处"
- resource: "https://github.com/zai-org/ZCode/blob/3c5b227649371507ddc4eb46ac5133afe6db1cab/apps/zcode-cli/packages/core/src/compact/policy.ts#L67"
  title: "触发公式"
- resource: "https://github.com/zai-org/ZCode/blob/3c5b227649371507ddc4eb46ac5133afe6db1cab/apps/zcode-cli/packages/core/src/runtime/methods/compact.ts#L317"
  title: "用量锚点与输入估算"
- resource: "https://zcode.z.ai/en/docs/qa"
  title: "官方问答"
- resource: "https://github.com/earendil-works/pi/blob/936e5f40aede9327b9142b63506ed2b68bc6b4ac/packages/ai/src/api/simple-options.ts#L15"
  title: "动态输出"
- resource: "https://github.com/earendil-works/pi/blob/936e5f40aede9327b9142b63506ed2b68bc6b4ac/packages/coding-agent/src/core/compaction/compaction.ts#L247"
  title: "压缩判断"
- resource: "https://github.com/earendil-works/pi/blob/936e5f40aede9327b9142b63506ed2b68bc6b4ac/packages/ai/src/api/openai-codex-responses.ts#L542"
  title: "Codex 通道序列化"
- resource: "https://github.com/anomalyco/opencode/blob/4d30794bcf4dccdcadbcb1f62bb35b4943a96426/packages/core/src/session/model-request.ts#L47"
  title: "动态公式与默认值"
- resource: "https://github.com/anomalyco/opencode/blob/4d30794bcf4dccdcadbcb1f62bb35b4943a96426/packages/core/src/session/compaction.ts#L1072"
  title: "压缩计量与阈值"
- resource: "https://github.com/anomalyco/opencode/blob/4d30794bcf4dccdcadbcb1f62bb35b4943a96426/packages/core/src/session/runner/llm.ts#L210"
  title: "执行时机"
- resource: "https://github.com/MoonshotAI/kimi-code/blob/0325b755db46f865f2dc0bca0d6c3d95ad817fcb/packages/agent-core-v2/src/llm-adapter/model/completion-budget.ts#L7"
  title: "配置来源"
- resource: "https://github.com/MoonshotAI/kimi-code/blob/0325b755db46f865f2dc0bca0d6c3d95ad817fcb/packages/agent-core-v2/src/human/llm/protocol/format.ts#L13"
  title: "动态公式"
- resource: "https://github.com/MoonshotAI/kimi-code/blob/0325b755db46f865f2dc0bca0d6c3d95ad817fcb/packages/agent-core-v2/src/agent/fullCompaction/strategy.ts#L18"
  title: "默认压缩策略"
- resource: "https://moonshotai.github.io/kimi-code/en/guides/migration"
  title: "官方迁移说明"
- resource: "https://github.com/openai/codex/blob/30587d78850abf2bfc484ffb0ab0f71497cc9c05/codex-rs/protocol/src/openai_models.rs#L522"
  title: "模型阈值"
- resource: "https://github.com/openai/codex/blob/30587d78850abf2bfc484ffb0ab0f71497cc9c05/codex-rs/core/src/session/context_window.rs#L53"
  title: "上下文窗口处理"
- resource: "https://github.com/openai/codex/blob/30587d78850abf2bfc484ffb0ab0f71497cc9c05/codex-rs/codex-api/src/common.rs#L279"
  title: "请求结构"
- resource: "https://code.claude.com/docs/en/model-config"
  title: "模型及压缩设置"
---

# Agent Harness 的输出上限与压缩预算

### 压缩时机与单次输出额度

固定输出上限可行的条件是每次发送前，完整输入、输出上限和安全余量之和都不超过共享窗口。一次工具返回就可能跨过压缩阈值，所以即便提前压缩，也要在请求组装完成后重新计量。输入包括系统说明、工具定义、历史消息、新消息和工具结果。生成文本、工具调用参数及供应商计入输出的推理 token 消耗本次输出额度。

调研的七种 Harness 中，DSH 原生 DeepSeek 路径保留固定输出额度，按 `floor(min(0.8W, W−O−65536))` 提前压缩。pi、Z Code、OpenCode 和 Kimi Code 的主要路径动态缩减输出，DSH 的 pi-ai 适配器也沿用动态算法。所查 Codex 普通 HTTP 和 WebSocket 请求省略 `max_output_tokens`，基础压缩阈值为窗口的 90%。Claude Code 文档公开了输出配置，内部逐次计算方式未完全披露。

### DARPA 合入的配置

少坤选择参照 pi 和 Z Code 动态计算。共享 `context_policy` 设 `context_budget_tokens: 256k`、`compaction_trigger: 80%`、`safety_margin_tokens: 4k`、`retained_user_tokens: 20000`。模型 `codex/codex` 设 `context_window: 256k`、`max_output_tokens: 64k`。旧字段 `token_limit`、`max_tokens` 会报错。`k` 等于 1024，十进制容量直接填整数。

压缩触发量取应用预算 `B` 的 `floor(B × p)`，这里是 209715 token。单次输出按实际模型窗口计算 `min(O, W−I−S)`。窗口 262144、配置上限 65536、余量 4096 时，输入 180000 可输出 65536，输入 200000 可输出 58048。压缩后重新计算，剩余额度非正就停止并保留历史。4k 借自 pi，尚未用真实请求校准。

主助手、子助手、模型切换和重试均逐次计量，摘要按自己的模型和序列化输入另算。修改 YAML 后需重启后端。PR #56 已合入 `main`，合并提交 `c6ed7735`，任务工作树已回收。Python 3.12.12 门禁通过 1702 项，跳过 36 项，排除外部服务测试 49 项，覆盖配置加载、SDK 对象及预算计算，未发送收费模型请求。

[《Agent Harness 的输出上限与压缩预算》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/token-budgets.md)
