---
type: Note
title: LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki
description: 旧 LifeKernel Wiki 的词法检索擅长专名查询，口语改写容易漏掉目标页，查询耗时还受全库校验影响。混合检索与长页分段读取停留在评估建议，DATGS 开发者 Wiki 的专用维护则已退役。
tags:
- lifekernel
- wiki
- retrieval
- datgs
- document-validity
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md
  title: LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki（重写前全文）
- resource: "/semantic/entities/infrastructure/devices-and-access.md"
  title: "设备与访问"
- resource: "/semantic/concepts/ideas/ai-backend-design-explanation.md"
  title: "AI 如何讲清后端开发方案"
- resource: "/semantic/concepts/ideas/research-and-ai-development-ideas.md"
  title: "科研与 AI 开发灵感"
- resource: "/semantic/concepts/ideas/embodied-feedback-agent-idea.md"
  title: "多路信号与统一反馈的具身智能构想"
---

# LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki

旧 LifeKernel 用 OKF v0.2 Markdown 和 Git 保存记忆，SQLite 是可重建索引。根 `AGENTS.md` 的“最近”只放 5 个入口，淘汰入口时保留正文。路径明确就直接读，路径不明时用 `wiki-retrieval` 的 `--include-draft --limit 3 --format text` 找候选，再读原文。候选含糊时查看 L0/L1 摘要与标题树，或补查目录和全文。现行记忆由 Mneme 维护。

### 口语回忆为什么容易落空

少坤问过是否值得增加向量检索。当时 595 篇内容页约 9.4 MiB，165 篇超过 20,000 字节。工具用中文二、三字片段和英文词在 SQLite FTS5 召回，再按标题、别名、描述、标题树、正文和路径自行评分，未使用 BM25 或向量。

我为 6 篇目标页各构造一组配对查询。带名称的 6 条全部排第一，口语改写后 2 条第一，2 条排第 10、13，另 2 条被相关性筛选淘汰。例如“以前聊过的事情应该记在哪里”只在目标页匹配到“的事”。这组定向样例适合解释漏召回，实际发生频率还缺少抽样。

12 次查询耗时 3.99–5.41 秒。一次 4.718 秒的查询中，索引同步占 3.376 秒，537 个候选的评分占 1.305 秒。同步在判断新鲜度前先做全库校验，值得单独优化。

我建议先用 QMD 做现成工具对照，再比较原词法、改进词法和本地向量混合检索，按页面聚合段落并用 RRF 融合，比较前 3／5 项证据覆盖、专名排序、误召回和耗时。长页可借鉴 OpenKB 的定点取证方式，从 L1 选最多三个标题读取，采用条件是证据行召回至少 95%、正文读取量减少至少 40%，答案质量不降且关键事实无遗漏。当时尚未开展这些对照。

### DATGS 开发者 Wiki

按少坤要求，LifeKernel 的 DATGS 专用集成、测试、开发机维护 Skill 和游标提醒均已删除，停止按 `develop` 第一父链追补提交。独立历史仓库保留在干净的 `main@f5bda68`。通用检索工具继续保留，DATGS 知识库 v2 属于另一个业务项目。

[对话《询问是否需要为 LifeKernel Wiki 增加向量与混合检索》](conversation://codex/01a1c135-210d-77e3-be0a-9ea29a1da225)

延伸阅读　[Wiki RAG 方案比较与 LifeKernel 检索建议](/semantic/concepts/knowledge-systems/wiki-retrieval.md) · [LifeKernel 数据放置与 Git 策略](/semantic/methods/decisions/lifekernel-data-placement.md) · [DATGS 知识库 v2](/semantic/entities/projects/datgs/knowledge-base-v2.md) · [LifeKernel 记忆存储与索引](/semantic/methods/decisions/lifekernel-memory-model.md)

[《LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki》的完整记录和引用](/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md)
