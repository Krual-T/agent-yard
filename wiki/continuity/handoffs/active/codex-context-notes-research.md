---
type: Continuity Handoff
title: Codex Context Management Notes 架构与缓存研究
description: 恢复 API Key 模式下的 notes 实测、0.153.4 源码研究、飞书报告及尚未授权的后续改造边界
tags: [continuity, codex, context-management, notes, prompt-cache]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-06T17:06:01+08:00
sources:
  - id: owner-research-request
    resource: conversation://lifekernel/2026-09-06/codex-context-notes
    author: human:tang-shaokun
  - id: delivered-research-report
    resource: https://lawftech.feishu.cn/docx/LNOZd2MKSoPCZ2xkYqKcQXDlnIf
    author: process:codex
  - id: codex-versioned-source
    resource: https://github.com/openai/codex/tree/rust-v0.153.4
    author: organization:openai
---

# Codex Context Management Notes 架构与缓存研究

## 用户意图与当前成果

2026-09-06，汤少坤明确说明本机与开发机使用 API Key 方式。他希望研究 `context_management` notes 功能是什么、如何实现、架构如何组织以及如何处理缓存问题，重点已从“怎样打开”转为机制研究，并要求写成飞书云文档发给本人。

已完成并交付[《Codex Context Management Notes：架构、上下文切换与缓存机制》](https://lawftech.feishu.cn/docx/LNOZd2MKSoPCZ2xkYqKcQXDlnIf)。报告包含八章、架构图、窗口切换流程、缓存分析、九个工具的协议、任务示例与版本化源码引用。已回读文档、检查画板预览，并于 2026-09-06 17:06 通过 `work-report` 对应机器人私信本人；消息 ID 为 `om_x100b66e68156cca4ddbf9180f356b97`。

## 已核对的研究边界

- 代码基线为官方 `rust-v0.153.4`，提交 `3d2ee51ca2d5db578f328aa75e20aa22c0197c9a`；只读研究实现及测试，没有编译或执行整套源码测试。
- 两台机器临时启用 `features.context_management.experimental_mode=true` 后，普通模型请求成功，但没有可用 notes/history 工具。持久配置、登录方式和服务未因本次实验改变。源码启动门控对不合格的登录/后端配置静默跳过，因此不能把 feature list 的 true 等同于功能可用。
- 报告区分语义状态、`previous_response_id` 传输增量和 Prompt/KV 缓存。源码观察表明：notes/history 为跨窗口的外部语义状态；full-context 构建获取 hint，窗口内常规更新以追加为主；rollover 重建 active history，旧增量前缀关系失效，但不能据此声称服务器清空全部 KV。
- Notes 的一致性、容量、作用域和字面搜索属于客户端工具契约；服务端物理存储、索引实现、保留周期和 KV 淘汰机制未公开。本次未得到真实 notes 成功环境下的命中率、成本或任务准确率数据。

## 后续边界

当前请求已完成，没有实施替代方案、修改权限校验或更换登录方式的授权。若继续研究 API Key runtime 的类似能力，先以飞书报告恢复上下文，再明确需要实现的存储、历史回查、窗口控制与评测范围，不把“翻转开关”当作完整方案。

另有独立问题：本机实测出现 `gpt-6-astra` 的 `fallback metadata` 警告，已定位到仍固定旧模型目录；本次只报告，没有顺带修复。飞书 CLI 在交付时提示 `1.0.81 → 1.0.93` 可升级，本次没有升级。
