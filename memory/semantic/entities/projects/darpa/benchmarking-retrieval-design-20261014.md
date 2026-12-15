---
type: Research Record
title: Benchmarking 检索工具：字段取舍与实现参照
description: Benchmarking 检索接口把内容搜索、关联枚举和原文阅读分开，模型直接使用真实业务 ID，服务端保留版本与证据校验。字段取舍的关键是让模型知道命中了什么、该去哪里核实，以及检索是否有所降级。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-retrieval-design-20261014.md
  title: Benchmarking 检索工具：字段取舍与实现参照（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-retrieval-design-20261014.md"
  title: "Benchmarking 检索工具：字段取舍与实现参照 · original-research-record"
- resource: "https://github.com/Tencent/WeKnora/blob/3b3b519310721295162ea94b9fd62a92c8cab341/internal/agent/tools/search_knowledge.go"
  title: "Benchmarking 检索工具：字段取舍与实现参照 · WeKnora search_knowledge"
- resource: "https://github.com/Tencent/WeKnora/blob/3b3b519310721295162ea94b9fd62a92c8cab341/internal/agent/tools/read_document.go"
  title: "Benchmarking 检索工具：字段取舍与实现参照 · WeKnora read_document"
- resource: "https://github.com/Tencent/WeKnora/blob/3b3b519310721295162ea94b9fd62a92c8cab341/internal/modelcontext/model_output.go"
  title: "Benchmarking 检索工具：字段取舍与实现参照 · WeKnora modelcontext"
- resource: "https://docs.dify.ai/en/cloud/use-dify/nodes/knowledge-retrieval"
  title: "Benchmarking 检索工具：字段取舍与实现参照 · Dify Knowledge Retrieval"
- resource: "https://ragflow.io/docs/v1.0.0-rc1/basic_component"
  title: "Benchmarking 检索工具：字段取舍与实现参照 · RAGFlow Retrieval"
- resource: "https://docs.aws.amazon.com/bedrock/latest/APIReference/API_agent-runtime_Retrieve.html"
  title: "Benchmarking 检索工具：字段取舍与实现参照 · Amazon Bedrock Retrieve"
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-tool-interfaces-20261014.md"
  title: "Benchmarking 检索工具：字段取舍与实现参照 · original-research-record"
---

# Benchmarking 检索工具：字段取舍与实现参照

## 搜索结果怎样接上原文

少坤要求搜索统一用 `queries`。基本版接受 1–5 条非空查询，每条最多 4096 字符，同批表达同一需求，第一条参与统一重排，独立问题分开搜。默认 `hybrid`，也可选 `keyword` 或 `dense`。`limit` 默认 10、范围 1–20，先截取命中项，再按文档首次出现顺序分组。项目和公告各返回一次标题和摘要。

WeKnora 的参照价值在于按文档组织结果、分开搜索与阅读、由后端维护阈值。它用单条 `query` 和短标识。Benchmarking 保留多查询，固定单库，直接传项目 `program_nid` 数字字符串、完整公告 key、文档和片段 UUID，省去跨轮恢复映射。向量和关键词阈值沿用后端默认 0.15 和 0，显式指定文档时沿用两者降至 0 的分支。

假如正文 C12、C13 命中后被父段 P10 替换，`chunk_id` 是 P10，`matched_chunk_ids` 仍是 C12、C13。服务端核验代表片段、命中和扩展上下文的版本后，才隐藏 `evidence`、哈希与版本。相同代表片段下次可能合入新正文，因此删除跨调用的 `already_seen` 清空逻辑。保留 `chunk_type` 和 `degradations`，便于辨认派生摘要、OCR 和检索回退。

`line_ranges` 指向实际命中的原文位置，无法映射时为空。`read_document` 从 `parsed.md` 跳过 `line_offset` 行，默认读 2000 行，允许 1–5000 行，按 `next_line_offset` 续读。正文片段禁止编辑和历史恢复，停用片段只影响召回。

## 何时改用关联查询

`program_nids` 只查文档直接归属，与 `notice_ids` 同传取交集。查公告附件应先用 `list_related` 展开项目与公告，反查时合并直接和经公告到达的同一项目，保留两种路径。每组独立分页，默认 10、最多 20 项。摘要最多 400 字符，公告只取正文摘要，缺失返回 `null`。基本版核查的 13,921 份可读文档均有中文摘要，其中项目页 825、公告页 4,712、附件 8,384。摘要用于选材，成果归属仍需读原文。

延伸阅读　[Benchmarking 代码结构与接口设计](/semantic/entities/projects/darpa/benchmarking-code-design-20261014.md) · [Benchmarking：应用策略与知识库工具现状](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/semantic/entities/projects/darpa/benchmarking-tool-interfaces-20261014.md)

[《Benchmarking 检索工具：字段取舍与实现参照》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-retrieval-design-20261014.md)

在后端 acd4c934 基线上，OPTIMA 的 FAQ 可能因不含查询词而落在相关度截取范围之外，管理目录又包含未解析或停用文档且不接收 Thread 范围，因此 Agent 的关联查询应先筛出会话获授权的可读文档，再生成双向关系、摘要和计数。 [Benchmarking：应用策略与知识库工具现状（合并前）](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/semantic/entities/projects/darpa/benchmarking-tool-interfaces-20261014.md)
