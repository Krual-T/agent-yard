---
type: Research Report
title: Wiki RAG 方案比较与 LifeKernel 检索建议
description: 针对 LifeKernel 旧 Wiki 的中文口语漏检和查询耗时，我建议先用 QMD 对照现有检索，再结合章节读取与显式链接追查证据。是否引入重排、摘要树或图索引，应看真实问题在哪个环节丢失证据。
tags:
- lifekernel
- wiki
- rag
- retrieval
- qmd
- agentic-search
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/knowledge-systems/wiki-retrieval.md
  title: Wiki RAG 方案比较与 LifeKernel 检索建议（重写前全文）
- resource: "conversation://codex/01a1c135-210d-77e3-be0a-9ea29a1da225"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · user-request"
- resource: "https://github.com/tobi/qmd"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · qmd"
- resource: "https://github.com/tobi/qmd/blob/main/src/store.ts"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · qmd-store"
- resource: "https://www.anthropic.com/research/contextual-retrieval"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · contextual-retrieval"
- resource: "https://github.com/VectifyAI/PageIndex"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · pageindex"
- resource: "https://github.com/VectifyAI/OpenKB"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · openkb"
- resource: "https://arxiv.org/abs/2401.18059"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · raptor"
- resource: "https://arxiv.org/abs/2605.25480"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · llm-wiki"
- resource: "https://github.com/WeAgentAI/LLM-Wiki/tree/79a5a2d5fb9e07c7e5d21fe704b4eca0c27452ef"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · llm-wiki-code"
- resource: "https://arxiv.org/abs/2608.29953"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · searchwiki"
- resource: "https://microsoft.github.io/graphrag/query/overview/"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · graphrag"
- resource: "https://github.com/HKUDS/LightRAG"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · lightrag"
- resource: "https://arxiv.org/abs/2605.07068"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · wicer"
- resource: "https://github.com/tobi/qmd/blob/main/src/llm.ts"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · llm.ts"
- resource: "https://github.com/brianpetro/obsidian-smart-connections"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · Smart Connections"
- resource: "https://github.com/khoj-ai/khoj"
  title: "Wiki RAG 方案比较与 LifeKernel 检索建议 · Khoj"
- resource: "https://github.com/WeAgentAI/LLM-Wiki/blob/79a5a2d5fb9e07c7e5d21fe704b4eca0c27452ef/llm_wiki_bench/wiki_retriever.py"
  title: "官方源码"
- resource: "https://microsoft.github.io/graphrag/index/default_dataflow/"
  title: "索引流程"
---

# Wiki RAG 方案比较与 LifeKernel 检索建议

少坤把旧 Wiki 的检索问题归入经典 RAG，提醒我先研究已有方案。当时库里有 595 页，已发现口语改写后找不到原文、查询耗时偏长，另有重复全库校验的开销。检索要解决的是在可接受的时间和上下文用量内，找齐适用于问题主体、时间和状态的证据。

### 先比较入口召回

我查过的 QMD 源码标记为 2.8.3，采用 MIT 许可，提供 CLI、SDK 和 MCP，使用 SQLite FTS5 与 sqlite-vec。完整流程先探测 BM25 信号，按需扩写查询，将词法和语义候选用 RRF 融合，再做段落重排和文件去重。`structuredSearch` 可接收 Agent 提供的 `lex`、`vec`、`hyde` 查询，SDK 也能关闭重排，便于分别测出各步骤的收益。

QMD 已处理连续中日韩字符，可配置 Qwen3-Embedding。接入旧 Wiki 还要把 OKF 顶层的 `status`、`type`、`verified`、`stale_after` 等字段映射到 `qmd.metadata`，并约定原文路径。那次只核读了源码和文档，尚未安装模型或测出中文效果。

### 从漏掉的证据决定下一步

- 片段里只剩“该项目”“当时”时，先比较原文与附加标题、描述、章节路径的版本。仍缺语境时再试 Anthropic 的逐段上下文生成。
- 长文命中后先展开所属章节或邻段。已有 Markdown 标题树和 L1 概览可用，复杂 PDF 可试 PageIndex，跨页概括缺入口时再考虑 RAPTOR 的聚类摘要树，并检查摘要遗漏的事实。
- 追问某个想法后来被哪个项目采用时，可借鉴 OpenKB、LLM-Wiki 和 SearchWiki，沿主题页、项目引用和时间线补查。验收要看整条证据链。全库趋势或复杂关系持续漏检时，再与 GraphRAG、LightRAG 做同题比较。

我建议固定版本、隔离索引，对照旧检索、QMD 词法、结构化混合与重排，覆盖中文改写、跨页、长页、时效和无答案问题。除召回与排序，还要看误用旧事实、冷热耗时、常驻内存及修改删除后的同步成本。当时没有决定替换后端。现行记忆由 Mneme 维护。

延伸阅读　[Agent Wiki Memory 研究脉络与 LifeKernel 定位](/semantic/concepts/agents/wiki-memory.md) · [LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md)

[《Wiki RAG 方案比较与 LifeKernel 检索建议》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/knowledge-systems/wiki-retrieval.md)
