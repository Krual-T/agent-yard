---
type: Research Record
title: 上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA
description: 上下文整理要分别决定何时触发、哪些旧内容参加摘要、保留多少近期原文。DARPA 曾采用256,000 token 预算和90%整理点，后来改选80%，早期调研还发现摘要可能只读到旧段末尾约4K token。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/context-compaction.md
  title: 上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/context-compaction-harness-research-20261015.md"
  title: "上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA · original-research-record"
- resource: "https://pi.dev/docs/latest/compaction"
  title: "官方整理文档"
- resource: "https://github.com/earendil-works/pi/blob/b06c1f2cf1dea6af8748ddeee18c23587d2cb7c6/packages/coding-agent/src/core/compaction/compaction.ts"
  title: "固定版本 compaction.ts"
- resource: "https://github.com/earendil-works/pi/blob/b06c1f2cf1dea6af8748ddeee18c23587d2cb7c6/packages/coding-agent/src/core/agent-session.ts"
  title: "上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA · agent-session.ts"
- resource: "https://github.com/earendil-works/pi/blob/b06c1f2cf1dea6af8748ddeee18c23587d2cb7c6/packages/coding-agent/src/modes/interactive/components/footer.ts"
  title: "上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA · footer.ts"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/compaction/compaction-basic/src/config.ts"
  title: "配置源码"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/compaction/compaction-basic/README.md"
  title: "官方包说明"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/compaction/compaction-basic/src/summarizer.ts"
  title: "上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA · summarizer.ts"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/compaction/compaction-basic/src/region.ts"
  title: "上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA · region.ts"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/client/ui-conversation/src/client/skeleton/ContextMeter.tsx"
  title: "上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA · ContextMeter.tsx"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/571902028a75c64c1d767f4ae5fd099485f0ddf0/packages/llm/token-meter/src/usage-projection.ts"
  title: "上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA · usage-projection.ts"
- resource: "https://code.claude.com/docs/en/model-config#default-auto-compact-thresholds"
  title: "模型与整理窗口"
- resource: "https://code.claude.com/docs/en/env-vars"
  title: "环境变量"
- resource: "https://code.claude.com/docs/en/how-claude-code-works#when-context-fills-up"
  title: "工作机制"
- resource: "https://code.claude.com/docs/en/context-window#what-survives-compaction"
  title: "整理后保留与重载内容"
- resource: "https://code.claude.com/docs/en/statusline#context-window-fields"
  title: "状态栏字段"
- resource: "https://zcode.z.ai/en/docs/configuration#per-model-advanced-settings"
  title: "模型设置"
- resource: "https://zcode.z.ai/en/docs/commands"
  title: "命令说明"
- resource: "https://learn.chatgpt.com/docs/config-file/config-reference"
  title: "配置参考"
- resource: "https://developers.openai.com/api/docs/guides/compaction"
  title: "Compaction 官方说明"
- resource: "https://learn.chatgpt.com/docs/developer-commands"
  title: "命令说明"
- resource: "https://learn.chatgpt.com/docs/app-server"
  title: "上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA · App Server"
---

# 上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA

## 百分比要连同分母一起看

DARPA 早期对标主助手配置 `deepseek/deepseek-v4-pro-thinking`，模型输入容量为1,048,576 token，`max_tokens` 为384,000。主子助手按容量70%触发整理，约734,003 token，近期原文保留10%，约104,858 token。

少坤当时选定独立的应用对话预算256,000 token，90%即230,400就整理，近期原文保留25,600。虽然比例提高了，实际会更早整理。模型容量元数据仍保留原义。后来 DARPA 又选了80%整理点，230,400及下述显示算法属于此前的90%方案。

当时黑色浮层标题为“本次对话记忆”，只显示“已用 XX%”和“内容较多时会自动整理”。后端用实际输入量除以230,400，最高显示99%，例如158,700约为69%。用量为零或空时隐藏。触发整理可参考估算和最近匹配供应商的总用量，界面等正常请求返回实际输入量再更新，摘要请求用量另计。

## 摘要能否接住早期要求

当时安装的 LangChain 1.4.0 默认把待总结旧段裁到末尾约4,000 token，再用摘要替换整段。最初目标、早期约束甚至上一份摘要都可能没进入总结。`trim_tokens_to_summarize=None` 可让选中的旧段完整参与，但要给摘要指令和输出留足空间。验证时应跨两次整理检查早期约束，再试长工具返回和整理取消后的容量更新。这次调研缺少上述业务实测。

## 五种实现提供的取舍

Pi 默认预留16,384 token，保留最近约20,000原文，显式合并旧摘要并保护工具调用与结果的配对。DSH 取 `floor(min(0.8W, W−O−65,536))`，其中 W 为窗口、O 为输出预算，近期保留 `0.16×(W−O)`，先裁大工具结果，必要时才总结。真实总窗口较小时，输出余量尤其重要。

Claude Code 当时原生1M模型约在967K整理，可独立设置整理窗口，并从文件重载规则和工作材料。智谱 Z Code 通常为输出和缓冲预留约34K，128K约在94K整理，1M约在966K。Codex 单设 `model_auto_compact_token_limit`，按供应商能力采用本地或远程整理，整理事件与用量更新分开发送。

延伸阅读　[DARPA 对话容量与上下文整理](/semantic/entities/projects/darpa/agent/context-memory.md) · [Agent Harness 的输出上限与压缩预算](/semantic/concepts/agents/token-budgets.md)

[《上下文整理：Pi、DSH、Claude Code、Z Code、Codex 与 DARPA》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/context-compaction.md)
