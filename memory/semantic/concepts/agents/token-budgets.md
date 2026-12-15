---
type: Research Record
title: Agent Harness 的输出上限与压缩预算
description: '少坤为 DARPA 选择了按共享对话预算的 80% 自动压缩，并按每次请求的剩余窗口动态计算输出上限，`k` 统一按 1024 换算。后端实现已通过提交门禁并合入 PR #56，4k 安全余量尚待真实模型请求校准。'
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/agents/token-budgets.md
  title: Agent Harness 的输出上限与压缩预算（重写前全文）
---

# Agent Harness 的输出上限与压缩预算

### 压缩时机与单次输出额度

固定输出上限可行的条件是每次发送前，完整输入、输出上限和安全余量之和都不超过共享窗口。一次工具返回就可能跨过压缩阈值，所以即便提前压缩，也要在请求组装完成后重新计量。输入包括系统说明、工具定义、历史消息、新消息和工具结果。生成文本、工具调用参数及供应商计入输出的推理 token 消耗本次输出额度。

调研的七种 Harness 中，DSH 原生 DeepSeek 路径保留固定输出额度，按 `floor(min(0.8W, W−O−65536))` 提前压缩。pi、Z Code、OpenCode 和 Kimi Code 的主要路径动态缩减输出，DSH 的 pi-ai 适配器也沿用动态算法。所查 Codex 普通 HTTP 和 WebSocket 请求省略 `max_output_tokens`，基础压缩阈值为窗口的 90%。Claude Code 文档公开了输出配置，内部逐次计算方式未完全披露。

### DARPA 合入的配置

少坤选择参照 pi 和 Z Code 动态计算。共享 `context_policy` 设 `context_budget_tokens: 256k`、`compaction_trigger: 80%`、`safety_margin_tokens: 4k`、`retained_user_tokens: 20000`。模型 `codex/codex` 设 `context_window: 256k`、`max_output_tokens: 64k`。旧字段 `token_limit`、`max_tokens` 会报错。`k` 等于 1024，十进制容量直接填整数。

压缩触发量取应用预算 `B` 的 `floor(B × p)`，这里是 209715 token。单次输出按实际模型窗口计算 `min(O, W−I−S)`。窗口 262144、配置上限 65536、余量 4096 时，输入 180000 可输出 65536，输入 200000 可输出 58048。压缩后重新计算，剩余额度非正就停止并保留历史。4k 借自 pi，尚未用真实请求校准。

主助手、子助手、模型切换和重试均逐次计量，摘要按自己的模型和序列化输入另算。修改 YAML 后需重启后端。PR #56 已合入 `main`，合并提交 `c6ed7735`，任务工作树已回收。Python 3.12.12 门禁通过 1702 项，跳过 36 项，排除外部服务测试 49 项，覆盖配置加载、SDK 对象及预算计算，未发送收费模型请求。

[《Agent Harness 的输出上限与压缩预算》的完整记录和引用](/archive/records/semantic/concepts/agents/token-budgets.md)
