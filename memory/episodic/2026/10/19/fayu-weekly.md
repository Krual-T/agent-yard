---
type: Note
title: Fayu 周报正文：2026-10-19 当周
description: 2026 年 10 月 19 日当周，少坤的主要工作集中在 DARPA 的证据引用、评测、人物咨询、会话恢复和资料阅读。DATGS 与南网同步了上下文整理能力，AI4SS 完成接手调研。
tags:
- fayu
- weekly-report
- darpa
- datgs
- ai4ss
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/fayu/weekly-2026-10-19.md
  title: Fayu 周报正文：2026-10-19 当周（重写前全文）
---

# Fayu 周报正文：2026-10-19 当周

## DARPA 的回答如何核对

网页、通用知识库和 DARPA 资料开始共用引用编号，主助手和子智能体引用同一文档时复用编号。聊天、Markdown 预览与 DOCX、PDF 脚注都能定位来源。写入和编辑时自动检查引用，出错给出行列及原文片段，正文仍保存。审阅还需核对原文数字、条件和适用范围。

评测迁入原 DARPA Langfuse 项目的 `eval` 环境，保留两套正式题集共 24 题、5 次历史评测、54 条逐题记录和 172 条评分。实验比较与人工标注可查看问题原句、证据及修正理由，保留独立 Codex 和人工复核。

Persona 应用收纳了 24 位历任局长资料。组织图按局长、副局长和六位办公室主任设置八个入口。65 轮真实咨询全部执行完成，独立内容审阅通过 41 轮，问题集中在用户条件、指标口径、资料归属、引用与篇幅。当时只开放 Stephen Winchell 咨询，其他人物保留卡片，历史会话可读。

## 长任务与资料工作区

停止后可接续原轮次及子任务，普通工具报错交给模型调整，权限拒绝和取消仍按控制流程处理。修复大图片检查点恢复，分开管理图执行次数和模型调用预算。长对话连续摘要保留近期用户原文及成对工具消息，结合实际输入动态分配输出额度。

37 个工具统一资料展示，工作区支持原件页签、问题导航、子任务定位及含引用资源的多格式下载。PDF 按需读取并复用对应版本的线性化预览。受限网络下，254 页预算书首页耗时从 3.29 秒降至 2.33 秒，读取量从 851 KB 降至 477 KB。

## 其他项目与当时计划

DATGS 和南网接入连续摘要，后端开始按应用整理职责。DARPA 测试环境完成发布，Langfuse 对开发和测试的完整调用记录执行七天清理，保留评测资料。AI4SS 梳理了领域、项目、任务和成果关系。下周计划统一 DATGS 会话底层，开发 AI4SS 研究页面、本地文件交付及三个跨对话只读工具。

我按少坤要求核对了当周 56 条作者 PR，将对应链接放在各事项后，写入公司周报《1019 ➕ 1023》。

[本期公司周报《1019 ➕ 1023》；2026-10-27 已写入并读回核对（revision 305）](https://lawftech.feishu.cn/wiki/DNP5ww57NiPPbekzmwGcMYThnod) · [上一期公司周报《1012 ➕ 1016》汤少坤一行](https://lawftech.feishu.cn/wiki/LvhDwuJlFiifIxkfFUZcxY4lndb)

延伸阅读　[公司周报的分组、事项、计划与 PR 链接写法](/semantic/entities/you.md) · [2026-10-19 日事实记录](/archive/records/episodic/2026/10/19/days/facts.md) · [2026-10-20 日事实记录](/archive/records/episodic/2026/10/20/days/facts.md) · [至27日已明确的后续开发范围](/semantic/entities/projects/datgs/ai4ss-development-plan.md)

[《Fayu 周报正文：2026-10-19 当周》的完整记录和引用](/archive/records/semantic/entities/projects/fayu/weekly-2026-10-19.md)
