---
type: Note
title: DATGS 皮书学术检索与统一搜索账本设计
description: 皮书学术检索方案用 Sandbox SQLite 统一管理网页、知识库和论文来源，通过全局索引生成引用，保留现有深读接口。方案已通过独立复审并同步飞书 revision 27，当时尚未进入代码实现。
tags:
- work
- datgs
- writing-agent
- academic-search
- citation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/pishu-academic-search-design.md
  title: DATGS 皮书学术检索与统一搜索账本设计（重写前全文）
- resource: "conversation://lifekernel/2026-09-08-pishu-academic-search-design"
  title: "DATGS 皮书学术检索与统一搜索账本设计 · pishu-academic-search-design-conversation"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=develop@3549a41dca25f2534272f905ef86c9952d4e9cd7"
  title: "DATGS 皮书学术检索与统一搜索账本设计 · datgs-backend-design-baseline"
---

# DATGS 皮书学术检索与统一搜索账本设计

## 来源只分配一次身份

设计基于 `develop@3549a41d`。Web、KB、Paper 共用 `artifacts/search_records.sqlite3`，由 `citation_index` 分配 Sandbox 内全局递增索引，详情分别存入 `web_record`、`kb_record`、`paper_record`。采用短连接、WAL、`BEGIN IMMEDIATE` 和批量事务，提交成功后才向模型返回 `results`。旧 `search_records.json` 直接忽略。

重复来源复用索引。论文按 DOI、PMID、PMCID、arXiv 和平台 ID 分别约束唯一性，同类身份冲突时拒绝合并。合并保留最小索引，其余在库内直接指向它，模型、文件和脚注统一使用保留索引。`get_search_results(indices=...)` 也按此处理。

搜索结果共享 `index/title/summary`，网页保留 URL，知识库保留 `kb_id + doc_id`，原有深读工具的参数与副作用不变。`academic_source_search` 搜索论文，`identify_paper` 只写入唯一识别的结果，模糊题名用于召回。`fetch_paper(index)` 合法取得 PDF 后用 PyMuPDF 生成带页码的 Markdown，在锁内将同文件系统临时目录整体发布到 `artifacts/papers/<canonical index>/`。

## 引用与写作权限

模型统一写 `<citation index="17" desc="..." />`，按引用位置撰写 `desc`。`hydrate_citations` 补齐来源、转义并归一索引。普通消息去除坏标签、保留正文，流式解析限单行4096字符，识别引号和标签名分隔符。正式文件及写作检查点遇错保留原文，`verify_citations(file_path)` 经 Sandbox 和 WorkspaceGrant 校验后原子改写。

`write` 复用 Definition 和 ToolManager，按顶层 `assistant_id="write"`、`use_search` 和 `genre="pishu_report"` 控制权限。宏观研究员增加学术搜索，研究专家增加全部三个工具。先把旧 `bluebook_article` 回填为 `pishu_report` 再移除别名。

`evidence-research` 只交付《证据综合报告.md》或 `evidence_synthesis_report.md`，合并结论、交叉校验、分析和图表建议。搜索来源直接引用，用户文件标明路径与位置。实施顺序先建账本和引用补全，再移除旧引用池、`SRC-*` 和 `workspace/materials/` 专用规则，保留历史文件。

[《DATGS 皮书学术检索与统一搜索账本设计》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/pishu-academic-search-design.md)
