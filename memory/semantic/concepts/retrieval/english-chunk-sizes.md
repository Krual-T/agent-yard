---
type: Research Record
title: DARPA 英文材料的父子分段长度建议
description: 少坤确认 DARPA 英文知识库采用父段 4096 字符、子段 1024 字符，重叠分别为 200 和 204 字符。开发机已实现配置并建库回读，正式材料尚未交付，实际检索效果仍待验证。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/retrieval/english-chunk-sizes.md
  title: DARPA 英文材料的父子分段长度建议（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-08-chunk-size-research.md"
  title: "DARPA 英文材料的父子分段长度建议 · original-research-record"
- resource: "https://github.com/Tencent/WeKnora/blob/main/website-docs/03-features/04-chunking.md"
  title: "WeKnora 官方分段说明"
- resource: "https://www.trychroma.com/research/evaluating-chunking"
  title: "Chroma 分段实验，2024-07-03"
- resource: "https://developer.nvidia.com/blog/finding-the-best-chunking-strategy-for-accurate-ai-responses/"
  title: "NVIDIA 分段实验"
- resource: "https://developers.llamaindex.ai/python/framework/integrations/retrievers/auto_merging_retriever/"
  title: "LlamaIndex Auto Merging Retriever 示例"
- resource: "https://www.anthropic.com/engineering/contextual-retrieval"
  title: "DARPA 英文材料的父子分段长度建议 · Anthropic Contextual Retrieval"
---

# DARPA 英文材料的父子分段长度建议

DARPA 英文公告里的技术目标、定量指标和适用条件常分布在相邻长句中。父子检索先匹配子段，命中后才取回父段。子段切得太短，相关条件散开后可能连入口都找不到，再长的父段也补不回来。

少坤已决定采用父子分段，原来的 4096／384 来自 WeKnora，单位都是字符。按普通英文约 4 字符一个 token 粗估，384 字符约 96 token，1024 字符约 256 token，4096 字符约 1024 token。缩写、数字和表格会改变比例，当时未用 Qwen embedding 的 tokenizer 实测。Chroma 和 NVIDIA 的实验支持尝试几百 token 的事实检索单元，具体效果随语料、模型和任务变化。

少坤确认采用整组配置后，开发机已完成改造，创建“DARPA 项目与公告知识库”并回读确认父子长度。父段 4096 字符、重叠 200，子段 1024 字符，重叠由 `child_size // 5` 派生为 204。采用 `strategy=auto`、`token_limit=0`、`languages=["en"]`，暂时保留重复 OCR。

`auto` 在父子两层分别识别结构，优先保留完整表格，递归路径的正文块可能达到 7500 字符。索引前附加的文档标题和章节路径另计。同父段和相邻内容会合并，`top_k` 与独立父段数可能不同。预览和正式分段已核对正文、位置与上下文。正式材料到位后，适合用短介绍、长公告、技术附件和表格分别检查编号、目标、指标与限制条件能否一起召回，同时看返回总量、重复内容和答案引用。

[《DARPA 英文材料的父子分段长度建议》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/retrieval/english-chunk-sizes.md)
