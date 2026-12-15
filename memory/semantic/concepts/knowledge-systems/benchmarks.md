---
type: Research Note
title: LLM Wiki 评测基准与知识库导入资料
description: AI4SS 的 AuthTrace 试验上传了 30 篇鲁迅文章，330 个 Wiki 页面覆盖其中 29 篇。针对 Agent 的分析发现，别名误链和增量索引遗漏会沿生产流程延续，正式问答效果尚未测量。
tags:
- llm-wiki
- benchmark
- knowledge-base
- evaluation
- ai4ss
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/knowledge-systems/benchmarks.md
  title: LLM Wiki 评测基准与知识库导入资料（重写前全文）
- resource: "conversation://codex/01a1eec8-98c1-7cf1-a2bc-99f9802cd30e"
  title: "Wiki供Agent使用，要求从整个生产流程分析问题与成因"
- resource: "https://github.com/WeAgentAI/LLM-Wiki"
  title: "LLM Wiki 评测基准与知识库导入资料 · llm-wiki-code"
- resource: "https://arxiv.org/abs/2605.25480"
  title: "LLM Wiki 评测基准与知识库导入资料 · llm-wiki-paper"
- resource: "https://arxiv.org/abs/2605.07068"
  title: "LLM Wiki 评测基准与知识库导入资料 · wicer"
- resource: "https://github.com/WeAgentAI/AuthTrace/tree/70c7c92039df16cba48fcfbe83c024a9dde0b40e"
  title: "LLM Wiki 评测基准与知识库导入资料 · authtrace"
- resource: "https://huggingface.co/datasets/ServiceNow/repliqa/tree/bc880adc948fd3a70d5f8b2b3a1d1ee90d820dbd"
  title: "LLM Wiki 评测基准与知识库导入资料 · repliqa"
- resource: "http://182.92.185.42:5000/api/research-domains/3fad37d8-7f41-4025-97b1-c3fc414a75f8/knowledge"
  title: "LLM Wiki 评测基准与知识库导入资料 · ai4ss-import"
- resource: "https://www.w3.org/TR/skos-primer/"
  title: "W3C SKOS对名称、别名、层级和关联关系的区分"
- resource: "https://github.com/WeAgentAI/AuthTrace"
  title: "LLM Wiki 评测基准与知识库导入资料 · AuthTrace"
- resource: "https://huggingface.co/datasets/ServiceNow/repliqa"
  title: "LLM Wiki 评测基准与知识库导入资料 · RepLiQA"
- resource: "https://adorosario.github.io/llm-wiki/"
  title: "16 文档的 OKF 生成器社区评测"
- resource: "http://182.92.185.42:5000/ai4ss"
  title: "AI4SS 开发入口"
---

# LLM Wiki 评测基准与知识库导入资料

## 用什么检验 Wiki 对 Agent 的价值

少坤希望用公开基准检验 AI4SS 空间知识库生成的 Wiki。我选了 AuthTrace 鲁迅文集，能同时考查单篇定位、对照推理、主题综合和历时变化。公开的 276 篇全文配套 797 题，归一化后 2,788 条引文中有 2,761 条能定位，770 题的全部引文均能定位。首轮自选 30 篇配 67 题，四类各 52、6、6、3 题。题目、答案和来源映射留在知识库外。另备 RepLiQA 同一批 20 份英文 PDF 与提取全文、100 道可回答题，适合比较解析和事实保留。

在 AI4SS 的“LLM Wiki 评测 · AuthTrace”空间，30 篇全部上传，分块 800 tokens、重叠 10%。生成的 330 页含导读 29、概念 159、实体 141、索引 1，13 个条目引用多篇原文，综合页和对比页均为 0。《后记》累计失败 6 次，达到上限后资料曾显示 `completed`，Wiki 来源覆盖仍为零。改为逐篇处理、切换模型后，新任务 114 最后仍在运行，具体异常未查明。

## 为什么有来源的页面仍会误导 Agent

编译流程逐篇抽取对象，合并时沿用旧别名，补链又按唯一标题或别名字面匹配。我重放补链函数时，“日本的假名”中的“日本”指向了“日本帝国主义”，移除该别名后误链消失。索引更新依赖压缩过的旧导读和最多 30 项本批变化，早期的女性伦理主题一旦遗漏，后续版本就可能继续缺失。流程也缺少专门的跨篇比较与历时综合阶段。

陈泽在后端 `develop@4bca9277` 已加入批次全文理解、统一建议资料归类和人工确认，确认后才生成 Wiki 与搜索索引。上述 330 页沿用旧流程，未按新版重跑。新版的 Wiki 编译逻辑未变，条目目录另行规划，已有归类通常保留。Agent 搜索排名不看目录，优先应校验指代、保留全库覆盖并按需返回列表字段。

正式比较需固定语料、模型和题目，对照原件问答与 Wiki 问答的正确性、证据覆盖、耗时和成本，再按错题回到原文修订。首轮混用了模型，67 题尚未正式评测。这项研究针对 AI4SS 当时的 Wiki，LifeKernel 现行记忆由 Mneme 维护。

[对话《查找 LLM Wiki benchmark，下载资料后上传空间知识库生成 Wiki》](conversation://codex/01a1eec8-98c1-7cf1-a2bc-99f9802cd30e)

延伸阅读　[Agent Wiki Memory 研究脉络与 LifeKernel 定位](/semantic/concepts/agents/wiki-memory.md) · [DATGS 开发分支与交付约定](/semantic/entities/projects/datgs/development-workflow.md)

[《LLM Wiki 评测基准与知识库导入资料》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/knowledge-systems/benchmarks.md)
