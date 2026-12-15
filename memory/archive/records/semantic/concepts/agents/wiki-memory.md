---
type: Research Landscape
title: Agent Wiki Memory 研究脉络与 LifeKernel 定位
description: 梳理 Wiki、主题文档和文件型知识结构作为长期 Agent 记忆的研究演进、证据边界与选题空间
tags: [research, agent-memory, wiki, semantic-memory, long-term-memory, knowledge-governance]
status: draft
stale_after: 2026-12-02T00:00:00+08:00
generated:
  by: process:jarvis
  at: 2026-11-11T15:49:50+08:00
sources:
  - id: anthropic-components-20261106
    resource: https://www.anthropic.com/research/components-of-agent-memory
    author: organization:Anthropic
  - id: managed-agents-dreams
    resource: https://platform.claude.com/docs/en/managed-agents/dreams
    author: organization:Anthropic
  - id: sleep-time-compute
    resource: https://arxiv.org/abs/2504.13171
    author: research:Sleep-time-Compute
  - id: favorites-memory-discussion-20261111
    resource: conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab
    author: human:tang-shaokun
  - id: coala
    resource: https://arxiv.org/abs/2309.02427
    author: research:CoALA
  - id: a-mem
    resource: https://arxiv.org/abs/2502.12110
    author: research:A-MEM
  - id: meme
    resource: https://arxiv.org/abs/2605.12477
    author: research:MEME
  - id: llm-wiki
    resource: https://arxiv.org/abs/2605.25480
    author: research:LLM-Wiki
  - id: wicer
    resource: https://arxiv.org/abs/2605.07068
    author: research:WiCER
  - id: infini-memory
    resource: https://arxiv.org/abs/2606.10677
    author: research:Infini-Memory
  - id: wikiloop
    resource: https://arxiv.org/abs/2607.26604
    author: research:WikiLoop
  - id: trajwiki
    resource: https://arxiv.org/abs/2608.00967
    author: research:TrajWiki
  - id: agent-zero-memory
    resource: https://arxiv.org/abs/2608.29606
    author: research:Agent-Zero-Memory
  - id: searchwiki
    resource: https://arxiv.org/abs/2608.29953
    author: research:SearchWiki
---

# Agent Wiki Memory 研究脉络与 LifeKernel 定位

## 截至 2026 年 9 月 2 日的结论

“研究界不把 Wiki 当 memory”对 2023—2025 年的主流工作基本成立，但对当前前沿已经不完整。早期 Agent memory 主要以对话事件、离散事实、向量索引、知识图谱或分层缓存为基本单位；从 2026 年 4—8 月开始，已经连续出现把互链 Wiki、可维护主题文档和层级文件直接作为长期 Agent memory 的工作。

Wiki 仍不应被视为完整 memory。按 CoALA 等认知架构分类，Wiki 最适合承担经过整理的 semantic memory，也能保存一部分 procedural knowledge；当前上下文属于 working memory，活动日志和不可变来源属于 episodic memory，Skills 和工作流属于 procedural memory。成熟架构应保留“原始事件／证据 → 可维护 Wiki → 派生索引与读取策略”的分层，而不是把所有历史直接压缩成百科式页面。

## 研究演进

| 时间 | 工作 | 与 Wiki memory 的关系 | 主要边界 |
| --- | --- | --- | --- |
| 2025-02 | A-MEM | 借鉴 Zettelkasten，把记忆组织成带描述、标签和链接的自治笔记网络，是 Wiki memory 的直接前身 | 仍以原子 note 和 embedding 为主，未突出人机共编、唯一权威页和来源治理 |
| 2026-05 | MEME | 将 Karpathy Wiki 作为结构化文档记忆基线，专门测试依赖演化、顺序、时间和删除 | 该实现成本高，在动态依赖任务中表现很差，说明自动建页和跨页传播并不自然可靠 |
| 2026-05 | LLM-Wiki | 把文档编译成 Markdown 页面、索引、别名、链接和来源，通过 Agent 搜索、阅读和沿链接推理 | 主要研究外部领域知识检索，不是完整个人记忆生命周期 |
| 2026-05 | WiCER | 研究 Wiki-memory 的 compile、evaluate、refine 闭环 | 直接证明盲目摘要编译会严重丢失信息，Wiki 必须保留回到原始证据的路径 |
| 2026-06 | Infini Memory | 明确把可维护 topic documents 作为长期对话记忆，支持局部 rewrite、split、merge、冲突消解和定点读取 | 需要额外维护策略；自动合并仍可能造成来源与时间线损失 |
| 2026-07 | WikiLoop | 联合优化 Wiki builder 和 navigator，以后续任务收益反向改进页面组织与读取策略 | 偏代码 Agent 和自生成规则，长期个人事实治理不是重点 |
| 2026-08 | TrajWiki | 使用 Wiki 组织 claim，并保留 claim evolution trajectory、不可变快照和原始消息 | 仍是极新的预印本，长期真实个人数据和人机共同治理证据不足 |
| 2026-08 | Agent Zero Memory | 使用 L0 目录、L1 摘要、L2 原文的层级文档记忆和确定性编译 | 与 LifeKernel 很接近，但主要是作者自身系统验证 |
| 2026-08 | SearchWiki | 将资料编译为文档概览、跨文档主题页和页面来源，再用强化学习训练 WikiResearcher-9B 导航；评测包含 ViDoRe-V3、FinanceBench、LoCoMo、LongMemEval 和 PersonaMem-v2 | 结果来自特定编译、训练与评测设置，应用到个人 Wiki 需另行验证 |

2026-11-10 核对原始论文后，修正 SearchWiki 的论文编号与评测集描述。面向现有 Wiki 的工具与检索路线比较见[Wiki RAG 调研](/semantic/concepts/knowledge-systems/wiki-retrieval.md)。

## 为什么此前很少直接叫 Wiki memory

1. **术语按功能而非载体命名。** 同类结构常被称为 semantic memory、topic documents、note graph、hierarchical memory、file-based knowledge graph 或 knowledge layer。
2. **Benchmark 主要奖励问答召回。** LoCoMo、LongMemEval 等任务更容易用“抽取原子事实 → embedding top-k”建立基线，很少测页面归属、人工可审阅性、权威修订、来源定位和几年后的维护成本。
3. **Wiki 写入比追加记录困难。** Agent 必须判断新建还是更新、事实属于哪页、是补充还是取代、冲突是否可消解、哪些链接和下游页面需要变化。
4. **摘要编译存在不可逆损失。** 页面越像经过多轮抽象的百科总结，越容易丢掉原始细节、时间线、条件和少数证据。
5. **个人记忆并不总有唯一当前答案。** 偏好和判断可能随场景、时间和目标变化；简单覆盖会把真实变化误写成单一静态事实。
6. **Wiki 主要覆盖 semantic consolidation。** Working、episodic 和 procedural memory 仍需要上下文、日志、原始轨迹和 Skills 等其他载体。

## 对 LifeKernel 的定位

LifeKernel 不是简单的 “Wiki as memory”，而是一个带治理的文档型复合记忆系统：

```text
当前对话                         → working memory
AGENTS.md 最近入口               → attention / hot routing cache
飞书日志、来源、项目历史          → episodic evidence
OKF Wiki 身份、人物、项目、决定    → governed semantic memory
Skills、AGENTS.md、脚本           → procedural memory
SQLite 索引、标题树、检索结果      → derived access layer
Git                              → audit and recovery history
```

与新近研究相比，LifeKernel 已有的优势是人机共读共写、唯一权威页、来源、状态、过期、人工验证、Git 审计，以及缓存和 backing store 的职责分离。当前明显缺口是 claim 级来源轨迹、跨页依赖传播评测、冲突的长期保留与消解、选择性遗忘，以及对写入、维护、路由和利用全生命周期的量化评估。

## 2026-11-11：Anthropic 分层记忆与 Dreaming

本轮由[小红书收藏](https://www.xiaohongshu.com/explore/6aee5e5c0000000003004fe8)追到 Anthropic 11 月 6 日发布的 [Components of agent memory](https://www.anthropic.com/research/components-of-agent-memory)。文章区分可检索的会话记录、会话内笔记、整理后的知识结构和进入当前上下文的内容；Dreaming 在会话后回查记录、纠错并重组记忆。其 sleep-time compute 背景可追到 [2025 年论文](https://arxiv.org/abs/2504.13171)。

一项代码库问答实验中，原始搜索与 Wiki 联用的评分为 61%，原始搜索为 53%；该指标按评分条件计算。它支持在该实验中同时保留整理结果与原始检索入口。实验规模和评测设置有限，个人长期记忆仍需自己的验证。

[Managed Agents Dreams 官方文档](https://platform.claude.com/docs/en/managed-agents/dreams)将整理结果放进独立的输出记忆库，输入库保持原样，可先审阅再使用；该服务当日仍为需申请访问的研究预览。

### 对 LifeKernel 的暂定建议

以下为 Jarvis 本轮分析，尚未形成用户采纳的改造决定。

现有来源、Wiki、近期入口和按需读取，已经承担上述分层中的主要职责。文件按主题组织、长短期共存等[现行约定](/semantic/methods/decisions/lifekernel-memory-model.md)继续适用。结构是否有效，要看后续能否准确、及时地回想和使用。

1. **会话后按变化整理。** 针对新增事实、本人纠正和已发现矛盾，回读相关来源及权威页，局部更新、归并和补链接。先沿用现有 Using Wiki 与周期复盘入口，避免再建立一套重复维护流程。
2. **原始证据始终可回查。** 记忆中的条件、时间和来源一起保留；跨项目的新联系以带依据的候选判断呈现，再根据本人反馈或后续事实更新。
3. **批量整理先形成可审阅差异。** 对较大范围的自动整理，借鉴 Dreams 的独立输出思路，保留原版本，核验差异及来源后合入。此项为将来实现建议，本轮未增加服务、定时任务或外部数据上传。
4. **先处理已经观察到的问题。** [11 月 10 日检索诊断](/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md#2026-11-10-混合检索评估)发现口语化查询有漏召回；[现成方案比较](/semantic/concepts/knowledge-systems/wiki-retrieval.md)已提出 QMD 对照路线。后续可同时观察原话与改述召回、人工纠正能否持久生效、时间条件是否保留，以及整理耗时；不要以新增页面数作为成效。

本轮讨论的事前判断和后续反馈统一保存在[提问前判断记录](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-11--智能体记忆架构对-lifekernel-的价值)。

## 对硕士选题的约束

“使用 Wiki 作为 Agent memory”已经不能单独构成创新点。可形成研究贡献的方向更可能是：

1. **可追溯 Wiki memory lifecycle**：让 claim 的新增、修订、废弃和冲突都能回到不可变来源，并评估跨页传播正确性。
2. **学习型 Wiki builder / navigator**：训练 7B 模型决定写入、归页、局部修订、页面拆并、章节选择和证据扩展，而不是只做 Prompt 编排。
3. **治理导向 benchmark**：同时测试事实召回、时间更新、选择性遗忘、冲突保留、来源正确、人工纠正持久性、维护成本和 abstention。
4. **人机共同维护**：研究 Agent 如何在不覆盖人工判断、不把推断升级为事实的前提下持续整理个人知识。

当前只能确定这是一条快速形成且与 LifeKernel 高度相关的研究支线，不能据此冻结论文题目。后续需要把候选问题与导师认可的研究工作量、公开 benchmark、可训练数据、7B 模型实验设计和两个可独立成章的创新模块一起评估。
