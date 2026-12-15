---
type: Research Report
title: dsh-context 0.74.0 实现逻辑与上下文还原边界
description: dsh-context 0.74.0 利用 DSH 会话日志重建上下文，适合分析占用、变化趋势和压缩效果。若要精确还原历史请求，还需解决摘要位置错乱和旧系统提示词丢失两个问题。
tags:
- dsh
- dsh-context
- context
- projection
- token
- research
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/dsh-context.md
  title: dsh-context 0.74.0 实现逻辑与上下文还原边界（重写前全文）
- resource: "https://github.com/bowenliang123/dsh-context/tree/14aa60d33e829eb6bbcc8bdcea9f97819b24caea"
  title: "dsh-context 0.74.0 源码"
- resource: "https://github.com/deepseek-ai/deepseek-harness/tree/687f282e8625c6b8d11ff58211a90524be2e4317"
  title: "DeepSeek Harness dsh-v0.2.1-rc.2 源码"
---

# dsh-context 0.74.0 实现逻辑与上下文还原边界

DSH 负责组装模型请求和执行压缩，dsh-context 负责解释这些操作留下的事件。我对照了插件 `0.74.0`（`14aa60d`）和 DeepSeek Harness `dsh-v0.2.1-rc.2`（`687f282`）的源码。

### 怎样从日志重建上下文

插件用三个投影增量处理持久日志。`contextTimeline` 维护消息、请求、压缩和文件活动，`contextHeaders` 保存工具配置变化，`contextActivity` 汇总每日用量。收到助手回复时，先保存本次请求的输入快照，再加入回复，因而能区分模型刚才看到了什么和下一次调用将看到什么。

前端平时只收概览和版本号，打开面板才取详情，查看正文再按事件序号调用 `session.page`。默认保留最近 300 个 turn runs，最多 1,500 条请求、400 个已移除节点和 50 份工具配置。普通消息向前端输出尾部 2,000 个节点，另保留更早仍有效的注入和技能节点。裁剪不删除原始日志。

### 怎样读 token 数

当前占用优先取官方 `projectedTokens`，即最近一次供应商报告的输入量，加上当前与当时上下文的启发式估算差。文本通常按 `ceil(text.length / 4) + 4` 估算，普通消息另加 4。系统、工具定义和消息优先取官方粗分类，消息再按估算比例分给用户、注入、技能、助手和工具结果。累计输入也会按组成分摊，会话中途组成变化越大，历史归因越需谨慎。费用采用 models.dev 价格，固定按 1 CNY 折 0.15 USD，峰谷计算未纳入法定节假日。

### 历史浏览会在哪里失真

我用合成日志调用真实函数并与 DSH 的 `foldSurface()` 对照。摘要 AB 替换 A、B 后，官方仍把摘要放在 C 之前。插件压缩分支把摘要追加到末尾，前端又按日志序号排序，浏览器会显示 C、摘要 AB。另一次实验原位更新系统提示词后，旧请求仍显示 7 个系统 token，正文入口却返回 `null`，原因是旧系统节点没有归档。

精确回放需要保留位置变化和被替换对象的历史版本。上述问题复现于展示层，未做 Web 端到端验收。插件另有实际写入行为，包括补消息 ID，以及从下一模型步骤起应用 `promptPrefix` 和 `promptSuffix`。

[DeepSeek Harness dsh-v0.2.1-rc.2 源码](https://github.com/deepseek-ai/deepseek-harness/tree/687f282e8625c6b8d11ff58211a90524be2e4317) · [dsh-context 0.74.0 源码](https://github.com/bowenliang123/dsh-context/tree/14aa60d33e829eb6bbcc8bdcea9f97819b24caea)

[《dsh-context 0.74.0 实现逻辑与上下文还原边界》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/dsh-context.md)
