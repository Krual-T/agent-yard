---
type: Note
title: DARPA 对话容量与上下文整理
description: DARPA、DATGS 和南网共用的上下文整理方案保留近期 20,000 tokens 真人原文，并将上一份摘要与新增历史连续整合。三个项目均已合并，触发阈值和摘要模型按业务配置区分。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/context-memory.md
  title: DARPA 对话容量与上下文整理（重写前全文）
- resource: "conversation://codex/01a162b3-6ca8-7990-93e7-782eec5044b8"
  title: "DARPA 对话容量与上下文整理 · context-compact-implementation-20261022"
- resource: "conversation://codex/01a16257-8f43-7b22-b9ac-33e7c43b1095"
  title: "DARPA 对话容量与上下文整理 · owner-context-compact-rewrite-20261022"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/50"
  title: "DARPA 对话容量与上下文整理 · darpa-context-compact-pr"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/909"
  title: "DARPA 对话容量与上下文整理 · datgs-context-compact-pr"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/908"
  title: "DARPA 对话容量与上下文整理 · nanwang-context-compact-pr"
- resource: "conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1"
  title: "DARPA 对话容量与上下文整理 · owner-usage-reflection-20261018"
- resource: "conversation://codex/01a1478e-531e-7d91-8451-8c5dcee1664b"
  title: "DARPA 对话容量与上下文整理 · owner-compaction-wait-hint-20261017"
- resource: "conversation://lifekernel/2026-10-15-darpa-context-percentage"
  title: "DARPA 对话容量与上下文整理 · owner-context-percentage-20261015"
---

# DARPA 对话容量与上下文整理

## 长对话怎样保住早期要求

旧版 `SummarizationMiddleware` 只把待整理历史末尾约 4,000 tokens 交给模型，却用摘要替换整个旧区间，早期要求和上一份摘要都可能遗漏。少坤当时使用 DARPA 较少，尚未遇到能对应这一机制的实际遗忘案例。

新 `ContextCompactMiddleware` 在主子助手中按来源元数据识别真人消息，从最近向前挑选 20,000 tokens 原文，再恢复时间顺序。工具、通知和内部摘要不占这份预算。优先保留整条消息，跨过预算的文本保留带字符范围的末段，全文仍参与摘要。最新多模态消息超额时保留原状态并报错，较早的超额多模态消息完整进入摘要。执行所需的工具调用与返回成对保留。

再次整理时，模型同时读到上一份摘要、新增历史和保留消息，更新成一份摘要。用户要求、助手建议、确认决定和工具证据分开表达，数字跟随对象、指标、单位及有效条件。摘要完整且新上下文容量合格后才一次性替换，取消、截断或生成失败均保留原状态。

## 容量与用户看到的进度

DARPA 应用预算为 256,000 tokens，达到 90% 即 230,400 时整理。容量圆环用正常请求实际输入量除以 230,400，最高显示 99%，零或未知时隐藏。摘要调用用量单独计算。整理时显示“正在整理前面的对话 · 可能需要几分钟”，内部摘要及生成过程不进入聊天，图状态确认接收摘要后才发布完成事件。

DARPA 和 DATGS 使用 `deepseek/deepseek-flash`，南网各级助手沿用该轮根助手模型。DATGS 和南网按业务模型容量的 70% 触发。三者优先保留完整摘要输入，输出预算取模型剩余容量与 384,000 tokens 中的较小值。

## 交付与验证

DARPA !50、DATGS !909、南网 !908 分别合入 `main`、远程 `develop`、`nanwang/develop`。最终版均验证了中英文 Markdown 渲染，DARPA 独立提交通过 23 项单测。此前 Flash 实测完成三次连续整理，一组长工具上下文估算从 122,659 降到 38,342 tokens。最终提示词未重跑完整回归，DATGS API 组仍有 11 项失败和 1 项错误待归因，南网未测真实网关。此次交付未重启最终版服务。

延伸阅读　[DARPA 应用／助手二级选择与 general 改名](/episodic/2026/10/17/investigations/darpa/2026-10-17-application-model-selector-audit.md) · [Fayu 开发机磁盘占用与 DATGS 工作树回收](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md) · [DARPA 平行对话：愿景、人物包与开发现状](/semantic/entities/projects/darpa/agent/persona.md) · [Worktree 回收盘点与开发规则执行链路](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md)

[《DARPA 对话容量与上下文整理》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/context-memory.md)
