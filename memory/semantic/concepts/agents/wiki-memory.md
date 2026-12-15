---
type: Research Landscape
title: Agent Wiki Memory 研究脉络与 LifeKernel 定位
description: 可维护的主题文档和互链 Wiki 已成为长期 Agent 记忆的研究方向，真正困难的是保存事实演变、传播修订、处理冲突，并验证以后能否正确使用。LifeKernel 早期 Wiki 的分层经验仍值得借鉴，现行记忆由 Mneme 维护。
tags:
- research
- agent-memory
- wiki
- semantic-memory
- long-term-memory
- knowledge-governance
status: draft
stale_after: 2026-12-02 00:00:00+08:00
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/agents/wiki-memory.md
  title: Agent Wiki Memory 研究脉络与 LifeKernel 定位（重写前全文）
---

# Agent Wiki Memory 研究脉络与 LifeKernel 定位

### 主题文档在长期记忆中的位置

按 CoALA 的分类，当前对话承担工作记忆，活动轨迹和原始材料保留情景证据，经过整理的主题文档承载语义记忆，Skills 和工作流保存操作方法。历史上的 LifeKernel 用 OKF Wiki 整理身份、人物、项目和决定，用 `AGENTS.md` 提供近期入口，SQLite 索引和标题树帮助定位，Git 保留修订与恢复历史。现行记忆由 Mneme 维护。

2023—2025 年主流研究多从事件、原子事实、向量和图谱出发。A-MEM 已把带标签和链接的笔记组织成网络。到 2026 年，LLM-Wiki 研究把资料编译成互链页面，Infini Memory 让长期对话按主题局部改写、拆分和合并，TrajWiki 进一步保存主张演变、快照和原始消息。WikiLoop、SearchWiki 则把写页或导航策略纳入学习过程。

### 最容易丢失的是变化发生的条件

MEME 中的 Wiki 基线在动态依赖任务上成本高、表现差，WiCER 也观察到直接摘要编译会严重丢失信息。个人偏好可能随目标和场景改变，简单覆盖会抹掉旧判断成立的条件。更可靠的做法是保留原始证据，围绕新增事实、少坤的纠正和已知矛盾局部整理，再检查相关页面是否需要同步变化。

Anthropic 的代码库问答实验中，原始搜索与 Wiki 联用得分 61%，单用原始搜索为 53%。其 Dreams 把整理结果写入独立输出库，保留输入供审阅。我建议大批量整理也先查看差异和依据。旧 Wiki 检索诊断曾发现口语改述漏召回，可用 QMD 做对照，同时测原话与改述召回、纠正持久性、时间条件保留和维护耗时。这些是研究建议。

### 硕士选题的区分度

单纯采用 Wiki 已有先例。更值得研究的是逐项追踪事实修订及跨页传播，训练 7B 模型决定归页、拆并和证据扩展，或设计同时衡量冲突保留、选择性遗忘、来源正确性、人工纠正和适时弃答的评测。选题还要结合导师认可的工作量、公开数据、训练条件及两个可独立成章的创新模块，题目尚未确定。

延伸阅读　[LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki](/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md) · [Wiki RAG 方案比较与 LifeKernel 检索建议](/semantic/concepts/knowledge-systems/wiki-retrieval.md) · [LifeKernel 记忆存储与索引](/semantic/methods/decisions/lifekernel-memory-model.md) · [提问前判断记录](/semantic/entities/projects/lifekernel-pre-question-judgments.md)

[《Agent Wiki Memory 研究脉络与 LifeKernel 定位》的完整记录和引用](/archive/records/semantic/concepts/agents/wiki-memory.md)
