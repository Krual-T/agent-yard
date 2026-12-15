---
type: Research Note
title: Codex Yard 多供应商二级选模与 DeepSeek 接入调研
description: Yard 在 Codex CLI `0.164.0` 上实现了按供应商分组的二级选模，由 Codex 直连上游，无需额外网关。该版本可以释放全部订阅后沿用原对话 ID 切换供应商，升级到 `0.166.0` 及以后需重新处理历史延续。
tags:
- codex
- codex-yard
- deepseek
- model-provider
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/codex-yard/providers/deepseek-provider.md
  title: Codex Yard 多供应商二级选模与 DeepSeek 接入调研（重写前全文）
---

# Codex Yard 多供应商二级选模与 DeepSeek 接入调研

少坤希望在 Settings 管理配置里已有的供应商，平时从同一个菜单选模型和推理档位，省去手动切换左下角供应商的步骤。采用的方案由 Yard 组织目录和选择，Codex 按所选供应商直接请求上游。当时的 CLI `0.164.0` 已够用。

### 模型与供应商一起选择

一级菜单列出启用的供应商，二级列模型，档位随模型能力变化。用 `provider + model` 区分同名模型。每个对话独立保存三项选择，新对话页的选择更新后续默认值。启停状态按执行主机保存，禁用后隐藏目录并拦截后续选用，正在运行的任务继续。

全局 `model_catalog_json` 会替换内置目录，因此 DeepSeek 目录只注入其所属会话。远端使用自己的 profile 目录或 DeepSeek 内置元数据。本机保留原默认 `OpenAI` 和 `gpt-6.1-sol`。

DeepSeek 使用官方 Responses API，多轮请求需回放历史。实查 `/models` 返回 `deepseek-v4-pro` 和 `deepseek-flash`，两者均有 `low`、`high`、`max` 三档。V4 Pro 适合编码，目录声明文本输入，实测完成了命令工具调用和结果回传。Flash 是较快的备选，官方目录列有图片输入，本轮未实测图片。

### 同一对话切换供应商的版本条件

在 `0.164.0` 上，已加载的对话直接调用 `thread/resume` 会继续使用原供应商。两个客户端同时订阅时，只释放一个也无效。Yard 按对话串行处理选模和发送，等对话空闲后释放自己持有的全部订阅，再带新供应商和模型恢复，核对返回值后恢复其他订阅。往返切换保留原 ID、历史、工作目录、沙箱网络权限、审批策略及 Plan 模式。任务运行中、会话尚未落盘、外部沙箱或其他客户端仍占用时提示原因，切换失败就不发请求。

OpenAI SDK 文档要求 CLI `0.166.0` 起按已保存的供应商恢复，跨供应商用 `thread_fork` 延续历史。升级时要重新验证这条路径。

本轮通过 255 项测试，`9242ec6c` 部署到正式 8765，393px 手机菜单通过复验。独立仓库发布为 `aca30b56`，只增加一条 Yard 提交，未带入 LifeKernel 历史，CI 通过。

[独立仓库main发布Yard模块快照，唯一父节点为前一公开版本](https://github.com/Krual-T/codex-yard/commit/aca30b56cfc9d29e75bec3c32a9baa81f9032cf5)

延伸阅读　[Agent Yard](/semantic/entities/projects/agent-task-workbench.md)

[《Codex Yard 多供应商二级选模与 DeepSeek 接入调研》的完整记录和引用](/archive/records/semantic/entities/projects/codex-yard/providers/deepseek-provider.md)
