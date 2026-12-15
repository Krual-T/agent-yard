---
type: Investigation
title: Codex 基础提示词覆盖与模型目录兼容性
description: Codex 0.162.1 把基础提示词统一放入 `developer` 输入消息，关闭 Responses Lite 已无法恢复 0.147 的顶层 `instructions` 发送方式。少坤选择保留 `model_instructions_file`，继续使用自动维护的模型目录，并删除旧兼容 JSON。
tags:
- codex
- instructions
- model-catalog
- responses-lite
- compatibility
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/codex/instruction-override.md
  title: Codex 基础提示词覆盖与模型目录兼容性（重写前全文）
---

# Codex 基础提示词覆盖与模型目录兼容性

## 为什么关闭 Lite 曾经有效

Codex 0.147 的普通 Responses 请求把会话有效基础指令写入顶层 `instructions`，Lite 则放入 `developer` 消息。当时复制完整模型目录，只把 `gpt-5.6-sol.use_responses_lite` 改为 `false`，让共享 app-server 启动时加载，A/B 请求和新会话都验证了替换效果。

PR #51156 从 HTTP 和 WebSocket 请求结构中删除了顶层字段。到 0.162.1，本机 CLI、daemon 和 Desktop app-server 均为这个版本。源码、上游测试和本地模拟端点捕获的请求一致，开关 Lite 都把基础指令放入 `developer` 输入。

在当时配置名为 `OpenAI` 的自定义服务上，我用 `gpt-6-astra` 做了三次无历史的合成探针。Lite 和普通模式下，模型都报告同时看到了 Codex 与 OverrideProbe 身份。直接调用普通 Responses 并把合成指令放到顶层时，模型只报告 OverrideProbe。额外身份的服务端来源尚未查明，官方直连行为也未验证。

## Jarvis 提示词怎样维护

0.162.1 初始化会话时依次选用配置、历史、模型目录模板。配置内依次优先采用直接传入的 `base_instructions`、`model_instructions_file`、TOML `instructions`。文件在加载配置时读取，修改后应重新加载并用新会话验证。`developer_instructions` 另行追加，权限、沙箱和环境也有独立来源。

少坤选择保留文件入口，当时 `latest.instructions.md` 指向 `jarvis-v22.instructions.md`。旧兼容 JSON 已删除，可从 Git `17ef036` 恢复。`model_catalog_json` 会接管完整静态目录，换模板仍改变不了发送位置。确需覆盖元数据时，应从对应客户端或服务重新导出目录，逐次升级核对差异，避免手改自动刷新的缓存。

## 仍待验证的兼容方案

我建议先查现有网关能否精确搬移自定义基础指令，再比较本地适配层和客户端补丁。普通 Responses 每次生成都需回填顶层字段，`previous_response_id` 不会继承上轮指令。还要保留其他开发者消息，处理 Lite 工具格式和历史重复，验证 WebSocket、工具调用、续聊与压缩。调查时未部署任何改写方案。

[《Codex 基础提示词覆盖与模型目录兼容性》的完整记录和引用](/archive/records/semantic/concepts/codex/instruction-override.md)
