---
type: Research Report
title: Wiki RAG 方案比较与 LifeKernel 检索建议
description: 比较 QMD 混合检索、上下文分段、目录树、Wiki 导航与图检索，建议先评估现成工具并复用已有 Wiki 结构
tags: [lifekernel, wiki, rag, retrieval, qmd, agentic-search]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-10T01:16:21+08:00
sources:
  - id: user-request
    resource: conversation://codex/01a1c135-210d-77e3-be0a-9ea29a1da225
    author: human:tang-shaokun
  - id: local-diagnostic
    resource: /archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md#2026-11-10-混合检索评估
    author: agent:jarvis
  - id: qmd
    resource: https://github.com/tobi/qmd
    author: project:QMD
  - id: qmd-store
    resource: https://github.com/tobi/qmd/blob/main/src/store.ts
    author: project:QMD
  - id: contextual-retrieval
    resource: https://www.anthropic.com/research/contextual-retrieval
    author: organization:Anthropic
  - id: pageindex
    resource: https://github.com/VectifyAI/PageIndex
    author: organization:VectifyAI
  - id: openkb
    resource: https://github.com/VectifyAI/OpenKB
    author: organization:VectifyAI
  - id: raptor
    resource: https://arxiv.org/abs/2401.18059
    author: research:RAPTOR
  - id: llm-wiki
    resource: https://arxiv.org/abs/2605.25480
    author: research:LLM-Wiki
  - id: llm-wiki-code
    resource: https://github.com/WeAgentAI/LLM-Wiki/tree/79a5a2d5fb9e07c7e5d21fe704b4eca0c27452ef
    author: project:LLM-Wiki
  - id: searchwiki
    resource: https://arxiv.org/abs/2608.29953
    author: research:SearchWiki
  - id: graphrag
    resource: https://microsoft.github.io/graphrag/query/overview/
    author: organization:Microsoft
  - id: lightrag
    resource: https://github.com/HKUDS/LightRAG
    author: project:LightRAG
  - id: wicer
    resource: https://arxiv.org/abs/2605.07068
    author: research:WiCER
---

# Wiki RAG 方案比较与 LifeKernel 检索建议

## 判断与范围

2026-11-10，汤少坤指出这是经典 RAG 问题，要求探索 Wiki 场景的已有方案。调研后的建议是：**先用 QMD 作为现成混合检索候选，同时评估 Wiki 的章节读取和链接导航；依据对照结果决定复用工具还是改造现有实现。** 这比上一轮直接提出自建向量分支更充分地考虑了已有能力。

目标是在可接受的时间与上下文开销内，找全回答所需的、适用于当前问题的证据。Wiki 已有目录、主题页、标题、别名、显式链接、日期与来源，这些都能参与检索。混合召回、树形读取和沿链接追查可以分工组合。

本轮核查官方文档、论文及 QMD、LLM-Wiki 的公开源码，端到端效果尚待本地对照。LifeKernel 的 595 页规模、口语改写漏检与查询耗时，沿用同日的[本地诊断](/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md#2026-11-10-混合检索评估)。本文中的采用顺序是 Jarvis 的建议，尚未形成部署决定。

## 五条可组合的路线

| 路线 | 代表 | 主要机制 | 更适合的问题 | 对 LifeKernel 的判断 |
| --- | --- | --- | --- | --- |
| 本地混合检索 | QMD | BM25、向量、多查询、排名融合与重排 | 专名查找、口语回忆、近义表达 | 优先作为现成对照候选 |
| 给片段补充上下文 | Anthropic Contextual Retrieval | 为片段补充所属文档和语境，再建词法与向量索引 | 片段里只有“该项目”“当时”等指代 | 可先利用已有标题、描述和章节路径做低成本实验 |
| 分层检索 | PageIndex、RAPTOR | 分别利用文档目录树、聚类摘要树，从不同层次定位证据 | 长文档细节、跨章节概括 | 先复用 Markdown 标题树与现有 L1 概览 |
| Agent 导航 Wiki | OpenKB、LLM-Wiki、SearchWiki | 搜索、读页、沿链接继续找，按证据缺口调整路径 | 多跳问题、跨页比较、首次搜索未命中 | 与现有 Jarvis 工具使用方式接近 |
| 实体与关系图检索 | Microsoft GraphRAG、LightRAG | 从文本抽实体和关系，结合图邻域、摘要或原文取证 | 跨项目关系、全库主题与整体趋势 | 在此类问题成为主要失败来源时再重点评估 |

这些路线处理的环节不同：混合检索提高入口召回，片段上下文与层级读取改善证据完整性，导航和图检索帮助组合跨页证据。产品默认流程也常常包含其中多个环节。

## 现成工具：QMD 最接近当前改造目标

[QMD](https://github.com/tobi/qmd) 面向本地 Markdown，提供 CLI、SDK 与 MCP 接口。官方文档列出词法、向量和完整混合模式；索引使用 SQLite FTS5 与 sqlite-vec，支持增量更新及文件、片段定位。其默认完整流程还使用查询扩写和重排模型，因此需要分别测量冷启动、模型常驻和查询阶段的成本。

本轮读取 `main` 的 [store.ts](https://github.com/tobi/qmd/blob/main/src/store.ts) 与 [llm.ts](https://github.com/tobi/qmd/blob/main/src/llm.ts)，核实了四点：

- `hybridQuery` 先探测 BM25 信号，按条件扩写查询，将词法与语义候选用 RRF 融合，再选择段落重排，最后按文件去重。
- `structuredSearch` 接受调用方生成的 `lex`、`vec`、`hyde` 查询，跳过内部查询扩写；SDK 参数支持跳过重排。这允许现有 Agent 负责查询改写，再测量每个额外模型步骤的实际收益。
- `normalizeCjkForFTS` 已处理连续中日韩字符，配合查询短语转换；中文语义检索可配置 Qwen3-Embedding。中文实际效果仍需用 LifeKernel 问题验证。
- 结构化过滤读取 `qmd.metadata`，与 OKF 的顶层 `status`、`type`、`verified`、`stale_after` 不同。直接接入前需要明确字段映射、索引范围和原文路径契约。

上述是源码能力核实；公开 `main` 会继续变化，本轮读取的 `package.json` 标记版本为 2.8.3、MIT 许可。正式试验应固定所选版本。优先复用 QMD 的理由是其检索职责与当前工具接近；是否替换现有后端，要由中文召回、治理字段兼容和运行成本共同决定。

其他产品也有相邻能力：[Smart Connections](https://github.com/brianpetro/obsidian-smart-connections) 在 Obsidian 中用本地 embedding 推荐关联笔记和执行语义搜索；[Khoj](https://github.com/khoj-ai/khoj) 提供可自托管的个人文档问答和智能体产品。两者更适合作为笔记交互与个人知识产品参考，QMD 的 CLI/SDK 形态更贴近 LifeKernel 现有调用入口。

## Wiki 结构如何参与检索

### 片段应携带足够语境

[Anthropic Contextual Retrieval](https://www.anthropic.com/research/contextual-retrieval) 在索引前，用整篇文档为每个片段生成具体上下文，并将补充文本同时用于 embedding 和 BM25。它针对的是片段脱离文档后丢失对象、时间或条件的问题。

对 LifeKernel，我建议先比较原始片段与“页面标题＋描述＋章节路径＋原始片段”。这个做法直接利用现有元数据，属于本项目的低成本实验；Anthropic 的完整方法还包含 LLM 生成的片段上下文。若失败主要来自正文中的指代或隐含前提，再评估额外生成步骤。

候选命中后，按需要读取所属章节或邻近段落，保留日期、状态和来源。重排负责判断候选是否回答问题，首次召回与补查负责让证据进入候选；两部分需要分别观察。

### 目录树与摘要树

[PageIndex](https://github.com/VectifyAI/PageIndex) 为文档建立树形索引，再让模型选择节点并读取对应内容，适合具有清晰章节的长报告。[RAPTOR](https://arxiv.org/abs/2401.18059) 则通过递归聚类和摘要建立多层树，用不同抽象层次的节点支持检索。二者生成索引的方式及维护成本不同。

LifeKernel 已有 Markdown 标题、L0 元数据和 L1 概览。最小可评估改进是让工具返回章节位置，并支持定点读取；跨页主题概括长期缺少合适入口时，再测量新增摘要层的收益。复杂报告和原始 PDF 可以单独评估 PageIndex。

### 搜索、读取和链接追查

[OpenKB](https://github.com/VectifyAI/OpenKB) 从原始资料编译出互链的摘要、概念和实体页，查询使用 Wiki，并为较长 PDF 接入 PageIndex。它同时包含知识构建与查询职责。LifeKernel 已有人工与 Agent 共同维护的 Wiki，较直接的复用点是导航和原文定位；自动生成整套页面需要单独评估维护与事实保留效果。

[LLM-Wiki](https://arxiv.org/abs/2605.25480) 将 `wiki_search`、`wiki_read` 和页面链接暴露给 Agent，按中间发现继续搜索。核查其[官方源码](https://github.com/WeAgentAI/LLM-Wiki/blob/79a5a2d5fb9e07c7e5d21fe704b4eca0c27452ef/llm_wiki_bench/wiki_retriever.py)发现，它优先匹配名称、别名、标签与描述，再加入 BM25；公开基线的 BM25 tokenizer 使用 ASCII 字母数字，复用于中文需要适配。检索循环与中文检索器可分别评估。

[SearchWiki](https://arxiv.org/abs/2608.29953) 组织文档概览、跨文档主题页、原始页面记录三层结构，并训练 WikiResearcher-9B 学习工具导航。论文的 `search_wiki` 使用多查询 BM25 与 RRF，另有读页、grep 和目录工具。研究价值在于验证结构与导航策略的作用；公开结果来自其编译与训练设置，应用到 LifeKernel 的收益需要本地验证。

LifeKernel 的现有 Markdown 链接可以先作为确定的邻接关系。比如询问“某个想法后来在哪个项目里被采用”，Agent 可以先找到想法页，再按项目引用、来源和时间线追查；这类问题的验收单位应覆盖整条证据路径。

## GraphRAG 在什么情况下值得投入

Microsoft GraphRAG 的[索引流程](https://microsoft.github.io/graphrag/index/default_dataflow/)抽取实体、关系，形成社区及社区报告；[查询文档](https://microsoft.github.io/graphrag/query/overview/)区分实体相关的 Local Search、全库概括的 Global Search 和结合社区信息继续追查的 DRIFT。Global Search 会对社区报告做汇总，因此计算开销和回答范围都更大。

[LightRAG](https://github.com/HKUDS/LightRAG) 将实体、关系和原文向量结合；当前文档里的 `mix` 模式合并 local、global 与原文块检索。它提供增量更新路线，采用时仍要验证修改、删除和事实替代如何影响关系及引用。

这类工具适合反复回答跨主题关联和全局综合问题。LifeKernel 目前已定位的失败主要是口语召回和查询耗时，下一轮应先利用已有链接与主题页。若复杂关联问题仍频繁漏证据，再用 GraphRAG/LightRAG 与显式链接导航做同题对照。

补充路线是长上下文与缓存：已定位的小主题可将相关页面完整交给模型，作为分段检索的对照。[WiCER](https://arxiv.org/abs/2605.07068) 研究了编译后 Wiki 与完整上下文的效果，也观察到摘要编译丢失事实的问题。新增摘要层时，需要检查关键事实和来源是否仍能被访问。

## 对 LifeKernel 的采用顺序

1. **先做现成工具对照。** 固定版本，使用隔离索引比较现有检索、QMD 词法、QMD 结构化混合，以及按需启用重排的效果。现有中文问题是起点，再加入真实跨页、长页、时间变化和无答案问题。
2. **复用已有 Wiki 结构。** 给命中项保留页面、章节和原文位置；让 Agent 按问题读取章节、展开必要链接，继续使用路径明确时直接读原文的现有做法。
3. **明确治理字段。** 草稿、废弃、主体、目录范围和时间证据在检索及阅读阶段保持一致；标题别名强命中、权威主题页与历史过程页分别观察，避免仅以语义相似度代替事实有效性判断。
4. **按失败类型增加能力。** 缺少语境时测上下文补充；候选足够而排序不佳时测重排；跨页证据链不足时测导航；全局综合仍有明显缺口时测图索引。同步处理已发现的重复全库校验耗时。

最终采用条件包括证据覆盖、正确页面与段落的排序、主体及状态约束、无答案表现、模型内存、冷热查询耗时和修改删除后的同步成本。QMD 能满足这些要求时优先复用；若适配成本高于保留现有工具，则按已验证有效的环节进行局部实现。

## 核验说明

- QMD：读取官方 README、`main/src/store.ts`、`main/src/llm.ts` 与 `main/package.json`；核实代码能力，尚未安装或实测模型。
- LLM-Wiki：检查官方仓库提交 `79a5a2d5fb9e07c7e5d21fe704b4eca0c27452ef` 的检索器和 Agent 循环；未运行其论文实验。
- OpenKB、PageIndex、GraphRAG、LightRAG：本轮以官方文档和论文核查适用机制，没有复现各自 benchmark。
- 纠正旧研究页：SearchWiki 正确论文为 `2608.29953`，此前 `2608.20700` 指向凝聚态物理论文；论文记忆评测包含 LoCoMo、LongMemEval、PersonaMem-v2。已在[研究脉络页](/semantic/concepts/agents/wiki-memory.md)修正链接与对应描述。
